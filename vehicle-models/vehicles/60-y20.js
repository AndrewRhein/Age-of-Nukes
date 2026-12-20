// Xian Y-20 Kunpeng — strategic heavy airlifter (China). Built from scratch for the RTS kit.
// +X nose, +Y up, +Z starboard. Metres. Parked, gear down.
registerVehicle({ id:'y20', name:'Xian Y-20 Kunpeng', nation:'China', role:'Strategic heavy airlifter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const SM = {flatShading:false};
  const C = {
    body:   paint(0x959ca1, SM),
    panel:  paint(0x90979c, SM),
    panel2: paint(0x9aa1a5, SM),
    ctrl:   paint(0x8e9599, SM),
    radome: paint(0x7f868b, SM),
    seam:   M(0x737a7e, SM),
    dark:   M(0x26292c, SM),
    well:   M(0x3a3e41, SM),
    metal:  M(0xc3c7c9, {roughness:0.5, flatShading:false}),
    steel:  M(0x8a8f92, {roughness:0.6, flatShading:false}),
    burnt:  M(0x5d5953, {roughness:0.7, flatShading:false}),
    hot:    M(0x3d3a37, {roughness:0.7, flatShading:false}),
    glass:  M(0x1c3b52, {roughness:0.25, flatShading:false}),
    frame:  M(0x4d5357, SM),
    cowl:   paint(0x979ea3, {flatShading:false, side:THREE.DoubleSide}),
    rubber: M(0x1a1a1a, {flatShading:false}),
    tread:  M(0x141414),
    hub:    M(0x81878b, SM),
    green:  M(0x2fbf4f, {roughness:0.5}),
    red:    M(0xc0301e, {roughness:0.5}),
    lamp:   M(0xf4f1e8, {roughness:0.4}),
    walk:   M(0x878d91, SM),
    team:   mats.team,
  };
  const D2R = Math.PI/180;
  const lerp = (a,b,t) => a + (b-a)*t, clamp = (v,a,b) => Math.max(a, Math.min(b, v));
  const sst = t => { t = clamp(t,0,1); return t*t*(3-2*t); };
  const vsub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  const vadd = (a,b,k=1) => [a[0]+b[0]*k, a[1]+b[1]*k, a[2]+b[2]*k];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const nrmz = a => { const l = Math.hypot(a[0],a[1],a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };

  // ---------- generic grid surface ----------
  function gridGeo(rows, expect, closed){
    const nr = rows.length, nc = rows[0].length, pos = [], uv = [], idx = [];
    for(let i=0;i<nr;i++) for(let j=0;j<nc;j++){ const p = rows[i][j]; pos.push(p[0],p[1],p[2]); uv.push(j/(nc-1)*2, i/(nr-1)*2); }
    for(let i=0;i<nr-1;i++) for(let j=0;j<nc-1;j++){ const a=i*nc+j, b=a+nc, c=b+1, d=a+1; idx.push(a,b,d, b,c,d); }
    if(expect){
      const i = clamp(expect[0],0,nr-2), j = clamp(expect[1],0,nc-2);
      const A = rows[i][j], B = rows[i+1][j], D = rows[i][j+1];
      const n = cross(vsub(B,A), vsub(D,A));
      if(dot(n, expect[2](A)) < 0) for(let k=0;k<idx.length;k+=3){ const t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx); g.computeVertexNormals();
    if(closed){
      const n = g.attributes.normal;
      for(let i=0;i<nr;i++){ const a=i*nc, b=i*nc+nc-1;
        const v = nrmz([n.getX(a)+n.getX(b), n.getY(a)+n.getY(b), n.getZ(a)+n.getZ(b)]);
        n.setXYZ(a, v[0],v[1],v[2]); n.setXYZ(b, v[0],v[1],v[2]); }
    }
    return g;
  }
  // fan cap over a closed ring of points
  function capGeo(ring, outDir){
    const c = [0,0,0]; ring.forEach(p => { c[0]+=p[0]/ring.length; c[1]+=p[1]/ring.length; c[2]+=p[2]/ring.length; });
    const pos = [];
    for(let j=0;j<ring.length-1;j++){
      const a = ring[j], b = ring[j+1];
      const n = cross(vsub(a,c), vsub(b,c));
      if(dot(n,outDir) >= 0) pos.push(...c,...a,...b); else pos.push(...c,...b,...a);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    const uv = new Float32Array(pos.length/3*2); g.setAttribute('uv', new THREE.BufferAttribute(uv,2));
    g.computeVertexNormals(); return g;
  }
  // place a mesh with local +Y along normal N and local +X along fwd
  function mount(geo, mat, P, N, fwd=[1,0,0]){
    const n = new THREE.Vector3(...N).normalize();
    const f = new THREE.Vector3(...fwd); f.addScaledVector(n, -f.dot(n));
    if(f.lengthSq() < 1e-6) f.set(0,0,1).addScaledVector(n, -n.z);
    f.normalize();
    const z = new THREE.Vector3().crossVectors(f, n);
    const m = add(geo, mat, P[0], P[1], P[2]);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, n, z));
    return m;
  }

  // ================= FUSELAGE =================
  const XN = 23.5, XNB = 15.5, XTB = -6.0, XT = -22.2;
  function fprof(x){
    let top = 7.95, bot = 1.35, hw = 3.3;
    if(x > XNB){ const t = Math.min(1, (x-XNB)/(XN-XNB));
      top = 3.95 + 4.0*Math.pow(Math.max(0, 1-Math.pow(t,2.0)), 0.5);
      bot = 3.95 - 2.6*Math.pow(Math.max(0, 1-Math.pow(t,1.7)), 0.55);
      hw  = 3.3*Math.pow(Math.max(0, 1-Math.pow(t,1.9)), 0.52);
    } else if(x < XTB){ const u = Math.min(1, (XTB-x)/(XTB-XT));
      bot = 1.35 + 5.1*Math.pow(u,1.45);
      top = 7.95 - 0.9*u*u;
      hw  = 3.3*(1 - 0.84*Math.pow(u,1.7));
    }
    return {top, bot, hw, cy:(top+bot)/2, ry:(top-bot)/2};
  }
  // dorsal wing-box fairing weight
  const wdors = x => x > 3.5 ? 1 - sst((x-3.5)/5.0) : (x < -5.5 ? 1 - sst((-5.5-x)/6.5) : 1);
  // th in radians: 0 = top, +90deg = starboard, 180 = bottom, -90 = port
  function fpt(x, th){
    const p = fprof(x), c = Math.cos(th), s = Math.sin(th);
    const e = c >= 0 ? 2/2.4 : 2/2.9;
    let y = p.cy + p.ry*Math.sign(c)*Math.pow(Math.abs(c), e);
    let z = p.hw*Math.sign(s)*Math.pow(Math.abs(s), e);
    const w = wdors(x);
    if(w > 0){
      let a = Math.abs(((th % (2*Math.PI)) + 3*Math.PI) % (2*Math.PI) - Math.PI); a = Math.PI - a; // 0..pi from top
      const G = 1 - sst((a-1.13)/0.70);
      const H = sst(a/0.6)*G;
      const cc = Math.max(0, c);
      y += w*G*(0.95 + 0.35*cc*cc);
      z += Math.sign(s)*w*0.35*H;
    }
    return [x, y, z];
  }
  function fnorm(x, th){
    const e = 0.01;
    const dx = vsub(fpt(x+e,th), fpt(x-e,th)), dt = vsub(fpt(x,th+e), fpt(x,th-e));
    let n = nrmz(cross(dt, dx));
    const p = fpt(x,th), cy = fprof(x).cy;
    if(dot(n, [0, p[1]-cy, p[2]]) < 0) n = n.map(v => -v);
    return n;
  }
  // theta (rad, starboard side) where the surface reaches height y
  function thAtY(x, y){
    let lo = 0.02, hi = 2.9;
    for(let k=0;k<40;k++){ const m = (lo+hi)/2; if(fpt(x,m)[1] > y) lo = m; else hi = m; }
    return (lo+hi)/2;
  }
  {
    const xs = [];
    for(let k=0;k<=28;k++) xs.push(XNB + (XN-XNB)*Math.sin(k/28*Math.PI/2));
    xs.reverse();
    for(let x=XNB-0.75; x>XTB; x-=0.75) xs.push(x);
    for(let k=0;k<=34;k++) xs.push(XTB + (XT-XTB)*k/34);
    const NT = 72, rows = xs.map(x => { const r = []; for(let j=0;j<=NT;j++) r.push(fpt(x, j/NT*2*Math.PI)); return r; });
    // close the tail
    const last = rows[rows.length-1], pc = fprof(XT);
    const ctr = [XT-0.05, pc.cy, 0];
    rows.push(last.map(p => [XT-0.04, lerp(ctr[1],p[1],0.5), p[2]*0.5]));
    rows.push(last.map(() => [XT-0.06, ctr[1], 0]));
    const g = gridGeo(rows, [40, 18, p => [0, p[1]-4.65, p[2]]], true);
    add(g, C.body).name = 'fuselage';
  }
  // surface patch on the fuselage, angles in degrees
  function patchF(x0, x1, t0, t1, off, mat, nx=4, nt=4){
    const rows = [];
    for(let i=0;i<=nx;i++){ const x = lerp(x0,x1,i/nx), r = [];
      for(let j=0;j<=nt;j++){ const th = lerp(t0,t1,j/nt)*D2R; r.push(vadd(fpt(x,th), fnorm(x,th), off)); }
      rows.push(r); }
    const xm = (x0+x1)/2, cy = fprof(xm).cy;
    return add(gridGeo(rows, [nx>>1, nt>>1, p => [0, p[1]-fprof(p[0]).cy, p[2]]]), mat);
  }
  // patch between two heights on one side (side = +1 starboard, -1 port)
  function patchFY(x0, x1, y0, y1, side, off, mat, nx=6, ny=3){
    const rows = [];
    for(let i=0;i<=nx;i++){ const x = lerp(x0,x1,i/nx), r = [];
      for(let j=0;j<=ny;j++){ const th = thAtY(x, lerp(y0,y1,j/ny))*side; r.push(vadd(fpt(x,th), fnorm(x,th), off)); }
      rows.push(r); }
    return add(gridGeo(rows, [nx>>1, ny>>1, p => [0, p[1]-fprof(p[0]).cy, p[2]]]), mat);
  }
  const FP = (x, deg) => fpt(x, deg*D2R), FN = (x, deg) => fnorm(x, deg*D2R);

  // ================= LIFTING SURFACES =================
  const naca = u => 5*(0.2969*Math.sqrt(Math.max(0,u)) - 0.1260*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
  // secs: [{s, x (LE), o (offset on the other axis), c, t}] ; axis 'z' = span along z (thickness y), 'y' = span along y (thickness z)
  function makeLoft(secs, axis, sym, camK){
    const at = sv => { const a = sym ? Math.abs(sv) : sv; let i = 0;
      while(i < secs.length-2 && a > secs[i+1].s) i++;
      const A = secs[i], B = secs[i+1], f = clamp((a-A.s)/(B.s-A.s), 0, 1);
      return {x:lerp(A.x,B.x,f), o:lerp(A.o,B.o,f), c:lerp(A.c,B.c,f), t:lerp(A.t,B.t,f)}; };
    const upv = axis === 'z' ? [0,1,0] : [0,0,1];
    const pt = (sv, u, side) => { const q = at(sv); const h = (naca(u)*side + camK*4*u*(1-u))*q.t; const x = q.x - u*q.c;
      return axis === 'z' ? [x, q.o + h, sv] : [x, sv, q.o + h]; };
    const nrm = (sv, u, side) => { const e = 0.004;
      const du = vsub(pt(sv, Math.min(1,u+e), side), pt(sv, Math.max(0,u-e), side));
      const ds = vsub(pt(sv+e*10, u, side), pt(sv-e*10, u, side));
      let n = nrmz(cross(du, ds)); if(dot(n, upv)*side < 0) n = n.map(v => -v); return n; };
    function mesh(mat, svs, Mn=16){
      const us = []; for(let k=0;k<=Mn;k++) us.push(0.5*(1-Math.cos(Math.PI*k/Mn)));
      const rows = svs.map(sv => { const r = [];
        for(let k=Mn;k>=0;k--) r.push(pt(sv, us[k], 1));
        for(let k=1;k<=Mn;k++) r.push(pt(sv, us[k], -1));
        return r; });
      const g = gridGeo(rows, [svs.length>>1, Mn>>1, () => upv], true);
      const m = add(g, mat);
      const sa = axis === 'z' ? [0,0,1] : [0,1,0];
      const c0 = add(capGeo(rows[0], sa.map(v => -v)), mat), c1 = add(capGeo(rows[rows.length-1], sa), mat);
      return {m, c0, c1};
    }
    function patch(s0, s1, u0, u1, side, off, mat, ns=4, nu=4){
      const rows = [];
      for(let i=0;i<=ns;i++){ const sv = lerp(s0,s1,i/ns), r = [];
        for(let j=0;j<=nu;j++){ const u = lerp(u0,u1,j/nu); r.push(vadd(pt(sv,u,side), nrm(sv,u,side), off)); }
        rows.push(r); }
      return add(gridGeo(rows, [ns>>1, nu>>1, () => upv.map(v => v*side)]), mat);
    }
    return {at, pt, nrm, mesh, patch};
  }

  // ---- main wing: high, swept, anhedral ----
  const AN = Math.tan(3.5*D2R), WY0 = 8.15;
  const wingSecs = [[0,4.5,9.6,1.15],[3.3,2.89,9.0,1.08],[10,-0.38,6.8,0.80],[25,-7.7,3.0,0.32]]
    .map(([s,x,c,t]) => ({s, x, c, t, o: WY0 - s*AN}));
  const WING = makeLoft(wingSecs, 'z', true, 0.12);
  {
    const svs = [];
    const brk = [-25,-22,-19,-16,-13,-10,-7.6,-5.4,-3.3,-1.6,0,1.6,3.3,5.4,7.6,10,13,16,19,22,25];
    WING.mesh(C.body, brk, 18);
  }
  // ---- vertical fin ----
  const FIN = makeLoft([{s:6.9, x:-12.4, c:9.2, t:0.95, o:0}, {s:14.45, x:-17.95, c:4.75, t:0.50, o:0}], 'y', false, 0);
  FIN.mesh(C.body, [6.9, 8.5, 10, 11.5, 13, 14.45], 16);
  // dorsal fillet ahead of the fin
  const FIL = makeLoft([{s:7.2, x:-9.6, c:4.2, t:0.75, o:0}, {s:9.2, x:-12.9, c:1.4, t:0.55, o:0}], 'y', false, 0);
  FIL.mesh(C.body, [7.2, 8.2, 9.2], 10);
  // ---- horizontal tail (T-tail) ----
  const TY = 14.55, TAN = Math.tan(1.5*D2R);
  const TAIL = makeLoft([{s:0, x:-17.3, c:4.6, t:0.42, o:TY}, {s:8.6, x:-21.25, c:2.1, t:0.18, o:TY - 8.6*TAN}], 'z', true, 0);
  TAIL.mesh(C.body, [-8.6,-6,-3.5,-1.5,0,1.5,3.5,6,8.6], 14);
  // bullet fairing at the fin / tailplane junction
  {
    const g = new THREE.SphereGeometry(1, 28, 14); g.scale(3.1, 0.5, 0.46);
    add(g, C.body, -19.9, TY+0.02, 0).name = 'tail bullet';
  }

  // ================= MAIN GEAR SPONSONS =================
  const PX0 = -7.8, PX1 = 5.0, PZ = 2.6;
  const podF = x => { const a = (x-PX0)/(PX1-PX0); if(a <= 0 || a >= 1) return 0; return Math.min(Math.sqrt(Math.min(1, (1-a)/0.1)), sst(a/0.30)); };
  function podPt(x, th, side){
    const f = podF(x), cy = 2.55 + 0.6*(1-f), ry = 0.55 + 1.05*f, hw = 0.40 + 1.35*f;
    const c = Math.cos(th), s = Math.sin(th), e = 2/3.2;
    return [x, cy + ry*Math.sign(c)*Math.pow(Math.abs(c),e), side*(PZ + hw*Math.sign(s)*Math.pow(Math.abs(s),e))];
  }
  function podN(x, th, side){
    const e = 0.01; const dx = vsub(podPt(x+e,th,side), podPt(x-e,th,side)), dt = vsub(podPt(x,th+e,side), podPt(x,th-e,side));
    let n = nrmz(cross(dt, dx)); const p = podPt(x,th,side), f = podF(x);
    if(dot(n, [0, p[1]-(2.55+0.6*(1-f)), p[2]-side*PZ]) < 0) n = n.map(v => -v); return n;
  }
  function patchP(x0, x1, t0, t1, side, off, mat, nx=4, nt=4){
    const rows = [];
    for(let i=0;i<=nx;i++){ const x = lerp(x0,x1,i/nx), r = [];
      for(let j=0;j<=nt;j++){ const th = lerp(t0,t1,j/nt)*D2R; r.push(vadd(podPt(x,th,side), podN(x,th,side), off)); }
      rows.push(r); }
    return add(gridGeo(rows, [nx>>1, nt>>1, p => { const f = podF(p[0]); return [0, p[1]-(2.55+0.6*(1-f)), p[2]-side*PZ]; }]), mat);
  }
  for(const side of [1,-1]){
    const rows = [];
    for(let k=0;k<=40;k++){ const x = lerp(PX0+0.02, PX1-0.02, k/40), r = [];
      for(let j=0;j<=40;j++) r.push(podPt(x, j/40*2*Math.PI, side)); rows.push(r); }
    add(gridGeo(rows, [20, 10, p => [0, p[1]-2.55, p[2]-side*PZ]], true), C.body).name = 'gear sponson';
  }

  // ================= WHEELS =================
  function wheel(x, z, R, W, nTread, lugs){
    const yc = R + 0.01;
    const tube = R*0.29;
    const tg = new THREE.TorusGeometry(R - tube, tube, 10, 30); tg.scale(1, 1, (W/2)/tube);
    add(tg, C.rubber, x, yc, z);
    const rim = add(cyl(R*0.55, R*0.55, W*0.88, 22), C.hub, x, yc, z); rim.rotation.x = Math.PI/2;
    const out = Math.sign(z) || 1;
    const sw = new THREE.TorusGeometry(R*0.72, 0.018, 5, 30); add(sw, C.dark, x, yc, z + out*W*0.47);
    const cap = add(cyl(R*0.24, R*0.3, 0.06, 14), C.steel, x, yc, z + out*W*0.46); cap.rotation.x = Math.PI/2;
    for(let k=0;k<lugs;k++){ const a = k/lugs*2*Math.PI;
      const l = add(cyl(0.025, 0.025, 0.05, 6), C.dark, x + Math.cos(a)*R*0.38, yc + Math.sin(a)*R*0.38, z + out*W*0.45); l.rotation.x = Math.PI/2; }
    for(let k=0;k<nTread;k++){ const a = -Math.PI/2 + k/nTread*2*Math.PI;
      const t = add(box(0.04, 2*Math.PI*R/nTread*0.55, W*0.8, 0.008), C.tread, x + Math.cos(a)*(R-0.01), yc + Math.sin(a)*(R-0.01), z);
      t.rotation.z = a; }
    return yc;
  }
  // main gear: three struts per side, each with a pair of wheels
  const MR = 0.66, MW = 0.42;
  for(const side of [1,-1]) for(const gx of [-4.3, -2.2, -0.1]){
    const z1 = side*2.95, z2 = side*3.6, zm = side*3.275;
    const yc = wheel(gx, z1, MR, MW, 48, 10); wheel(gx, z2, MR, MW, 48, 10);
    const ax = add(cyl(0.09, 0.09, 1.05, 10), C.steel, gx, yc, zm); ax.rotation.x = Math.PI/2;           // axle
    add(cyl(0.13, 0.13, 0.9, 12), C.metal, gx, yc + 0.5, zm);                                       // oleo
    add(cyl(0.17, 0.17, 0.4, 12), C.steel, gx, yc + 0.95, zm);                                      // strut sleeve into pod
    add(box(0.32, 0.22, 0.26), C.steel, gx, yc + 0.08, zm);                                          // axle yoke
    const tl1 = add(box(0.06, 0.34, 0.1), C.steel, gx - 0.18, yc + 0.32, zm); tl1.rotation.z = 0.5;  // torque links
    const tl2 = add(box(0.06, 0.34, 0.1), C.steel, gx - 0.18, yc + 0.62, zm); tl2.rotation.z = -0.5;
    for(const zz of [z1, z2]){ const br = add(box(0.24, 0.3, 0.1), C.dark, gx + 0.32, yc + 0.18, zz - side*0.22); br.rotation.z = 0.3; } // brakes
  }
  // nose gear: twin wheels
  const NX = 18.0, NR = 0.5, NW = 0.32;
  {
    const yc = wheel(NX, 0.3, NR, NW, 40, 8); wheel(NX, -0.3, NR, NW, 40, 8);
    const ax = add(cyl(0.07, 0.07, 0.62, 10), C.steel, NX, yc, 0); ax.rotation.x = Math.PI/2;
    add(cyl(0.1, 0.1, 0.75, 12), C.metal, NX - 0.05, yc + 0.42, 0);
    add(cyl(0.14, 0.14, 0.55, 12), C.steel, NX - 0.05, yc + 0.98, 0);
    add(box(0.28, 0.18, 0.22), C.steel, NX, yc + 0.06, 0);
    const t1 = add(box(0.05, 0.3, 0.08), C.steel, NX + 0.14, yc + 0.3, 0); t1.rotation.z = -0.5;
    const t2 = add(box(0.05, 0.3, 0.08), C.steel, NX + 0.14, yc + 0.56, 0); t2.rotation.z = 0.5;
    const dr = add(box(0.9, 0.08, 0.08), C.steel, NX - 0.5, yc + 0.95, 0); dr.rotation.z = -0.7;  // drag brace
  }

  // ================= ENGINES =================
  function lathe(pts, segs=32){ const g = new THREE.LatheGeometry(pts.map(([r,a]) => new THREE.Vector2(r,a)), segs); g.rotateZ(-Math.PI/2); return g; }
  function nacelle(zc){
    const q = WING.at(zc), R = 1.08;
    const yLow = WING.pt(zc, 0.12, -1)[1];
    const xF = q.x + (Math.abs(zc) < 10 ? 3.9 : 3.6);
    const yc = yLow - 0.48 - R;
    const G = group(xF, yc, zc);
    const A = (geo, mat, a=0, y=0, z=0) => add(geo, mat, a, y, z, G);
    A(lathe([[0.80,-0.82],[0.86,-0.45],[0.89,-0.14],[0.92,-0.03],[0.965,0],[1.01,-0.06],[1.045,-0.22],[1.075,-0.6],[1.08,-1.2],[1.07,-2.0],[1.03,-2.8],[0.97,-3.3],[0.93,-3.45]], 40), C.cowl).name = 'fan cowl';
    A(new THREE.TorusGeometry(0.95, 0.04, 6, 40).rotateY(Math.PI/2), C.metal, -0.015);  // inlet lip
    A(lathe([[0.82,-2.9],[0.79,-3.4],[0.73,-3.9],[0.64,-4.6],[0.55,-5.1],[0.52,-5.3]], 32), C.cowl).name = 'core cowl';
    A(lathe([[0.001,-5.0],[0.40,-5.15],[0.37,-5.5],[0.22,-5.9],[0.02,-6.1]], 24), C.hot);        // exhaust plug
    A(lathe([[0.51,-5.25],[0.53,-5.32],[0.52,-5.36]], 32), C.burnt);                              // core nozzle lip
    const ring = new THREE.RingGeometry(0.80, 0.94, 40); ring.rotateY(-Math.PI/2);
    A(ring, C.dark, -3.42);                                                                        // bypass exit
    const fan = A(cyl(0.81, 0.81, 0.06, 36), C.dark, -0.8); fan.rotation.z = Math.PI/2;           // fan face
    A(lathe([[0.001,-0.2],[0.13,-0.3],[0.23,-0.5],[0.28,-0.78]], 20), C.metal);                    // spinner
    for(let k=0;k<28;k++){ const P = group(-0.72, 0, 0, G); P.rotation.x = k/28*2*Math.PI;
      const b = add(new THREE.BoxGeometry(0.05, 0.56, 0.2), C.steel, 0, 0.54, 0, P); b.rotation.y = 0.75; }
    for(let k=0;k<24;k++){ const P = group(-3.36, 0, 0, G); P.rotation.x = (k+0.5)/24*2*Math.PI;   // outlet guide vanes in the bypass exit
      const b = add(new THREE.BoxGeometry(0.12, 0.15, 0.025), C.steel, 0, 0.87, 0, P); b.rotation.y = 0.35; }
    // cowl seams and latches
    A(new THREE.TorusGeometry(1.075, 0.018, 5, 40).rotateY(Math.PI/2), C.seam, -0.7);
    A(new THREE.TorusGeometry(1.07, 0.018, 5, 40).rotateY(Math.PI/2), C.seam, -2.0);
    A(new THREE.TorusGeometry(0.75, 0.015, 5, 32).rotateY(Math.PI/2), C.seam, -3.75);
    for(const a of [-1.0,-1.6,-2.3,-2.9]) A(box(0.16, 0.05, 0.12, 0.01), C.seam, a, -1.07 + (a < -2.5 ? 0.03 : 0), 0);
    // pylon
    const yw = q.o - yc, xl = q.x - xF;
    const sh = new THREE.Shape([[-1.0, R-0.12],[xl+0.12, yw-0.05],[xl-0.5*q.c, yw-0.08],[-5.7, 0.3],[-4.4, 0.6],[-3.2, 0.92]].map(p => new THREE.Vector2(p[0], p[1])));
    const pg = new THREE.ExtrudeGeometry(sh, {depth:0.32, bevelEnabled:true, bevelThickness:0.05, bevelSize:0.05, bevelSegments:2}); pg.translate(0,0,-0.16);
    A(pg, C.body).name = 'pylon';
    return {G, xF, yc, R, q};
  }
  const ENG = [7.6, 13.6, -7.6, -13.6].map(nacelle);

  // ================= COCKPIT =================
  const pane = (x0,x1,t0,t1) => { patchF(x0-0.07, x1+0.07, t0-1.8, t1+1.8, 0.02, C.frame, 4, 5); patchF(x0, x1, t0, t1, 0.042, C.glass, 4, 5); };
  for(const [a,b] of [[-47,-25],[-23,-1],[1,23],[25,47]]) pane(19.95, 21.0, a, b);
  for(const sd of [1,-1]){
    const S = (a,b) => sd > 0 ? [a,b] : [-b,-a];
    pane(18.65, 19.75, ...S(51, 67));
    pane(17.6, 18.45, ...S(53, 67));
    pane(19.25, 19.75, ...S(9, 30));
    // wiper
    mount(box(0.55, 0.035, 0.05, 0.01), C.dark, vadd(FP(20.0, sd*13), FN(20.0, sd*13), 0.06), FN(20.0, sd*13), [0,1,0]);
  }
  // radome
  patchF(21.9, 23.5, -180, 180, 0.012, C.radome, 18, 40);
  patchF(21.8, 21.9, -180, 180, 0.018, C.seam, 1, 40);
  // pitot probes, AoA vanes, static ports, temperature probe
  const disc = (r, h, seg=16) => cyl(r, r, h, seg);
  for(const sd of [1,-1]) for(const th of [74, 98]){
    const P = FP(20.4, sd*th), N = FN(20.4, sd*th);
    mount(box(0.26, 0.05, 0.14, 0.015), C.steel, P, N);
    const st = mount(box(0.05, 0.16, 0.06, 0.01), C.steel, vadd(P, N, 0.08), N);
    const tip = vadd(P, N, 0.15);
    const t = add(cyl(0.018, 0.024, 0.55, 8), C.metal, tip[0]+0.25, tip[1], tip[2]); t.rotation.z = Math.PI/2;
  }
  for(const sd of [1,-1]){
    const P = FP(19.5, sd*96), N = FN(19.5, sd*96);
    mount(disc(0.09, 0.03), C.steel, P, N);
    mount(box(0.16, 0.12, 0.012, 0.004), C.dark, vadd(P, N, 0.08), N);
    for(const dx of [0, 0.3]) mount(disc(0.06, 0.02, 12), C.seam, FP(18.6+dx, sd*86), FN(18.6+dx, sd*86));
    // missile approach warning blisters (nose and tail)
    for(const [x, th] of [[18.1, 112], [-17.2, 100], [16.0, 62]]){
      const hb = new THREE.SphereGeometry(0.22, 14, 8, 0, Math.PI*2, 0, Math.PI/2); hb.scale(1.25, 0.7, 1);
      mount(hb, C.radome, vadd(FP(x, sd*th), FN(x, sd*th), -0.02), FN(x, sd*th));
      mount(new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI*2, 0, Math.PI/2), C.glass, vadd(FP(x, sd*th), FN(x, sd*th), 0.1), FN(x, sd*th));
    }
  }
  mount(box(0.12, 0.2, 0.05, 0.01), C.steel, FP(21.0, 180), FN(21.0, 180));   // TAT probe

  // ================= DOORS, WINDOWS, HATCHES =================
  const door = (x0, x1, y0, y1, side, win) => {
    patchFY(x0-0.06, x1+0.06, y0-0.06, y1+0.06, side, 0.016, C.seam, 4, 4);
    patchFY(x0, x1, y0, y1, side, 0.034, C.panel2, 4, 4);
    const xm = (x0+x1)/2;
    if(win){ patchFY(xm-0.2, xm+0.2, y1-0.75, y1-0.35, side, 0.045, C.frame, 2, 2); patchFY(xm-0.15, xm+0.15, y1-0.7, y1-0.4, side, 0.055, C.glass, 2, 2); }
    const th = thAtY(x1-0.22, (y0+y1)/2)*side;
    mount(box(0.06, 0.05, 0.22, 0.01), C.dark, vadd(FP(x1-0.22, th/D2R), FN(x1-0.22, th/D2R), 0.05), FN(x1-0.22, th/D2R), [0,1,0]);
    patchFY(x0-0.15, x1+0.15, y1+0.12, y1+0.2, side, 0.04, C.seam, 3, 1);   // rain gutter
  };
  door(14.6, 15.8, 2.3, 4.3, -1, true);           // crew door, port side
  door(-9.7, -8.5, 2.55, 4.5, 1, true);           // paratroop doors
  door(-9.7, -8.5, 2.55, 4.5, -1, true);
  // round cabin windows
  const porthole = (x, side) => {
    const th = thAtY(x, 4.78)*side/D2R, P = FP(x, th), N = FN(x, th);
    mount(disc(0.24, 0.05, 18), C.frame, P, N);
    mount(disc(0.18, 0.05, 18), C.glass, vadd(P, N, 0.025), N);
  };
  for(const side of [1,-1]) for(const x of [12.6, 10.4, 8.2, 6.0, 3.0, 0.0, -3.0]) porthole(x, side);
  // roof escape hatches
  for(const x of [12.6, -10.8]){ patchF(x-0.05, x+1.05, -15, 15, 0.016, C.seam, 3, 4); patchF(x, x+1.0, -14, 14, 0.034, C.panel2, 3, 4); }
  // cargo ramp and rear door
  patchF(-15.85, -8.55, 147, 213, 0.015, C.seam, 8, 8);
  patchF(-15.75, -8.65, 149, 211, 0.034, C.panel, 8, 8);
  patchF(-21.7, -15.95, 127, 233, 0.015, C.seam, 8, 8);
  patchF(-21.6, -16.05, 129, 231, 0.034, C.panel2, 8, 8);
  for(const x of [-11.0, -13.4]) patchF(x, x+0.12, 150, 210, 0.05, C.seam, 1, 6);    // ramp toe ribs
  for(let k=0;k<7;k++){ const th = 158 + k*7.3, P = FP(-8.55, th), N = FN(-8.55, th);   // ramp hinges
    const h = mount(cyl(0.07, 0.07, 0.3, 8), C.steel, vadd(P, N, 0.02), N, [0,0,1]); h.rotateZ(Math.PI/2); }
  for(const sd of [1,-1]){   // ramp actuator fairings
    const g = new THREE.SphereGeometry(1, 16, 8); g.scale(1.6, 0.22, 0.3);
    mount(g, C.body, FP(-11.8, sd*143), FN(-11.8, sd*143));
  }

  // ================= TEAM MARKINGS =================
  for(const side of [1,-1]) for(let k=0;k<10;k++){
    const x1 = 13.6 - k*2.35, x0 = x1 - 2.0;
    patchFY(x0, x1, 5.3, 5.85, side, 0.03, C.team, 5, 3).name = 'team stripe';
  }
  for(const sd of [1,-1]) FIN.patch(10.1, 11.0, 0.015, 0.985, sd, 0.05, C.team, 3, 10).name = 'fin band';

  // ================= ANTENNAS, LIGHTS, FAIRINGS =================
  const bladeGeo = (L, H, th=0.05) => { const s = new THREE.Shape([[L/2,0],[-L/2,0],[-L/2-0.35*H,H],[-L/2-0.35*H+0.45*L,H]].map(p => new THREE.Vector2(p[0],p[1])));
    const g = new THREE.ExtrudeGeometry(s, {depth:th, bevelEnabled:false}); g.translate(0,-0.02,-th/2); return g; };
  const antenna = (x, th, L=0.45, H=0.5) => { const P = FP(x, th), N = FN(x, th);
    mount(box(L+0.15, 0.04, 0.2, 0.012), C.steel, P, N); mount(bladeGeo(L, H), C.body, vadd(P, N, 0.03), N); };
  for(const x of [14.2, 11.6, 9.4]) antenna(x, 0);
  for(const x of [-10.0, -12.4, -14.6]) for(const sd of [1,-1]) antenna(x, sd*16, 0.4, 0.4);
  for(const x of [16.0, 13.5, 11.0, 8.0]) antenna(x, 180, 0.5, 0.45);
  for(const x of [15.0, 9.6]) for(const sd of [1,-1]) antenna(x, sd*165, 0.35, 0.35);
  antenna(-6.6, 180, 0.4, 0.4); antenna(-4.6, 180, 0.4, 0.4);
  {
    const g = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI*2, 0, Math.PI/2); g.scale(1.4, 0.38, 0.75);   // dorsal satcom fairing
    mount(g, C.radome, vadd(FP(13.0, 0), [0,1,0], -0.05), [0,1,0]);
    for(const [x, th] of [[6.2, 0], [-6.7, 180]]){   // anti-collision beacons
      const P = FP(x, th), N = FN(x, th);
      mount(disc(0.18, 0.08), C.steel, P, N);
      mount(new THREE.SphereGeometry(0.14, 12, 6, 0, Math.PI*2, 0, Math.PI/2), C.red, vadd(P, N, 0.03), N);
    }
    const fl = M(0xcfe6b0, {roughness:0.5});
    for(const sd of [1,-1]){   // formation light strips
      patchFY(16.4, 17.2, 5.95, 6.05, sd, 0.04, fl, 2, 1);
      patchFY(-14.6, -13.8, 6.55, 6.65, sd, 0.04, fl, 2, 1);
      FIN.patch(12.8, 12.9, 0.3, 0.5, sd, 0.05, fl, 1, 2);
    }
  }
  // tail cone and bullet lights
  add(new THREE.SphereGeometry(0.1, 10, 6), C.lamp, XT-0.05, fprof(XT).cy, 0);
  add(new THREE.SphereGeometry(0.1, 10, 6), C.lamp, -23.0, TY+0.02, 0);

  // ================= GEAR SPONSON DETAIL =================
  for(const side of [1,-1]){
    patchP(-5.3, 1.1, 140, 181, side, 0.012, C.well, 8, 4);                 // open wheel-well strip
    patchP(-5.4, 1.2, 126, 128, side, 0.02, C.seam, 6, 1);                  // door hinge seam
    for(let k=0;k<6;k++){ const x0 = -5.6 + k*1.55;
      patchP(x0-0.04, x0+1.39, 58, 112, side, 0.016, C.seam, 3, 4);
      patchP(x0, x0+1.35, 60, 110, side, 0.034, k%2 ? C.panel : C.panel2, 3, 4); }
    // landing lights in the sponson nose
    for(const th of [96, 118]){ const P = podPt(4.25, th*D2R, side), N = podN(4.25, th*D2R, side);
      mount(disc(0.2, 0.06), C.steel, P, N); mount(disc(0.15, 0.06), C.lamp, vadd(P, N, 0.03), N); }
    // countermeasure dispensers on the sponson tail
    for(const x of [-6.0, -5.1]){
      const P = podPt(x, 112*D2R, side), N = podN(x, 112*D2R, side);
      mount(box(0.75, 0.08, 0.42, 0.015), C.dark, P, N);
      const m = mount(new THREE.BoxGeometry(0.01,0.01,0.01), C.dark, P, N); // frame reference
      const q = m.quaternion.clone(); m.parent.remove(m);
      for(let a=0;a<6;a++) for(let b=0;b<2;b++){
        const c = add(cyl(0.045, 0.045, 0.05, 8), C.steel, 0, 0, 0);
        const off = new THREE.Vector3(-0.28 + a*0.112, 0.05, -0.1 + b*0.2).applyQuaternion(q);
        c.position.set(P[0]+off.x, P[1]+off.y, P[2]+off.z); c.quaternion.copy(q);
      }
    }
    // missile warning sensor on sponson nose
    const hb = new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI*2, 0, Math.PI/2); hb.scale(1.2, 0.7, 1);
    mount(hb, C.radome, podPt(3.0, 75*D2R, side), podN(3.0, 75*D2R, side));
  }
  // APU exhaust in the port sponson tail
  {
    const P = podPt(-7.0, 70*D2R, -1), N = podN(-7.0, 70*D2R, -1);
    mount(disc(0.22, 0.12), C.hot, P, N); mount(disc(0.16, 0.13), C.dark, vadd(P, N, 0.02), N);
    for(let k=0;k<5;k++){ const x = -6.3 + k*0.16; mount(box(0.06, 0.04, 0.42, 0.01), C.dark, podPt(x, 60*D2R, -1), podN(x, 60*D2R, -1)); }
  }

  // ================= WING DETAIL =================
  const zEng = [7.6, 13.6];
  for(const sd of [1,-1]){
    const Z = (a,b) => sd > 0 ? [a,b] : [-b,-a];
    for(const [a,b] of [[3.9,7.1],[8.1,13.1],[14.1,18.6],[18.8,22.4],[22.6,24.5]]){   // leading-edge slats
      WING.patch(...Z(a,b), 0.002, 0.125, 1, 0.016, C.ctrl, 4, 4);
      WING.patch(...Z(a,b), 0.125, 0.134, 1, 0.022, C.seam, 4, 1);
    }
    for(const [a,b] of [[4.0,5.8],[6.0,7.3],[7.9,9.5],[9.7,11.3],[11.5,13.2],[14.0,15.8]])    // spoilers
      WING.patch(...Z(a,b), 0.6, 0.72, 1, 0.02, C.panel2, 2, 2);
    for(const [a,b] of [[3.5,9.95],[10.05,17.2],[17.35,20.5],[20.6,23.9]]){                 // flaps and ailerons
      WING.patch(...Z(a,b), 0.745, 0.997, 1, 0.016, C.ctrl, 4, 3);
      WING.patch(...Z(a,b), 0.745, 0.997, -1, 0.016, C.ctrl, 4, 3);
      WING.patch(...Z(a,b), 0.732, 0.745, 1, 0.022, C.seam, 4, 1);
    }
    // flap-track fairings
    for(const z0 of [4.9, 10.5, 16.0, 19.9]){
      const z = sd*z0, q = WING.at(z), r = z0 < 15 ? 0.3 : 0.23;
      const L = q.c*0.62, xF = q.x - q.c*0.48, yl = WING.pt(z, 0.7, -1)[1];
      const g = lathe([[0.001,0],[r*0.6,-L*0.1],[r,-L*0.3],[r,-L*0.62],[r*0.7,-L*0.85],[r*0.25,-L*0.98],[0.001,-L]], 16);
      g.scale(1, 1, 0.85); add(g, C.body, xF, yl - r*0.35, z);
      add(box(0.4, 0.08, 0.1, 0.02), C.steel, xF - L*0.85, yl - r*0.1, z);
    }
    // vortex generators
    for(let k=0;k<26;k++){ const z = sd*(11 + k*0.5), P = WING.pt(z, 0.085, 1), N = WING.nrm(z, 0.085, 1);
      const v = mount(box(0.14, 0.09, 0.012, 0.004), C.body, P, N); v.rotateY(k%2 ? 0.3 : -0.3); }
    // static dischargers on the trailing edge and tip
    for(const z0 of [18.5, 20.0, 21.5, 23.0]){ const z = sd*z0, P = WING.pt(z, 0.99, 1);
      add(box(0.12, 0.04, 0.05, 0.01), C.dark, P[0], P[1]-0.01, z);
      const r = add(cyl(0.008, 0.012, 0.32, 6), C.dark, P[0]-0.2, P[1]-0.01, z); r.rotation.z = Math.PI/2; }
    for(const u of [0.55, 0.85]){ const P = WING.pt(sd*25, u, 1); const r = add(cyl(0.008, 0.012, 0.32, 6), C.dark, P[0]-0.1, P[1]-0.01, sd*25.05); r.rotation.z = Math.PI/2; }
    // tip lights
    { const P = WING.pt(sd*25, 0.12, 1), Q = WING.pt(sd*25, 0.12, -1);
      add(new THREE.SphereGeometry(0.12, 10, 6), sd > 0 ? C.green : C.red, P[0], (P[1]+Q[1])/2, sd*25.0);
      const T = WING.pt(sd*25, 0.9, 1); add(new THREE.SphereGeometry(0.07, 8, 5), C.lamp, T[0], T[1]-0.02, sd*25.0); }
    // wingtip team bands
    WING.patch(...Z(23.0, 24.4), 0.14, 0.73, 1, 0.03, C.team, 2, 4).name = 'wingtip band';
    // walkway lines and fuel vents
    for(const u of [0.2, 0.55]) WING.patch(...Z(3.6, 9.2), u, u+0.008, 1, 0.024, C.walk, 3, 1);
    { const P = WING.pt(sd*22.0, 0.55, -1); add(cyl(0.05, 0.05, 0.25, 8), C.dark, P[0], P[1]-0.08, sd*22.0); }
    // upper and lower skin panels
    let n = 0;
    for(let z0=3.7; z0<24.2; z0+=1.04){
      const z1 = Math.min(24.3, z0+0.94);
      for(const [u0,u1] of [[0.15,0.23],[0.255,0.335],[0.36,0.44],[0.465,0.565]]){
        WING.patch(...Z(z0-0.04, z1+0.04), u0-0.006, u1+0.006, 1, 0.012, C.seam, 2, 2);
        WING.patch(...Z(z0, z1), u0, u1, 1, 0.026, (n++)%3 ? C.panel : C.panel2, 2, 2);
      }
      for(const [u0,u1] of [[0.13,0.22],[0.25,0.34],[0.37,0.46],[0.49,0.58]]){
        if(zEng.some(ze => Math.abs((z0+z1)/2 - ze) < 1.0)) continue;
        WING.patch(...Z(z0-0.04, z1+0.04), u0-0.006, u1+0.006, -1, 0.012, C.seam, 2, 2);
        WING.patch(...Z(z0, z1), u0, u1, -1, 0.026, (n++)%3 ? C.panel : C.panel2, 2, 2);
      }
    }
  }

  // ================= FUSELAGE SKIN PANELS =================
  {
    let n = 0;
    const pnl = (x0, x1, y0, y1, side) => { patchFY(x0-0.04, x1+0.04, y0-0.04, y1+0.04, side, 0.014, C.seam, 3, 2); patchFY(x0, x1, y0, y1, side, 0.032, (n++)%3 ? C.panel : C.panel2, 3, 2); };
    const pnlT = (x0, x1, t0, t1) => { patchF(x0-0.04, x1+0.04, t0-0.6, t1+0.6, 0.014, C.seam, 3, 3); patchF(x0, x1, t0, t1, 0.032, (n++)%3 ? C.panel : C.panel2, 3, 3); };
    for(const side of [1,-1]){
      for(let x=15.4; x>-19.4; x-=1.05) pnl(x-0.93, x, 6.25, 6.9, side);                         // row above the team band
      for(let x=16.2; x>6.6; x-=0.96) pnl(x-0.85, x, 7.12, 7.5, side);                             // upper row ahead of the wing
      for(let x=-9.4; x>-15.6; x-=1.2) pnl(x-1.08, x, 7.05, 7.4, side);                           // upper row behind the wing
      for(let x=16.8; x>5.6; x-=1.25){ if(side < 0 && x > 14.3 && x < 17.2) continue; pnl(x-1.1, x, 3.8, 4.38, side); }  // lower row ahead of the sponsons
      for(let x=-10.2; x>-14.4; x-=1.3) pnl(x-1.15, x, 4.2, 4.9, side);                           // aft lower row
      for(let k=0;k<6;k++){ const x0 = -5.6 + k*1.55;                                              // second sponson row
        patchP(x0-0.04, x0+1.39, 116, 136, side, 0.014, C.seam, 3, 2);
        patchP(x0, x0+1.35, 117.5, 134.5, side, 0.032, k%2 ? C.panel2 : C.panel, 3, 2); }
    }
    for(let x=16.6; x>7.4; x-=1.2) pnlT(x-1.05, x, -8, 8);                                        // spine ahead of the hump
    for(let x=6.4; x>-9.0; x-=1.3) pnlT(x-1.15, x, -7, 7);                                        // wing-box hump
    for(let x=16.4; x>5.8; x-=1.3) pnlT(x-1.15, x, 170, 190);                                     // belly
    // production joints
    for(const x of [16.9, -10.0]){ patchF(x, x+0.06, -60, 60, 0.02, C.seam, 1, 12); }
  }
  // ================= NOSE GEAR BAY =================
  {
    patchF(16.95, 19.35, 171, 189, 0.012, C.well, 4, 3);
    for(const sd of [1,-1]){
      const sh = new THREE.Shape([[16.95,0.62],[19.35,0.62],[19.35,1.95],[16.95,1.55]].map(p => new THREE.Vector2(p[0],p[1])));
      const g = new THREE.ExtrudeGeometry(sh, {depth:0.05, bevelEnabled:false}); g.translate(0,0,-0.025);
      add(g, C.body, 0, 0, sd*0.74).name = 'nose gear door';
      for(const x of [17.3, 18.4, 19.1]) add(box(0.1, 0.12, 0.08, 0.01), C.steel, x, 1.58 + (x-16.95)*0.15, sd*0.69);   // door hinges
    }
    add(box(0.18, 0.12, 0.5, 0.02), C.steel, NX + 0.12, 1.15, 0);                    // light bar
    for(const sd of [1,-1]){ const l = add(cyl(0.07, 0.07, 0.08, 10), C.lamp, NX + 0.22, 1.15, sd*0.17); l.rotation.z = Math.PI/2; }
  }
  // main gear leg doors and brake lines
  for(const side of [1,-1]) for(const gx of [-4.3, -2.2, -0.1]){
    add(box(0.9, 0.5, 0.04, 0.01), C.body, gx + 0.05, 1.05, side*3.08);
    add(cyl(0.02, 0.02, 0.8, 6), C.dark, gx + 0.16, 1.0, side*3.36);
  }
  // ================= ENGINE DETAIL =================
  for(const E of ENG){
    const {G, R} = E, A = (geo, mat, a=0, y=0, z=0) => add(geo, mat, a, y, z, G);
    for(const sd of [1,-1]){
      for(let k=0;k<5;k++) A(box(0.05, 0.3, 0.02, 0.005), C.dark, -2.7 - k*0.15, 1.25, sd*0.215);   // pylon louvres
      A(box(2.2, 0.03, 0.03, 0.008), C.seam, -1.5, 0, sd*1.075);                                        // cowl hinge line
      A(box(0.9, 0.03, 0.03, 0.008), C.seam, -4.1, -0.08, sd*0.69);                                     // core cowl split
    }
    for(let k=0;k<6;k++){ const a = k/6*2*Math.PI + 0.3;                                               // core vents
      const v = A(box(0.3, 0.03, 0.1, 0.008), C.dark, -4.45, Math.cos(a)*0.66, Math.sin(a)*0.66); v.rotation.x = -a; }
    A(box(0.25, 0.06, 0.25, 0.015), C.dark, -3.0, -1.0, 0);                                             // drain mast
  }

  // ================= MORE SKIN DETAIL =================
  {
    let n = 0;
    const pnl = (x0, x1, y0, y1, side) => { patchFY(x0-0.04, x1+0.04, y0-0.04, y1+0.04, side, 0.014, C.seam, 3, 2); patchFY(x0, x1, y0, y1, side, 0.032, (n++)%3 ? C.panel : C.panel2, 3, 2); };
    for(const side of [1,-1]){
      for(let x=-10.1; x>-19.2; x-=1.05) pnl(x-0.93, x, 5.3, 5.85, side);                        // tail row level with the band
      for(let k=0;k<6;k++){ const x0 = -5.6 + k*1.55;                                              // upper sponson row
        patchP(x0-0.04, x0+1.39, 38, 54, side, 0.014, C.seam, 3, 2);
        patchP(x0, x0+1.35, 39.5, 52.5, side, 0.032, k%2 ? C.panel : C.panel2, 3, 2); }
      // countermeasure dispensers on the tail sides
      { const th = thAtY(-15.6, 4.9)*side/D2R, P = FP(-15.6, th), N = FN(-15.6, th);
        const b = mount(box(0.7, 0.08, 0.4, 0.015), C.dark, P, N), q = b.quaternion;
        for(let a=0;a<6;a++) for(let c=0;c<2;c++){ const o = new THREE.Vector3(-0.26 + a*0.104, 0.05, -0.1 + c*0.2).applyQuaternion(q);
          const m = add(cyl(0.04, 0.04, 0.05, 8), C.steel, P[0]+o.x, P[1]+o.y, P[2]+o.z); m.quaternion.copy(q); } }
    }
    for(const x of [3.2, 0.6, -2.0, -4.0]) antenna(x, 180, 0.35, 0.3);                             // belly antennas between the sponsons
    for(const x of [15.4, 10.4]) for(const sd of [1,-1]) antenna(x, sd*24, 0.3, 0.3);
    for(const sd of [1,-1]){
      const Z = (a,b) => sd > 0 ? [a,b] : [-b,-a];
      // outer lower wing row, between flap-track fairings and engines
      for(let z0=3.7; z0<24.2; z0+=1.04){ const z1 = Math.min(24.3, z0+0.94), zm = (z0+z1)/2;
        if([4.9, 10.5, 16.0, 19.9, 7.6, 13.6].some(c => Math.abs(zm - c) < 0.75)) continue;
        WING.patch(...Z(z0-0.04, z1+0.04), 0.604, 0.706, -1, 0.012, C.seam, 2, 2);
        WING.patch(...Z(z0, z1), 0.61, 0.70, -1, 0.026, (n++)%3 ? C.panel : C.panel2, 2, 2); }
      // flap hinge brackets
      for(const z0 of [3.7, 6.6, 9.0, 12.0, 15.0, 18.0, 21.7]){ const z = sd*z0, P = WING.pt(z, 0.74, -1);
        add(box(0.55, 0.14, 0.08, 0.02), C.steel, P[0]-0.1, P[1]-0.04, z); }
      // fuel filler caps
      for(const z0 of [9.2, 17.5]){ const z = sd*z0, P = WING.pt(z, 0.3, 1), N = WING.nrm(z, 0.3, 1); mount(disc(0.1, 0.05, 12), C.steel, P, N); }
      // leading-edge erosion strips on fin and tailplane
      TAIL.patch(...Z(0.6, 8.5), 0.0, 0.05, 1, 0.012, C.metal, 6, 2);
      TAIL.patch(...Z(0.6, 8.5), 0.0, 0.03, -1, 0.012, C.metal, 6, 2);
      FIN.patch(7.6, 14.2, 0.0, 0.04, sd, 0.012, C.metal, 6, 2);
      // extra fin panels
      for(const [u0,u1] of [[0.14,0.34],[0.4,0.62]]){ FIN.patch(11.15, 11.55, u0-0.008, u1+0.008, sd, 0.012, C.seam, 2, 1); FIN.patch(11.2, 11.5, u0, u1, sd, 0.03, C.panel2, 2, 1); }
    }
    // engine latches and probes
    for(const E of ENG){ const A = (geo, mat, a=0, y=0, z=0) => add(geo, mat, a, y, z, E.G);
      for(const a of [-0.9, -1.5, -2.1, -2.7]) A(box(0.14, 0.04, 0.1, 0.01), C.seam, a, -0.3, 1.04*(E.G.position.z > 0 ? 1 : -1));
      A(cyl(0.02, 0.02, 0.25, 6), C.metal, -0.3, -0.98, 0.3).rotation.x = 0.3; }
  }

  // belly panels between the sponsons, ramp stiffeners, aft static ports, wing inspection lights
  for(let x=4.0; x>-6.4; x-=1.3){ if(Math.abs(x-0.6) < 0.7 || Math.abs(x+2.0) < 0.7) continue;
    patchF(x-1.19, x+0.04, 172.4, 187.6, 0.014, C.seam, 3, 2); patchF(x-1.15, x, 173, 187, 0.032, C.panel2, 3, 2); }
  for(const th of [160, 170, 190, 200]) patchF(-15.5, -9.0, th, th+1.2, 0.05, C.seam, 6, 1);
  for(const sd of [1,-1]){
    for(const x of [-12.0, -12.4]) mount(disc(0.06, 0.02, 12), C.seam, FP(x, sd*60), FN(x, sd*60));
    const th = thAtY(7.0, 6.95)*sd/D2R, P = FP(7.0, th), N = FN(7.0, th);
    mount(disc(0.14, 0.06), C.steel, P, N); mount(disc(0.1, 0.06), C.lamp, vadd(P, N, 0.03), N);
  }

  // air-conditioning ram intakes on the sponson shoulders
  for(const side of [1,-1]) for(const x of [2.2, 1.2]){
    const P = podPt(x, 30*D2R, side), N = podN(x, 30*D2R, side);
    mount(box(0.6, 0.05, 0.22, 0.02), C.well, P, N);
    mount(box(0.64, 0.06, 0.04, 0.01), C.seam, vadd(P, N, 0.01), N);
  }

  // ================= TAIL DETAIL =================
  for(const sd of [1,-1]){
    for(const [a,b] of [[7.7,11.05],[11.15,14.2]]){
      FIN.patch(a, b, 0.72, 0.995, sd, 0.02, C.ctrl, 3, 3);
      FIN.patch(a, b, 0.708, 0.72, sd, 0.026, C.seam, 3, 1);
    }
    for(const [y0,y1] of [[8.0,9.7],[11.7,13.6]]) for(const [u0,u1] of [[0.14,0.34],[0.4,0.62]]){
      FIN.patch(y0-0.04, y1+0.04, u0-0.008, u1+0.008, sd, 0.012, C.seam, 2, 2);
      FIN.patch(y0, y1, u0, u1, sd, 0.03, C.panel, 2, 2);
    }
    const Z = (a,b) => sd > 0 ? [a,b] : [-b,-a];
    for(const [a,b] of [[0.7,4.3],[4.4,8.3]]){
      for(const side of [1,-1]) TAIL.patch(...Z(a,b), 0.7, 0.995, side, 0.016, C.ctrl, 3, 3);
      TAIL.patch(...Z(a,b), 0.688, 0.7, 1, 0.022, C.seam, 3, 1);
    }
    TAIL.patch(...Z(7.4, 8.4), 0.1, 0.65, 1, 0.03, C.team, 2, 3).name = 'tailplane tip band';
    for(const [a,b] of [[0.8,2.3],[2.45,3.95],[4.1,5.6],[5.75,7.2]]) for(const side of [1,-1]) for(const [u0,u1] of [[0.15,0.36],[0.42,0.62]]){
      if(side > 0 && a > 7) continue;
      TAIL.patch(...Z(a-0.04,b+0.04), u0-0.008, u1+0.008, side, 0.012, C.seam, 2, 2);
      TAIL.patch(...Z(a,b), u0, u1, side, 0.028, C.panel, 2, 2); }
    for(const z0 of [5.5, 7.0, 8.4]){ const z = sd*z0, P = TAIL.pt(z, 0.99, 1);
      add(box(0.1, 0.035, 0.04, 0.01), C.dark, P[0], P[1]-0.01, z);
      const r = add(cyl(0.007, 0.01, 0.28, 6), C.dark, P[0]-0.17, P[1]-0.01, z); r.rotation.z = Math.PI/2; }
  }
  for(const y0 of [9.0, 11.0, 13.0]){ const P = FIN.pt(y0, 0.995, 1);
    add(box(0.1, 0.04, 0.035, 0.01), C.dark, P[0], y0, 0);
    const r = add(cyl(0.007, 0.01, 0.28, 6), C.dark, P[0]-0.17, y0, 0); r.rotation.z = Math.PI/2; }
}});
