registerVehicle({ id:'ah1z', name:'Bell AH-1Z Viper', nation:'United States', role:'Marine attack helicopter', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats} = K;
  const PI = Math.PI;
  const V3 = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  const SM = {flatShading:false};

  // ---------------- materials (USMC low-vis grey) ----------------
  const grey   = paint(0x5c6468, SM);
  const greyF  = paint(0x5c6468);
  const greyD  = paint(0x4a5155, SM);
  const greyDF = paint(0x4a5155);
  const greyL  = paint(0x6b7377, SM);
  const panelM = paint(0x566064, SM);
  const seamM  = M(0x3b4145, SM);
  const fastM  = M(0x454b4f);
  const dark = mats.dark, steel = mats.steel, rubber = mats.rubber, team = mats.team;
  const black = M(0x111214);
  const glass = M(0x203d4c, {roughness:0.2, metalness:0.15});
  const lens  = M(0x2e5a66, {roughness:0.15, metalness:0.2, flatShading:false});
  const redL = M(0xc0281e, {roughness:0.4}), greenL = M(0x2c9a44, {roughness:0.4}), whiteL = M(0xe9e6dc, {roughness:0.4});
  const olive = paint(0x4f5a3a, SM), oliveD = paint(0x3d4630, SM), brown = M(0x6b4a2a);
  const yellowB = M(0xc9a227);
  const missileW = paint(0xb9bdbb, SM);
  const bladeM = paint(0x3e4447, SM), bladeE = M(0x7b8184, {roughness:0.45, metalness:0.3});
  const podM = paint(0x5f6650, SM);

  // ---------------- generic helpers ----------------
  const rod = (a, b, r, mat, seg=8, parent) => {
    const d = V3().subVectors(b, a), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize());
    return m;
  };
  const uvFill = g => { const p = g.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i) + p.getZ(i)*0.7; uv[i*2+1] = p.getY(i) + p.getZ(i)*0.7; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };

  // closed solid between two grids A (outer/top) and B (inner/bottom) of equal size
  function gridSolid(A, B, mat, parent){
    const ni = A.length, nj = A[0].length, pos = [], idx = [];
    const P = k => V3(pos[3*k], pos[3*k+1], pos[3*k+2]);
    const push = p => { pos.push(p.x, p.y, p.z); return pos.length/3 - 1; };
    function quads(I, n1, n2, hint){
      let flip = false, found = false;
      const tries = [[Math.floor((n1-1)/2), Math.floor((n2-1)/2)]];
      for(let i=0;i<n1-1;i++) for(let j=0;j<n2-1;j++) tries.push([i,j]);
      for(const [ia,ja] of tries){
        const a=P(I(ia,ja)), b=P(I(ia+1,ja)), c=P(I(ia+1,ja+1)), d=P(I(ia,ja+1));
        const n = V3().crossVectors(V3().subVectors(c,a), V3().subVectors(d,b));
        if(n.lengthSq() > 1e-10){ flip = n.dot(hint) < 0; found = true; break; }
      }
      for(let i=0;i<n1-1;i++) for(let j=0;j<n2-1;j++){
        const a=I(i,j), b=I(i+1,j), c=I(i+1,j+1), d=I(i,j+1);
        if(!flip) idx.push(a,b,c, a,c,d); else idx.push(a,c,b, a,d,c);
      }
    }
    const im = Math.floor(ni/2), jm = Math.floor(nj/2);
    const up = V3().subVectors(A[im][jm], B[im][jm]); if(up.lengthSq() < 1e-12) up.set(0,1,0);
    const gA = A.map(r => r.map(push)), gB = B.map(r => r.map(push));
    quads((i,j) => gA[i][j], ni, nj, up);
    quads((i,j) => gB[i][j], ni, nj, up.clone().negate());
    // four sides (separate vertices so edges stay crisp)
    const side = (getA, getB, n, hint) => { const a = [], b = []; for(let k=0;k<n;k++){ a.push(push(getA(k))); b.push(push(getB(k))); }
      quads((i,j) => (i===0 ? a : b)[j], 2, n, hint); };
    side(j => A[0][j], j => B[0][j], nj, V3().subVectors(A[0][jm], A[Math.min(1,ni-1)][jm]));
    side(j => A[ni-1][j], j => B[ni-1][j], nj, V3().subVectors(A[ni-1][jm], A[Math.max(0,ni-2)][jm]));
    side(i => A[i][0], i => B[i][0], ni, V3().subVectors(A[im][0], A[im][Math.min(1,nj-1)]));
    side(i => A[i][nj-1], i => B[i][nj-1], ni, V3().subVectors(A[im][nj-1], A[im][Math.max(0,nj-2)]));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals(); uvFill(g);
    return add(g, mat, 0, 0, 0, parent);
  }

  // smooth loft of superellipse sections along X
  const cat = (p0,p1,p2,p3,t) => { const t2=t*t, t3=t2*t; return 0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3); };
  function makeLoft(S){
    S = S.map(s => Object.assign({n:2.6, ts:1, bs:1}, s)).sort((a,b) => a.x-b.x);
    const keys = ['yb','yt','w','n','ts','bs'];
    function sec(x){
      x = Math.max(S[0].x, Math.min(S[S.length-1].x, x));
      let i = 0; while(i < S.length-2 && x > S[i+1].x) i++;
      const a = S[i], b = S[i+1], u = (x-a.x)/(b.x-a.x);
      const p0 = S[Math.max(0,i-1)], p3 = S[Math.min(S.length-1,i+2)], o = {x};
      keys.forEach(k => { const v = cat(p0[k],a[k],b[k],p3[k],u); o[k] = Math.max(Math.min(a[k],b[k]), Math.min(Math.max(a[k],b[k]), v)); });
      return o;
    }
    function raw(s, t){
      const c = Math.cos(t), si = Math.sin(t), e = 2/s.n;
      const zf = Math.sign(c)*Math.pow(Math.abs(c), e), yf = Math.sign(si)*Math.pow(Math.abs(si), e);
      const sc = si > 0 ? 1 + (s.ts-1)*si : 1 + (s.bs-1)*(-si);
      return V3(s.x, (s.yt+s.yb)/2 + (s.yt-s.yb)/2*yf, s.w*sc*zf);
    }
    function frame(x, t){
      const e = 0.004, p = raw(sec(x), t);
      const dx = raw(sec(x+e), t).sub(raw(sec(x-e), t));
      const dtv = raw(sec(x), t+e).sub(raw(sec(x), t-e));
      const dtl = dtv.length()/(2*e);
      dx.normalize(); dtv.normalize();
      const n = V3().crossVectors(dx, dtv).normalize();
      const tx = dx.clone().addScaledVector(n, -n.dot(dx)).normalize();
      const ty = V3().crossVectors(n, tx);
      return {p, n, tx, ty, dtl};
    }
    function mesh(mat, N=56, step=0.06, parent){
      const x0 = S[0].x, x1 = S[S.length-1].x, nx = Math.max(2, Math.ceil((x1-x0)/step));
      const pos = [], idx = [];
      for(let i=0;i<=nx;i++){ const s = sec(x0 + (x1-x0)*i/nx); for(let j=0;j<N;j++){ const p = raw(s, 2*PI*j/N); pos.push(p.x,p.y,p.z); } }
      for(let i=0;i<nx;i++) for(let j=0;j<N;j++){
        const a=i*N+j, b=(i+1)*N+j, c=(i+1)*N+(j+1)%N, d=i*N+(j+1)%N; idx.push(a,b,c, a,c,d); }
      // end caps
      [[0,-1],[nx,1]].forEach(([i,sg]) => {
        const s = sec(x0 + (x1-x0)*i/nx), base = pos.length/3;
        pos.push(s.x, (s.yt+s.yb)/2, 0);
        for(let j=0;j<N;j++){ const p = raw(s, 2*PI*j/N); pos.push(p.x,p.y,p.z); }
        for(let j=0;j<N;j++){ const a = base+1+j, b = base+1+(j+1)%N; if(sg<0) idx.push(base,a,b); else idx.push(base,b,a); }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals(); uvFill(g);
      return add(g, mat, 0, 0, 0, parent);
    }
    const L = {sec, raw, frame, mesh, S};
    // put a part flush on the surface: local X along the body, local Z = surface normal
    L.on = (geo, mat, x, t, off=0, rot=0, parent) => {
      const f = frame(x, t), m = add(geo, mat, 0, 0, 0, parent);
      m.position.copy(f.p).addScaledVector(f.n, off);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.tx, f.ty, f.n));
      if(rot) m.rotateZ(rot);
      return m;
    };
    L.patch = (x0, x1, t0, t1, o0, o1, mat, nx=6, nt=6, parent) => {
      const A = [], B = [];
      for(let i=0;i<=nx;i++){ const x = x0 + (x1-x0)*i/nx, ra = [], rb = [];
        for(let j=0;j<=nt;j++){ const f = frame(x, t0 + (t1-t0)*j/nt); ra.push(f.p.clone().addScaledVector(f.n, o1)); rb.push(f.p.clone().addScaledVector(f.n, o0)); }
        A.push(ra); B.push(rb); }
      return gridSolid(A, B, mat, parent);
    };
    L.dt = (x, t, metres) => metres / Math.max(0.05, frame(x, t).dtl);
    return L;
  }

  const fastGeo = new THREE.BoxGeometry(0.026, 0.026, 0.014);
  // raised access panel with fasteners round its edge
  function panel(L, xc, tc, wx, wy, mat=panelM, spacing=0.11, fast=true){
    const ht = L.dt(xc, tc, wy)/2;
    L.patch(xc-wx/2, xc+wx/2, tc-ht, tc+ht, -0.01, 0.007, mat, 4, 4);
    if(!fast) return;
    const nX = Math.max(2, Math.round(wx/spacing)), nY = Math.max(1, Math.round(wy/spacing));
    const ix = 0.035, it = L.dt(xc, tc, 0.035);
    for(let k=0;k<=nX;k++){ const x = xc - wx/2 + ix + (wx-2*ix)*k/nX;
      L.on(fastGeo, fastM, x, tc-ht+it, 0.01); L.on(fastGeo, fastM, x, tc+ht-it, 0.01); }
    for(let k=1;k<nY;k++){ const t = tc-ht+it + (2*ht-2*it)*k/nY;
      L.on(fastGeo, fastM, xc-wx/2+ix, t, 0.01); L.on(fastGeo, fastM, xc+wx/2-ix, t, 0.01); }
  }
  // thin seam line around the hull at station x, between t0 and t1
  const seam = (L, x, t0, t1, w=0.018) => L.patch(x-w/2, x+w/2, t0, t1, -0.005, 0.004, seamM, 1, 16);
  const rivetRow = (L, x0, x1, t, step=0.1) => { const n = Math.max(1, Math.round(Math.abs(x1-x0)/step)); for(let k=0;k<=n;k++) L.on(fastGeo, fastM, x0+(x1-x0)*k/n, t, 0.006); };
  const rivetArc = (L, x, t0, t1, n) => { for(let k=0;k<=n;k++) L.on(fastGeo, fastM, x, t0+(t1-t0)*k/n, 0.006); };

  // =====================================================================
  // FUSELAGE (very slim tandem-cockpit body + tail boom)
  // =====================================================================
  const F = makeLoft([
    {x: 4.14, yb:1.10, yt:1.40, w:0.14, n:2.4, ts:0.9, bs:0.9},
    {x: 4.00, yb:0.99, yt:1.54, w:0.29, n:2.6, ts:0.85, bs:0.85},
    {x: 3.75, yb:0.87, yt:1.71, w:0.39, n:2.9, ts:0.85, bs:0.8},
    {x: 3.30, yb:0.79, yt:1.79, w:0.45, n:3.0, ts:0.88, bs:0.8},
    {x: 2.60, yb:0.75, yt:1.85, w:0.47, n:3.1, ts:0.9, bs:0.8},
    {x: 2.25, yb:0.74, yt:1.96, w:0.48, n:3.1, ts:0.9, bs:0.8},
    {x: 1.85, yb:0.74, yt:2.07, w:0.49, n:3.1, ts:0.9, bs:0.8},
    {x: 1.00, yb:0.75, yt:2.17, w:0.51, n:3.1, ts:0.9, bs:0.8},
    {x: 0.00, yb:0.77, yt:2.19, w:0.53, n:3.1, ts:0.9, bs:0.8},
    {x:-1.00, yb:0.81, yt:2.19, w:0.53, n:3.0, ts:0.9, bs:0.8},
    {x:-2.00, yb:0.93, yt:2.17, w:0.49, n:2.9, ts:0.88, bs:0.8},
    {x:-2.90, yb:1.18, yt:2.15, w:0.41, n:2.7, ts:0.86, bs:0.8},
    {x:-3.80, yb:1.47, yt:2.14, w:0.31, n:2.5, ts:0.85, bs:0.82},
    {x:-5.50, yb:1.69, yt:2.17, w:0.245, n:2.4, ts:0.85, bs:0.85},
    {x:-7.30, yb:1.83, yt:2.22, w:0.20, n:2.4, ts:0.85, bs:0.85},
    {x:-8.50, yb:1.90, yt:2.26, w:0.17, n:2.4, ts:0.85, bs:0.85},
    {x:-8.98, yb:1.95, yt:2.24, w:0.12, n:2.4, ts:0.85, bs:0.85},
  ]);
  F.mesh(grey, 64, 0.05);

  // transmission / engine fairing ("doghouse") on top of the fuselage
  const P = makeLoft([
    {x: 1.15, yb:1.93, yt:2.24, w:0.34, n:3.0, ts:0.75},
    {x: 0.75, yb:1.88, yt:2.84, w:0.54, n:3.0, ts:0.72},
    {x: 0.20, yb:1.84, yt:3.11, w:0.63, n:3.2, ts:0.7},
    {x:-0.80, yb:1.84, yt:3.14, w:0.69, n:3.2, ts:0.7},
    {x:-1.90, yb:1.84, yt:3.04, w:0.69, n:3.2, ts:0.7},
    {x:-2.70, yb:1.87, yt:2.82, w:0.59, n:3.0, ts:0.7},
    {x:-3.35, yb:1.94, yt:2.46, w:0.40, n:2.8, ts:0.72},
    {x:-3.75, yb:2.00, yt:2.24, w:0.22, n:2.6, ts:0.75},
  ]);
  P.mesh(grey, 56, 0.05);

  // ---------------- canopy: faceted stepped tandem canopy ----------------
  const canSec = [
    {x:3.80, ys:1.69, yt:1.74, w:0.34, wt:0.10},
    {x:3.22, ys:1.77, yt:2.33, w:0.44, wt:0.19},
    {x:2.45, ys:1.84, yt:2.40, w:0.465, wt:0.205},
    {x:2.12, ys:1.94, yt:2.66, w:0.475, wt:0.215},
    {x:1.40, ys:2.08, yt:2.72, w:0.49, wt:0.22},
    {x:0.86, ys:2.14, yt:2.58, w:0.47, wt:0.20},
  ];
  const ring = s => { const m = s.ys + (s.yt-s.ys)*0.55;
    return [V3(s.x, s.ys-0.06, s.w), V3(s.x, m, s.w*0.95), V3(s.x, s.yt, s.wt), V3(s.x, s.yt, -s.wt), V3(s.x, m, -s.w*0.95), V3(s.x, s.ys-0.06, -s.w)]; };
  {
    const R = canSec.map(ring), pos = [];
    const tri = (a,b,c) => pos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z);
    for(let i=0;i<R.length-1;i++) for(let j=0;j<5;j++){
      const a = R[i][j], b = R[i][j+1], c = R[i+1][j+1], d = R[i+1][j];
      // outward: rings go from +z over the top to -z, i goes toward -x
      tri(a, b, c); tri(a, c, d);
    }
    // closing caps (front windscreen base and rear)
    [[0,1],[R.length-1,-1]].forEach(([i,sg]) => { const r = R[i]; for(let j=1;j<5;j++){ if(sg>0) tri(r[0], r[j+1], r[j]); else tri(r[0], r[j], r[j+1]); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); uvFill(g);
    add(g, glass);
    // frames: hoops at each station and longitudinal rails
    const Rf = canSec.map(s => ring(Object.assign({}, s, {w:s.w+0.012, wt:s.wt+0.01, yt:s.yt+0.012})));
    Rf.forEach((r, i) => { for(let j=0;j<5;j++) rod(r[j], r[j+1], i===0||i===2||i===3 ? 0.03 : 0.022, greyD, 6); });
    for(let i=0;i<Rf.length-1;i++) for(const j of [0,1,2,3,4,5]) rod(Rf[i][j], Rf[i+1][j], j===0||j===5 ? 0.03 : 0.02, greyD, 6);
    // centre windscreen post, blast shield between cockpits, canopy hinge/handles
    rod(V3(3.80,1.75,0), V3(3.22,2.345,0), 0.022, greyD, 6);
    add(box(0.05, 0.45, 0.84, 0.01), greyD, 2.43, 2.12, 0);
    for(const z of [-1,1]){
      for(const x of [3.0, 2.7, 1.9, 1.6, 1.25]) add(box(0.08,0.03,0.03,0.008), dark, x, (x>2.3?1.82:2.07), z*(x>2.3?0.47:0.495));
      add(box(0.12, 0.04, 0.03, 0.01), steel, 2.9, 1.95, z*0.47);
      add(box(0.12, 0.04, 0.03, 0.01), steel, 1.55, 2.24, z*0.5);
    }
    // wipers on windscreen
    rod(V3(3.74,1.77,0.12), V3(3.45,2.05,0.08), 0.008, black, 4); rod(V3(3.74,1.77,-0.12), V3(3.45,2.05,-0.16), 0.008, black, 4);
    // wire-strike cutter above the front canopy (connects to centre frame)
    const ws = add(box(0.38, 0.12, 0.03, 0.01), steel, 3.0, 2.41, 0); ws.rotation.z = 0.25;
    add(box(0.16, 0.08, 0.05, 0.01), greyD, 3.1, 2.37, 0);
    // seats / helmets just readable through glass top
  }

  // ---------------- nose: TSS sensor turret ----------------
  {
    rod(V3(4.0,1.25,0), V3(4.22,1.25,0), 0.2, greyD, 16);           // neck
    add(cyl(0.23,0.23,0.04,16), seamM, 4.1, 1.25, 0).rotation.z = PI/2;
    const ball = add(new THREE.SphereGeometry(0.31, 20, 14), greyL, 4.38, 1.24, 0);
    for(const z of [-1,1]){ const ch = add(cyl(0.27,0.27,0.05,20), greyD, 4.38, 1.24, z*0.285); ch.rotation.x = PI/2;
      const b = add(cyl(0.05,0.05,0.03,8), steel, 4.38, 1.24, z*0.315); b.rotation.x = PI/2; }
    // flat sensor face with windows
    add(box(0.06, 0.42, 0.44, 0.02), greyD, 4.63, 1.24, 0);
    add(box(0.03, 0.22, 0.22, 0.01), lens, 4.665, 1.27, -0.07);
    add(box(0.03, 0.11, 0.11, 0.01), lens, 4.665, 1.30, 0.13);
    add(box(0.03, 0.09, 0.09, 0.01), lens, 4.665, 1.15, 0.13);
    add(box(0.03, 0.07, 0.16, 0.01), lens, 4.665, 1.10, -0.08);
    for(const y of [1.03,1.45]) add(box(0.04,0.03,0.4,0.008), seamM, 4.64, y, 0);
  }

  // ---------------- chin gun turret: M197 20 mm three-barrel ----------------
  {
    const gx = 3.15, yb = F.sec(gx).yb;
    add(cyl(0.3, 0.32, 0.08, 18), greyD, gx, yb+0.01, 0);
    add(cyl(0.27, 0.29, 0.18, 18), greyD, gx, yb-0.1, 0);
    add(cyl(0.2, 0.27, 0.05, 18), seamM, gx, yb-0.21, 0);
    const gy = yb - 0.24;
    add(box(0.55, 0.2, 0.22, 0.04), greyD, gx+0.2, gy, 0);              // cradle
    for(const z of [-1,1]) add(box(0.3,0.14,0.04,0.01), steel, gx+0.15, gy, z*0.12);
    add(box(0.3, 0.16, 0.16, 0.03), steel, gx+0.6, gy, 0);              // drive housing
    for(let k=0;k<3;k++){ const a = k*2*PI/3 + PI/2, y = gy + Math.sin(a)*0.05, z = Math.cos(a)*0.05;
      rod(V3(gx+0.7,y,z), V3(gx+1.55,y,z), 0.022, dark, 8);
      rod(V3(gx+1.52,y,z), V3(gx+1.6,y,z), 0.028, steel, 8); }
    for(const x of [gx+0.78, gx+1.2, gx+1.48]){ const c = add(cyl(0.085,0.085,0.035,12), steel, x, gy, 0); c.rotation.z = PI/2; }
    // ammunition chute curving up into the fuselage
    for(let k=0;k<5;k++){ const ch = add(box(0.12, 0.06, 0.14, 0.02), black, gx-0.12-k*0.1, gy+0.03+k*0.045, 0); ch.rotation.z = -0.45; }
  }

  // ---------------- nose and cockpit sides ----------------
  for(const sd of [-1,1]){
    // pitot / air-data probes
    const pt = sd>0 ? 0.42 : PI-0.42;
    const pb = F.on(box(0.1,0.05,0.06,0.01), greyD, 3.85, pt, 0.02);
    const pp = F.frame(3.85, pt).p;
    rod(V3(pp.x+0.03, pp.y+0.02, pp.z+sd*0.04), V3(pp.x+0.45, pp.y+0.02, pp.z+sd*0.04), 0.011, steel, 6);
    // radar warning sensors (front quarter) and missile warners
    const rw = F.on(box(0.12,0.1,0.06,0.02), greyD, 3.98, sd>0 ? 0.0 : PI, 0.02);
    F.on(new THREE.SphereGeometry(0.045, 10, 6), lens, 3.98, sd>0 ? 0.0 : PI, 0.06);
    F.on(cyl(0.06,0.06,0.05,10), greyD, 3.6, sd>0?-0.65:PI+0.65, 0.01).rotateX(PI/2);
    F.on(new THREE.SphereGeometry(0.05, 10, 6), lens, 3.6, sd>0?-0.65:PI+0.65, 0.04);
    // avionics bay doors on the nose
    panel(F, 3.55, sd>0?0.15:PI-0.15, 0.55, 0.38);
    panel(F, 2.9, sd>0?-0.2:PI+0.2, 0.6, 0.42);
    // ammunition bay door and kick steps / handholds
    panel(F, 2.05, sd>0?-0.25:PI+0.25, 0.7, 0.5);
    panel(F, 1.25, sd>0?-0.3:PI+0.3, 0.6, 0.45);
    panel(F, 0.35, sd>0?-0.35:PI+0.35, 0.7, 0.45);
    panel(F, 1.3, sd>0?0.42:PI-0.42, 0.7, 0.3);
    for(const [x,t] of [[2.65,0.25],[1.7,0.3],[1.75,-0.55]]) { F.patch(x-0.07,x+0.07, (sd>0?t:PI-t)-0.06,(sd>0?t:PI-t)+0.06, -0.01, 0.004, black, 1, 1); }
    F.on(box(0.18,0.03,0.04,0.008), steel, 2.25, sd>0?0.55:PI-0.55, 0.025);
    // formation light strips
    F.patch(3.0, 3.35, (sd>0?0.62:PI-0.62)-0.03, (sd>0?0.62:PI-0.62)+0.03, -0.005, 0.008, greenL, 2, 1);
    // nav light on cockpit flank
    F.on(new THREE.SphereGeometry(0.035, 8, 6), sd>0?greenL:redL, 0.95, sd>0?0.62:PI-0.62, 0.01);
  }
  // seams around the fuselage
  for(const x of [3.95, 3.4, 2.38, 0.92, -0.45, -1.6, -2.55, -3.6, -4.6, -5.6, -6.6, -7.6, -8.4]){ const tt = x > 0.8 ? 0.3*PI : 0.47*PI; seam(F, x, -PI*0.48, tt, 0.016); seam(F, x, PI-tt, PI*1.48, 0.016); }
  // longitudinal seam lines and rivets along the sides
  for(const t of [-0.55, 0.55, PI-0.55, PI+0.55]){
    F.patch(-3.6, 3.7, t-0.012, t+0.012, -0.005, 0.004, seamM, 30, 1);
    rivetRow(F, -3.5, 3.6, t+0.04, 0.1);
  }
  for(const t of [-0.3, 0.85, PI+0.3, PI-0.85]) rivetRow(F, -8.3, -3.7, t, 0.12);
  // belly: fuel drains, antennas, searchlight
  {
    F.on(box(0.4,0.3,0.03,0.01), panelM, 0.4, -PI/2, 0.005);
    F.on(box(0.4,0.3,0.03,0.01), panelM, -0.4, -PI/2, 0.005);
    const sl = F.on(cyl(0.11,0.11,0.08,14), greyD, 2.1, -PI/2, 0.02); sl.rotateX(PI/2);
    F.on(cyl(0.085,0.085,0.02,14), whiteL, 2.1, -PI/2, 0.065).rotateX(PI/2);
    const ll = F.on(cyl(0.1,0.1,0.07,14), greyD, -1.3, -PI/2, 0.02); ll.rotateX(PI/2);
    F.on(cyl(0.08,0.08,0.02,14), whiteL, -1.3, -PI/2, 0.06).rotateX(PI/2);
    // blade antennas under the belly
    for(const x of [1.6, -1.8, -2.4]){ F.on(box(0.16,0.06,0.02,0.01), greyD, x, -PI/2, 0.005);
      const b = F.on(box(0.14,0.03,0.22,0.01), greyD, x, -PI/2, 0.11); }
    // lower wire-strike cutter
    const lw = F.on(box(0.35,0.03,0.16,0.01), steel, 2.6, -PI/2, 0.07); lw.rotateY(-0.4);
    // beacon
    F.on(cyl(0.05,0.06,0.05,10), greyD, -0.95, -PI/2, 0.02).rotateX(PI/2);
    F.on(new THREE.SphereGeometry(0.045, 10, 6), redL, -0.95, -PI/2, 0.055);
  }

  // =====================================================================
  // ENGINE FAIRING DETAILS: inlets, exhausts, louvres
  // =====================================================================
  for(const sd of [-1,1]){
    const tS = sd>0 ? 0.0 : PI;
    // engine inlet with particle separator screen
    const iy = 2.6, iz = sd*0.63, ix = 0.55;
    const h = add(cyl(0.2, 0.22, 0.62, 18), greyD, ix, iy, iz); h.rotation.z = PI/2; h.scale.set(1.25, 1, 1);
    const lip = add(new THREE.TorusGeometry(0.2, 0.03, 6, 20), greyL, ix+0.31, iy, iz); lip.rotation.y = PI/2; lip.scale.set(1, 1.25, 1);
    const face = add(cyl(0.19,0.19,0.03,18), black, ix+0.3, iy, iz); face.rotation.z = PI/2; face.scale.set(1.25,1,1);
    for(let k=-2;k<=2;k++) add(box(0.02, 0.012, 0.36, 0), steel, ix+0.32, iy + k*0.08, iz);
    for(let k=-1;k<=1;k++) add(box(0.02, 0.46, 0.012, 0), steel, ix+0.32, iy, iz + k*0.11);
    add(cyl(0.06,0.06,0.04,10), steel, ix+0.33, iy, iz).rotation.z = PI/2;
    // engine cowl panels with louvres
    panel(P, -0.35, tS + sd*0.38, 0.9, 0.45, panelM, 0.12);
    panel(P, -2.5, tS + sd*0.3, 0.55, 0.4, panelM, 0.11);
    panel(P, -1.2, tS - sd*0.5, 2.3, 0.26, panelM, 0.14);
    for(let k=0;k<7;k++){ P.on(box(0.035, 0.22, 0.03, 0.006), greyD, 0.0 - k*0.1, tS + sd*0.38, 0.016); }
    for(let k=0;k<9;k++){ P.on(box(0.035, 0.2, 0.03, 0.006), greyD, -1.1 - k*0.1, tS + sd*0.42, 0.01); }
    // hinges and latches along the cowl edge
    for(let k=0;k<8;k++) P.on(box(0.1, 0.03, 0.03, 0.006), steel, 0.4 - k*0.4, tS + sd*0.62, 0.008);
    // IR-suppressed exhaust: duct turned up and outboard
    const ex = V3(-2.78, 2.66, sd*0.52), dir = V3(-0.55, 0.62, sd*0.56).normalize();
    const e1 = add(cyl(0.21, 0.23, 0.6, 18), greyD, ex.x, ex.y, ex.z); e1.quaternion.setFromUnitVectors(V3(0,1,0), dir);
    const tip = ex.clone().addScaledVector(dir, 0.3);
    const e2 = add(cyl(0.23, 0.21, 0.08, 18), dark, tip.x, tip.y, tip.z); e2.quaternion.setFromUnitVectors(V3(0,1,0), dir);
    const e3 = add(cyl(0.17, 0.17, 0.03, 18), black, tip.x+dir.x*0.035, tip.y+dir.y*0.035, tip.z+dir.z*0.035); e3.quaternion.setFromUnitVectors(V3(0,1,0), dir);
    for(let k=-1;k<=1;k++){ const vn = add(box(0.02, 0.05, 0.3, 0), steel, 0,0,0); vn.position.copy(tip).addScaledVector(dir, 0.04).add(V3(0, k*0.08, 0));
      vn.quaternion.setFromUnitVectors(V3(0,1,0), dir); }
    const base = ex.clone().addScaledVector(dir, -0.2);
    const e4 = add(cyl(0.25, 0.25, 0.06, 18), seamM, base.x, base.y, base.z); e4.quaternion.setFromUnitVectors(V3(0,1,0), dir);
    // team-colour band on each side of the engine housing
    P.patch(-1.0, -2.25, tS - 0.12, tS + 0.12, -0.005, 0.012, team, 8, 3);
  }
  // fairing top: oil cooler grille, anti-collision light, antennas
  {
    P.patch(-1.0, -2.2, PI/2-0.25, PI/2+0.25, -0.005, 0.01, greyD, 6, 4);
    for(let k=0;k<11;k++) P.on(box(0.035, 0.42, 0.025, 0.005), black, -1.05 - k*0.105, PI/2, 0.015);
    rivetRow(P, 0.6, -3.2, PI/2+0.45, 0.12); rivetRow(P, 0.6, -3.2, PI/2-0.45, 0.12);
    P.on(cyl(0.05,0.06,0.05,10), greyD, -2.6, PI/2, 0.02).rotateX(PI/2);
    P.on(new THREE.SphereGeometry(0.045, 10, 6), redL, -2.6, PI/2, 0.06);
    P.on(box(0.16,0.06,0.02,0.01), greyD, -3.05, PI/2, 0.005);
    P.on(box(0.12,0.03,0.2,0.01), greyD, -3.05, PI/2, 0.1);
    // GPS puck
    P.on(cyl(0.07,0.08,0.03,12), whiteL, 0.55, PI/2, 0.01).rotateX(PI/2);
  }

  // =====================================================================
  // MAIN ROTOR: mast, swashplate, bearingless hub, 4 blades
  // =====================================================================
  {
    const mx = -0.05;
    add(cyl(0.27, 0.36, 0.3, 20), greyD, mx, 3.2, 0);                  // mast base fairing
    add(cyl(0.11, 0.12, 0.95, 14), steel, mx, 3.75, 0);                 // mast
    add(cyl(0.31, 0.31, 0.06, 20), steel, mx, 3.42, 0);                 // swashplate (stationary)
    add(cyl(0.29, 0.29, 0.06, 20), dark, mx, 3.49, 0);                  // swashplate (rotating)
    for(let k=0;k<3;k++){ const a = k*2*PI/3 + 0.4; rod(V3(mx+Math.cos(a)*0.24, 3.36, Math.sin(a)*0.24), V3(mx+Math.cos(a)*0.32, 3.15, Math.sin(a)*0.32), 0.025, steel, 6); }
    // scissor links
    rod(V3(mx+0.1,3.52,0.08), V3(mx+0.12,3.75,0.02), 0.022, steel, 6);
    add(cyl(0.16, 0.18, 0.12, 14), steel, mx, 4.06, 0);                 // hub lower plate
    add(cyl(0.2, 0.2, 0.14, 16), dark, mx, 4.16, 0);                    // hub centre
    add(cyl(0.14, 0.2, 0.08, 16), steel, mx, 4.27, 0);
    add(new THREE.SphereGeometry(0.12, 12, 8, 0, 2*PI, 0, PI/2), greyD, mx, 4.3, 0);
    const Ls = 7.3, ch = 0.66;
    for(let b=0;b<4;b++){
      const az = PI/4 + b*PI/2;
      const G = group(mx, 4.16, 0); G.rotation.y = az;
      // composite yoke arm and pitch case (cuff)
      add(box(0.75, 0.08, 0.22, 0.02), steel, 0.5, 0.03, 0, G);
      add(box(0.75, 0.08, 0.22, 0.02), steel, 0.5, -0.04, 0, G);
      add(box(0.6, 0.12, 0.28, 0.03), greyD, 0.75, 0, 0, G);
      for(const x of [0.55, 0.7, 0.9, 1.0]) for(const z of [-0.09, 0.09]) add(cyl(0.025,0.025,0.15,8), fastM, x, 0, z, G);
      for(const x of [0.2, 0.35]) for(const z of [-0.07, 0.07]) add(cyl(0.022,0.022,0.17,8), fastM, x, 0, z, G);
      // pitch horn and pitch link down to swashplate
      add(box(0.12, 0.05, 0.16, 0.01), steel, 0.45, -0.07, -0.18, G);
      rod(V3(0.4,-0.08,-0.2), V3(0.2,-0.66,-0.18), 0.022, steel, 6, G);
      // lead-lag damper
      rod(V3(0.25,0.06,0.14), V3(0.85,0.04,0.14), 0.035, dark, 8, G);
      // blade: tapered swept tip, slight droop
      const B = group(0, 0, 0, G); B.rotation.z = -0.018;
      const st = [0.95, 1.4, 2.5, 3.8, 5.0, 6.2, 6.8, 7.0, 7.15, Ls];
      const af = [0, 0.04, 0.12, 0.28, 0.5, 0.75, 1];
      const thk = u => 5*0.1*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
      const A = [], Bt = [];
      st.forEach(r => {
        const tipK = Math.max(0, (r-6.8)/(Ls-6.8));
        const c = r < 1.4 ? 0.42 + (r-0.95)/0.45*(ch-0.42) : ch*(1 - 0.45*tipK*tipK);
        const le = -ch/2 + 0.25*tipK*tipK + (ch-c)*0.0;     // leading edge toward -z, sweeps aft at tip
        const ra = [], rb = [];
        af.forEach(u => { const z = le + u*c, h = thk(u)*c*(r<1.4?1.6:1);
          ra.push(V3(r, h, z)); rb.push(V3(r, -h*0.6, z)); });
        A.push(ra); Bt.push(rb);
      });
      gridSolid(A, Bt, bladeM, B);
      // erosion strip segments along the leading edge, panel joints, trim tab, tip cap
      for(let k=0;k<6;k++){ const x0 = 1.5 + k*0.88; add(box(0.84, 0.05, 0.06, 0.01), bladeE, x0+0.42, 0.005, -ch/2+0.03, B); }
      for(const x of [2.0, 3.0, 4.0, 5.0, 6.0]) add(box(0.025, 0.04, ch*0.8, 0.004), black, x, 0.004, 0.0, B);
      add(box(0.3, 0.012, 0.08, 0.004), steel, 5.3, 0, ch/2+0.03, B);
      add(box(0.5, 0.14, 0.5, 0.03), greyD, 1.15, 0, 0, B);               // blade grip
      for(const x of [1.0, 1.3]) add(cyl(0.03,0.03,0.18,8), fastM, x, 0, 0, B);
      // yellow tip warning band
      add(box(0.25, 0.062, ch*0.8, 0.004), yellowB, 6.55, 0.004, 0.0, B);
    }
  }

  // =====================================================================
  // STUB WINGS with pylons, rocket pods, Hellfire racks, AIM-9 tip rails
  // =====================================================================
  const wingY = z => 1.56 - (Math.abs(z)-0.45)*0.012;
  const wingLE = z => 0.36 - (Math.abs(z)-0.45)*0.08;
  const wingCh = z => 1.12 - (Math.abs(z)-0.45)*0.15;
  const wingT = 0.18;
  for(const sd of [-1,1]){
    const zs = [0.42, 0.9, 1.4, 1.9, 2.3];
    const af = [0, 0.03, 0.1, 0.25, 0.45, 0.7, 1];
    const thk = u => 5*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
    const A = [], B = [];
    zs.forEach(z0 => { const z = sd*z0, c = wingCh(z0), le = wingLE(z0), y = wingY(z0), t = wingT*(1 - (z0-0.42)*0.12);
      const ra = [], rb = []; af.forEach(u => { const h = thk(u)*t*0.5; ra.push(V3(le - u*c, y + h, z)); rb.push(V3(le - u*c, y - h*0.85, z)); });
      A.push(ra); B.push(rb); });
    gridSolid(A, B, grey);
    // wing root fairing
    const rf = add(box(1.2, 0.26, 0.14, 0.05), grey, wingLE(0.5)-0.55, 1.56, sd*0.52);
    // flap / trailing-edge strip and hinge fairings
    add(box(0.18, 0.05, 1.7, 0.01), greyD, wingLE(1.4)-wingCh(1.4)+0.08, wingY(1.4)+0.01, sd*1.42);
    for(const z0 of [0.8, 1.4, 2.0]) add(box(0.14, 0.06, 0.04, 0.01), steel, wingLE(z0)-wingCh(z0)+0.06, wingY(z0)-0.04, sd*z0);
    // panel lines and rivets on top of the wing
    for(const z0 of [0.75, 1.25, 1.75]) add(box(0.9, 0.01, 0.015, 0), seamM, wingLE(z0)-wingCh(z0)/2, wingY(z0)+0.07, sd*z0);
    for(const xf of [0.15, 0.5, 0.82]) for(let k=0;k<12;k++){ const z0 = 0.62 + k*0.14; add(fastGeo, fastM, wingLE(z0)-wingCh(z0)*xf, wingY(z0) + thk(xf)*wingT*0.5*(1-(z0-0.42)*0.12) + 0.004, sd*z0); }
    // walkway anti-slip patch at root
    add(box(0.55, 0.012, 0.3, 0.003), black, wingLE(0.75)-0.35, wingY(0.75)+0.085, sd*0.75);

    // ---- wingtip station pod with countermeasure dispensers ----
    const tz = sd*2.32, ty = wingY(2.3), tx = wingLE(2.3) - wingCh(2.3)/2;
    add(box(1.1, 0.24, 0.16, 0.05), greyD, tx, ty, tz);
    add(box(0.4, 0.18, 0.12, 0.04), greyD, tx+0.55, ty, tz).rotation.y = 0;
    for(let a=0;a<2;a++) for(let k=0;k<6;k++) add(box(0.07, 0.015, 0.05, 0), black, tx - 0.3 + k*0.09, ty - 0.12, tz + (a-0.5)*0.065);
    add(box(0.6, 0.02, 0.14, 0.005), seamM, tx - 0.07, ty - 0.115, tz);
    // nav light and formation light
    add(new THREE.SphereGeometry(0.04, 8, 6), sd>0 ? greenL : redL, tx+0.76, ty, tz);
    add(box(0.3, 0.03, 0.02, 0.005), greenL, tx, ty+0.06, tz + sd*0.085);
    // missile warning sensor on pod nose
    add(new THREE.SphereGeometry(0.05, 10, 6), lens, tx+0.6, ty+0.08, tz);

    // ---- LAU-7 rail + AIM-9 Sidewinder on the tip ----
    const az = tz + sd*0.13;
    add(box(1.5, 0.1, 0.1, 0.03), greyD, tx-0.1, ty-0.03, az);
    add(box(1.3, 0.03, 0.05, 0.01), steel, tx-0.1, ty-0.095, az);
    {
      const my = ty - 0.175, r = 0.064, x0 = tx - 0.15;
      rod(V3(x0+1.2, my, az), V3(x0-1.55, my, az), r, missileW, 14);
      rod(V3(x0+1.2, my, az), V3(x0+1.38, my, az), r*0.9, missileW, 14);
      add(new THREE.SphereGeometry(r*0.88, 12, 8), lens, x0+1.38, my, az);
      rod(V3(x0+0.8, my, az), V3(x0+0.86, my, az), r+0.004, yellowB, 14);
      rod(V3(x0-1.55, my, az), V3(x0-1.62, my, az), r*0.85, dark, 12);
      for(const x of [x0+0.6, x0-0.3]) add(box(0.08, 0.05, 0.04, 0.01), steel, x, my+r+0.015, az);
      for(let k=0;k<4;k++){ const a = PI/4 + k*PI/2, cy = Math.cos(a), cz = Math.sin(a);
        // canards
        const cn = group(x0+1.0, my, az); cn.rotation.x = a;
        add(box(0.16, 0.005, 0.14, 0), missileW, 0, 0, 0.11, cn).geometry;
        const tc = new THREE.Shape([new THREE.Vector2(0,0), new THREE.Vector2(-0.28,0), new THREE.Vector2(-0.32,0.2), new THREE.Vector2(-0.2,0.2)]);
        const wg = new THREE.ExtrudeGeometry(tc, {depth:0.012, bevelEnabled:false}); wg.translate(0,0,-0.006);
        const wgr = group(x0-1.15, my, az); wgr.rotation.x = a;
        const w = add(wg, missileW, 0.05, 0, 0, wgr); w.rotation.x = PI/2; w.position.z = r*0.9;
        const rl = add(cyl(0.035,0.035,0.012,10), steel, -0.28, 0, r*0.9+0.18, wgr); rl.rotation.x = 0;
      }
    }

    // ---- pylons ----
    for(const pz0 of [1.05, 1.75]){
      const pz = sd*pz0, wy = wingY(pz0) - 0.07, cx = wingLE(pz0) - wingCh(pz0)*0.45;
      extrude([[cx+0.4, wy+0.02],[cx-0.5, wy+0.02],[cx-0.42, wy-0.22],[cx+0.25, wy-0.22]], 0.12, greyD, pz, root(), 0.03);
      for(const dx of [-0.32, 0.32]) for(const dz of [-0.07, 0.07]) add(box(0.05, 0.1, 0.03, 0.01), steel, cx+dx-0.05, wy-0.25, pz+dz);
      add(box(0.6, 0.04, 0.08, 0.01), steel, cx-0.05, wy-0.23, pz);
    }

    // ---- inboard: LAU-61 19-shot 2.75" rocket pod ----
    {
      const pz = sd*1.05, cx = wingLE(1.05) - wingCh(1.05)*0.45 - 0.05, py = wingY(1.05) - 0.07 - 0.25 - 0.205, r = 0.205;
      rod(V3(cx+0.72, py, pz), V3(cx-0.78, py, pz), r, podM, 22);
      const nf = add(cyl(r*0.93, r, 0.12, 22), podM, cx+0.78, py, pz); nf.rotation.z = -PI/2;
      const rf2 = add(cyl(r, r*0.93, 0.1, 22), podM, cx-0.83, py, pz); rf2.rotation.z = -PI/2;
      for(const x of [cx+0.5, cx, cx-0.5]) rod(V3(x+0.03, py, pz), V3(x-0.03, py, pz), r+0.008, oliveD, 22);
      for(const x of [cx+0.3, cx-0.3]) add(box(0.06, 0.06, 0.05, 0.01), steel, x, py+r+0.01, pz);
      add(box(0.2, 0.05, 0.08, 0.01), dark, cx-0.1, py+r, pz+sd*0.08);
      const tubes = [[0,0]]; for(let k=0;k<6;k++){ const a=k*PI/3; tubes.push([Math.cos(a)*0.078, Math.sin(a)*0.078]); }
      for(let k=0;k<12;k++){ const a=k*PI/6+PI/12; tubes.push([Math.cos(a)*0.152, Math.sin(a)*0.152]); }
      for(const sgn of [1,-1]){ const fx = sgn>0 ? cx+0.845 : cx-0.885;
        tubes.forEach(([dy,dz]) => {
          const rim = add(cyl(0.034,0.034,0.02,10), steel, fx, py+dy, pz+dz); rim.rotation.z = PI/2;
          const hole = add(cyl(0.025,0.025,0.02,10), black, fx+sgn*0.006, py+dy, pz+dz); hole.rotation.z = PI/2;
          if(sgn>0){ const rk = add(cyl(0.004,0.018,0.04,8), oliveD, fx+0.012, py+dy, pz+dz); rk.rotation.z = -PI/2; }
        });
      }
    }

    // ---- outboard: M299 launcher with four AGM-114 Hellfire ----
    {
      const pz = sd*1.75, cx = wingLE(1.75) - wingCh(1.75)*0.45 - 0.05, top = wingY(1.75) - 0.07 - 0.25;
      add(box(1.3, 0.46, 0.08, 0.03), greyD, cx, top-0.22, pz);
      for(const ay of [top-0.06, top-0.34]){
        add(box(1.1, 0.05, 0.44, 0.015), greyD, cx, ay, pz);
        for(const dz of [-0.16, 0.16]){
          add(box(1.2, 0.04, 0.05, 0.01), steel, cx, ay-0.045, pz+dz);
          // Hellfire
          const my = ay - 0.065 - 0.089, mz = pz+dz, r = 0.089, x0 = cx - 0.05;
          rod(V3(x0+0.72, my, mz), V3(x0-0.9, my, mz), r, olive, 14);
          add(new THREE.SphereGeometry(r, 14, 8, 0, 2*PI, 0, PI/2), olive, x0+0.72, my, mz).rotation.z = -PI/2;
          add(new THREE.SphereGeometry(r*0.55, 10, 6), lens, x0+0.78, my, mz);
          rod(V3(x0+0.55, my, mz), V3(x0+0.6, my, mz), r+0.003, brown, 14);
          rod(V3(x0-0.9, my, mz), V3(x0-0.95, my, mz), r*0.7, dark, 10);
          for(const hx of [x0+0.35, x0-0.45]) add(box(0.06, 0.03, 0.04, 0.01), steel, hx, my+r+0.01, mz);
          for(let k=0;k<4;k++){ const a = PI/4 + k*PI/2;
            const wg = group(x0+0.1, my, mz); wg.rotation.x = a;
            add(box(0.42, 0.012, 0.09, 0.004), oliveD, 0, 0, r+0.04, wg);
            const fg = group(x0-0.8, my, mz); fg.rotation.x = a;
            add(box(0.15, 0.012, 0.07, 0.004), oliveD, 0, 0, r+0.03, fg);
          }
        }
      }
      for(const dz of [-0.2, 0.2]) add(box(0.06, 0.3, 0.03, 0.01), steel, cx+0.5, top-0.2, pz+dz);
    }
  }

  // =====================================================================
  // SKID LANDING GEAR
  // =====================================================================
  const skidZ = 1.15, skR = 0.055, skY = 0.075;
  for(const sd of [-1,1]){
    const z = sd*skidZ;
    const curve = new THREE.CatmullRomCurve3([V3(-1.85,skY,z), V3(0,skY,z), V3(2.3,skY,z), V3(2.6,skY+0.06,z), V3(2.78,skY+0.24,z), V3(2.83,skY+0.38,z)]);
    add(new THREE.TubeGeometry(curve, 60, skR, 10, false), steel);
    add(new THREE.SphereGeometry(skR, 10, 8), steel, -1.85, skY, z);
    add(new THREE.SphereGeometry(skR, 10, 8), steel, 2.83, skY+0.38, z);
    // wear shoes on the ground
    for(const x of [-1.45, -0.35, 0.75, 1.85]) add(box(0.5, 0.03, 0.075, 0.008), dark, x, 0.015, z);
    // ground-handling wheel fittings
    for(const x of [-0.6, 1.2]) add(box(0.12, 0.1, 0.04, 0.01), steel, x, skY, z + sd*0.07);
    // step on the front cross tube
  }
  for(const cx of [1.45, -0.95]){
    const yA = F.sec(cx).yb - 0.01;
    const pts = [], arc = [];
    for(let k=0;k<=8;k++){ const th = PI/2*(1-k/8); arc.push([0.72 + 0.43*Math.cos(th), skY+0.04 + (yA-skY-0.04)*Math.sin(th)]); }
    for(let k=arc.length-1;k>=0;k--) pts.push(V3(cx, arc[k][1], -arc[k][0]));
    pts.push(V3(cx, yA, -0.36), V3(cx, yA, 0), V3(cx, yA, 0.36));
    arc.forEach(([z,y]) => pts.push(V3(cx, y, z)));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.05, 10, false), steel);
    for(const sd of [-1,1]){
      add(box(0.14, 0.1, 0.1, 0.02), dark, cx, skY+0.05, sd*skidZ);                // saddle clamp
      add(box(0.3, 0.12, 0.2, 0.04), greyD, cx, yA+0.03, sd*0.36);                  // belly fairing / attach
      add(box(0.16, 0.05, 0.14, 0.01), steel, cx, yA-0.02, sd*0.36);
    }
  }
  // boarding step on the front cross tube
  for(const sd of [-1,1]) add(box(0.2, 0.02, 0.12, 0.005), dark, 1.45, F.sec(1.45).yb - 0.07, sd*0.62);

  // =====================================================================
  // TAIL: boom details, driveshaft covers, stabilisers, fin, tail rotor
  // =====================================================================
  // tail-rotor driveshaft cover segments on top of the boom with latches
  for(let k=0;k<7;k++){
    const x1 = -3.7 - k*0.48, x0 = x1 - 0.44;
    F.patch(x0, x1, PI/2-0.32, PI/2+0.32, -0.01, 0.03, greyL, 3, 5);
    for(const s of [-1,1]) F.on(box(0.08, 0.03, 0.025, 0.006), steel, (x0+x1)/2, PI/2 + s*0.34, 0.012);
  }
  // team-colour segmented band along both boom sides
  for(const sd of [-1,1]){
    const tc = sd>0 ? 0.4 : PI-0.4;
    for(let k=0;k<5;k++){ const x1 = -3.95 - k*0.66, x0 = x1 - 0.56;
      F.patch(x0, x1, tc-0.24, tc+0.24, -0.005, 0.012, team, 6, 4); }
    // boom antennas, formation lights, missile warners at the rear
    F.patch(-7.75, -7.3, (sd>0?0.6:PI-0.6)-0.04, (sd>0?0.6:PI-0.6)+0.04, -0.005, 0.008, greenL, 2, 1);
    F.on(cyl(0.05,0.05,0.05,10), greyD, -8.2, sd>0?-0.3:PI+0.3, 0.01).rotateX(PI/2);
    F.on(new THREE.SphereGeometry(0.045, 10, 6), lens, -8.2, sd>0?-0.3:PI+0.3, 0.04);
    F.on(box(0.1,0.08,0.05,0.02), greyD, -8.6, sd>0?0.1:PI-0.1, 0.01);
    F.on(new THREE.SphereGeometry(0.035, 8, 6), lens, -8.6, sd>0?0.1:PI-0.1, 0.04);
    panel(F, -3.2, sd>0?-0.2:PI+0.2, 0.55, 0.4, panelM, 0.11);
    panel(F, -2.1, sd>0?-0.35:PI+0.35, 0.6, 0.4, panelM, 0.11);
  }
  // antennas on the boom
  F.on(box(0.18,0.06,0.02,0.01), greyD, -3.4, PI/2, 0.035);
  F.on(box(0.16,0.03,0.28,0.01), greyD, -3.42, PI/2, 0.17);
  F.on(box(0.16,0.06,0.02,0.01), greyD, -5.9, -PI/2, 0.005);
  F.on(box(0.12,0.03,0.2,0.01), greyD, -5.9, -PI/2, 0.1);
  F.on(box(0.3,0.2,0.03,0.01), panelM, -4.8, -PI/2, 0.005);       // radar altimeter antennas
  F.on(box(0.3,0.2,0.03,0.01), panelM, -5.2, -PI/2, 0.005);

  // horizontal stabiliser with endplates
  {
    const sx = -6.15, sy = (F.sec(sx).yb + F.sec(sx).yt)/2;
    const A = [], B = [];
    const af = [0, 0.05, 0.2, 0.45, 0.75, 1];
    const thk = u => 5*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u)*0.1*0.6;
    for(const z of [-1.08, -0.5, 0, 0.5, 1.08]){ const ra = [], rb = []; const c = 0.62 - Math.abs(z)*0.08, le = sx + 0.3 - Math.abs(z)*0.06;
      af.forEach(u => { const h = thk(u)*c; ra.push(V3(le-u*c, sy+h, z)); rb.push(V3(le-u*c, sy-h*0.7, z)); }); A.push(ra); B.push(rb); }
    gridSolid(A, B, grey);
    for(const sd of [-1,1]){
      extrude([[sx+0.25, sy-0.22],[sx+0.15, sy+0.3],[sx-0.3, sy+0.32],[sx-0.35, sy-0.2]], 0.05, grey, sd*1.1, root(), 0.015);
      add(new THREE.SphereGeometry(0.025, 6, 4), whiteL, sx-0.35, sy+0.1, sd*1.1);
      add(box(0.12, 0.04, 0.6, 0.01), greyD, sx-0.22, sy, sd*0.65);      // elevator hinge strip
      for(const z0 of [0.7, 1.0]) add(box(0.12, 0.008, 0.008, 0), black, sx+0.3-z0*0.06-(0.62-z0*0.08)-0.05, sy, sd*z0);   // static wicks
    }
  }

  // vertical fin and ventral fin with tail skid
  {
    extrude([[-7.2,2.12],[-8.55,3.72],[-8.98,3.74],[-9.22,3.38],[-9.12,2.15],[-8.95,1.98]], 0.2, grey, 0, root(), 0.06);
    extrude([[-8.05,2.0],[-8.85,1.42],[-9.12,1.42],[-9.02,2.05]], 0.1, grey, 0, root(), 0.03);
    rod(V3(-8.95,1.5,0), V3(-9.45,1.22,0), 0.03, steel, 8);
    rod(V3(-9.45,1.22,0), V3(-9.0,1.38,0), 0.025, steel, 8);
    // fin cap, tail light, rudder-like trailing strip, team bands on fin
    add(box(0.45, 0.06, 0.18, 0.02), greyD, -8.77, 3.75, 0);
    add(new THREE.SphereGeometry(0.035, 8, 6), whiteL, -9.22, 3.0, 0);
    for(const sd of [-1,1]){
      const band = add(box(0.95, 0.15, 0.02, 0.005), team, -8.15, 2.85, sd*0.1);
      band.rotation.z = -0.88;
      for(let k=0;k<6;k++) add(fastGeo, fastM, -7.5 - k*0.18, 2.4 + k*0.21, sd*0.1);
      add(box(0.12, 1.1, 0.015, 0.004), seamM, -9.1, 2.75, sd*0.098);
    }
    // 42-degree gearbox fairing at the fin root
    add(box(0.5, 0.2, 0.28, 0.06), greyL, -7.55, 2.3, 0);
  }

  // tail rotor (left side of fin), 4 blades
  {
    const hx = -8.75, hy = 3.12, hz = -0.36;
    const gb = add(cyl(0.17, 0.19, 0.24, 16), greyL, hx, hy, -0.2); gb.rotation.x = PI/2;   // tail rotor gearbox
    add(cyl(0.12,0.12,0.06,14), greyD, hx, hy, -0.12).rotation.x = PI/2;
    add(cyl(0.05, 0.05, 0.16, 10), steel, hx, hy, -0.34).rotation.x = PI/2;            // output shaft
    add(cyl(0.12, 0.12, 0.08, 14), dark, hx, hy, hz).rotation.x = PI/2;                 // hub
    add(new THREE.SphereGeometry(0.07, 10, 6), steel, hx, hy, hz-0.05);
    for(let b=0;b<4;b++){
      const a = PI/4 + b*PI/2;
      const G = group(hx, hy, hz-0.01); G.rotation.z = a;
      add(box(0.26, 0.12, 0.06, 0.02), steel, 0.2, 0, 0, G);
      const A = [], Bt = [];
      for(const r of [0.3, 0.8, 1.45]){ const c = 0.25, ra = [], rb = [];
        for(const u of [0, 0.1, 0.35, 0.7, 1]){ const h = 0.022*Math.sin(Math.PI*u) + 0.003; ra.push(V3(r, -c/2+u*c, -h)); rb.push(V3(r, -c/2+u*c, h*0.6)); }
        A.push(ra); Bt.push(rb); }
      gridSolid(A, Bt, bladeM, G);
      add(box(1.1, 0.03, 0.035, 0.008), bladeE, 0.9, -0.12, 0, G);
      add(box(0.15, 0.24, 0.04, 0.005), yellowB, 1.33, 0, 0, G);
      rod(V3(0.32, 0.12, 0.02), V3(0.08, 0.14, 0.12), 0.012, steel, 6, G);
    }
  }

  // =====================================================================
  // EXTRA SURFACE DETAIL: fastener rings at seams, more access panels, hub bolts
  // =====================================================================
  for(const x of [3.4, 2.38, 0.92, -0.45, -1.6, -2.55, -3.6, -4.6, -5.6, -6.6, -7.6]){
    const tt = x > 0.8 ? 0.28*PI : 0.42*PI;
    rivetArc(F, x+0.03, -PI*0.45, tt, 12); rivetArc(F, x+0.03, PI-tt, PI*1.45, 12);
  }
  for(const sd of [-1,1]){
    const s0 = sd>0 ? 0 : PI, m = t => sd>0 ? t : PI - t;
    panel(F, -1.2, m(-0.6), 0.6, 0.3);
    panel(F, -0.3, m(0.25), 0.5, 0.3);
    panel(F, -4.2, m(-0.45), 0.5, 0.25, panelM, 0.1);
    panel(F, -6.9, m(-0.35), 0.45, 0.22, panelM, 0.1);
    panel(F, 3.1, m(-0.75), 0.5, 0.25, panelM, 0.1);
    rivetRow(P, 0.7, -3.1, m(0.75), 0.11);
    rivetRow(P, 0.5, -3.0, m(-0.25), 0.11);
    rivetRow(F, -3.5, 3.6, m(-0.9), 0.1);
    // kick-in steps up the fuselage side to the rear cockpit
    for(const [x,t] of [[1.95,-0.75],[1.6,0.05],[1.75,0.62]]) F.patch(x-0.06, x+0.06, m(t)-0.05, m(t)+0.05, -0.01, 0.002, black, 1, 1);
    // canopy frame bolts
    for(const c of canSec) for(const y of [c.ys-0.03]) add(box(0.05, 0.03, 0.03, 0.006), fastM, c.x, y+0.03, sd*(c.w+0.02));
    // underside wing fasteners
    for(const xf of [0.2, 0.6]) for(let k=0;k<12;k++){ const z0 = 0.62 + k*0.14; add(fastGeo, fastM, wingLE(z0)-wingCh(z0)*xf, wingY(z0) - 0.075 + xf*0.03, sd*z0); }
  }
  // belly fastener rows
  for(const t of [-PI/2-0.35, -PI/2+0.35]) rivetRow(F, -2.6, 3.4, t, 0.1);
  // driveshaft cover hinge line rivets
  rivetRow(F, -3.75, -7.0, PI/2+0.4, 0.1); rivetRow(F, -3.75, -7.0, PI/2-0.4, 0.1);

  function root(){ return K.root; }
}});
