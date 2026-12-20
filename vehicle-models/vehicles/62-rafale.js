// Dassault Rafale C — French omnirole canard-delta fighter (single seat), parked, gear down.
// Units metres. +X nose, +Y up, +Z starboard (right wing).
registerVehicle({ id:'rafale', name:'Dassault Rafale C', nation:'France', role:'Omnirole canard-delta fighter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const team = mats.team;
  const DS = THREE.DoubleSide;
  // ---------- materials ----------
  const GREY  = paint(0x7b8187, {flatShading:false, side:DS});      // French medium grey, smooth
  const GREYF = paint(0x7b8187);                                     // same grey, flat for small blocky bits
  const GREYD = paint(0x6e747a, {flatShading:false, side:DS});      // radome / darker panels
  const LINE  = M(0x50555a, {flatShading:false});                    // panel lines
  const FAST  = M(0x666c72, {roughness:0.7});                        // fasteners
  const DARK  = M(0x1c1d1f, {side:DS});                              // intake / bay interiors
  const BAY   = M(0x9a9c95, {side:DS});                              // gear bay (primer)
  const METAL = M(0x5f6164, {roughness:0.5, metalness:0.35, flatShading:false, side:DS});
  const BURNT = M(0x3b3936, {roughness:0.6, metalness:0.3, flatShading:false, side:DS});
  const STEEL = mats.steel, RUB = M(0x18191a, {flatShading:false});
  const HUB   = M(0xa9adb0, {roughness:0.6});
  const GLASS = M(0x3a4f55, {roughness:0.2, metalness:0.3, flatShading:false, side:DS});
  const LAMP = mats.lamp, REDL = M(0xc0281e, {emissive:0x300000}), GRNL = M(0x1f9a3a, {emissive:0x002a08});
  const WHITE = paint(0xd2d5d2, {flatShading:false, side:DS});      // MICA bodies
  const SCALPM = paint(0x8e9396, {flatShading:false, side:DS});
  const CHROME = M(0xc9cbc8, {metalness:0.5, roughness:0.3});
  const DOME = M(0x4a4f45, {roughness:0.3, flatShading:false});

  const parts = [];
  const lerp = (a,b,t) => a + (b-a)*t;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);

  // ---------- generic mesh builders ----------
  function meshFrom(pos, idx, mat, closed=true, smooth=true){
    if(closed){
      let vol = 0;
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i]*3, b=idx[i+1]*3, c=idx[i+2]*3;
        vol += pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1]) - pos[a+1]*(pos[b]*pos[c+2]-pos[b+2]*pos[c]) + pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c]);
      }
      if(vol < 0) for(let i=0;i<idx.length;i+=3){ const t=idx[i+1]; idx[i+1]=idx[i+2]; idx[i+2]=t; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.4 + pos[i+2]*0.3, pos[i+1]*0.4 + pos[i+2]*0.3);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return add(g, mat);
  }
  // rings: arrays of [x,y,z], equal length; closed tube with optional end caps
  function loft(rings, mat, cap0=true, cap1=true){
    const n = rings[0].length, pos = [], idx = [];
    rings.forEach(r => r.forEach(p => pos.push(p[0],p[1],p[2])));
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<n;j++){
      const a=i*n+j, b=i*n+(j+1)%n, c=(i+1)*n+(j+1)%n, d=(i+1)*n+j; idx.push(a,b,c, a,c,d);
    }
    const cap = (r, rev) => {
      const base = pos.length/3; let cx=0,cy=0,cz=0; r.forEach(p => {cx+=p[0];cy+=p[1];cz+=p[2];});
      pos.push(cx/n,cy/n,cz/n); r.forEach(p => pos.push(p[0],p[1],p[2]));
      for(let j=0;j<n;j++){ const A=base+1+j, B=base+1+(j+1)%n; rev ? idx.push(base,B,A) : idx.push(base,A,B); }
    };
    if(cap0) cap(rings[0], true);
    if(cap1) cap(rings[rings.length-1], false);
    return meshFrom(pos, idx, mat, cap0 && cap1);
  }
  // thin solid built on a surface grid: O = outer points, I = inner points [i][j]
  function gridSolid(O, I, mat){
    const ni = O.length, nj = O[0].length, pos = [], idx = [];
    const id = (g,i,j) => g*ni*nj + i*nj + j;
    O.forEach(r => r.forEach(p => pos.push(p.x,p.y,p.z)));
    I.forEach(r => r.forEach(p => pos.push(p.x,p.y,p.z)));
    for(let i=0;i<ni-1;i++) for(let j=0;j<nj-1;j++){
      let a=id(0,i,j), b=id(0,i+1,j), c=id(0,i+1,j+1), d=id(0,i,j+1); idx.push(a,b,c, a,c,d);
      a=id(1,i,j); b=id(1,i+1,j); c=id(1,i+1,j+1); d=id(1,i,j+1); idx.push(a,c,b, a,d,c);
    }
    const wall = (X, Y) => { const Xi = X + ni*nj, Yi = Y + ni*nj; idx.push(Y,X,Xi, Y,Xi,Yi); };
    for(let j=0;j<nj-1;j++){ wall(id(0,0,j+1), id(0,0,j)); wall(id(0,ni-1,j), id(0,ni-1,j+1)); }
    for(let i=0;i<ni-1;i++){ wall(id(0,i,0), id(0,i+1,0)); wall(id(0,i+1,nj-1), id(0,i,nj-1)); }
    const m = meshFrom(pos, idx, mat, true);
    return m;
  }
  // tube along a polyline (arrays [x,y,z]); r may be number or array
  function tube(pts, r, mat, seg=8, caps=true){
    const rings = [];
    for(let i=0;i<pts.length;i++){
      const p = V(...pts[i]);
      const a = V(...pts[Math.max(0,i-1)]), b = V(...pts[Math.min(pts.length-1,i+1)]);
      const t = b.sub(a).normalize();
      const ref = Math.abs(t.y) > 0.9 ? V(1,0,0) : V(0,1,0);
      const u = new THREE.Vector3().crossVectors(t, ref).normalize(), w = new THREE.Vector3().crossVectors(u, t).normalize();
      const rr = Array.isArray(r) ? r[i] : r, ring = [];
      for(let k=0;k<seg;k++){ const an = k/seg*Math.PI*2; ring.push([p.x + (u.x*Math.cos(an)+w.x*Math.sin(an))*rr, p.y + (u.y*Math.cos(an)+w.y*Math.sin(an))*rr, p.z + (u.z*Math.cos(an)+w.z*Math.sin(an))*rr]); }
      rings.push(ring);
    }
    return loft(rings, mat, caps, caps);
  }
  // place a mesh so that its local +Y follows normal n and local +X follows tangent tg
  function orient(m, n, tg){
    const N = n.clone().normalize();
    let T = tg ? tg.clone() : (Math.abs(N.x) < 0.9 ? V(1,0,0) : V(0,0,1));
    T.sub(N.clone().multiplyScalar(T.dot(N))).normalize();
    const B = new THREE.Vector3().crossVectors(T, N);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, N, B));
    return m;
  }

  // ---------- fuselage ----------
  // x, centre y, half width, top, bottom, superellipse exponents top/bottom
  const BS = [
    [ 7.64, 2.000, 0.012, 0.012, 0.012, 2.0, 2.0],
    [ 7.45, 2.010, 0.100, 0.100, 0.098, 2.0, 2.0],
    [ 7.10, 2.030, 0.215, 0.215, 0.205, 2.0, 2.0],
    [ 6.60, 2.050, 0.345, 0.345, 0.330, 2.0, 2.0],
    [ 6.00, 2.070, 0.460, 0.470, 0.440, 2.1, 2.1],
    [ 5.40, 2.090, 0.540, 0.560, 0.520, 2.2, 2.2],
    [ 4.80, 2.100, 0.600, 0.630, 0.580, 2.3, 2.4],
    [ 4.00, 2.110, 0.640, 0.670, 0.640, 2.4, 2.6],
    [ 3.00, 2.110, 0.660, 0.680, 0.680, 2.5, 2.8],
    [ 2.00, 2.100, 0.700, 0.700, 0.720, 2.6, 3.0],
    [ 1.00, 2.080, 0.800, 0.660, 0.780, 2.8, 3.2],
    [ 0.00, 2.030, 0.980, 0.620, 0.800, 3.0, 3.6],
    [-1.00, 1.990, 1.120, 0.580, 0.790, 3.2, 4.0],
    [-2.50, 1.960, 1.200, 0.560, 0.740, 3.4, 4.0],
    [-4.00, 1.930, 1.180, 0.550, 0.680, 3.4, 4.0],
    [-5.30, 1.910, 1.100, 0.520, 0.600, 3.2, 3.6],
    [-6.20, 1.930, 0.900, 0.440, 0.440, 3.0, 3.0],
    [-6.60, 1.980, 0.680, 0.360, 0.300, 3.0, 3.0],
  ];
  function bodyP(x){
    let i = 0; while(i < BS.length-2 && x < BS[i+1][0]) i++;
    const A = BS[i], B = BS[i+1], t = Math.max(0, Math.min(1, (A[0]-x)/(A[0]-B[0])));
    const r = A.map((v,k) => lerp(v, B[k], t)); r[0] = x; return r;
  }
  const spow = (v, e) => Math.sign(v)*Math.pow(Math.abs(v), e);
  function bodyRaw(x, t){
    const p = bodyP(x), s = Math.sin(t), c = Math.cos(t);
    const n = s >= 0 ? p[5] : p[6], h = s >= 0 ? p[3] : p[4];
    return V(x, p[1] + h*spow(s, 2/n), p[2]*spow(c, 2/p[5 + (s<0?1:0)]));
  }
  // surface point + outward normal at (x, t); t=0 starboard side, +pi/2 top, -pi/2 belly
  function bodyS(x, t, off=0){
    const p = bodyRaw(x, t);
    const dx = bodyRaw(x+0.02, t).sub(bodyRaw(x-0.02, t));
    const dt = bodyRaw(x, t+0.01).sub(bodyRaw(x, t-0.01));
    const n = new THREE.Vector3().crossVectors(dx, dt).normalize();
    const cp = bodyP(x); if(n.dot(V(0, p.y-cp[1], p.z)) < 0) n.negate();
    return {p: p.clone().add(n.clone().multiplyScalar(off)), n};
  }
  // z on the body for a given y at x (side), and y on the belly for a given z
  function bodyYbelow(x, z){ let lo=-Math.PI/2, hi=0; for(let k=0;k<30;k++){ const m=(lo+hi)/2; if(bodyRaw(x,m).z < z) lo=m; else hi=m; } return bodyRaw(x,(lo+hi)/2).y; }
  function bodyYabove(x, z){ let lo=0, hi=Math.PI/2; for(let k=0;k<30;k++){ const m=(lo+hi)/2; if(bodyRaw(x,m).z > z) lo=m; else hi=m; } return bodyRaw(x,(lo+hi)/2).y; }
  {
    const rings = [], NR = 48;
    const xs = []; for(let x=7.64; x>-6.6; x -= (x>6 ? 0.12 : 0.2)) xs.push(x); xs.push(-6.6);
    xs.forEach(x => { const r = []; for(let j=0;j<NR;j++){ const p = bodyRaw(x, j/NR*Math.PI*2); r.push([p.x,p.y,p.z]); } rings.push(r); });
    loft(rings, GREY).name = 'fuselage';
  }
  // body-surface patch (thin solid), x0>x1 or any order; t range
  function bodyPatch(x0, x1, t0, t1, mat, off=-0.004, th=0.012, ni=0, nj=0){
    ni = ni || Math.max(2, Math.ceil(Math.abs(x1-x0)/0.15)+1); nj = nj || Math.max(2, Math.ceil(Math.abs(t1-t0)/0.08)+1);
    const O = [], I = [];
    for(let i=0;i<ni;i++){ const x = lerp(x0,x1,i/(ni-1)); const ro=[], ri=[];
      for(let j=0;j<nj;j++){ const t = lerp(t0,t1,j/(nj-1)); const s = bodyS(x,t); ro.push(s.p.clone().add(s.n.clone().multiplyScalar(off+th))); ri.push(s.p.clone().add(s.n.clone().multiplyScalar(off))); }
      O.push(ro); I.push(ri); }
    return gridSolid(O, I, mat);
  }

  // ---------- lifting surfaces ----------
  const naca = u => 5*(0.2969*Math.sqrt(u) - 0.1260*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
  // S = {r:{x,y,z,c,th}, t:{...}, vert}; point at chord frac u (0..1 of full chord), span frac v, side ±1
  function lsRaw(S, u, v, side){
    const x0 = lerp(S.r.x, S.t.x, v), y0 = lerp(S.r.y, S.t.y, v), z0 = lerp(S.r.z, S.t.z, v);
    const c = lerp(S.r.c, S.t.c, v), th = lerp(S.r.th, S.t.th, v);
    const h = th*naca(Math.max(0, Math.min(1,u)))*side;
    return S.vert ? V(x0 - u*c, y0, z0 + h) : V(x0 - u*c, y0 + h, z0);
  }
  function lsS(S, u, v, side, off=0){
    const p = lsRaw(S,u,v,side);
    const du = lsRaw(S,Math.min(1,u+0.01),v,side).sub(lsRaw(S,Math.max(0,u-0.01),v,side));
    const dv = lsRaw(S,u,v+0.01,side).sub(lsRaw(S,u,v-0.01,side));
    const n = new THREE.Vector3().crossVectors(du, dv).normalize();
    const out = S.vert ? V(0,0,side) : V(0,side,0); if(n.dot(out) < 0) n.negate();
    return {p: p.clone().add(n.clone().multiplyScalar(off)), n};
  }
  // build the surface between chord fractions u0..u1 and span fractions v0..v1; ts = thickness scale
  function liftSurf(S, mat, u0=0, u1=1, v0=0, v1=1, ts=1, nv=6, nu=14){
    const rings = [];
    for(let k=0;k<=nv;k++){
      const v = lerp(v0, v1, k/nv), up = [], lo = [];
      for(let i=0;i<=nu;i++){
        const w = (1 - Math.cos(i/nu*Math.PI))/2, u = lerp(u0, u1, w);
        const a = lsRaw(S,u,v,1), b = lsRaw(S,u,v,-1), my = (a.y+b.y)/2, mz = (a.z+b.z)/2;
        if(S.vert){ up.push([a.x, a.y, mz + (a.z-mz)*ts]); lo.push([b.x, b.y, mz + (b.z-mz)*ts]); }
        else { up.push([a.x, my + (a.y-my)*ts, a.z]); lo.push([b.x, my + (b.y-my)*ts, b.z]); }
      }
      // drop duplicate point at a sharp LE/TE
      const ring = up.slice();
      for(let i=lo.length-1;i>=0;i--){ if((i===lo.length-1 && u1>=0.999) || (i===0 && u0<=0.001)) continue; ring.push(lo[i]); }
      rings.push(ring);
    }
    return loft(rings, mat);
  }
  function lsPatch(S, u0, u1, v0, v1, side, mat, off=-0.003, th=0.01, ni=0, nj=0){
    ni = ni || Math.max(2, Math.ceil(Math.abs(u1-u0)*12)+1); nj = nj || Math.max(2, Math.ceil(Math.abs(v1-v0)*8)+1);
    const O = [], I = [];
    for(let i=0;i<ni;i++){ const u = lerp(u0,u1,i/(ni-1)); const ro=[], ri=[];
      for(let j=0;j<nj;j++){ const v = lerp(v0,v1,j/(nj-1)); const s = lsS(S,u,v,side); ro.push(s.p.clone().add(s.n.clone().multiplyScalar(off+th))); ri.push(s.p.clone().add(s.n.clone().multiplyScalar(off))); }
      O.push(ro); I.push(ri); }
    return gridSolid(O, I, mat);
  }
  const mirrorS = S => ({r:{...S.r, z:-S.r.z}, t:{...S.t, z:-S.t.z}, vert:S.vert});
  // u,v on a horizontal surface for a given (x,z)
  function lsUV(S, x, z){ const v = (z - S.r.z)/(S.t.z - S.r.z); const xl = lerp(S.r.x, S.t.x, v), c = lerp(S.r.c, S.t.c, v); return [(xl - x)/c, v]; }

  // wing (starboard; port mirrored)
  const WING = {r:{x:1.30, y:1.74, z:0.90, c:7.00, th:0.34}, t:{x:-3.35, y:1.70, z:5.15, c:1.30, th:0.07}};
  const HINGE = 0.86;   // elevon hinge line (chord fraction)
  // canard
  const CAN = {r:{x:3.05, y:2.13, z:0.55, c:1.75, th:0.10}, t:{x:0.85, y:2.12, z:2.72, c:0.50, th:0.03}};
  // fin
  const FIN = {r:{x:-2.60, y:2.30, z:0, c:4.85, th:0.30}, t:{x:-6.05, y:5.28, z:0, c:1.05, th:0.07}, vert:true};
  const RUD = 0.76;

  const WINGS = [WING, mirrorS(WING)], CANS = [CAN, mirrorS(CAN)];
  WINGS.forEach((S, k) => {
    liftSurf(S, GREY, 0, HINGE + 0.01, 0, 1, 1, 8, 16).name = 'wing';
    // two elevons per side, separated by a small gap
    const vb = (z) => (z - 0.9)/4.25;
    liftSurf(S, GREY, HINGE, 1, vb(1.05), vb(3.18), 0.96, 3, 6).name = 'elevon-in';
    liftSurf(S, GREY, HINGE, 1, vb(3.24), vb(5.05), 0.96, 3, 6).name = 'elevon-out';
  });
  CANS.forEach(S => { liftSurf(S, GREY, 0, 1, 0, 1, 1, 5, 12).name = 'canard'; });
  liftSurf(FIN, GREY, 0, RUD + 0.01, 0, 1, 1, 8, 14).name = 'fin';
  liftSurf(FIN, GREY, RUD, 1, 0.05, 0.74, 0.95, 4, 6).name = 'rudder';
  liftSurf(FIN, GREY, RUD, 1, 0.74, 1.0, 1.0, 2, 6).name = 'fin-tip-aft';

  // ---------- intakes (under the canard roots) ----------
  function ductRing(x, zc, yc, hz, hy, n, rake, NR=28){
    const r = [];
    for(let j=0;j<NR;j++){ const a = j/NR*Math.PI*2; const z = zc + hz*spow(Math.cos(a), 2/n), y = yc + hy*spow(Math.sin(a), 2/n);
      r.push([x + (rake ? (yc+hy - y)*0.33 : 0), y, z]); }
    return r;
  }
  const DUCT = [ // x, zc, yc, hz, hy, n
    [2.95, 0.78, 1.56, 0.30, 0.42, 3.0],
    [2.40, 0.79, 1.565, 0.31, 0.42, 3.0],
    [1.70, 0.80, 1.57, 0.33, 0.415, 3.0],
    [0.90, 0.82, 1.575, 0.34, 0.41, 3.0],
    [0.00, 0.85, 1.60, 0.30, 0.38, 3.0],
    [-1.00, 0.85, 1.62, 0.25, 0.34, 3.0],
  ];
  [1,-1].forEach(sd => {
    const fix = r => r.map(p => [p[0], p[1], p[2]*sd]);
    const rings = DUCT.map((d,i) => fix(ductRing(d[0], d[1], d[2], d[3], d[4], d[5], i===0)));
    loft(rings, GREY, false, true).name = 'intake';
    const d = DUCT[0];
    // dark duct interior, set back from the lip
    const inner = [0.06, 0.6].map(dx => fix(ductRing(d[0]-dx, d[1], d[2], d[3]*0.9, d[4]*0.9, d[5], true)));
    loft(inner, DARK).name = 'intake-duct';
    // rounded lip
    const lip = fix(ductRing(d[0], d[1], d[2], d[3]*0.98, d[4]*0.98, d[5], true, 28)); lip.push(lip[0]);
    tube(lip, 0.03, GREYF, 6).name = 'intake-lip';
  });

  // ---------- canopy ----------
  const CANO = [ // x, top y, half width
    [4.78, 2.76, 0.10], [4.55, 2.92, 0.33], [4.25, 3.07, 0.41], [3.85, 3.17, 0.45], [3.35, 3.22, 0.46],
    [2.85, 3.21, 0.46], [2.35, 3.14, 0.44], [1.95, 3.01, 0.385], [1.65, 2.87, 0.30], [1.45, 2.81, 0.14]];
  const canoAt = x => { let i=0; while(i<CANO.length-2 && x < CANO[i+1][0]) i++; const A=CANO[i], B=CANO[i+1], t=(A[0]-x)/(A[0]-B[0]); return [x, lerp(A[1],B[1],t), lerp(A[2],B[2],t)]; };
  function canoRing(x, sc=1, N=20){
    const [, top, w] = canoAt(x), p = bodyP(x);
    const base = p[1] + p[3]*Math.pow(Math.max(0, 1 - Math.pow(Math.min(1,w/p[2]), p[5])), 1/p[5]) - 0.05;
    const r = [];
    for(let j=0;j<=N;j++){ const a = j/N*Math.PI; const c = Math.cos(a), s = Math.sin(a);
      r.push([x, base + (top-base)*sc*spow(s, 2/2.3), w*sc*c]); }
    return r;
  }
  { const rings = []; for(let x=4.78; x>=1.45; x-=0.111) rings.push(canoRing(x)); rings.push(canoRing(1.45)); loft(rings, GLASS).name = 'canopy'; }
  function canoBand(x0, x1, sc, mat){ const rings = []; const n = 3; for(let k=0;k<=n;k++) rings.push(canoRing(lerp(x0,x1,k/n), sc)); return loft(rings, mat); }
  canoBand(3.84, 3.76, 1.04, GREYF).name = 'windscreen-arch';
  canoBand(4.74, 4.62, 1.03, GREYF).name = 'windscreen-base';
  canoBand(1.78, 1.45, 1.03, GREY).name = 'canopy-rear-fairing';
  // canopy sills
  [1,-1].forEach(sd => {
    const pts = []; for(let x=4.6; x>=1.6; x-=0.25){ const r = canoRing(x); const p = r[sd>0?0:r.length-1]; pts.push([x, p[1]+0.06, p[2]*1.0]); }
    tube(pts, 0.035, GREYF, 6).name = 'canopy-sill';
  });

  // ---------- engine nacelles, nozzles, tail cone ----------
  [1,-1].forEach(sd => {
    const zc = 0.60*sd, yc = 1.74;
    const NAC = [[-4.0, 0.50], [-5.0, 0.53], [-5.8, 0.525], [-6.55, 0.50]];
    const rings = NAC.map(([x, r]) => { const ring=[]; for(let j=0;j<28;j++){ const a=j/28*Math.PI*2; ring.push([x, yc + r*Math.sin(a), zc + r*Math.cos(a)]); } return ring; });
    loft(rings, GREY, true, false).name = 'nacelle';
  });
  { const pts = [[-5.4, 2.18, 0], [-6.2, 2.20, 0], [-6.9, 2.22, 0], [-7.4, 2.24, 0], [-7.63, 2.25, 0]];
    tube(pts, [0.30, 0.27, 0.22, 0.16, 0.06], GREY, 16).name = 'tail-cone'; }

  // ---------- landing gear ----------
  function wheel(x, y, z, r, w, bolts=8){
    const g = group(x, y, z);
    const prof = [[r*0.55, -w/2], [r*0.86, -w/2], [r*0.97, -w*0.42], [r, -w*0.25], [r, w*0.25], [r*0.97, w*0.42], [r*0.86, w/2], [r*0.55, w/2]].map(p => new THREE.Vector2(p[0], p[1]));
    const tg = new THREE.LatheGeometry(prof, 28); tg.rotateX(Math.PI/2);
    const tyre = add(tg, RUB, 0, 0, 0, g); tyre.name = 'tyre';
    const hub = add(cyl(r*0.58, r*0.58, w*0.9, 18), HUB, 0, 0, 0, g); hub.rotation.x = Math.PI/2;
    [1,-1].forEach(s => {
      const cap = add(cyl(r*0.2, r*0.24, 0.03, 12), STEEL, 0, 0, s*(w*0.45+0.012), g); cap.rotation.x = Math.PI/2;
      for(let k=0;k<bolts;k++){ const a = k/bolts*Math.PI*2; const b = add(cyl(0.014, 0.014, 0.025, 6), STEEL, Math.cos(a)*r*0.36, Math.sin(a)*r*0.36, s*(w*0.45+0.006), g); b.rotation.x = Math.PI/2; }
      // tread grooves
      const gr = add(new THREE.TorusGeometry(r-0.002, 0.007, 4, 32), M(0x0c0c0c), 0, 0, s*w*0.12, g);
    });
    return g;
  }
  // nose gear (twin wheels, retracts aft)
  {
    const x = 3.45, yb = bodyYbelow(x, 0.0);
    wheel(x, 0.27, 0.165, 0.27, 0.15, 6); wheel(x, 0.27, -0.165, 0.27, 0.15, 6);
    add(cyl(0.035, 0.035, 0.42, 10), STEEL, x, 0.27, 0).rotation.x = Math.PI/2;                // axle
    add(box(0.16, 0.14, 0.14, 0.02), STEEL, x, 0.34, 0);                                          // axle yoke
    add(cyl(0.05, 0.05, 0.55, 12), CHROME, x, 0.65, 0);   // chromed piston
    add(cyl(0.075, 0.075, yb - 0.85, 12), GREYF, x, (yb + 0.85)/2 + 0.02, 0);                    // oleo cylinder
    add(cyl(0.095, 0.095, 0.08, 12), STEEL, x, 0.9, 0);                                           // gland collar
    add(cyl(0.09, 0.09, 0.1, 12), STEEL, x, 1.12, 0);                                             // steering collar
    tube([[x+0.01, 1.05, 0], [x+0.55, yb+0.03, 0]], 0.04, GREYF, 8).name = 'nose-drag-brace';
    // torque links
    add(box(0.18, 0.04, 0.05, 0.01), STEEL, x-0.09, 0.82, 0).rotation.z = -0.6;
    add(box(0.18, 0.04, 0.05, 0.01), STEEL, x-0.09, 0.62, 0).rotation.z = 0.6;
    // taxi / landing lights on a bracket
    add(box(0.08, 0.1, 0.22, 0.015), GREYF, x+0.1, 1.2, 0);
    [-0.06, 0.06].forEach(z => { const l = add(cyl(0.045, 0.045, 0.03, 12), LAMP, x+0.15, 1.2, z); l.rotation.z = Math.PI/2; });
    // bay and doors
    bodyPatch(4.45, 2.95, -Math.PI/2-0.32, -Math.PI/2+0.32, DARK, -0.006, 0.01).name = 'nose-bay';
    [1,-1].forEach(sd => {
      const z = 0.25*sd, y0 = bodyYbelow(3.7, 0.25) + 0.02;
      add(box(1.45, 0.42, 0.025, 0.01), GREYF, 3.7, y0 - 0.21, z).name = 'nose-door';
      for(let k=0;k<3;k++) add(box(0.05, 0.08, 0.05, 0.01), STEEL, 3.2 + k*0.5, y0, z*0.92);  // hinges
    });
  }
  // main gear
  [1,-1].forEach(sd => {
    const xw = -2.30, zw = 1.33*sd, zl = 1.55*sd, r = 0.40, w = 0.25;
    wheel(xw, r, zw, r, w, 8);
    const yt = lsRaw(WINGS[sd>0?0:1], ...lsUV(WINGS[sd>0?0:1], -2.0, zl), -1).y;
    add(cyl(0.04, 0.04, Math.abs(zl - zw) + 0.12, 10), STEEL, xw, r, (zl + zw)/2).rotation.x = Math.PI/2;   // axle
    // trailing arm from strut foot to axle
    tube([[-2.0, 0.62, zl], [xw, r, zl]], 0.055, GREYF, 8).name = 'main-trailing-arm';
    add(cyl(0.09, 0.09, yt - 0.55, 12), GREYF, -2.0, (yt + 0.55)/2 + 0.02, zl).name = 'main-strut';
    add(cyl(0.11, 0.11, 0.08, 12), STEEL, -2.0, 0.66, zl);
    add(cyl(0.11, 0.11, 0.1, 12), STEEL, -2.0, yt - 0.15, zl);
    // shock absorber from arm to strut
    tube([[-2.2, 0.46, zl], [-2.05, 0.95, zl]], 0.035, CHROME, 8);
    // side brace to the body
    tube([[-2.0, 1.15, zl], [-1.6, yt - 0.02, zl*0.8]], 0.035, GREYF, 8).name = 'main-side-brace';
    // leg door (outboard)
    const door = add(box(1.1, 0.75, 0.03, 0.012), GREYF, -2.0, 1.12, zl + 0.13*sd); door.name = 'main-door';
    [0.85, 1.35].forEach(y => add(box(0.1, 0.06, 0.12, 0.01), STEEL, -2.0, y, zl + 0.07*sd));
  });
  // ================= STAGE 2: nozzles, stores, sensors =================
  // ---------- nozzles (convergent-divergent petals) ----------
  [1,-1].forEach(sd => {
    const g = group(-6.55, 1.74, 0.60*sd);
    const band = add(new THREE.TorusGeometry(0.50, 0.03, 6, 28), METAL, -0.01, 0, 0, g); band.rotation.y = Math.PI/2; band.name = 'nozzle-band';
    const NP = 20;
    for(let k=0;k<NP;k++){
      const pv = group(0,0,0,g); pv.rotation.x = (k+0.5)/NP*Math.PI*2;
      const pet = add(box(0.72, 0.024, 2*Math.PI*0.465/NP*1.06, 0.006), METAL, -0.34, 0.462, 0, pv); pet.rotation.z = 0.1; pet.name = 'nozzle-petal';
      const fl = add(box(0.62, 0.02, 2*Math.PI*0.41/NP*1.02, 0.005), BURNT, -0.36, 0.405, 0, pv); fl.rotation.z = 0.08; fl.name = 'nozzle-flap';
      if(k % 2 === 0){ const act = add(box(0.16, 0.05, 0.05, 0.01), METAL, -0.05, 0.51, 0, pv); act.name = 'petal-actuator'; }
    }
    const tun = add(new THREE.CylinderGeometry(0.43, 0.43, 0.5, 20, 1, true), DARK, -0.25, 0, 0, g); tun.rotation.z = Math.PI/2;
    const fh = add(new THREE.TorusGeometry(0.24, 0.022, 6, 20), BURNT, -0.12, 0, 0, g); fh.rotation.y = Math.PI/2; fh.name = 'flameholder';
    const fh2 = add(new THREE.TorusGeometry(0.36, 0.018, 6, 24), BURNT, -0.14, 0, 0, g); fh2.rotation.y = Math.PI/2;
    for(let k=0;k<8;k++){ const sp = add(box(0.02, 0.36, 0.02, 0), BURNT, -0.13, 0, 0, group(0,0,0,g)); sp.parent.rotation.x = k/8*Math.PI; }
    const cone = add(cyl(0.02, 0.2, 0.32, 16), BURNT, -0.06, 0, 0, g); cone.rotation.z = Math.PI/2;
    const face = add(cyl(0.47, 0.47, 0.02, 24), DARK, 0.06, 0, 0, g); face.rotation.z = Math.PI/2;
  });

  // ---------- helpers for stores ----------
  const WR = WINGS[0], WL = WINGS[1];
  const wingLow = (S, x, z) => { const [u, v] = lsUV(S, x, z); return lsRaw(S, Math.max(0.002, Math.min(0.998, u)), v, -1).y; };
  // blade pylon following the lower surface; returns bottom y (flat)
  function wingPylon(S, xf, xa, z, depth, w){
    const top = []; for(let k=0;k<=8;k++){ const x = lerp(xa, xf, k/8); top.push([x, wingLow(S, x, z) + 0.04]); }
    const yb = Math.min(...top.map(p => p[1])) - 0.04 - depth;
    const pts = [...top, [xf - 0.12, yb + 0.05], [xf - 0.3, yb], [xa + 0.25, yb], [xa + 0.05, yb + 0.08]];
    const m = K.extrude(pts, w, GREYF, z, undefined, 0.02); m.name = 'pylon';
    // pylon access panel + sway braces
    add(box((xf - xa)*0.45, depth*0.4, 0.01, 0.003), LINE, (xf + xa)/2, yb + depth*0.55, z + w/2 + 0.003);
    add(box((xf - xa)*0.45, depth*0.4, 0.01, 0.003), LINE, (xf + xa)/2, yb + depth*0.55, z - w/2 - 0.003);
    return yb;
  }
  function swayBraces(xc, yb, z, half, spread=0.35){
    [-1,1].forEach(e => [-1,1].forEach(s => {
      const b = add(box(0.05, 0.11, 0.05, 0.01), STEEL, xc + e*spread, yb - 0.03, z + s*half*0.55); b.rotation.x = -s*0.5; b.name = 'sway-brace';
    }));
    [-1,1].forEach(e => add(box(0.08, 0.06, 0.06, 0.01), STEEL, xc + e*0.2, yb - 0.02, z).name = 'lug');
  }
  // MICA missile, nose at +x. type 'IR' or 'EM'
  function mica(xn, y, z, type){
    const L = 3.1, r = 0.08, g = group(xn - L/2, y, z);
    const body = add(cyl(r, r, L - 0.4, 16), WHITE, -0.12, 0, 0, g); body.rotation.z = Math.PI/2; body.name = 'mica';
    if(type === 'IR'){
      const nose = add(cyl(r*0.75, r, 0.22, 16), WHITE, L/2 - 0.43, 0, 0, g); nose.rotation.z = -Math.PI/2;
      const dome = add(new THREE.SphereGeometry(r*0.75, 14, 8, 0, Math.PI*2, 0, Math.PI/2), DOME, L/2 - 0.32, 0, 0, g); dome.rotation.z = -Math.PI/2;
    } else {
      const nose = add(cyl(0.012, r, 0.4, 16), M(0xb9bcb6, {flatShading:false}), L/2 - 0.2, 0, 0, g); nose.rotation.z = -Math.PI/2;
    }
    const noz = add(cyl(r*0.8, r*0.65, 0.1, 12), BURNT, -L/2 + 0.07, 0, 0, g); noz.rotation.z = Math.PI/2;
    [0.55, 0.1].forEach(x => { const b = add(cyl(r+0.004, r+0.004, 0.04, 16), M(0x8a7a3e), x, 0, 0, g); b.rotation.z = Math.PI/2; });
    for(let k=0;k<4;k++){
      const pv = group(0,0,0,g); pv.rotation.x = Math.PI/4 + k*Math.PI/2;
      const st = add(box(1.25, 0.10, 0.012, 0.004), WHITE, -0.1, r + 0.04, 0, pv); st.name = 'mica-strake';
      const fin = K.extrude([[0,0],[-0.22,0],[-0.24,0.17],[-0.12,0.17]], 0.014, WHITE, 0, pv, 0.003);
      fin.position.set(-L/2 + 0.36, r - 0.01, 0); fin.name = 'mica-fin';
    }
    return g;
  }
  // launch rail under a pylon (top yTop) carrying a missile whose top touches the rail
  function rail(xf, xa, yTop, z){
    add(box(xf - xa, 0.07, 0.09, 0.015), GREYF, (xf + xa)/2, yTop - 0.03, z).name = 'launch-rail';
    add(box(xf - xa - 0.2, 0.03, 0.06, 0.01), STEEL, (xf + xa)/2, yTop - 0.075, z).name = 'rail-shoe';
    return yTop - 0.09;
  }
  // fuel tank (lathe), nose at +x
  function tank(xc, y, z, L, R){
    const pr = []; const N = 16;
    for(let k=0;k<=N;k++){ const t = k/N; const x = -L/2 + t*L; const f = t < 0.28 ? Math.sqrt(1 - Math.pow((0.28 - t)/0.28, 2)) : (t > 0.7 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.7)/0.3, 2))) : 1);
      pr.push(new THREE.Vector2(Math.max(0.004, R*f), x)); }
    const g = new THREE.LatheGeometry(pr, 24); g.rotateZ(-Math.PI/2);
    const m = add(g, GREY, xc, y, z); m.name = 'tank';
    [-0.12, 0.2].forEach(f => { const rr = R*0.995; const b = add(new THREE.TorusGeometry(rr, 0.012, 5, 24), LINE, xc + f*L, y, z); b.rotation.y = Math.PI/2; });
    add(cyl(0.05, 0.05, 0.03, 10), STEEL, xc + 0.1*L, y + R - 0.005, z).name = 'filler-cap';
    return m;
  }
  // SCALP EG cruise missile, nose at +x
  function scalp(xn, yTop, z){
    const L = 5.1, W = 0.315, H = 0.48, xc = xn - L/2, yc = yTop - H/2;
    const sec = (x, w, h, ch) => [[x, yc + h/2, z + w - ch], [x, yc + h/2, z - w + ch], [x, yc + h/2 - ch, z - w], [x, yc - h/2 + ch, z - w], [x, yc - h/2, z - w + ch*0.6], [x, yc - h/2, z + w - ch*0.6], [x, yc - h/2 + ch, z + w], [x, yc + h/2 - ch, z + w]];
    const rings = [sec(xn, 0.03, 0.05, 0.01), sec(xn - 0.25, 0.14, 0.2, 0.05), sec(xn - 0.6, 0.25, 0.36, 0.08), sec(xn - 1.1, W, H, 0.1), sec(xn - 4.3, W, H, 0.1), sec(xn - 4.85, 0.22, 0.36, 0.08), sec(xn - L, 0.13, 0.2, 0.04)];
    loft(rings, SCALPM).name = 'scalp';
    // folded wings lying on top
    add(box(2.4, 0.035, 0.52, 0.01), SCALPM, xc + 0.15, yTop + 0.015, z).name = 'scalp-wing';
    add(box(2.2, 0.012, 0.012, 0), LINE, xc + 0.15, yTop + 0.035, z);
    // tail fins (X)
    for(let k=0;k<4;k++){
      const ang = Math.PI/4 + k*Math.PI/2, pv = group(xn - L + 0.35, yc, z); pv.rotation.x = ang;
      const fin = K.extrude([[0.25,0],[-0.25,0],[-0.3,0.3],[-0.05,0.3]], 0.025, SCALPM, 0, pv, 0.005); fin.position.y = 0.13; fin.name = 'scalp-fin';
    }
    const ex = add(cyl(0.08, 0.1, 0.08, 12), DARK, xn - L - 0.01, yc, z); ex.rotation.z = Math.PI/2;
    // stowed intake fairing underneath, seeker window, panel lines
    add(box(1.2, 0.05, 0.3, 0.02), SCALPM, xc - 0.5, yTop - H - 0.02, z).name = 'scalp-intake';
    add(box(0.2, 0.1, 0.2, 0.02), DARK, xn - 0.32, yc + 0.02, z).name = 'scalp-seeker';
    for(const f of [0.9, 1.9, 2.9, 3.9]) [1,-1].forEach(s => add(box(0.012, H*0.7, 0.01, 0), LINE, xn - f, yc, z + s*W));
    add(box(0.1, 0.1, 0.55, 0.01), M(0x8a7a3e), xn - 1.4, yc, z).name = 'scalp-band';
  }

  // ---------- underwing stations ----------
  [[WR, 1], [WL, -1]].forEach(([S, sd]) => {
    // inner heavy pylon: SCALP
    { const z = 2.1*sd, yb = wingPylon(S, -0.35, -3.6, z, 0.24, 0.16); swayBraces(-2.0, yb, z, 0.3); scalp(0.35, yb - 0.04, z); }
    // middle wet pylon: 2000 l tank
    { const z = 3.1*sd, yb = wingPylon(S, -1.35, -4.0, z, 0.22, 0.15); swayBraces(-2.6, yb, z, 0.33); tank(-2.2, yb - 0.05 - 0.36, z, 5.0, 0.36); }
    // outer light pylon: MICA EM on rail
    { const z = 4.15*sd, yb = wingPylon(S, -2.35, -4.1, z, 0.16, 0.12); const yr = rail(-2.5, -4.1, yb, z); mica(-1.25, yr - 0.08, z, 'EM'); }
    // wingtip rail: MICA IR
    { const tipX0 = -3.25, tipX1 = -4.65, y = 1.70;
      add(box(tipX0 - tipX1, 0.12, 0.12, 0.02), GREYF, (tipX0 + tipX1)/2, y, 5.19*sd).name = 'tip-rail';
      const nose = add(cyl(0.01, 0.06, 0.35, 10), GREYF, tipX0 + 0.17, y, 5.19*sd); nose.rotation.z = -Math.PI/2;
      add(box(tipX0 - tipX1 - 0.2, 0.06, 0.05, 0.01), STEEL, (tipX0 + tipX1)/2, y, 5.25*sd).name = 'tip-rail-shoe';
      mica(-2.2, y, 5.32*sd, 'IR');
      // navigation light on rail
      add(box(0.08, 0.05, 0.04, 0.01), sd > 0 ? GRNL : REDL, tipX0 - 0.3, y + 0.07, 5.19*sd).name = 'nav-light';
    }
    // rear fuselage MICA EM
    { const z = 0.92*sd, xf = -3.4, xa = -5.4;
      const top = []; for(let k=0;k<=6;k++){ const x = lerp(xa, xf, k/6); top.push([x, bodyYbelow(x, Math.abs(z)) + 0.05]); }
      const yb = Math.min(...top.map(p => p[1])) - 0.17;
      K.extrude([...top, [xf - 0.15, yb], [xa + 0.15, yb]], 0.12, GREYF, z, undefined, 0.02).name = 'fus-pylon';
      const yr = rail(xf - 0.1, xa + 0.1, yb, z); mica(-2.95, yr - 0.08, z, 'EM');
    }
  });
  // centreline 1250 l tank
  { const xf = 0.0, xa = -2.6, top = []; for(let k=0;k<=8;k++){ const x = lerp(xa, xf, k/8); top.push([x, bodyYbelow(x, 0.001) + 0.05]); }
    const yb = Math.min(...top.map(p => p[1])) - 0.2;
    K.extrude([...top, [xf - 0.2, yb], [xa + 0.3, yb]], 0.16, GREYF, 0, undefined, 0.02).name = 'centre-pylon';
    swayBraces(-1.3, yb, 0, 0.3); tank(-1.3, yb - 0.05 - 0.31, 0, 4.3, 0.31); }

  // ---------- nose sensors, probe ----------
  // fixed refuelling probe, starboard, ahead of the windscreen
  { const P = [[3.85, 0, 0.47], [4.4, 0, 0.45], [5.2, 0, 0.42], [5.95, 0, 0.385]];
    const ys = [2.70, 2.75, 2.79, 2.81]; P.forEach((p,i) => p[1] = ys[i]);
    tube(P, [0.055, 0.05, 0.045, 0.04], GREYF, 10).name = 'refuel-probe';
    const tip = add(cyl(0.055, 0.04, 0.12, 10), STEEL, 6.0, 2.81, 0.385); tip.rotation.z = -Math.PI/2; tip.name = 'probe-nozzle';
    // base fairing down to the skin
    for(let k=0;k<5;k++){ const x = 3.85 + k*0.17; const yb = bodyYabove(x, 0.46); const h = ys[0] + (ys[1]-ys[0])*(x-3.85)/0.55 - yb + 0.03;
      add(box(0.19, Math.max(0.05, h), 0.08, 0.02), GREYF, x, yb + h/2 - 0.03, 0.46 - k*0.004).name = 'probe-fairing'; }
  }
  // OSF optronic sensor ahead of the windscreen
  { const x = 5.0, y = bodyYabove(x, 0.01);
    add(box(0.42, 0.2, 0.26, 0.05), GREYF, x, y + 0.06, 0).name = 'osf';
    add(box(0.02, 0.1, 0.09, 0.01), GLASS, x + 0.21, y + 0.09, 0.06); add(box(0.02, 0.1, 0.09, 0.01), GLASS, x + 0.21, y + 0.09, -0.06);
  }
  // pitot probes and AoA vanes on the nose sides
  [1,-1].forEach(sd => {
    const s = bodyS(6.2, sd > 0 ? 0.25 : Math.PI - 0.25);
    add(box(0.12, 0.05, 0.04, 0.01), GREYF, s.p.x, s.p.y, s.p.z);
    const pt = add(cyl(0.012, 0.016, 0.35, 8), STEEL, s.p.x + 0.17, s.p.y, s.p.z + sd*0.04); pt.rotation.z = -Math.PI/2; pt.name = 'pitot';
    add(box(0.03, 0.03, 0.06, 0), STEEL, s.p.x + 0.02, s.p.y, s.p.z + sd*0.03);
    const a = bodyS(5.6, sd > 0 ? -0.35 : Math.PI + 0.35);
    add(cyl(0.035, 0.035, 0.02, 10), STEEL, a.p.x, a.p.y, a.p.z).rotation.x = Math.PI/2;
    add(box(0.12, 0.05, 0.012, 0.003), STEEL, a.p.x + 0.05, a.p.y, a.p.z + sd*0.02).name = 'aoa-vane';
    // SPECTRA forward antennas at the canard roots
    const sp = add(box(0.3, 0.12, 0.12, 0.04), DOME, 3.15, 2.02, 0.66*sd); sp.name = 'spectra-front';
  });
  // gun port (starboard intake shoulder)
  { add(box(0.8, 0.12, 0.12, 0.04), GREYF, 0.55, 1.98, 1.0).name = 'gun-fairing';
    const mz = add(cyl(0.035, 0.035, 0.08, 10), DARK, 0.96, 1.98, 1.0); mz.rotation.z = Math.PI/2;
    for(let k=0;k<3;k++) add(box(0.08, 0.02, 0.04, 0), DARK, 0.35 + k*0.12, 2.04, 1.0); }
  // fin tip fairings (SPECTRA) and fin-root air intake
  { const top = lsRaw(FIN, 0, 1, 1), tc = FIN.t.c;
    tube([[top.x + 0.28, 5.285, 0], [top.x + 0.05, 5.29, 0], [top.x - 0.4, 5.295, 0], [top.x - tc*0.75, 5.295, 0], [top.x - tc - 0.25, 5.285, 0]], [0.012, 0.042, 0.048, 0.048, 0.018], GREY, 12).name = 'fin-tip-fairing';
    const cap = add(cyl(0.012, 0.043, 0.2, 12), DOME, top.x + 0.16, 5.287, 0); cap.rotation.z = -Math.PI/2; cap.name = 'fin-tip-radome';
    const rc = add(cyl(0.046, 0.02, 0.18, 12), DOME, top.x - tc - 0.12, 5.288, 0); rc.rotation.z = -Math.PI/2; rc.name = 'fin-tip-rwr';
    const yr = bodyYabove(-2.4, 0.01);
    add(box(0.45, 0.16, 0.22, 0.04), GREYF, -2.45, yr + 0.05, 0).name = 'fin-root-intake';
    add(box(0.02, 0.09, 0.15, 0), DARK, -2.22, yr + 0.08, 0);
  }
  // blade antennas and beacons
  [[0.6, 1], [-1.0, 1], [-3.8, 1], [1.6, -1], [-3.9, -1]].forEach(([x, up], i) => {
    const y = up > 0 ? bodyYabove(x, 0.001) : bodyYbelow(x, 0.001);
    add(box(0.16, 0.025, 0.06, 0.01), GREYF, x, y, 0);
    const bl = K.extrude([[0.08,0],[-0.08,0],[-0.14, up*0.2],[-0.06, up*0.2]], 0.02, GREYF, 0, undefined, 0.005); bl.position.set(x, y, 0); bl.name = 'blade-antenna';
  });
  [[-1.8, 1], [0.0, -1]].forEach(([x, up]) => { const y = up > 0 ? bodyYabove(x, 0.001) : bodyYbelow(x, 0.001);
    add(cyl(0.06, 0.07, 0.03, 12), STEEL, x, y, 0); add(new THREE.SphereGeometry(0.05, 10, 6, 0, Math.PI*2, 0, Math.PI/2), REDL, x, y + 0.01*up, 0).rotation.x = up > 0 ? 0 : Math.PI; });
  // arrester hook
  { const y0 = bodyYbelow(-5.0, 0.001); tube([[-5.0, y0 + 0.03, 0], [-5.7, y0 - 0.1, 0], [-6.3, y0 - 0.18, 0]], 0.035, STEEL, 8).name = 'hook';
    add(box(0.12, 0.06, 0.1, 0.01), DARK, -6.33, y0 - 0.18, 0); add(box(0.2, 0.08, 0.14, 0.02), STEEL, -5.0, y0 + 0.01, 0); }
  // ================= STAGE 3: markings and surface detail =================
  const PI = Math.PI;
  const normT = t => { while(t > PI) t -= 2*PI; while(t <= -PI) t += 2*PI; return t; };
  // is the body skin at (x,t) open to view (not under canopy, intakes, wing root, fin, nacelles, bays)?
  function bodyOpen(x, t){
    t = normT(t); const at = Math.abs(t), side = at < PI/2 ? 1 : -1, ts = side > 0 ? t : (t > 0 ? PI - t : -PI - t); // ts: side-relative angle
    if(x > 7.3 || x < -6.5) return false;
    if(x < 4.8 && x > 1.4 && ts > 0.8) return false;                       // canopy
    if(x < 3.05 && x > -1.05 && ts > -1.2 && ts < 0.06) return false;       // intake ducts
    if(x < 1.4 && x > -5.9 && ts > -0.5 && ts < -0.05) return false;        // wing root
    if(x < 3.15 && x > 1.2 && ts > -0.12 && ts < 0.22) return false;        // canards
    if(x < -2.3 && ts > 1.25) return false;                                  // fin root
    if(x < -3.9 && ts < -0.05) return false;                                 // nacelles
    if(x < 4.55 && x > 2.85 && ts < -1.15) return false;                     // nose gear bay / doors
    if(x < 0.1 && x > -2.7 && ts < -1.45) return false;                      // centre pylon
    if(x < -3.3 && x > -5.5 && ts < -0.6 && ts > -1.3) return false;         // rear pylons
    if(x < 1.0 && x > 0.0 && ts > -0.1 && ts < 0.2 && side > 0) return false; // gun
    return true;
  }
  const surfOK = (x0, x1, t0, t1) => { for(let i=0;i<=3;i++) for(let j=0;j<=3;j++) if(!bodyOpen(lerp(x0,x1,i/3), lerp(t0,t1,j/3))) return false; return true; };
  function fastener(p, n, r=0.011){ const f = add(cyl(r, r, 0.012, 6), FAST, p.x, p.y, p.z); orient(f, n); f.name = 'fastener'; return f; }

  // ---- team colour: segmented band along both fuselage sides ----
  for(let x = 1.15; x > -5.2; x -= 0.72){
    bodyPatch(x, x - 0.56, 0.08, 0.40, team, -0.005, 0.016).name = 'team-band';
    bodyPatch(x, x - 0.56, PI - 0.40, PI - 0.08, team, -0.005, 0.016).name = 'team-band';
  }
  // ---- team colour: band on each side of the fin (and across the rudder) ----
  [1,-1].forEach(sd => {
    lsPatch(FIN, 0.02, RUD - 0.005, 0.50, 0.62, sd, team, -0.004, 0.012).name = 'team-fin';
    lsPatch(FIN, RUD + 0.015, 0.97, 0.50, 0.62, sd, team, -0.004, 0.01).name = 'team-rudder';
  });
  // wingtip bands (upper surface)
  WINGS.forEach(S => lsPatch(S, 0.03, HINGE - 0.005, 0.90, 0.965, 1, team, -0.004, 0.011).name = 'team-wingtip');

  // ---- fuselage panel lines (frames) with fastener rows ----
  const FRAMES = [6.95, 5.65, 4.95, 3.35, 2.55, 1.3, 0.45, -0.55, -1.55, -2.55, -3.55, -4.55, -5.5];
  FRAMES.forEach(x => {
    const dt = 0.22;
    for(let t = -PI; t < PI - 0.01; t += dt){
      if(!surfOK(x - 0.01, x + 0.01, t, t + dt)) continue;
      bodyPatch(x - 0.011, x + 0.011, t, t + dt, LINE, -0.004, 0.0075, 2, 4).name = 'panel-line';
      if(x < 6.5) for(const f of [0.17, 0.5, 0.83]){ const s = bodyS(x - 0.045, t + dt*f); fastener(s.p, s.n); }
    }
  });
  // longitudinal lines
  [0.5, 1.12, PI - 1.12, PI - 0.5, -1.3, -1.84, PI + 1.3 - 2*PI, 0.08, PI - 0.08].forEach(t => {
    for(let i=0;i<FRAMES.length-1;i++){
      const x0 = FRAMES[i] - 0.03, x1 = FRAMES[i+1] + 0.03; if(x0 > 6.0) continue;
      if(!surfOK(x0, x1, t - 0.008, t + 0.008)) continue;
      bodyPatch(x0, x1, t - 0.009, t + 0.009, LINE, -0.004, 0.0075, 0, 2).name = 'panel-line';
    }
  });
  // raised access panels with corner fasteners
  const PANELS = [
    [6.6, 6.15, 0.35, 0.75], [6.6, 6.15, PI-0.75, PI-0.35], [5.35, 5.0, -0.6, -0.15], [5.35, 5.0, PI+0.15, PI+0.6],
    [4.55, 3.95, -0.75, -0.25], [4.55, 3.95, PI+0.25, PI+0.75], [4.4, 3.7, 0.25, 0.62], [4.4, 3.7, PI-0.62, PI-0.25],
    [1.15, 0.6, 0.55, 1.0], [1.15, 0.6, PI-1.0, PI-0.55], [0.3, -0.4, 0.6, 1.0], [0.3, -0.4, PI-1.0, PI-0.6],
    [-0.7, -1.4, 1.2, 1.5], [-0.7, -1.4, PI-1.5, PI-1.2], [-1.7, -2.4, 0.6, 1.05], [-1.7, -2.4, PI-1.05, PI-0.6],
    [-2.7, -3.4, 0.45, 0.9], [-2.7, -3.4, PI-0.9, PI-0.45], [-3.7, -4.4, 0.6, 1.1], [-3.7, -4.4, PI-1.1, PI-0.6],
    [-4.7, -5.35, 0.4, 0.95], [-4.7, -5.35, PI-0.95, PI-0.4], [-1.7, -2.4, -2.9, -2.55], [-1.7, -2.4, -0.6, -0.25],
    [-0.75, -1.4, -0.4, -0.15], [-0.75, -1.4, -3.0, -2.75], [2.4, 1.6, -1.9, -1.4], [-3.7, -4.4, 1.32, 1.82],
  ];
  PANELS.forEach(([x0, x1, t0, t1]) => {
    if(!surfOK(x0, x1, t0, t1)) return;
    bodyPatch(x0, x1, t0, t1, GREYD, -0.004, 0.009).name = 'access-panel';
    for(const [x, t] of [[x0-0.05, t0+0.04], [x0-0.05, t1-0.04], [x1+0.05, t0+0.04], [x1+0.05, t1-0.04], [(x0+x1)/2, t0+0.04], [(x0+x1)/2, t1-0.04]]){ const s = bodyS(x, t, 0.004); fastener(s.p, s.n, 0.01); }
  });
  // louvred vents on the rear fuselage
  [1,-1].forEach(sd => { for(let k=0;k<6;k++){ const x = -3.0 - k*0.12; const t0 = sd > 0 ? 0.95 : PI - 1.1; bodyPatch(x, x - 0.05, t0, t0 + 0.15, DARK, -0.004, 0.008, 2, 3).name = 'louvre'; } });
  // formation light strips
  [1,-1].forEach(sd => {
    const FL = M(0xd8e8a0, {emissive:0x303a10, roughness:0.4});
    bodyPatch(5.3, 4.95, sd > 0 ? 0.05 : PI - 0.12, sd > 0 ? 0.12 : PI - 0.05, FL, -0.003, 0.01).name = 'formation-light';
    bodyPatch(-5.0, -5.5, sd > 0 ? 0.5 : PI - 0.58, sd > 0 ? 0.58 : PI - 0.5, FL, -0.003, 0.01).name = 'formation-light';
    lsPatch(FIN, 0.08, 0.5, 0.8, 0.84, sd, FL, -0.003, 0.009).name = 'formation-light';
  });
  // boarding steps (port side, below the canopy)
  [[2.9, -0.45], [2.9, -0.15], [3.6, 0.25]].forEach(([x, ts]) => bodyPatch(x, x - 0.18, PI - ts - 0.05, PI - ts + 0.05, DARK, -0.004, 0.009, 2, 2).name = 'step');

  // ---- wing panel lines and fasteners ----
  WINGS.forEach(S => {
    [1, -1].forEach(side => {
      const ribs = [0.08, 0.26, 0.44, 0.62, 0.8, 0.95], spars = [0.12, 0.38, 0.62];
      for(const u of spars) for(let i=0;i<ribs.length-1;i++) lsPatch(S, u - 0.004, u + 0.004, ribs[i], ribs[i+1], side, LINE, -0.003, 0.007, 2, 0).name = 'wing-line';
      for(const v of ribs.slice(1, -1)) for(let i=0;i<spars.length;i++){ const u0 = spars[i], u1 = i < spars.length-1 ? spars[i+1] : HINGE - 0.01; lsPatch(S, u0, u1, v - 0.003, v + 0.003, side, LINE, -0.003, 0.007, 0, 2).name = 'wing-line'; }
      // leading-edge slat line (two slats) and hinge line
      if(side > 0){ lsPatch(S, 0.07, 0.075, 0.30, 0.62, 1, LINE, -0.003, 0.007).name = 'slat-line'; lsPatch(S, 0.07, 0.075, 0.63, 0.97, 1, LINE, -0.003, 0.007).name = 'slat-line'; }
      // fastener rows along spars
      const fu = [0.12, 0.38, 0.62];
      if(side > 0) for(const v of ribs.slice(1, -1)) for(let u=0.15; u<0.84; u+=0.055){ const q = lsS(S, u, v + 0.012, 1, 0.002); fastener(q.p, q.n, 0.009); }
      for(const u of fu) for(let v=0.1; v<0.94; v += 0.042){ const q = lsS(S, u + 0.015, v, side, 0.002); fastener(q.p, q.n, 0.01); }
    });
    // elevon actuator fairings under the wing
    for(const z of [1.6, 2.7, 3.6, 4.6]){
      const zz = z*Math.sign(S.t.z), [u, v] = lsUV(S, 0, zz), x = lerp(S.r.x, S.t.x, v) - HINGE*lerp(S.r.c, S.t.c, v);
      const y = lsRaw(S, HINGE, v, -1).y;
      add(box(0.75, 0.09, 0.1, 0.03), GREYF, x + 0.05, y - 0.03, zz).name = 'actuator-fairing';
      add(box(0.25, 0.05, 0.06, 0.015), STEEL, x - 0.35, y - 0.04, zz);
    }
    // static dischargers on the outer elevon trailing edge
    for(const z of [3.6, 4.2, 4.8]){
      const zz = z*Math.sign(S.t.z), [, v] = lsUV(S, 0, zz), x = lerp(S.r.x, S.t.x, v) - lerp(S.r.c, S.t.c, v);
      const d = add(cyl(0.006, 0.008, 0.16, 5), DARK, x - 0.05, lerp(S.r.y, S.t.y, v), zz); d.rotation.z = PI/2; d.name = 'static-discharger';
    }
    // main gear bay (primer) under the wing root
    const sd = Math.sign(S.t.z), [u0, v0] = lsUV(S, -0.7, 1.25*sd), [u1, v1] = lsUV(S, -2.25, 1.75*sd);
    lsPatch(S, u0, u1, v0, v1, -1, BAY, -0.003, 0.006).name = 'main-bay';
    // hinge line across both elevons (upper)
    lsPatch(S, HINGE + 0.004, HINGE + 0.012, 0.035, 0.53, 1, LINE, -0.003, 0.007).name = 'hinge-line';
    lsPatch(S, HINGE + 0.004, HINGE + 0.012, 0.55, 0.97, 1, LINE, -0.003, 0.007).name = 'hinge-line';
  });
  // canard panel lines and pivot fairings
  CANS.forEach(S => {
    [1, -1].forEach(side => {
      lsPatch(S, 0.15, 0.155, 0.08, 0.95, side, LINE, -0.003, 0.007).name = 'canard-line';
      lsPatch(S, 0.6, 0.605, 0.08, 0.95, side, LINE, -0.003, 0.007).name = 'canard-line';
      lsPatch(S, 0.15, 0.6, 0.5, 0.505, side, LINE, -0.003, 0.007).name = 'canard-line';
      for(let v=0.12; v<0.92; v+=0.08){ const q = lsS(S, 0.38, v, side, 0.002); fastener(q.p, q.n, 0.009); }
    });
    const sd = Math.sign(S.t.z);
    const pf = add(new THREE.SphereGeometry(0.16, 12, 8), GREY, 2.1, 2.12, 0.64*sd); pf.scale.set(2.6, 0.7, 0.7); pf.name = 'canard-pivot-fairing';
  });
  // fin panel lines and fasteners
  [1, -1].forEach(side => {
    for(const v of [0.22, 0.42, 0.72]) lsPatch(FIN, 0.04, RUD - 0.01, v, v + 0.006, side, LINE, -0.003, 0.007).name = 'fin-line';
    for(const u of [0.12, 0.45]) lsPatch(FIN, u, u + 0.006, 0.04, 0.96, side, LINE, -0.003, 0.007).name = 'fin-line';
    lsPatch(FIN, RUD + 0.002, RUD + 0.01, 0.04, 0.74, side, LINE, -0.003, 0.007).name = 'rudder-hinge';
    for(let v=0.06; v<0.95; v+=0.05){ const q = lsS(FIN, 0.135, v, side, 0.002); fastener(q.p, q.n, 0.01); const q2 = lsS(FIN, 0.465, v, side, 0.002); fastener(q2.p, q2.n, 0.01); }
  });
  for(const v of [0.3, 0.55]){ const p = lsRaw(FIN, 1, v, 1); const d = add(cyl(0.006, 0.008, 0.16, 5), DARK, p.x - 0.06, p.y, 0); d.rotation.z = PI/2; d.name = 'static-discharger'; }
  // canopy details: rear-view mirrors on the arch, canopy hinge, internal bow
  [-0.22, 0, 0.22].forEach(z => { const r = canoRing(3.8, 1.05), j = Math.round((1 - Math.acos(Math.max(-1, Math.min(1, z/0.47)))/PI)*20), p = r[Math.max(0, Math.min(20, 20 - j))];
    add(box(0.05, 0.04, 0.12, 0.01), DARK, 3.74, p[1] - 0.01, z).name = 'mirror'; });
  canoBand(2.45, 2.4, 1.015, GREYF).name = 'canopy-bow';
  [1,-1].forEach(sd => { const r = canoRing(1.7); const p = r[sd > 0 ? 0 : 20]; add(box(0.2, 0.08, 0.06, 0.02), STEEL, 1.6, p[1] + 0.06, p[2]*1.02).name = 'canopy-hinge'; });
  // intake details: bleed slots and lower lip strake
  [1,-1].forEach(sd => {
    for(let k=0;k<4;k++) add(box(0.12, 0.012, 0.05, 0), DARK, 2.55 - k*0.18, 1.985, 0.95*sd).name = 'bleed-slot';
    add(box(1.6, 0.03, 0.05, 0.01), GREYF, 2.3, 1.15, 0.9*sd).name = 'intake-strake';
  });
  // nose gear hydraulic lines; main gear brake lines and torque links
  { const yb = bodyYbelow(3.45, 0.001); tube([[3.39, yb, 0.08], [3.39, 0.95, 0.08], [3.42, 0.55, 0.06]], 0.012, DARK, 5).name = 'hyd-line'; }
  [1,-1].forEach(sd => {
    const zl = 1.55*sd;
    tube([[-1.93, 1.4, zl - 0.07*sd], [-1.93, 0.75, zl - 0.07*sd], [-2.2, 0.47, zl - 0.12*sd]], 0.012, DARK, 5).name = 'brake-line';
    add(box(0.16, 0.035, 0.05, 0.01), STEEL, -2.06, 0.78, zl - 0.09*sd).rotation.z = 0.7;
    add(box(0.16, 0.035, 0.05, 0.01), STEEL, -2.06, 0.62, zl - 0.09*sd).rotation.z = -0.7;
  });
  // fuel dump / vent at the tail cone end and brake-chute door line
  { const v = add(cyl(0.03, 0.03, 0.06, 8), DARK, -7.6, 2.25, 0); v.rotation.z = PI/2; }
}});
