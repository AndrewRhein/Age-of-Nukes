// Mil Mi-26 "Halo" super-heavy transport helicopter. Built from scratch for the RTS roster.
// Axes: +X nose, +Y up, +Z starboard. Units: metres. Nose at x = 12, fin trailing edge at x = -21.7.
registerVehicle({ id:'mi26', name:'Mil Mi-26 (Halo)', nation:'Russia', role:'Super-heavy transport helicopter', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, camo, M, mats} = K;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  const SM = {flatShading:false};
  const TEAM = mats.team;

  // ---------- materials ----------
  const skin   = camo(['#5d6842','#968759','#4e4130'], {scale:0.22, seed:11, flatShading:false});
  const skinF  = camo(['#5d6842','#968759','#4e4130'], {scale:0.22, seed:11});           // flat parts (fin, stab)
  const belly  = paint(0x9fb2ba, SM);
  const seamM  = M(0x353b2a, SM);
  const panelM = paint(0x56603d, SM);
  const greyM  = paint(0x6f746d, SM);
  const bladeM = paint(0x4b5049, SM);
  const bladeD = paint(0x3d423d, SM);
  const glass  = M(0x23506b, {roughness:0.25, flatShading:false});
  const glassD = M(0x17303f, {roughness:0.3, flatShading:false});
  const frameM = M(0x3f4733, SM);
  const steel  = M(0x4a4e4f, {roughness:0.6, flatShading:false});
  const steelL = M(0x7d8284, {roughness:0.5, flatShading:false});
  const darkM  = M(0x222322, SM);
  const rubber = M(0x1a1a1a, SM);
  const hubM   = paint(0x5a6345, SM);
  const lampM  = mats.lamp, redM = M(0xb02a1c, {flatShading:false}), grnM = M(0x2aa04a, {flatShading:false});
  const yelM   = M(0xd8b030, SM), whiteM = M(0xe8e6dc, SM);

  // ---------- small math helpers ----------
  // monotone cubic interpolation (Fritsch-Carlson) so plateaus stay flat
  function mono(xs, ys){
    const n = xs.length, d = [], m = new Array(n).fill(0);
    for(let i=0;i<n-1;i++) d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
    m[0] = d[0]; m[n-1] = d[n-2];
    for(let i=1;i<n-1;i++) m[i] = (d[i-1]*d[i] <= 0) ? 0 : (d[i-1]+d[i])/2;
    for(let i=0;i<n-1;i++){
      if(d[i] === 0){ m[i] = 0; m[i+1] = 0; continue; }
      const a = m[i]/d[i], b = m[i+1]/d[i], s = a*a + b*b;
      if(s > 9){ const t = 3/Math.sqrt(s); m[i] = t*a*d[i]; m[i+1] = t*b*d[i]; }
    }
    return x => {
      if(x <= xs[0]) return ys[0];
      if(x >= xs[n-1]) return ys[n-1];
      let i = 0; while(x > xs[i+1]) i++;
      const h = xs[i+1]-xs[i], t = (x-xs[i])/h, t2 = t*t, t3 = t2*t;
      return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h*m[i+1];
    };
  }
  // simple indexed mesh builder with outward-facing winding
  function MB(){
    const pos = [], idx = [];
    const P = i => V3(pos[i*3], pos[i*3+1], pos[i*3+2]);
    return {
      v(p){ pos.push(p.x, p.y, p.z); return pos.length/3 - 1; },
      t(a,b,c,ref){
        const A = P(a), B = P(b), C = P(c);
        const n = B.clone().sub(A).cross(C.clone().sub(A));
        if(n.lengthSq() < 1e-14) return;
        if(n.dot(ref) < 0) idx.push(a,c,b); else idx.push(a,b,c);
      },
      geo(){
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const uv = new Float32Array(pos.length/3*2);
        for(let i=0;i<pos.length/3;i++){ uv[i*2] = pos[i*3] + 0.5*pos[i*3+2]; uv[i*2+1] = pos[i*3+1] + 0.7*pos[i*3+2]; }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
      }
    };
  }
  // lofted body from sections [x, yBottom, yTop, halfWidth, exponent, zCentre]
  function loft(secs, mat, opt={}){
    secs = secs.slice().sort((a,b) => a[0]-b[0]);
    const X = secs.map(s => s[0]);
    const f = k => mono(X, secs.map(s => s[k] === undefined ? 0 : s[k]));
    const fyb = f(1), fyt = f(2), fw = f(3), fn = f(4), fz = f(5);
    const x0 = X[0], x1 = X[X.length-1];
    function base(x, t){
      const yb = fyb(x), yt = fyt(x), w = fw(x), e = 2/fn(x), c = Math.cos(t), s = Math.sin(t);
      const cz = Math.sign(c)*Math.pow(Math.abs(c), e), sy = Math.sign(s)*Math.pow(Math.abs(s), e);
      return V3(x, (yb+yt)/2 + (yt-yb)/2*sy, fz(x) + w*cz);
    }
    function centre(x){ return V3(x, (fyb(x)+fyt(x))/2, fz(x)); }
    function normal(x, t){
      const h = 0.01;
      const dx = base(Math.min(x1, x+h), t).sub(base(Math.max(x0, x-h), t));
      const dt = base(x, t+h).sub(base(x, t-h));
      const n = dt.clone().cross(dx);
      if(n.lengthSq() < 1e-12) return base(x,t).sub(centre(x)).normalize();
      n.normalize();
      if(n.dot(base(x,t).sub(centre(x))) < 0) n.negate();
      return n;
    }
    const L = {
      x0, x1, base, normal, centre,
      P(x, t, off=0){ return base(x, t).add(normal(x, t).multiplyScalar(off)); },
      yb:fyb, yt:fyt, w:fw, zc:fz,
    };
    const N = opt.N || 48, step = opt.step || 0.2;
    const xs = []; for(let x=x0; x<x1; x+=step) xs.push(x); xs.push(x1);
    const mb = MB(), rings = [];
    xs.forEach(x => { const r = []; for(let i=0;i<N;i++){ r.push(mb.v(base(x, i/N*Math.PI*2))); } rings.push(r); });
    for(let k=0;k<xs.length-1;k++){
      const xm = (xs[k]+xs[k+1])/2;
      for(let i=0;i<N;i++){
        const j = (i+1)%N, ref = base(xm, (i+0.5)/N*Math.PI*2).sub(centre(xm));
        mb.t(rings[k][i], rings[k+1][i], rings[k+1][j], ref);
        mb.t(rings[k][i], rings[k+1][j], rings[k][j], ref);
      }
    }
    const g = mb.geo();
    const mesh = add(g, mat);
    // flat end caps (separate so they don't smear the normals)
    [[x0, -1], [x1, 1]].forEach(([x, dir]) => {
      if(fw(x) < 0.02) return;
      const cb = MB(), c = cb.v(centre(x)), r = [];
      for(let i=0;i<N;i++) r.push(cb.v(base(x, i/N*Math.PI*2)));
      for(let i=0;i<N;i++) cb.t(c, r[i], r[(i+1)%N], V3(dir,0,0));
      add(cb.geo(), mat);
    });
    L.mesh = mesh;
    return L;
  }
  // a thin shell that follows a loft's surface between x0..x1 and angle t0..t1, from offset d0 to d1
  function patch(L, xa, xb, ta, tb, d0, d1, mat, nx, nt){
    nx = nx || Math.max(1, Math.ceil(Math.abs(xb-xa)/0.25));
    nt = nt || Math.max(1, Math.ceil(Math.abs(tb-ta)/0.08));
    const mb = MB(), T = [], B = [];
    for(let i=0;i<=nx;i++){ const tr = [], br = [];
      for(let j=0;j<=nt;j++){
        const x = xa + (xb-xa)*i/nx, t = ta + (tb-ta)*j/nt;
        tr.push(mb.v(L.P(x, t, d1))); br.push(mb.v(L.P(x, t, d0)));
      } T.push(tr); B.push(br); }
    const xm = (xa+xb)/2, tm = (ta+tb)/2, nm = L.normal(xm, tm), cen = L.P(xm, tm, (d0+d1)/2);
    for(let i=0;i<nx;i++) for(let j=0;j<nt;j++){
      const n = L.normal(xa+(xb-xa)*(i+0.5)/nx, ta+(tb-ta)*(j+0.5)/nt);
      mb.t(T[i][j], T[i+1][j], T[i+1][j+1], n); mb.t(T[i][j], T[i+1][j+1], T[i][j+1], n);
      const ni = n.clone().negate();
      mb.t(B[i][j], B[i+1][j], B[i+1][j+1], ni); mb.t(B[i][j], B[i+1][j+1], B[i][j+1], ni);
    }
    // walls with their own vertices (flat)
    const wall = (a, b) => {
      for(let k=0;k<a.length-1;k++){
        const q = [mb.v(V3().fromArray(a[k])), mb.v(V3().fromArray(a[k+1])), mb.v(V3().fromArray(b[k+1])), mb.v(V3().fromArray(b[k]))];
        const mid = V3().fromArray(a[k]).add(V3().fromArray(b[k+1])).multiplyScalar(0.5);
        const ref = mid.sub(cen);
        mb.t(q[0], q[1], q[2], ref); mb.t(q[0], q[2], q[3], ref);
      }
    };
    const pt = (x, t, d) => L.P(x, t, d).toArray();
    const edge = (fx, ft, n, d) => { const a = []; for(let k=0;k<=n;k++) a.push(pt(fx(k/n), ft(k/n), d)); return a; };
    const X = s => xa + (xb-xa)*s, Tt = s => ta + (tb-ta)*s;
    wall(edge(() => xa, Tt, nt, d1), edge(() => xa, Tt, nt, d0));
    wall(edge(() => xb, Tt, nt, d1), edge(() => xb, Tt, nt, d0));
    wall(edge(X, () => ta, nx, d1), edge(X, () => ta, nx, d0));
    wall(edge(X, () => tb, nx, d1), edge(X, () => tb, nx, d0));
    return add(mb.geo(), mat);
  }
  // place a mesh on a loft's surface: local +Y = surface normal, local +X along the body axis
  const _m = new THREE.Matrix4();
  function stick(L, geo, mat, x, t, off=0, spin=0, parent){
    const n = L.normal(x, t), p = L.P(x, t, off);
    let ax = L.base(Math.min(L.x1, x+0.02), t).sub(L.base(Math.max(L.x0, x-0.02), t));
    ax.sub(n.clone().multiplyScalar(ax.dot(n)));
    if(ax.lengthSq() < 1e-8) ax = V3(1,0,0); ax.normalize();
    const az = ax.clone().cross(n).normalize();
    _m.makeBasis(ax, n, az);
    const mesh = add(geo, mat, p.x, p.y, p.z, parent);
    mesh.quaternion.setFromRotationMatrix(_m);
    if(spin) mesh.rotateY(spin);
    return mesh;
  }
  // cylinder between two points
  function tube(a, b, r, mat, seg=10, r2){
    const d = b.clone().sub(a), len = d.length();
    const m = add(cyl(r2 === undefined ? r : r2, r, len, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize());
    return m;
  }
  const sph = (r, ws=12, hs=8) => new THREE.SphereGeometry(r, ws, hs);
  const PI = Math.PI, H = PI/2;

  // =====================================================================
  // STAGE 1: fuselage pod, rear doors, tail boom, fin, landing gear
  // =====================================================================
  // [x, yBottom, yTop, halfWidth, exponent, zCentre]
  const F = loft([
    [12.05, 1.98, 2.30, 0.12, 2.2],
    [11.95, 1.62, 2.72, 0.62, 2.3],
    [11.75, 1.32, 3.08, 1.00, 2.4],
    [11.35, 1.10, 3.45, 1.38, 2.6],
    [10.70, 0.97, 3.86, 1.70, 2.9],
    [ 9.80, 0.92, 4.25, 1.90, 3.3],
    [ 8.60, 0.90, 4.58, 2.00, 3.7],
    [ 7.20, 0.90, 4.82, 2.05, 4.0],
    [ 5.00, 0.90, 4.88, 2.07, 4.0],
    [-3.40, 0.90, 4.88, 2.07, 4.0],
    [-4.60, 1.00, 4.88, 2.02, 3.8],
    [-6.00, 1.55, 4.86, 1.88, 3.5],
    [-7.40, 2.35, 4.82, 1.58, 3.0],
    [-8.70, 3.05, 4.74, 1.12, 2.6],
    [-10.0, 3.40, 4.66, 0.82, 2.3],
    [-14.0, 3.62, 4.64, 0.60, 2.2],
    [-18.6, 3.90, 4.78, 0.44, 2.2],
    [-19.4, 3.98, 4.84, 0.32, 2.2],
    [-20.15, 4.05, 4.88, 0.215, 2.2],
  ], skin, {N:56, step:0.18});
  F.mesh.name = 'fuselage';
  const tR = 0, tT = H, tL = PI, tB = 3*H;     // right, top, left, bottom angles

  // pale under-surface (classic Soviet light-blue belly)
  patch(F, 11.2, -4.4, tB-0.95, tB+0.95, -0.02, 0.012, belly, 60, 16);

  // ---- fin (swept, the boom rises into it) ----
  const finPts = [[-17.6,4.55],[-18.2,5.05],[-20.0,7.25],[-20.55,7.55],[-21.45,7.55],[-21.75,7.25],[-20.55,4.05],[-19.6,3.72],[-18.6,3.95]];
  const fin = extrude(finPts, 0.42, skinF, 0, undefined, 0.08); fin.name = 'fin';
  // fin leading-edge cuff and tip cap
  // ---- landing gear ----
  function wheel(x, y, z, r, w, treads){
    const g = group(x, y, z);
    const ty = add(cyl(r, r, w, 30), rubber, 0, 0, 0, g); ty.rotation.x = H;
    const sw1 = add(new THREE.TorusGeometry(r*0.86, r*0.09, 6, 26), rubber, 0, 0, w/2-0.02, g);
    const sw2 = add(new THREE.TorusGeometry(r*0.86, r*0.09, 6, 26), rubber, 0, 0, -w/2+0.02, g);
    for(let i=0;i<treads;i++){
      const a = i/treads*PI*2, tb = add(box(0.07, r*2*PI/treads*0.55, w*0.84, 0.015), darkM, Math.cos(a)*(r-0.01), Math.sin(a)*(r-0.01), 0, g);
      tb.rotation.z = a;
    }
    const hub = add(cyl(r*0.56, r*0.56, w+0.05, 20), hubM, 0, 0, 0, g); hub.rotation.x = H;
    [1,-1].forEach(sd => {
      const cap = add(cyl(r*0.26, r*0.3, 0.08, 14), steel, 0, 0, sd*(w/2+0.06), g); cap.rotation.x = H;
      for(let i=0;i<8;i++){ const a = i/8*PI*2; const b = add(cyl(0.028,0.028,0.06,6), steelL, Math.cos(a)*r*0.4, Math.sin(a)*r*0.4, sd*(w/2+0.04), g); b.rotation.x = H; }
    });
    return g;
  }
  // nose gear: twin wheels, raked oleo with torque links
  const NX = 8.5, NR = 0.45;
  [0.3, -0.3].forEach(z => wheel(NX, NR, z, NR, 0.3, 24));
  add(cyl(0.07,0.07,0.86,12), steel, NX, NR, 0).rotation.x = H;                       // axle
  add(box(0.34, 0.5, 0.2), greyM, NX+0.05, NR+0.3, 0);                                   // fork
  tube(V3(NX+0.08, 0.7, 0), V3(NX+0.25, 1.35, 0), 0.075, steelL);                        // piston
  tube(V3(NX+0.2, 1.15, 0), V3(NX+0.32, 1.7, 0), 0.12, greyM);                           // cylinder
  add(box(0.06, 0.28, 0.06), steel, NX+0.24, 0.98, 0.12).rotation.z = -0.5;               // torque links
  add(box(0.06, 0.28, 0.06), steel, NX+0.24, 0.98, -0.12).rotation.z = 0.5;
  tube(V3(NX+0.28, 1.45, 0), V3(NX-0.55, 1.2, 0), 0.05, steel);                          // drag brace
  tube(V3(NX+0.05, 0.85, 0.1), V3(NX+0.4, 1.5, 0.22), 0.03, steel);                       // steering actuator
  add(box(0.7, 0.12, 0.5), steel, NX+0.3, 0.97, 0);                                     // gear mount pad on belly

  // main gear: twin wheels per side on a vertical oleo, V-struts to the belly, upper strut into a fairing
  const GX = -0.45, GZ = 3.58, GR = 0.56;
  const sponsons = [];
  [1, -1].forEach(s => {
    [GZ-0.32, GZ+0.32].forEach(z => wheel(GX, GR, s*z, GR, 0.42, 30));
    add(cyl(0.09,0.09,1.1,12), steel, GX, GR, s*GZ).rotation.x = H;                      // axle
    add(box(0.42, 0.55, 0.14), greyM, GX, GR+0.25, s*GZ);                                 // yoke between wheels
    tube(V3(GX, GR+0.4, s*GZ), V3(GX, 1.95, s*(GZ-0.07)), 0.1, steelL);                          // piston
    tube(V3(GX, 1.75, s*GZ), V3(GX, 3.15, s*2.72), 0.17, greyM);                     // shock-strut cylinder
    add(box(0.07, 0.36, 0.07), steel, GX+0.16, GR+0.95, s*GZ).rotation.z = 0.45;          // torque links
    add(box(0.07, 0.36, 0.07), steel, GX+0.16, GR+1.25, s*GZ).rotation.z = -0.45;
    tube(V3(GX+0.05, GR+0.05, s*(GZ-0.12)), V3(GX+0.9, 1.0, s*1.55), 0.085, greyM);       // V-struts to belly
    tube(V3(GX-0.05, GR+0.05, s*(GZ-0.12)), V3(GX-0.9, 1.0, s*1.55), 0.085, greyM);
    tube(V3(GX, 1.2, s*(GZ-0.05)), V3(GX, 1.1, s*1.6), 0.06, steel);                       // lateral brace
    // sponson: long fairing on the lower fuselage side
    const sp = loft([
      [ 5.8, 1.30, 2.00, 0.05, 2.2, s*1.95],
      [ 5.1, 1.05, 2.30, 0.30, 2.8, s*2.0],
      [ 3.8, 1.00, 2.40, 0.40, 3.4, s*2.02],
      [-0.2, 1.00, 2.40, 0.42, 3.4, s*2.04],
      [-1.4, 1.05, 2.30, 0.36, 3.0, s*2.0],
      [-2.4, 1.30, 2.00, 0.05, 2.2, s*1.95],
    ], skin, {N:28, step:0.25});
    sponsons.push(sp);
    // fairing on the fuselage side that takes the upper end of the shock strut
    const sf = loft([
      [ 0.55, 2.85, 3.25, 0.05, 2.4, s*2.0],
      [ 0.15, 2.72, 3.42, 0.42, 2.8, s*2.28],
      [-1.05, 2.72, 3.42, 0.52, 2.8, s*2.36],
      [-1.55, 2.85, 3.30, 0.05, 2.4, s*2.0],
    ], skin, {N:24, step:0.15});
    sf.mesh.name = 'strut fairing';
  });
  // tail skid / bumper
  tube(V3(-19.4, 3.9, 0), V3(-19.9, 2.75, 0), 0.09, greyM);
  tube(V3(-19.1, 3.95, 0), V3(-19.85, 2.85, 0), 0.06, steel);
  add(box(0.7, 0.12, 0.28), steel, -19.95, 2.72, 0).rotation.z = 0.15;

  // =====================================================================
  // STAGE 2: engines, gearbox fairing, rotors, stabiliser
  // =====================================================================
  const nac = [1, -1].map(s => loft([
    [ 8.45, 4.95, 6.02, 0.58, 2.4, s*1.05],
    [ 8.25, 4.45, 6.22, 0.74, 2.8, s*1.05],
    [ 7.20, 4.30, 6.32, 0.79, 3.0, s*1.05],
    [ 2.60, 4.30, 6.32, 0.79, 3.0, s*1.05],
    [ 1.50, 4.35, 6.05, 0.70, 2.8, s*1.05],
    [ 0.95, 4.50, 5.75, 0.52, 2.6, s*1.05],
  ], skin, {N:40, step:0.2}));
  nac.forEach(L => L.mesh.name = 'engine nacelle');
  const GB = loft([
    [ 4.2, 4.60, 5.00, 0.40, 2.6],
    [ 2.6, 4.50, 6.40, 0.85, 3.0],
    [ 0.4, 4.50, 6.62, 1.02, 3.0],
    [-2.0, 4.50, 6.52, 1.02, 3.0],
    [-4.0, 4.50, 6.10, 0.96, 3.0],
    [-6.0, 4.40, 5.40, 0.76, 2.8],
    [-8.0, 4.30, 4.80, 0.45, 2.6],
    [-8.8, 4.30, 4.60, 0.28, 2.4],
  ], skin, {N:44, step:0.2});
  GB.mesh.name = 'gearbox fairing';

  // engine intakes: lip ring, dark duct, splitter bars
  nac.forEach((L, k) => {
    const s = k ? -1 : 1, zc = s*1.05, yc = 5.38;
    const lip = add(new THREE.TorusGeometry(0.55, 0.09, 10, 28), greyM, 8.47, yc, zc); lip.rotation.y = H;
    const duct = add(cyl(0.55, 0.55, 0.1, 28), darkM, 8.42, yc, zc); duct.rotation.z = H;
    const cone = add(new THREE.ConeGeometry(0.22, 0.5, 16), steel, 8.6, yc, zc); cone.rotation.z = -H;
    for(let i=0;i<10;i++){ const b = add(box(0.035, 1.06, 0.035, 0.008), steel, 8.5, yc, zc, undefined); b.rotation.x = i/10*PI; }
    add(new THREE.TorusGeometry(0.33, 0.025, 6, 22), steel, 8.5, yc, zc).rotation.y = H;
  });

  // main rotor mast + hub
  const RX = 0.0, RY = 7.45;
  const mastG = group(RX, 0, 0); mastG.rotation.z = -0.07;   // forward tilt
  add(cyl(0.32, 0.4, 1.4, 20), steel, 0, 6.45, 0, mastG);
  const hubG = group(0, RY, 0, mastG);
  add(cyl(0.62, 0.7, 0.55, 24), steel, 0, 0, 0, hubG);
  add(cyl(0.45, 0.6, 0.28, 24), greyM, 0, 0.4, 0, hubG);
  add(new THREE.SphereGeometry(0.42, 18, 8, 0, PI*2, 0, H), greyM, 0, 0.54, 0, hubG);
  // swashplate
  add(cyl(0.95, 0.95, 0.12, 28), steelL, 0, -0.72, 0, hubG);
  add(cyl(0.8, 0.85, 0.12, 28), steel, 0, -0.86, 0, hubG);
  const NB = 8, BR0 = 2.05, BR1 = 16.0, DROOP = 1.25;
  const droop = r => -0.04 - DROOP*Math.pow(Math.max(0, r-BR0)/(BR1-BR0), 2);
  for(let b=0;b<NB;b++){
    const az = (b+0.5)/NB*PI*2;
    const bg = group(0, 0, 0, hubG); bg.rotation.y = az;
    // hub arm, flap hinge, lag damper, pitch horn, pitch link
    add(box(0.9, 0.3, 0.34), steel, 0.95, 0, 0, bg);
    add(cyl(0.13, 0.13, 0.42, 12), steelL, 1.35, 0, 0, bg).rotation.x = H;
    add(box(0.5, 0.24, 0.3), greyM, 1.65, -0.02, 0, bg);
    for(let q=0;q<4;q++) add(cyl(0.035,0.035,0.05,6), steelL, 0.65 + (q>>1)*0.5, 0.17, (q&1 ? 0.1 : -0.1), bg);      // arm bolts
    add(box(0.14, 0.12, 0.16), steel, 0.7, 0.08, 0.24, bg);                    // damper bracket
    add(box(0.14, 0.12, 0.16), steel, 1.6, 0.08, 0.22, bg);
    const dmp = add(cyl(0.075, 0.09, 0.9, 10), steelL, 1.15, 0.08, 0.27, bg); dmp.rotation.z = H;
    add(box(0.42, 0.07, 0.16), steel, 1.05, -0.12, -0.24, bg);                 // pitch horn
    add(cyl(0.035, 0.035, 0.56, 8), steelL, 0.92, -0.4, -0.27, bg);             // pitch link
    add(box(0.12, 0.1, 0.12), steel, 0.92, -0.66, -0.27, bg);                   // swashplate clevis
    // blade root cuff
    add(box(0.55, 0.22, 0.5, 0.05), bladeD, 2.0, -0.03, 0, bg);
    // blade: spar segments along leading edge + trailing-edge pockets
    const SEG = 20, CH = 0.82;
    for(let i=0;i<SEG;i++){
      const ra = BR0 + (BR1-BR0)*i/SEG, rb = BR0 + (BR1-BR0)*(i+1)/SEG;
      const ya = droop(ra), yb = droop(rb), len = Math.hypot(rb-ra, yb-ya), ang = Math.atan2(yb-ya, rb-ra);
      const sp = add(box(len+0.04, 0.13, CH*0.42, 0.03), bladeM, (ra+rb)/2, (ya+yb)/2, -CH*0.25, bg);
      sp.rotation.z = ang;
      const tp = add(box(len-0.05, 0.07, CH*0.56, 0.02), bladeD, (ra+rb)/2, (ya+yb)/2, CH*0.22, bg);
      tp.rotation.z = ang;
      const lb = add(box(len+0.02, 0.09, 0.05, 0.015), steelL, (ra+rb)/2, (ya+yb)/2, -CH*0.47, bg);
      lb.rotation.z = ang;
      if(i === 14 || i === 15){ const tt = add(box(len*0.8, 0.03, 0.12, 0.01), steel, (ra+rb)/2, (ya+yb)/2, CH*0.55, bg); tt.rotation.z = ang; }
    }
    // tip cap
    const ty = droop(BR1);
    add(box(0.3, 0.1, CH*0.95, 0.03), whiteM, BR1+0.1, ty-0.01, 0, bg).rotation.z = Math.atan2(droop(BR1)-droop(BR1-0.5), 0.5);
  }

  // tail rotor (starboard side of fin top)
  const TX = -20.95, TY = 6.95, TZ = 0.78;
  add(cyl(0.34, 0.3, 0.5, 18), greyM, TX, TY, 0.42).rotation.x = H;    // tail gearbox
  add(cyl(0.12, 0.12, 0.4, 12), steel, TX, TY, 0.62).rotation.x = H;   // shaft
  const trG = group(TX, TY, TZ);
  add(cyl(0.32, 0.32, 0.3, 18), steel, 0, 0, 0, trG).rotation.x = H;
  add(new THREE.SphereGeometry(0.24, 14, 8, 0, PI*2, 0, H), greyM, 0, 0, 0.15, trG).rotation.x = H;
  for(let b=0;b<5;b++){
    const a = (54 + b*72)*PI/180;
    const bg = group(0, 0, 0, trG); bg.rotation.z = a;
    add(box(0.5, 0.22, 0.2), steel, 0.45, 0, 0, bg);
    add(box(0.35, 0.3, 0.12), bladeD, 0.85, 0, 0, bg);
    for(let i=0;i<8;i++){
      const ra = 0.95 + i*0.355;
      add(box(0.36, 0.2, 0.08, 0.015), bladeM, ra+0.18, -0.1, 0, bg);          // spar
      add(box(0.33, 0.27, 0.055, 0.012), bladeD, ra+0.18, 0.13, 0, bg);        // trailing pocket
      add(box(0.37, 0.04, 0.085, 0.01), steelL, ra+0.18, -0.21, 0, bg);        // leading-edge strip
    }
    add(cyl(0.025, 0.025, 0.35, 6), steelL, 0.55, -0.2, -0.17, bg).rotation.z = H;  // pitch link
    add(box(0.1, 0.1, 0.12), steel, 0.75, -0.2, -0.12, bg);
    add(box(0.22, 0.5, 0.075, 0.02), whiteM, 3.82, 0.02, 0, bg);
  }

  // horizontal stabiliser on the boom just ahead of the fin
  [1,-1].forEach(s => {
    const st = plate([[-16.4, 0], [-16.9, s*2.75], [-17.95, s*2.75], [-18.5, 0]].map(p => [p[0], p[1]]), 4.25, 4.42, skinF, undefined, 0.04);
    st.name = 'stabiliser';
  });

  // =====================================================================
  // STAGE 3: glazing, doors, windows, panels, systems, markings
  // =====================================================================
  const mir = t => PI - t;                         // mirror an angle to the other side
  // angle on a loft where the surface reaches height y (side: +1 right, -1 left)
  function tAtY(L, x, y, side=1){
    let lo = -H + 0.001, hi = H - 0.001;
    for(let i=0;i<40;i++){ const m = (lo+hi)/2; if(L.base(x, m).y < y) lo = m; else hi = m; }
    const t = (lo+hi)/2; return side > 0 ? t : mir(t);
  }
  const rad = (L, x, t) => Math.max(0.2, L.base(x, t).sub(L.centre(x)).length());
  // thin dark strip along a constant angle (x from xa to xb) or along a constant x (angle ta..tb)
  function seamX(L, xa, xb, t, w=0.035, mat=seamM, h=0.012){ const dt = w/rad(L, (xa+xb)/2, t)/2; return patch(L, xa, xb, t-dt, t+dt, -0.01, h, mat, undefined, 1); }
  function seamT(L, x, ta, tb, w=0.035, mat=seamM, h=0.012){ return patch(L, x-w/2, x+w/2, ta, tb, -0.01, h, mat, 1); }
  function outline(L, xa, xb, ta, tb, w=0.035, mat=seamM, h=0.012){
    seamX(L, xa, xb, ta, w, mat, h); seamX(L, xa, xb, tb, w, mat, h);
    seamT(L, xa, ta, tb, w, mat, h); seamT(L, xb, ta, tb, w, mat, h);
  }
  // a framed window block: glass with frame strips and mullions
  function glazing(L, xa, xb, ta, tb, cols=1, rows=1, fw=0.075, bulge=0.03){
    patch(L, xa, xb, ta, tb, -0.02, bulge, glass);
    const h = bulge + 0.035;
    outline(L, xa, xb, ta, tb, fw, frameM, h);
    for(let c=1;c<cols;c++) seamX(L, xa, xb, ta + (tb-ta)*c/cols, fw*0.8, frameM, h);
    for(let r=1;r<rows;r++) seamT(L, xa + (xb-xa)*r/rows, ta, tb, fw*0.8, frameM, h);
  }
  const latchG = box(0.12, 0.03, 0.05, 0.01), rivG = cyl(0.035, 0.04, 0.03, 6), boltG = cyl(0.045, 0.045, 0.04, 6);

  // ---- cockpit glazing ----
  glazing(F, 11.78, 10.62, 0.62, PI-0.62, 4, 1, 0.08, 0.03);          // windscreen, four panes
  [1,-1].forEach(sd => {
    const T = t => sd > 0 ? t : mir(t);
    const a = T(0.10), b = T(0.56);
    glazing(F, 10.55, 9.25, Math.min(a,b), Math.max(a,b), 2, 1, 0.08, 0.03);      // side windows
    const c = T(-0.30), d = T(0.0);
    patch(F, 10.4, 9.6, Math.min(c,d)+0.02, Math.max(c,d)-0.02, 0.0, 0.14, glass, 4, 4);   // sliding blister
    outline(F, 10.4, 9.6, Math.min(c,d)+0.02, Math.max(c,d)-0.02, 0.07, frameM, 0.16);
    const e = T(-0.98), f = T(-0.42);
    glazing(F, 11.82, 10.75, Math.min(e,f), Math.max(e,f), 2, 1, 0.07, 0.03);     // chin windows
    // windscreen wipers
    const w = stick(F, box(0.5, 0.03, 0.04, 0.01), darkM, 11.05, T(1.15), 0.07, 0.9*sd);
    // pitot tube on a mast
    const pb = F.P(11.0, T(0.48), 0.0);
    tube(pb, V3(pb.x+0.25, pb.y+0.05, pb.z + sd*0.25), 0.03, steel);
    tube(V3(pb.x+0.2, pb.y+0.05, pb.z+sd*0.22), V3(pb.x+1.2, pb.y+0.05, pb.z+sd*0.22), 0.025, steelL, 8);
    add(cyl(0.01, 0.025, 0.12, 8), steelL, pb.x+1.26, pb.y+0.05, pb.z+sd*0.22).rotation.z = -H;
    // landing / search lights under the nose
    const lp = F.P(10.6, tB + sd*0.45, 0.0);
    add(cyl(0.16, 0.16, 0.12, 14), darkM, lp.x, lp.y-0.02, lp.z);
    add(cyl(0.13, 0.13, 0.03, 14), lampM, lp.x, lp.y-0.09, lp.z);
  });
  // weather radar dome in the nose cap

  // ---- crew doors and rear door ----
  function door(xa, xb, ya, yb, sd){
    const ta = tAtY(F, (xa+xb)/2, ya, sd), tb = tAtY(F, (xa+xb)/2, yb, sd);
    const t0 = Math.min(ta,tb), t1 = Math.max(ta,tb);
    outline(F, xa, xb, t0, t1, 0.05);
    // door window
    const wa = tAtY(F, (xa+xb)/2, yb-0.65, sd), wb = tAtY(F, (xa+xb)/2, yb-0.15, sd);
    glazing(F, xa-0.15, xb+0.15, Math.min(wa,wb), Math.max(wa,wb), 1, 1, 0.06, 0.02);
    // handle and hinges
    stick(F, box(0.24, 0.05, 0.05, 0.015), steelL, xa-0.18, tAtY(F, xa-0.18, (ya+yb)/2, sd), 0.03);
    [0.25, 0.75].forEach(k => stick(F, box(0.08, 0.06, 0.16, 0.015), steel, xb+0.02, tAtY(F, xb, ya+(yb-ya)*k, sd), 0.02));
    // kick step below the door
    const sp = F.P((xa+xb)/2, tAtY(F, (xa+xb)/2, ya-0.15, sd), 0);
    add(box(0.55, 0.05, 0.28), steel, sp.x, ya-0.25, sp.z + sd*0.1);
    add(box(0.05, 0.25, 0.05), steel, sp.x-0.24, ya-0.14, sp.z+sd*0.02);
    add(box(0.05, 0.25, 0.05), steel, sp.x+0.24, ya-0.14, sp.z+sd*0.02);
  }
  door(7.95, 6.95, 1.2, 2.95, -1);      // port crew door
  door(7.95, 7.05, 1.2, 2.95, 1);       // starboard crew door
  door(-2.75, -3.75, 1.15, 2.85, -1);   // port rear door

  // ---- cargo hold windows (round portholes) ----
  const holeG = cyl(0.21, 0.21, 0.05, 18), rimG = new THREE.TorusGeometry(0.22, 0.04, 6, 18);
  [5.2, 4.0, 2.8, 1.6, 0.4, -0.8, -2.0, -3.3].forEach(x => [1,-1].forEach(sd => {
    if(sd < 0 && x < -2.4) return;                // port rear door is there
    const t = tAtY(F, x, 3.72, sd);
    stick(F, holeG, glassD, x, t, 0.0);
    const r = stick(F, rimG, frameM, x, t, 0.015); r.rotateX(H);
  }));

  // ---- frames / panel lines on the fuselage ----
  [9.0, 6.2, 3.6, 1.0, -1.6, -4.2].forEach(x => {
    seamT(F, x, tAtY(F, x, 3.0, 1), tAtY(F, x, 3.0, -1));            // over the top
  });
  [1,-1].forEach(sd => {
    const T = t => sd > 0 ? t : mir(t);
    seamX(F, 8.6, -6.5, tAtY(F, 0, 4.35, sd));                        // upper longeron line
    seamX(F, 8.6, -4.6, tAtY(F, 0, 1.25, sd));                        // floor line
    // access panels with quick-release latches, lower forward fuselage
    [[9.4, 8.7], [6.4, 5.95]].forEach(([xa, xb]) => {
      const ta = tAtY(F, (xa+xb)/2, 1.55, sd), tb = tAtY(F, (xa+xb)/2, 2.35, sd);
      outline(F, xa, xb, Math.min(ta,tb), Math.max(ta,tb));
      [0.3, 0.7].forEach(k => stick(F, latchG, steel, xa + (xb-xa)*k, Math.max(ta,tb)*(sd>0?1:1), 0.012));
    });
    // rivet rows along the upper longeron
    for(let x=8.4; x>-6.3; x-=0.42) stick(F, rivG, frameM, x, tAtY(F, x, 4.25, sd), 0.0);
    for(let x=8.4; x>-4.4; x-=0.42) stick(F, rivG, frameM, x, tAtY(F, x, 1.35, sd), 0.0);
  });

  // ---- rear clamshell doors and ramp ----
  const rx0 = -4.75, rx1 = -8.95;
  seamT(F, rx0, tB-1.28, tB+1.28, 0.05);                              // forward edge of the doors
  seamX(F, rx0, rx1, tB-1.28, 0.05); seamX(F, rx0, rx1, tB+1.28, 0.05);   // upper door edges
  seamX(F, rx0, -6.9, tB-0.5, 0.05); seamX(F, rx0, -6.9, tB+0.5, 0.05);   // ramp edges
  seamT(F, -6.9, tB-0.5, tB+0.5, 0.05);                               // ramp end
  seamX(F, -6.9, rx1, tB, 0.05);                                      // clamshell split line
  [1,-1].forEach(sd => {
    for(let i=0;i<4;i++){                                             // door hinge fairings
      const x = rx0 - 0.6 - i*1.0;
      stick(F, box(0.42, 0.1, 0.16, 0.03), greyM, x, tB + sd*1.3, 0.02);
    }
    stick(F, box(1.5, 0.09, 0.12, 0.03), greyM, -5.6, tB + sd*0.55, 0.03);    // ramp actuators
    [-5.0, -6.5].forEach(x => stick(F, box(0.18, 0.05, 0.06, 0.015), steelL, x, tB + sd*0.92, 0.02));
  });
  // ramp extension flaps folded at the ramp end
  [1,-1].forEach(sd => stick(F, box(0.5, 0.06, 0.55, 0.02), greyM, -6.75, tB + sd*0.25, 0.04));

  // ---- belly: cargo hook hatch, antennas, beacon ----
  outline(F, 1.2, -0.6, tB-0.42, tB+0.42, 0.05);
  const hk = F.P(0.3, tB, 0);
  tube(V3(hk.x+0.35, hk.y+0.05, 0), V3(hk.x, hk.y-0.45, 0), 0.035, steel);
  tube(V3(hk.x-0.35, hk.y+0.05, 0), V3(hk.x, hk.y-0.45, 0), 0.035, steel);
  add(new THREE.TorusGeometry(0.11, 0.035, 6, 12, PI*1.4), steelL, hk.x, hk.y-0.55, 0).rotation.z = 0.8;
  add(box(0.18, 0.12, 0.12), darkM, hk.x, hk.y-0.45, 0);
  [[4.5, 0.25], [-2.5, -0.3], [7.5, -0.25]].forEach(([x, dt]) => {
    const b = stick(F, box(0.35, 0.03, 0.03, 0.01), darkM, x, tB+dt, 0.0);
    const bl = stick(F, new THREE.BoxGeometry(0.34, 0.22, 0.03), darkM, x, tB+dt, 0.11);
  });
  stick(F, cyl(0.1, 0.13, 0.08, 12), darkM, 3.0, tB, 0.02);
  stick(F, sph(0.09, 10, 6), redM, 3.0, tB, 0.07);
  // radar altimeter antennas
  [-1.0, -2.0].forEach(x => stick(F, box(0.4, 0.04, 0.4, 0.01), darkM, x, tB+0.6, 0.0));

  // ---- engines: exhausts, cowl panels, louvres, team bands ----
  nac.forEach((L, k) => {
    const s = k ? -1 : 1, zc = s*1.05;
    const out = t => s > 0 ? t : mir(t);        // outboard-side angle
    // exhaust pipe angled outboard
    const e0 = V3(1.55, 5.35, zc + s*0.25), e1 = V3(0.55, 5.2, zc + s*1.15);
    tube(e0, e1, 0.44, darkM, 20, 0.4);
    const dir = e1.clone().sub(e0).normalize();
    const rim = add(new THREE.TorusGeometry(0.44, 0.05, 8, 22), steel, e1.x, e1.y, e1.z);
    rim.quaternion.setFromUnitVectors(V3(0,0,1), dir);
    const ins = add(cyl(0.36, 0.36, 0.06, 18), M(0x0d0d0d), e1.x - dir.x*0.1, e1.y - dir.y*0.1, e1.z - dir.z*0.1);
    ins.quaternion.setFromUnitVectors(V3(0,1,0), dir);
    const cn = add(new THREE.ConeGeometry(0.18, 0.4, 12), steel, e1.x - dir.x*0.15, e1.y - dir.y*0.15, e1.z - dir.z*0.15);
    cn.quaternion.setFromUnitVectors(V3(0,1,0), dir);
    // heat shield plate under the exhaust
    stick(F, box(1.1, 0.03, 0.7, 0.01), steel, 0.9, tAtY(F, 0.9, 4.75, s), 0.0);
    // cowl seams and latches
    [7.6, 6.1, 4.6, 3.1, 1.9].forEach(x => seamT(L, x, out(-0.75), out(1.4) > out(-0.75) ? out(1.4) : out(-0.75), 0.035));
    seamX(L, 7.9, 1.6, out(0.0)); seamX(L, 7.9, 1.6, H);
    [7.6, 6.1, 4.6, 3.1].forEach(x => [0.35, -0.35].forEach(t => {
      for(let q=0;q<3;q++) stick(L, latchG, steel, x - 0.25 - q*0.45, out(t), 0.01);
    }));
    // louvred cooling grille on the outboard side
    for(let i=0;i<12;i++){
      const x = 3.05 - i*0.1;
      stick(L, box(0.04, 0.05, 0.42, 0.01), darkM, x - 0.35, out(0.22), 0.01);
    }
    outline(L, 3.15, 1.95, Math.min(out(-0.05), out(0.5)), Math.max(out(-0.05), out(0.5)), 0.04);
    for(let i=0;i<10;i++) stick(L, box(0.05, 0.05, 0.34, 0.01), darkM, 7.25 - i*0.11, out(0.95), 0.01);
    // fasteners along the top seam
    for(let x=7.7; x>1.8; x-=0.3) stick(L, rivG, frameM, x, H + s*0.18, 0.0);
    for(let x=7.7; x>1.8; x-=0.3) stick(L, rivG, frameM, x, out(-0.15), 0.0);
    // team-colour band on the outboard side of each engine housing
    const ta = out(-0.95), tb = out(1.05);
    patch(L, 5.55, 4.85, Math.min(ta,tb), Math.max(ta,tb), -0.01, 0.03, TEAM);
  });
  // engine bay fire-extinguisher access & intake guards between the nacelles
  for(let i=0;i<8;i++) stick(GB, box(0.05, 0.05, 0.9, 0.01), darkM, 3.7 - i*0.12, H, 0.0);

  // ---- main gearbox fairing: fan intake, louvres, beacon, APU exhaust ----
  const fan = loft([
    [-0.95, 5.65, 6.85, 0.55, 2.0],
    [-1.3, 5.6, 6.9, 0.6, 2.0],
    [-2.6, 5.7, 6.85, 0.55, 2.2],
    [-3.6, 5.8, 6.4, 0.35, 2.2],
  ], skin, {N:32, step:0.15});
  add(new THREE.TorusGeometry(0.55, 0.06, 8, 26), greyM, -0.95, 6.25, 0).rotation.y = H;
  add(cyl(0.52, 0.52, 0.05, 26), darkM, -0.97, 6.25, 0).rotation.z = H;
  for(let i=0;i<10;i++){ const b = add(box(0.03, 1.04, 0.03, 0.005), steel, -0.92, 6.25, 0); b.rotation.x = i/10*PI; }
  add(new THREE.TorusGeometry(0.3, 0.025, 6, 20), steel, -0.92, 6.25, 0).rotation.y = H;
  add(cyl(0.12, 0.12, 0.08, 12), steel, -0.9, 6.25, 0).rotation.z = H;
  [1,-1].forEach(s => {
    const T = t => s > 0 ? t : mir(t);
    for(let g=0; g<3; g++) {
      const x0 = 0.8 - g*1.35;
      for(let i=0;i<9;i++) stick(GB, box(0.045, 0.05, 0.4, 0.01), darkM, x0 - i*0.11, T(0.35), 0.0);
      outline(GB, x0 + 0.1, x0 - 1.05, Math.min(T(0.12), T(0.58)), Math.max(T(0.12), T(0.58)), 0.035);
    }
    seamX(GB, 2.4, -6.0, T(0.85));
  });
  // APU exhaust on the port side of the rear fairing
  const ap = GB.P(-4.6, mir(0.4), 0);
  const apx = add(cyl(0.16, 0.18, 0.5, 12), darkM, ap.x, ap.y+0.05, ap.z-0.12); apx.rotation.x = -1.0;
  add(new THREE.TorusGeometry(0.17, 0.03, 6, 12), steel, ap.x, ap.y+0.16, ap.z-0.31).rotation.x = -1.0 + H;
  // anti-collision beacon behind the fan
  stick(GB, cyl(0.12, 0.15, 0.1, 12), darkM, -5.0, H, 0.0);
  stick(GB, sph(0.11, 10, 6), redM, -5.0, H, 0.08);

  // ---- tail boom: frames, drive-shaft covers, antennas, flare dispensers, team stripes ----
  for(let x=-9.4; x>-18.9; x-=1.0) seamT(F, x, -H+0.25, 3*H-0.25, 0.04);
  for(let x=-9.4; x>-18.9; x-=1.0){                                   // rivet rings at each frame
    for(let k=0;k<16;k++){ const t = -H + 0.45 + k*(2*PI-0.9)/15; stick(F, rivG, frameM, x+0.06, t, 0.0); }
  }
  for(let i=0;i<9;i++){                                               // drive-shaft fairing covers
    const xa = -8.95 - i*1.08, xb = xa - 1.0;
    patch(F, xa, xb, H-0.42, H+0.42, -0.02, 0.13, skin, 4, 8);
    [xa-0.25, xb+0.25].forEach(x => [1,-1].forEach(sd => stick(F, latchG, steel, x, H + sd*0.44, 0.08, H)));
  }
  // whip and blade antennas on the boom
  [[-11.0, 0.9], [-14.5, 0.7]].forEach(([x, h]) => {
    stick(F, cyl(0.07, 0.1, 0.08, 10), darkM, x, H+0.55, 0.0);
    stick(F, cyl(0.012, 0.022, h, 6), darkM, x, H+0.55, h/2);
  });
  stick(F, new THREE.BoxGeometry(0.45, 0.3, 0.04), darkM, -16.5, tB, 0.14);
  stick(F, box(0.48, 0.03, 0.06, 0.01), darkM, -16.5, tB, 0.0);
  // HF wire antenna from the fan housing to the fin
  const wa = V3(-3.55, 6.45, 0), wb = V3(-19.6, 6.3, 0);
  tube(wa, wb, 0.012, darkM, 4);
  add(box(0.12, 0.2, 0.06), darkM, -3.55, 6.35, 0);
  // flare dispensers on the rear fuselage sides
  [1,-1].forEach(sd => {
    [-6.4, -7.5].forEach((x, j) => {
      const t = tAtY(F, x, 4.25 - j*0.05, sd);
      const db = stick(F, box(0.9, 0.22, 0.42, 0.03), greyM, x, t, 0.08);
      for(let r=0;r<2;r++) for(let c=0;c<6;c++){
        const off = V3(-0.35 + c*0.14, 0.12, -0.1 + r*0.2).applyQuaternion(db.quaternion);
        const h = add(cyl(0.045, 0.045, 0.03, 8), darkM, db.position.x+off.x, db.position.y+off.y, db.position.z+off.z);
        h.quaternion.copy(db.quaternion);
      }
    });
  });
  // segmented team-colour band along both sides of the tail boom
  for(let i=0;i<8;i++){
    const xa = -9.25 - i*1.15, xb = xa - 0.95;
    patch(F, xa, xb, -0.26, 0.26, -0.01, 0.022, TEAM, 4, 6);
    patch(F, xa, xb, PI-0.26, PI+0.26, -0.01, 0.022, TEAM, 4, 6);
  }
  // segmented band along the cargo hold too (under the portholes)
  [[4.9, 3.0], [2.4, 0.7], [-1.7, -3.6]].forEach(([xa, xb]) => [1,-1].forEach(sd => {
    if(sd < 0 && xa < -1) return;
    const ta = tAtY(F, (xa+xb)/2, 3.25, sd), tb = tAtY(F, (xa+xb)/2, 3.45, sd);
    patch(F, xa, xb, Math.min(ta,tb), Math.max(ta,tb), -0.01, 0.022, TEAM, 6, 2);
  }));

  // ---- fin: leading-edge strip, ribs, tail light, team bands ----
  const finLE = [[-18.2,5.05],[-20.0,7.25]];
  [1,-1].forEach(sd => {
    // team band across each face of the fin
    const tb = add(new THREE.BoxGeometry(2.3, 0.4, 0.03), TEAM, -20.05, 5.95, sd*0.215);
    tb.rotation.z = 0; tb.scale.set(1,1,1);
    // ribs
    for(let i=0;i<5;i++){
      const y = 5.0 + i*0.5, xl = -18.2 - (y-5.05)/2.2*1.8, xt = -20.55 - (y-4.05)/3.2*1.2, c = xl - xt - 0.25;
      add(new THREE.BoxGeometry(c, 0.04, 0.025), seamM, (xl+xt)/2, y, sd*0.213);
      for(let q=0;q<6;q++) add(cyl(0.03,0.03,0.02,6), frameM, xt+0.2 + q*(c-0.15)/5, y+0.07, sd*0.215).rotation.x = H;
    }
  });
  const le = add(box(2.9, 0.12, 0.46, 0.04), greyM, -19.1, 6.15, 0); le.rotation.z = -Math.atan2(2.2, 1.8);
  add(box(0.22, 0.12, 0.12), darkM, -21.3, 5.9, 0);
  add(sph(0.08, 8, 6), whiteM, -21.42, 5.9, 0);
  // tail rotor gearbox fairing on top of the fin
  add(box(1.3, 0.55, 0.5, 0.08), skinF, -21.0, 7.25, 0.1);

  // ---- stabiliser tips, sponson details, nav lights ----
  [1,-1].forEach(s => {
    const sp = sponsons[s > 0 ? 0 : 1], T = t => s > 0 ? t : mir(t);
    add(box(1.45, 0.2, 0.06), greyM, -17.45, 4.335, s*2.76);                       // stab tip cap
    seamX(sp, 4.8, -1.0, T(0.0)); seamT(sp, 2.0, T(-1.2), T(1.2));
    // fuel filler cap and drain on the sponson
    stick(sp, cyl(0.1, 0.1, 0.04, 12), steelL, 3.2, T(0.7), 0.0);
    stick(sp, cyl(0.05, 0.05, 0.08, 8), steel, 1.0, T(-0.9), 0.02);
    for(let x=4.6; x>-1.0; x-=0.4) stick(sp, rivG, frameM, x, T(0.45), 0.0);
    // navigation light at the front of the strut fairing
    const nl = V3(0.25, 3.07, s*2.25);
    add(sph(0.08, 8, 6), s > 0 ? grnM : redM, nl.x, nl.y, nl.z);
    // step plates up the forward fuselage side
    [1.9, 2.6, 3.3].forEach(y => stick(F, box(0.26, 0.04, 0.1, 0.01), steel, 6.3, tAtY(F, 6.3, y, s), 0.03));
  });

  // =====================================================================
  // STAGE 4: finer detail
  // =====================================================================
  [1,-1].forEach(sd => {
    const T = t => sd > 0 ? t : mir(t);
    // hold frames between the windows, with rivets
    [4.6, 3.4, 2.2, 1.0, -0.2, -1.4, -2.6, -3.9].forEach(x => {
      const y0 = (x < 0.7 && x > -1.7) ? 3.5 : 2.5;
      const ta = tAtY(F, x, y0, sd), tb = tAtY(F, x, 4.3, sd);
      seamT(F, x, Math.min(ta,tb), Math.max(ta,tb), 0.03);
      for(let y=y0+0.15; y<4.25; y+=0.3) stick(F, rivG, frameM, x+0.06, tAtY(F, x, y, sd), 0.0);
    });
    // cockpit frames and rivets
    [10.0, 8.9].forEach(x => {
      const ta = tAtY(F, x, 1.4, sd), tb = tAtY(F, x, 3.0, sd);
      seamT(F, x, Math.min(ta,tb), Math.max(ta,tb), 0.03);
      for(let y=1.5; y<3.0; y+=0.28) stick(F, rivG, frameM, x-0.06, tAtY(F, x, y, sd), 0.0);
    });
    // tie-down rings along the lower sides
    [8.0, 5.4, -1.9, -3.3, -4.3].forEach(x => {
      const t = tAtY(F, x, 1.15, sd);
      const r = stick(F, new THREE.TorusGeometry(0.07, 0.02, 5, 10), steelL, x, t, 0.04); r.rotateX(H);
      stick(F, box(0.12, 0.03, 0.1, 0.01), steel, x, t, 0.0);
    });
    // grab handles up the forward fuselage
    [2.4, 3.6, 4.3].forEach((y, j) => {
      const x = 6.65 + (j%2)*0.1, t = tAtY(F, x, y, sd);
      const hh = stick(F, new THREE.TorusGeometry(0.1, 0.018, 5, 10, PI), steelL, x, t, -0.01); hh.rotateZ(0); 
    });
    // emergency exit outlines around two hold windows per side
    [2.8, -0.8].forEach(x => {
      const ta = tAtY(F, x, 3.35, sd), tb = tAtY(F, x, 4.1, sd);
      outline(F, x+0.42, x-0.42, Math.min(ta,tb), Math.max(ta,tb), 0.03, M(0xc9b04a, SM), 0.012);
      stick(F, box(0.12, 0.03, 0.04, 0.01), redM, x+0.3, tAtY(F, x+0.3, 3.45, sd), 0.012);
    });
    // stabiliser ribs and rivets
    for(let i=0;i<5;i++){
      const z = sd*(0.6 + i*0.5);
      add(new THREE.BoxGeometry(1.1, 0.02, 0.035), seamM, -17.45, 4.43, z);
      for(let q=0;q<4;q++) add(cyl(0.028,0.028,0.02,6), frameM, -17.0 - q*0.3, 4.43, z+0.08*sd);
    }
    add(new THREE.BoxGeometry(0.08, 0.1, 2.2), greyM, -16.55, 4.34, sd*1.55).rotation.y = -sd*0.18;   // stab leading-edge strip
    // boom rivet rows above and below the team stripe
    for(let x=-9.3; x>-18.7; x-=0.38){ stick(F, rivG, frameM, x, T(0.38), 0.0); stick(F, rivG, frameM, x, T(-0.38), 0.0); }
    // sponson rivets (lower row)
    const sp = sponsons[sd > 0 ? 0 : 1];
    for(let x=4.6; x>-1.0; x-=0.4) stick(sp, rivG, frameM, x, T(-0.45), 0.0);
    // gearbox fairing seam rivets
    for(let x=2.2; x>-5.8; x-=0.35) stick(GB, rivG, frameM, x, T(0.78), 0.0);
    // VHF blade antennas on the roof
    stick(F, box(0.35, 0.03, 0.06, 0.01), darkM, 9.2, T(1.25), 0.0);
    stick(F, new THREE.BoxGeometry(0.32, 0.3, 0.03), darkM, 9.2, T(1.25), 0.15);
  });
  // engine cowl ring rivets and exhaust flange bolts
  nac.forEach((L, k) => {
    const s = k ? -1 : 1, out = t => s > 0 ? t : mir(t);
    [7.6, 6.1, 4.6, 3.1].forEach(x => { for(let q=0;q<7;q++) stick(L, rivG, frameM, x+0.07, out(-0.6 + q*0.32), 0.0); });
    const e0 = V3(1.55, 5.35, s*1.3), e1 = V3(0.55, 5.2, s*2.2), dir = e1.clone().sub(e0).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0,1,0), dir);
    const fl = add(cyl(0.5, 0.5, 0.08, 20), steel, e0.x + dir.x*0.55, e0.y + dir.y*0.55, e0.z + dir.z*0.55); fl.quaternion.copy(q);
    for(let i=0;i<8;i++){
      const a = i/8*PI*2, o = V3(Math.cos(a)*0.5, 0, Math.sin(a)*0.5).applyQuaternion(q);
      const b = add(boltG, steelL, fl.position.x + o.x, fl.position.y + o.y, fl.position.z + o.z); b.quaternion.copy(q);
    }
  });
  // non-slip walkway panels on the upper deck
  patch(GB, 4.0, 3.1, H-0.22, H+0.22, -0.01, 0.015, darkM, 3, 4);
  patch(F, 8.3, 6.9, H-0.07, H+0.07, -0.01, 0.015, darkM, 4, 2);
  [-2.8, -3.6].forEach(x => seamT(fan, x, 0.2, PI-0.2, 0.03));
  // forward fuselage roof seam and rivets
  seamX(F, 10.4, 8.6, H, 0.03);
  for(let x=10.3; x>8.65; x-=0.3){ stick(F, rivG, frameM, x, H+0.12, 0.0); stick(F, rivG, frameM, x, H-0.12, 0.0); }

  // ---- stage 5: remaining fine detail ----
  // main rotor: blade-cuff bolts and hub cap bolt ring
  for(let b=0;b<NB;b++){
    const az = (b+0.5)/NB*PI*2, bg = group(0, 0, 0, hubG); bg.rotation.y = az;
    for(let q=0;q<4;q++) add(cyl(0.03,0.03,0.04,6), steelL, 1.86 + (q>>1)*0.28, 0.1, (q&1 ? 0.14 : -0.14), bg);
    add(box(0.16, 0.12, 0.84, 0.03), steel, BR1+0.22, droop(BR1)-0.01, 0, bg).rotation.z = Math.atan2(droop(BR1)-droop(BR1-0.5), 0.5);
  }
  for(let i=0;i<16;i++){ const a = i/16*PI*2; add(cyl(0.03,0.03,0.04,6), steelL, Math.cos(a)*0.52, 0.56, Math.sin(a)*0.52, hubG); }
  // fuselage rivet rows below the windows and along the belly edges
  [1,-1].forEach(sd => {
    for(let x=5.6; x>-4.4; x-=0.4) stick(F, rivG, frameM, x, tAtY(F, x, 3.08, sd), 0.0);
    for(let x=10.6; x>-4.2; x-=0.38) stick(F, rivG, frameM, x, tB + sd*0.97, 0.008);
    for(let i=0;i<10;i++) stick(F, rivG, frameM, -4.95 - i*0.38, tB + sd*1.36, 0.0);
    // brake lines down the main gear
    tube(V3(GX+0.12, 1.9, sd*(GZ-0.1)), V3(GX+0.12, GR+0.15, sd*(GZ-0.12)), 0.018, darkM, 5);
    // fuel vent at the rear of each sponson
    const sp = sponsons[sd > 0 ? 0 : 1];
    const vp = sp.P(-1.9, tB, 0);
    tube(vp, V3(vp.x-0.2, vp.y-0.25, vp.z), 0.025, steel, 6);
    // static ports
    stick(F, cyl(0.06, 0.06, 0.02, 10), steelL, 8.8, tAtY(F, 8.8, 2.9, sd), 0.0);
  });
  // engine nacelles: intake lip bolts and extra rivet row
  nac.forEach((L, k) => {
    const s = k ? -1 : 1, zc = s*1.05, out = t => s > 0 ? t : mir(t);
    for(let i=0;i<12;i++){ const a = i/12*PI*2; const b = add(cyl(0.025,0.025,0.04,6), steelL, 8.52, 5.38 + Math.cos(a)*0.55, zc + Math.sin(a)*0.55); b.rotation.z = H; }
    for(let x=7.7; x>1.9; x-=0.3) stick(L, rivG, frameM, x, out(0.6), 0.0);
  });
  // porthole rim bolts
  [5.2, 4.0, 2.8, 1.6, 0.4, -0.8, -2.0, -3.3].forEach(x => [1,-1].forEach(sd => {
    if(sd < 0 && x < -2.4) return;
    for(let i=0;i<4;i++){ const a = i/4*PI*2 + PI/4; stick(F, rivG, frameM, x + Math.cos(a)*0.3, tAtY(F, x, 3.72 + Math.sin(a)*0.3, sd), 0.0); }
  }));
  // lifting eyes on the upper deck
  [[2.9, 0.75], [2.9, -0.75], [-3.4, 0.7], [-3.4, -0.7]].forEach(([x, z]) => {
    const t = Math.atan2(1, z) ; const tt = z > 0 ? H - 0.55 : H + 0.55;
    const e = stick(GB, new THREE.TorusGeometry(0.08, 0.025, 5, 10), steelL, x, tt, 0.06);
    stick(GB, box(0.14, 0.04, 0.08, 0.01), steel, x, tt, 0.0);
  });
}});
