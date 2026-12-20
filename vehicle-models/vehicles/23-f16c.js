// F-16C Fighting Falcon (Block 50/52), parked, gear down, SEAD/multirole load.
// Axes: +X nose, +Y up, +Z starboard. Units metres.
registerVehicle({ id:'f16c', name:'F-16C Fighting Falcon', nation:'United States', role:'Lightweight multirole fighter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const SM = {flatShading:false};
  const PI = Math.PI;

  // ---------------- materials ----------------
  // three-tone USAF air-superiority scheme: FS36118 top, FS36270 sides, FS36375 undersides
  const mid    = paint(0x7d8388, SM);
  const midA   = paint(0x81878c);
  const midB   = paint(0x7a8085);
  const drk    = paint(0x575d62, SM);
  const drkA   = paint(0x5c6267);
  const drkB   = paint(0x555b60);
  const lgt    = paint(0x989ea2, SM);
  const lgtA   = paint(0x9ca2a6);
  const lgtB   = paint(0x959b9f);
  const seam   = M(0x4a4f53, {roughness:0.8});
  const gold   = M(0x4e4a36, {roughness:0.25, flatShading:false});
  const frame  = M(0x3f4447, {roughness:0.7});
  const metal  = M(0x5a5652, {roughness:0.55, metalness:0.2});
  const metalD = M(0x3c3a38, {roughness:0.6});
  const heat   = M(0x8a7f6c, {roughness:0.6});
  const soot   = M(0x1c1b1a);
  const white  = paint(0xe4e4e0);
  const chrome = M(0xb9bdc0, {roughness:0.3, metalness:0.4});
  const hubM   = M(0xc9cbc8, {roughness:0.6});
  const tyreM  = M(0x1c1c1c, {flatShading:false, side:THREE.DoubleSide});
  const msl    = paint(0xd6d7d3);
  const mslG   = paint(0xbfc2bf);
  const seeker = M(0x2c3236, {roughness:0.3, flatShading:false});
  const yellowB= M(0xb8952e);
  const brownB = M(0x7a5a32);
  const slime  = M(0xc8ecb4, {emissive:new THREE.Color(0x2a3a22)});
  const redL   = M(0xd03a2a, {emissive:new THREE.Color(0x401010)});
  const grnL   = M(0x3ac060, {emissive:new THREE.Color(0x104018)});
  const team   = mats.team;

  // ---------------- small utilities ----------------
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  function rod(a, b, r, mat, seg=10, r2){
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const m = add(cyl(r2===undefined?r:r2, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize());
    return m;
  }
  function bar(a, b, w, h, mat){ // box from a to b, cross-section w (horizontal) x h
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const m = add(new THREE.BoxGeometry(L, h, w), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V3(1,0,0), d.normalize());
    return m;
  }
  // closed loft through loops of [x,y,z]; winding fixed outward via signed volume
  function loftGeo(loops, capA=true, capB=true){
    const n = loops[0].length, pos = [], uv = [], idx = [];
    const push = p => { pos.push(p[0],p[1],p[2]); uv.push(p[0]*0.35 + p[2]*0.25, p[1]*0.35 + p[2]*0.25); };
    loops.forEach(L => L.forEach(push));
    for(let i=0;i<loops.length-1;i++) for(let j=0;j<n;j++){
      const a=i*n+j, b=i*n+(j+1)%n, c=(i+1)*n+(j+1)%n, d=(i+1)*n+j; idx.push(a,b,c, a,c,d);
    }
    const cap = (L, rev) => {
      const base = pos.length/3; L.forEach(push);
      const c=[0,0,0]; L.forEach(p => { c[0]+=p[0]/n; c[1]+=p[1]/n; c[2]+=p[2]/n; }); push(c);
      for(let j=0;j<n;j++) rev ? idx.push(base+n, base+(j+1)%n, base+j) : idx.push(base+n, base+j, base+(j+1)%n);
    };
    if(capA) cap(loops[0], true);
    if(capB) cap(loops[loops.length-1], false);
    let vol = 0;
    for(let t=0;t<idx.length;t+=3){
      const a=idx[t]*3, b=idx[t+1]*3, c=idx[t+2]*3;
      vol += pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1]) - pos[a+1]*(pos[b]*pos[c+2]-pos[b+2]*pos[c]) + pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c]);
    }
    if(vol < 0) for(let t=0;t<idx.length;t+=3){ const k=idx[t+1]; idx[t+1]=idx[t+2]; idx[t+2]=k; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const loft = (loops, mat, a=true, b=true) => add(loftGeo(loops, a, b), mat);
  // thin skin patch that follows a parametric surface fn(u,v,off)
  function patch(fn, u0,u1, v0,v1, mat, th=0.007, nu=3, nv=2, base=-0.003){
    const loops = [];
    for(let j=0;j<=nv;j++){
      const v = v0 + (v1-v0)*j/nv, L = [];
      for(let i=0;i<=nu;i++) L.push(fn(u0 + (u1-u0)*i/nu, v, th));
      for(let i=nu;i>=0;i--) L.push(fn(u0 + (u1-u0)*i/nu, v, base));
      loops.push(L);
    }
    return add(loftGeo(loops), mat);
  }
  // station interpolation (Catmull-Rom), rows sorted by descending x
  function interp(ST, x){
    let i = 0; while(i < ST.length-2 && x < ST[i+1][0]) i++;
    const p1=ST[i], p2=ST[i+1], p0=ST[Math.max(0,i-1)], p3=ST[Math.min(ST.length-1,i+2)];
    let t = (p1[0]-x)/(p1[0]-p2[0]); t = Math.max(0, Math.min(1, t));
    const out = [];
    for(let k=1;k<p1.length;k++){ const a=p0[k], b=p1[k], c=p2[k], d=p3[k];
      out.push(0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)); }
    return out;
  }
  // superellipse body: rows [x, hw, yc, rt, rb, n, zc?]
  function body(ST){
    const at = x => { const v = interp(ST, x); return {hw:Math.max(0,v[0]), yc:v[1], rt:Math.max(0,v[2]), rb:Math.max(0,v[3]), n:Math.max(2,v[4]), zc:v[5]||0}; };
    const P = (th, x, off=0) => {
      const s = at(x), c = Math.cos(th), sn = Math.sin(th), e = 2/s.n;
      const hw = s.hw > 0.002 ? s.hw + off : 0, r = sn >= 0 ? s.rt : s.rb, rr = r > 0.002 ? r + off : 0;
      return [x, s.yc + rr*Math.sign(sn)*Math.pow(Math.abs(sn), e), s.zc + hw*Math.sign(c)*Math.pow(Math.abs(c), e)];
    };
    const loop = (x, N=48, off=0, sc=1) => { const L=[]; for(let j=0;j<N;j++){ const p = P(2*PI*j/N, x, off); const s = at(x); L.push([p[0], s.yc+(p[1]-s.yc)*sc, s.zc+(p[2]-s.zc)*sc]); } return L; };
    return {at, P, loop};
  }
  // airfoil (NACA 4-digit half-thickness shape, scaled so max thickness = T)
  const NACA = u => { u = Math.max(0, Math.min(1, u)); return 5*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u); };
  // lifting surface: le(s), te(s), T(s), map(x, s, t) -> [x,y,z]
  function surf(o){
    const le = s => o.leR + (o.leT-o.leR)*s, te = s => o.teR + (o.teT-o.teR)*s, T = s => o.tR + (o.tT-o.tR)*s;
    const pt = (u, s, side, off=0) => o.map(le(s) + (te(s)-le(s))*u, s, side*(T(s)*NACA(u) + off));
    const foil = (s, off=0, n=14) => {
      const L = [];
      for(let i=n;i>=0;i--) L.push(pt((1-Math.cos(PI*i/n))/2, s, 1, off));
      for(let i=1;i<n;i++) L.push(pt((1-Math.cos(PI*i/n))/2, s, -1, off));
      return L;
    };
    const build = (mat, ss=[0,1]) => loft(ss.map(s => foil(s)), mat);
    const band = (s0, s1, mat, off=0.012) => loft([foil(s0, off), foil(s1, off)], mat);
    const up = (u, s, off) => pt(u, s, 1, off), dn = (u, s, off) => pt(u, s, -1, off);
    return Object.assign({le, te, T, pt, foil, build, band, up, dn}, o);
  }
  // lathe solid along +X (profile [[r, a]] with a measured along the axis from the tail)
  function latheX(prof, mat, x, y, z, parent, seg=18){
    const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(p[0],0.0001), p[1])), seg);
    g.rotateZ(-PI/2);
    return add(g, mat, x, y, z, parent);
  }
  function finGeo(root, tip, span, sweep, th){ // in local (x along axis, y outward), centred thickness on z
    const s = new THREE.Shape([new THREE.Vector2(0,0), new THREE.Vector2(root,0), new THREE.Vector2(sweep+tip, span), new THREE.Vector2(sweep, span)]);
    const g = new THREE.ExtrudeGeometry(s, {depth:th, bevelEnabled:false}); g.translate(0,0,-th/2); return g;
  }

  // ================= FUSELAGE =================
  const F = body([
    [7.22, 0.00, 1.970, 0.00, 0.00, 2.0],
    [7.05, 0.09, 1.975, 0.09, 0.09, 2.0],
    [6.70, 0.20, 1.990, 0.19, 0.20, 2.1],
    [6.10, 0.33, 2.020, 0.30, 0.33, 2.3],
    [5.40, 0.44, 2.040, 0.38, 0.42, 2.6],
    [4.70, 0.52, 2.050, 0.42, 0.47, 2.9],
    [3.90, 0.58, 2.050, 0.44, 0.50, 3.1],
    [3.00, 0.62, 2.040, 0.45, 0.50, 3.1],
    [2.00, 0.70, 2.020, 0.46, 0.52, 3.1],
    [1.00, 0.83, 2.000, 0.46, 0.54, 3.1],
    [0.00, 0.92, 1.980, 0.46, 0.55, 3.1],
    [-1.50,0.94, 1.970, 0.45, 0.56, 3.0],
    [-3.00,0.86, 1.920, 0.45, 0.56, 2.8],
    [-4.40,0.74, 1.860, 0.48, 0.56, 2.5],
    [-5.60,0.64, 1.820, 0.50, 0.56, 2.2],
    [-6.45,0.59, 1.800, 0.52, 0.57, 2.05],
  ]);
  const fusTop = x => { const s = F.at(x); return s.yc + s.rt; };
  {
    const xs = [7.22, 7.2, 7.17, 7.12, 7.05, 6.96];
    for(let x=6.85; x>-6.45; x-=0.15) xs.push(+x.toFixed(3));
    xs.push(-6.45);
    const fz = loft(xs.map(x => F.loop(x)), mid);
    fz.name = 'fuselage';
  }

  // ================= INTAKE (chin, folded tube) =================
  const I = body([
    [3.05, 0.50, 1.300, 0.28, 0.28, 3.2],
    [2.50, 0.52, 1.305, 0.285,0.285,3.2],
    [1.50, 0.56, 1.320, 0.28, 0.28, 3.0],
    [0.50, 0.58, 1.360, 0.25, 0.26, 2.8],
    [-0.60,0.56, 1.420, 0.20, 0.22, 2.6],
    [-1.80,0.48, 1.480, 0.14, 0.14, 2.4],
    [-2.80,0.36, 1.520, 0.08, 0.08, 2.2],
  ]);
  const SL = 0.24; // lower lip ahead of upper lip
  const ilp = (x, sc, N=40) => I.loop(x, N, 0, sc).map(p => { const s = I.at(x); const f = (s.yc - p[1]) / (s.rt*sc); return [p[0] + SL*0.5*f, p[1], p[2]]; });
  {
    const outer = [ilp(3.02, 0.90), ilp(3.12, 0.95), ilp(3.04, 1.0)];
    for(let x=2.85; x>-2.8; x-=0.2) outer.push(I.loop(+x.toFixed(3), 40));
    outer.push(I.loop(-2.8, 40));
    const im = add(loftGeo(outer, false, true), lgt); im.material = lgt;
    const duct = loft([I.loop(2.25, 40, 0, 0.84), ilp(3.02, 0.90)], M(0x3a3e41, {flatShading:false, side:THREE.DoubleSide}), false, false);
    const face = I.loop(2.25, 40, 0, 0.84);
    loft([face, face.map(p => [p[0]-0.04, p[1], p[2]])], soot);
    // compressor face hub and struts seen through the mouth
    const s = I.at(2.25);
    add(cyl(0.1, 0.14, 0.08, 14), metalD, 2.27, s.yc, 0).rotation.z = PI/2;
    for(let k=0;k<8;k++){ const a = k/8*PI*2; const b = add(new THREE.BoxGeometry(0.02, 0.2, 0.035), metalD, 2.255, s.yc + Math.sin(a)*0.15, Math.cos(a)*0.2); b.rotation.x = -a + PI/2; }
  }

  // ================= CANOPY + SPINE =================
  const CS = [ // x, hw, top y
    [5.00, 0.04, 2.47],
    [4.75, 0.24, 2.62],
    [4.35, 0.38, 2.80],
    [3.85, 0.46, 2.95],
    [3.20, 0.50, 3.05],
    [2.60, 0.50, 3.06],
    [2.00, 0.46, 3.00],
    [1.45, 0.39, 2.88],
    [1.00, 0.33, 2.76],
  ];
  const canAt = x => { const v = interp(CS, x); return {hw:Math.max(0.02,v[0]), top:v[1], base:fusTop(x)-0.14}; };
  const canP = (th, x, off=0) => { const c = canAt(x), h = c.top - c.base; const sn = Math.sin(th);
    return [x, c.base + (h+off)*Math.sign(sn)*Math.pow(Math.abs(sn), 0.85), (c.hw+off)*Math.cos(th)]; };
  let SP, spTop;
  {
    const loops = [];
    for(let x=5.0; x>=0.999; x-=0.1){ const L=[]; for(let k=0;k<=24;k++) L.push(canP(PI*k/24, x)); loops.push(L); }
    const cn = loft(loops, gold); cn.name = 'canopy';
    // spine (dorsal fairing) from the canopy back to the fin
    SP = body([
      [1.15, 0.35, 0, 0.15, 0.15, 2.4],
      [0.60, 0.32, 0, 0.13, 0.13, 2.4],
      [0.00, 0.30, 0, 0.12, 0.12, 2.4],
      [-1.00,0.28, 0, 0.11, 0.11, 2.4],
      [-2.20,0.22, 0, 0.08, 0.08, 2.4],
      [-3.30,0.10, 0, 0.04, 0.04, 2.4],
    ]);
    spTop = [[1.15,2.79],[0.6,2.69],[0.0,2.60],[-1.0,2.52],[-2.2,2.45],[-3.3,2.40]];
    const spL = [];
    for(let x=1.15; x>=-3.3; x-=0.15){
      const s = SP.at(x), top = interp(spTop, x)[0]; const L=[];
      for(let k=0;k<=20;k++){ const th = PI*k/20; L.push([x, top - s.rt + s.rt*Math.pow(Math.sin(th),0.8), s.hw*Math.sign(Math.cos(th))*Math.pow(Math.abs(Math.cos(th)),0.8)]); }
      L.push([x, top - 0.45, -s.hw*0.6]); L.push([x, top - 0.45, s.hw*0.6]);
      spL.push(L);
    }
    loft(spL, drk).name = 'spine';
  }

  // ================= LERX =================
  {
    const pts = [[4.75,0.30],[4.75,0.49],[4.25,0.63],[3.6,0.77],[2.9,0.90],[2.2,1.02],[1.6,1.14],[1.1,1.27],[0.47,1.42],[0.0,1.05],[0.0,0.30]];
    [1,-1].forEach(sd => plate(pts.map(p => [p[0], p[1]*sd]), 1.955, 2.035, drk, sd));
  }
  function plate(pts, y0, y1, mat, sd){
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
    const h = y1-y0, b = h*0.35;
    const g = new THREE.ExtrudeGeometry(s, {depth:h-2*b, bevelEnabled:true, bevelThickness:b, bevelSize:b, bevelSegments:2});
    g.rotateX(-PI/2); g.translate(0, y0+b, 0);
    return add(g, mat);
  }

  // ================= WINGS =================
  const WY = 1.97;
  const wings = [1,-1].map(sd => surf({ z0:0.55, z1:4.55, leR:1.2, teR:-3.2, leT:-2.156, teT:-3.2, tR:0.20, tT:0.06,
    map:(x, s, t) => [x, WY + t, sd*(0.55 + 4.0*s)] }));
  wings.forEach(w => { const m = w.build(mid, [0, 0.5, 1]); m.name = 'wing'; });

  // ================= TAIL =================
  const TAN10 = Math.tan(10*PI/180);
  const stabs = [1,-1].map(sd => surf({ leR:-4.55, teR:-7.05, leT:-6.07, teT:-6.95, tR:0.12, tT:0.04,
    map:(x, s, t) => { const z = 0.98 + 1.81*s; return [x, 1.85 - (z-0.98)*TAN10 + t, sd*z]; } }));
  stabs.forEach(w => w.build(mid));
  const fin = surf({ leR:-3.30, teR:-6.40, leT:-5.98, teT:-6.92, tR:0.17, tT:0.06,
    map:(x, s, t) => [x, 2.22 + 2.50*s, t] });
  fin.build(mid).name = 'fin';
  // dorsal fillet blending spine into fin leading edge
  {
    const s = new THREE.Shape([[-2.1,2.30],[-2.8,2.46],[-3.4,2.62],[-3.85,2.86],[-4.15,2.92],[-4.3,2.4],[-3.0,2.3]].map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, {depth:0.06, bevelEnabled:true, bevelThickness:0.04, bevelSize:0.03, bevelSegments:2});
    g.translate(0,0,-0.03); add(g, drk);
  }
  // tail booms (stabilator / speed-brake fairings either side of the engine)
  const booms = [1,-1].map(sd => body([
    [-2.40, 0.10, 1.880, 0.040, 0.050, 2.5, 0.78*sd],
    [-3.20, 0.22, 1.870, 0.080, 0.100, 2.5, 0.80*sd],
    [-4.40, 0.26, 1.860, 0.090, 0.110, 2.6, 0.82*sd],
    [-6.00, 0.26, 1.850, 0.090, 0.110, 2.6, 0.86*sd],
    [-6.90, 0.24, 1.850, 0.085, 0.100, 2.6, 0.87*sd],
    [-7.12, 0.17, 1.850, 0.060, 0.070, 2.4, 0.87*sd],
  ]));
  booms.forEach(B => { const L=[]; for(let x=-2.4; x>=-7.12; x-=0.16) L.push(B.loop(x, 28)); L.push(B.loop(-7.12, 28)); loft(L, mid); });
  // ventral fins
  [1,-1].forEach(sd => {
    const s = new THREE.Shape([[-4.0,0.05],[-5.5,0.05],[-5.6,-0.62],[-4.6,-0.62]].map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, {depth:0.03, bevelEnabled:true, bevelThickness:0.012, bevelSize:0.012, bevelSegments:1});
    g.translate(0,0,-0.015);
    const m = add(g, lgt, 0, 1.55, sd*0.60); m.rotation.x = -sd*0.26;
  });

  // ================= ENGINE NOZZLE (F110) =================
  {
    const G = group(-6.45, 1.80, 0);
    add(cyl(0.585, 0.59, 0.24, 32), metal, -0.08, 0, 0, G).rotation.z = PI/2;
    for(let k=0;k<16;k++){
      const pv = group(0,0,0,G); pv.rotation.x = k/16*PI*2;
      const p = add(new THREE.BoxGeometry(0.98, 0.028, 0.225), metal, -0.66, 0.535, 0, pv); p.rotation.z = 0.065;
      const sl = add(new THREE.BoxGeometry(0.9, 0.03, 0.035), metalD, -0.62, 0.556, 0, group(0,0,0,pv)); sl.parent.rotation.x = PI/16; sl.rotation.z = 0.065;
      const df = add(new THREE.BoxGeometry(0.12, 0.02, 0.19), heat, -1.10, 0.46, 0, pv); df.rotation.z = -0.25;
    }
    const liner = add(new THREE.CylinderGeometry(0.47, 0.5, 1.0, 24, 1, true), M(0x262422, {side:THREE.DoubleSide}), -0.62, 0, 0, G); liner.rotation.z = PI/2;
    add(cyl(0.5, 0.5, 0.02, 24), soot, -0.13, 0, 0, G).rotation.z = PI/2;
    const tc = add(cyl(0.02, 0.13, 0.32, 14), metalD, -0.3, 0, 0, G); tc.rotation.z = PI/2;
    [0.3, 0.17].forEach(r => { const t = add(new THREE.TorusGeometry(r, 0.018, 6, 28), heat, -0.42, 0, 0, G); t.rotation.y = PI/2; });
    for(let k=0;k<8;k++){ const a = k/8*PI*2; const sp = add(new THREE.BoxGeometry(0.025, 0.3, 0.025), heat, -0.42, Math.sin(a)*0.2, Math.cos(a)*0.2, G); sp.rotation.x = -a + PI/2; }
  }

  // ================= LANDING GEAR =================
  function wheel(x, y, z, r, w, parent){
    const prof = [[r*0.58,-w/2],[r*0.84,-w/2],[r*0.96,-w*0.42],[r,-w*0.22],[r,w*0.22],[r*0.96,w*0.42],[r*0.84,w/2],[r*0.58,w/2]];
    const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 28); g.rotateX(PI/2);
    add(g, tyreM, x, y, z, parent).name = 'tyre';
    [-0.13, 0.13].forEach(f => { const t = add(new THREE.TorusGeometry(r*0.995, 0.006, 4, 32), mats.dark, x, y, z + f*w); });
    const hb = add(cyl(r*0.6, r*0.6, w*0.86, 20), hubM, x, y, z); hb.rotation.x = PI/2;
    [-1,1].forEach(f => {
      const c = add(cyl(r*0.22, r*0.26, 0.03, 12), hubM, x, y, z + f*w*0.45); c.rotation.x = PI/2;
      for(let k=0;k<6;k++){ const a = k/6*PI*2; const b = add(cyl(0.012, 0.012, 0.025, 6), metalD, x + Math.cos(a)*r*0.36, y + Math.sin(a)*r*0.36, z + f*w*0.44); b.rotation.x = PI/2; }
    });
  }
  // nose gear (mounted under the intake duct)
  {
    const x = 2.05, r = 0.23, top = 1.10;
    rod(V3(x+0.04, top, 0), V3(x+0.04, 0.62, 0), 0.06, white, 12);
    rod(V3(x+0.04, 0.64, 0), V3(x+0.02, 0.36, 0), 0.042, chrome, 12);
    add(box(0.12, 0.07, 0.26, 0.015), white, x+0.01, 0.36, 0);
    [-1,1].forEach(f => { bar(V3(x+0.02, 0.36, f*0.115), V3(x-0.02, 0.23, f*0.115), 0.025, 0.06, white); });
    rod(V3(x-0.02, 0.23, -0.125), V3(x-0.02, 0.23, 0.125), 0.02, metalD, 8).name = 'axle';
    wheel(x-0.02, r, 0, r, 0.15);
    // torque links
    bar(V3(x+0.1, 0.62, 0), V3(x+0.17, 0.5, 0), 0.03, 0.025, white); bar(V3(x+0.17, 0.5, 0), V3(x+0.06, 0.4, 0), 0.03, 0.025, white);
    // drag brace to the duct
    rod(V3(x+0.05, 0.85, 0), V3(x-0.55, 1.08, 0), 0.03, white, 8);
    // landing / taxi lights on a bracket
    const lb = bar(V3(x+0.08, 0.86, 0), V3(x+0.2, 0.86, 0), 0.16, 0.04, white);
    [-0.05, 0.05].forEach(z => { const l = add(cyl(0.035, 0.04, 0.05, 12), frame, x+0.22, 0.86, z); l.rotation.z = PI/2; add(cyl(0.03,0.03,0.01,12), mats.lamp, x+0.25, 0.86, z).rotation.z = PI/2; });
    // bay doors
    [-1,1].forEach(f => { const d = add(box(0.95, 0.30, 0.025, 0.01), lgt, x+0.1, 0.89, f*0.2); d.rotation.x = f*0.12; });
  }
  // main gear
  [1,-1].forEach(sd => {
    const x = -1.9, r = 0.355, wz = 1.18*sd;
    const top = V3(-1.85, 1.56, 0.66*sd), knee = V3(-1.88, 0.80, 0.90*sd), foot = V3(-1.9, 0.40, 0.98*sd);
    rod(top, knee, 0.08, white, 12);
    rod(knee.clone().add(V3(0,0.06,0)), foot, 0.06, chrome, 12);
    add(box(0.16, 0.12, 0.14, 0.02), white, foot.x, foot.y - 0.02, foot.z);
    rod(V3(x, r, 0.92*sd), V3(x, r, 1.07*sd), 0.045, metalD, 10).name = 'axle';
    bar(V3(foot.x, foot.y - 0.02, foot.z), V3(x, r, 1.0*sd), 0.07, 0.08, white);
    wheel(x, r, wz, r, 0.22);
    // brake housing inboard
    add(cyl(0.16, 0.16, 0.05, 14), metalD, x, r, (1.07 - 0.02)*sd).rotation.x = PI/2;
    // drag brace & side brace
    rod(V3(-1.15, 1.50, 0.62*sd), V3(-1.87, 1.0, 0.86*sd), 0.035, white, 8);
    rod(V3(-2.25, 1.52, 0.52*sd), V3(-1.87, 1.0, 0.86*sd), 0.03, white, 8);
    // torque links
    bar(V3(-1.8, 0.78, 0.9*sd), V3(-1.72, 0.62, 0.95*sd), 0.035, 0.03, white); bar(V3(-1.72, 0.62, 0.95*sd), V3(-1.82, 0.48, 0.98*sd), 0.035, 0.03, white);
    // inboard main door (hangs below the bay)
    const d = add(box(1.3, 0.62, 0.03, 0.012), lgt, -1.85, 1.15, 0.50*sd); d.rotation.x = -sd*0.05;
    // leg-mounted door strip
    const ld = add(box(0.45, 0.62, 0.025, 0.01), lgt, -1.95, 1.12, 0.79*sd); ld.rotation.x = sd*0.32;
  });

  // ---- detail layers are added below ----
  DETAIL();

  function DETAIL(){
    const pick = (a, b) => rnd() < 0.5 ? a : b;
    // generic side-profile extrusion (x,y) across z
    function side(pts, depth, mat, z=0, bev=0.012, parent){
      const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
      const b = Math.min(bev, depth*0.3);
      const g = new THREE.ExtrudeGeometry(s, {depth:Math.max(0.001, depth-2*b), bevelEnabled:b>0.001, bevelThickness:b, bevelSize:b, bevelSegments:1});
      g.translate(0,0,-(depth-2*b)/2);
      return add(g, mat, 0, 0, z, parent);
    }
    // blade antenna standing on a base plate; dir = rotation about x (0 = up)
    function blade(x, y, z, h, len, rotX, mat=drk){
      const G = group(x, y, z); G.rotation.x = rotX;
      add(box(len*1.15, 0.02, 0.09, 0.008), mat, 0, 0.0, 0, G);
      side([[len*0.5,0],[-len*0.5,0],[-len*0.45,h*0.35],[-len*0.15,h],[len*0.05,h],[len*0.3,h*0.3]], 0.022, mat, 0, 0.006, G);
      return G;
    }

    // ---------- colour regions & panels on the fuselage ----------
    patch(F.P, PI/2-0.85, PI/2+0.85, 5.9, -6.42, drk, 0.003, 18, 64, -0.002);
    patch(F.P, -PI/2-0.95, -PI/2+0.95, 6.9, -6.42, lgt, 0.003, 18, 64, -0.002);
    patch(F.P, 0, 2*PI, 5.97, 5.93, seam, 0.004, 40, 1, -0.002); // radome joint
    const thB = [];
    const seg = (a, b, n) => { for(let i=0;i<n;i++) thB.push([a+(b-a)*i/n, a+(b-a)*(i+1)/n]); };
    seg(-PI/2-0.95, -PI/2+0.95, 6); seg(-PI/2+0.95, PI/2-0.85, 4); seg(PI/2-0.85, PI/2+0.85, 5); seg(PI/2+0.85, 3*PI/2-0.95, 4);
    const NX = 42, X0 = 5.85, X1 = -6.38;
    for(let i=0;i<NX;i++){
      const xa = X0 + (X1-X0)*i/NX, xb = X0 + (X1-X0)*(i+1)/NX, xc = (xa+xb)/2;
      thB.forEach(([ta, tb]) => {
        const tc = (ta+tb)/2, sn = Math.sin(tc), top = Math.abs(tc-PI/2) < 0.85, bot = Math.abs(tc+PI/2) < 0.95 || Math.abs(tc-3*PI/2) < 0.95;
        if(top && xc > 0.9 && xc < 5.1) return;                     // canopy
        if(top && xc <= 0.9 && Math.abs(tc-PI/2) < 0.2) return;        // spine / fin root
        if(xc < 4.75 && xc > -3.4 && Math.abs(sn) < 0.3 && Math.cos(tc) > 0 && tc < 0.06) return; // LERX / wing root (stbd)
        if(xc < 4.75 && xc > -3.4 && Math.abs(sn) < 0.3 && Math.cos(tc) < 0 && tc > PI-0.06) return; // port
        if(xc < -2.3 && Math.abs(sn) < 0.3 && ((Math.cos(tc) > 0 && tc < 0.06) || (Math.cos(tc) < 0 && tc > PI-0.06))) return; // booms
        if(bot && xc < 3.25 && xc > -2.9 && Math.abs(Math.cos(tc)) < 0.75) return; // intake belly
        if(xc < -5.8 && bot) return;
        const gx = 0.016, gt = 0.026;
        const mat = top ? pick(drkA, drkB) : bot ? pick(lgtA, lgtB) : pick(midA, midB);
        patch(F.P, ta+gt, tb-gt, xa-gx, xb+gx, mat, 0.006, 3, 2);
        // smaller access hatch inside the panel, sometimes with a latch
        if(rnd() < 0.55){
          const fu = 0.3 + rnd()*0.3, fv = 0.35 + rnd()*0.35, cu = ta + gt + (tb-ta-2*gt)*(fu/2 + rnd()*(1-fu)), cv = xa - gx + (xb-xa+2*gx)*(fv/2 + rnd()*(1-fv));
          const du = (tb-ta-2*gt)*fu/2, dv = (xb-xa+2*gx)*fv/2;
          const hm = top ? (mat === drkA ? drkB : drkA) : bot ? (mat === lgtA ? lgtB : lgtA) : (mat === midA ? midB : midA);
          patch(F.P, cu-du, cu+du, cv-dv, cv+dv, hm, 0.010, 2, 1);
          if(rnd() < 0.45) patch(F.P, cu-du*0.25, cu+du*0.25, cv+dv*0.75, cv+dv*0.55, seam, 0.013, 1, 1);
        }
      });
    }
    // intake skin panels
    for(let i=0;i<8;i++){
      const xa = 2.82 - i*0.52, xb = xa - 0.52;
      for(let j=0;j<7;j++){
        const ta = -PI - 0.15 + j*((PI+0.3)/7), tb = ta + (PI+0.3)/7;
        patch(I.P, ta+0.04, tb-0.04, xa-0.02, xb+0.02, pick(lgtA, lgtB), 0.008, 3, 2);
      }
    }
    // intake lip leading-edge strip
    loft([ilp(3.135, 0.955), ilp(3.11, 0.985), ilp(3.075, 1.008)], seam, false, false).material = M(0x6a7074, {side:THREE.DoubleSide});

    // ---------- canopy frames ----------
    patch(canP, 0.04, PI-0.04, 2.30, 2.18, frame, 0.02, 16, 1, -0.01);   // bow behind the seat
    patch(canP, 0.03, PI-0.03, 1.10, 1.0, frame, 0.02, 16, 1, -0.01);    // aft frame
    [0.02, PI-0.02].forEach(t => patch(canP, t-0.05, t+0.08*(t<1?1:-1), 4.85, 1.0, frame, 0.018, 1, 20, -0.01)); // sill rails
    [1,-1].forEach(sd => {
      // canopy hinge/actuator fairing and external release handle
      add(box(0.18, 0.05, 0.04, 0.01), frame, 1.25, canAt(1.25).base+0.13, sd*0.33);
      add(box(0.1, 0.03, 0.02, 0.008), M(0xc8a030), 3.9, canAt(3.9).base+0.12, sd*0.47);
    });
    // anti-glare panel in front of the windscreen
    patch(F.P, PI/2-0.45, PI/2+0.45, 5.35, 4.85, M(0x34393c, {flatShading:false}), 0.012, 8, 3, -0.002);

    // ---------- nose probes & antennas ----------
    rod(V3(7.16, 1.97, 0), V3(7.55, 1.97, 0), 0.012, metalD, 8, 0.008).name = 'pitot';
    const pb = add(cyl(0.012, 0.03, 0.12, 10), metalD, 7.19, 1.97, 0); pb.rotation.z = -PI/2;
    [1,-1].forEach(sd => {
      const p = F.P(sd>0 ? -0.25 : PI+0.25, 6.0);
      add(cyl(0.035, 0.035, 0.015, 10), metalD, p[0], p[1], p[2]).rotation.x = PI/2;
      rod(V3(p[0], p[1], p[2]), V3(p[0]+0.09, p[1]-0.01, p[2] + sd*0.07), 0.008, metalD, 6, 0.004);
    });
    for(let k=0;k<4;k++){ // AIFF "bird slicer" blades across the upper nose
      const th = PI/2 + (-0.6 + k*0.4), p = F.P(th, 5.65);
      blade(p[0], p[1], p[2], 0.13, 0.13, -(th-PI/2)*0.8, drk);
    }
    { const p = F.P(-PI/2, 5.3); blade(p[0], p[1], p[2], 0.12, 0.14, PI, lgt); }
    { const p = F.P(-PI/2+0.4, 6.3); add(cyl(0.03, 0.03, 0.06, 8), metalD, p[0], p[1]-0.02, p[2]); }   // total-temp probe
    // RWR antennas on the nose sides
    [1,-1].forEach(sd => { const p = F.P(sd>0?0.2:PI-0.2, 6.55); const r = add(cyl(0.035, 0.035, 0.05, 10), drk, p[0], p[1], p[2]); r.rotation.x = PI/2; });

    // ---------- spine & tail details ----------
    const spY = x => interp(spTop, x)[0];
    blade(-0.9, spY(-0.9)+0.005, 0, 0.26, 0.32, 0, drk);
    blade(-2.0, spY(-2.0)+0.005, 0, 0.18, 0.22, 0, drk);
    add(cyl(0.07, 0.075, 0.02, 14), drkB, -1.45, spY(-1.45)+0.005, 0);         // GPS
    add(box(0.55, 0.02, 0.2, 0.006), M(0x3a3f42), 0.15, spY(0.15)+0.002, 0);  // refuelling slipway door
    add(box(0.18, 0.025, 0.1, 0.006), soot, 0.3, spY(0.3)+0.004, 0);           // receptacle
    [1,-1].forEach(sd => { add(box(0.22, 0.02, 0.05, 0.006), seam, -0.4, spY(-0.4)-0.04, sd*0.24); }); // NACA vents
    {
      const p = F.P(-PI/2, -3.4); blade(p[0], p[1], p[2], 0.2, 0.25, PI, lgt);   // TACAN
      const q = I.P(-PI/2, 0.6); blade(q[0], q[1], q[2], 0.14, 0.18, PI, lgt);  // UHF belly
    }
    // fin cap, beacon and RWR fairings
    side([[-5.92,4.70],[-6.96,4.70],[-7.02,4.80],[-6.9,4.86],[-6.1,4.84]], 0.1, drk, 0, 0.02);
    add(cyl(0.04, 0.04, 0.16, 10), drk, -7.08, 4.78, 0).rotation.z = PI/2;
    add(cyl(0.03, 0.03, 0.03, 10), mats.lamp, -7.17, 4.78, 0).rotation.z = PI/2;
    add(cyl(0.035, 0.035, 0.03, 10), redL, -6.5, 4.875, 0);
    side([[-6.3,2.32],[-6.75,2.3],[-6.9,2.55],[-6.55,2.75]], 0.16, drk, 0, 0.03); // fin-base antenna fairing
    // rudder & fin panels
    [1,-1].forEach(sd => {
      const fn = sd > 0 ? fin.up : fin.dn;
      patch(fn, 0.73, 0.99, 0.05, 0.58, midB, 0.009, 2, 3);   // rudder
      [[0.06,0.38],[0.4,0.7]].forEach(([u0,u1]) => [[0.05,0.3],[0.33,0.52],[0.7,0.98]].forEach(([s0,s1]) => patch(fn, u0, u1, s0, s1, pick(midA, midB), 0.008, 2, 2)));
      patch(fn, 0.06, 0.7, 0.55, 0.68, midA, 0.007, 3, 1);
    });
    // fin team band (both faces)
    fin.band(0.555, 0.675, team, 0.014);

    // ---------- wings: panels, flaps, team bands ----------
    wings.forEach((w, wi) => {
      // lower colour region
      patch(w.dn, 0.004, 0.996, 0.0, 0.995, lgt, 0.003, 10, 4, -0.002);
      [[w.up, 1], [w.dn, -1]].forEach(([fn, sgn]) => {
        const up = sgn > 0;
        const A = up ? [midA, midB] : [lgtA, lgtB];
        patch(fn, 0.01, 0.145, 0.03, 0.98, up ? midB : lgtB, 0.009, 2, 6);            // leading-edge flap
        patch(fn, 0.79, 0.995, 0.03, 0.62, up ? midA : lgtA, 0.009, 2, 4);             // flaperon
        patch(fn, 0.79, 0.995, 0.645, 0.98, up ? midB : lgtB, 0.008, 2, 2);            // fixed tip trailing edge
        const us = [0.165, 0.32, 0.47, 0.62, 0.77], ss = [0.03, 0.18, 0.32, 0.46, 0.6, 0.73, 0.86, 0.98];
        for(let a=0;a<4;a++) for(let b=0;b<7;b++){
          const mat = (up && b < 2 && a < 3) ? pick(drkA, drkB) : pick(A[0], A[1]);
          patch(fn, us[a]+0.005, us[a+1]-0.005, ss[b]+0.005, ss[b+1]-0.005, mat, 0.007, 2, 2);
          if(rnd() < 0.5){ const cu = (us[a]+us[a+1])/2 + (rnd()-0.5)*0.05, cs = (ss[b]+ss[b+1])/2 + (rnd()-0.5)*0.05;
            patch(fn, cu-0.035, cu+0.035, cs-0.035, cs+0.035, mat === A[0] || mat === drkA ? (up ? midB : lgtB) : (up ? midA : lgtA), 0.011, 1, 1); }
        }
        // flaperon hinge fairings (underside actuator bumps)
        if(!up) [0.12, 0.34, 0.55].forEach(s => { const p = fn(0.76, s, 0.008); add(box(0.32, 0.05, 0.06, 0.015), lgtB, p[0]-0.05, p[1]-0.012, p[2]); });
      });
      w.band(0.875, 0.93, team, 0.014);
      // static dischargers on the trailing edge
      [0.7, 0.82, 0.93].forEach(s => { const p = w.pt(1, s, 1, 0); rod(V3(p[0]+0.03, p[1], p[2]), V3(p[0]-0.12, p[1], p[2]), 0.005, frame, 5); });
    });
    // LERX top panels and vortex-strake edge seams
    [1,-1].forEach(sd => {
      for(let k=0;k<8;k++){ const x = 4.3 - k*0.42; add(box(0.34, 0.006, 0.1, 0.004), k%2 ? drkA : drkB, x-0.2, 2.037, sd*(F.at(x-0.2).hw + 0.07 + k*0.012)); }
    });

    // ---------- stabilators ----------
    stabs.forEach((w, wi) => {
      patch(w.dn, 0.004, 0.996, 0.0, 0.995, lgt, 0.003, 8, 3, -0.002);
      [[w.up, [midA, midB]], [w.dn, [lgtA, lgtB]]].forEach(([fn, A]) => {
        [[0.03,0.32],[0.35,0.64],[0.67,0.97]].forEach(([u0,u1]) => [[0.03,0.34],[0.37,0.66],[0.69,0.97]].forEach(([s0,s1]) => patch(fn, u0, u1, s0, s1, pick(A[0], A[1]), 0.008, 2, 2)));
      });
      [0.55, 0.85].forEach(s => { const p = w.pt(1, s, 1, 0); rod(V3(p[0]+0.03, p[1], p[2]), V3(p[0]-0.11, p[1], p[2]), 0.005, frame, 5); });
      // pivot fairing at the root
      const r = w.pt(0.45, 0, 1, 0); const sd = Math.sign(r[2]);
      add(box(0.7, 0.12, 0.12, 0.04), mid, r[0], r[1]-0.06, sd*1.0);
    });
    [0.3, 0.45].forEach(s => { const p = fin.pt(1, s, 1, 0); rod(V3(p[0]+0.03, p[1], 0), V3(p[0]-0.11, p[1], 0), 0.005, frame, 5); });
    { const p = fin.pt(1, 0.95, 1, 0); rod(V3(p[0]+0.03, p[1], 0), V3(p[0]-0.1, p[1], 0), 0.005, frame, 5); }

    // ---------- booms: speed brakes ----------
    booms.forEach((B, bi) => {
      const sd = bi ? -1 : 1;
      patch(B.P, -0.05, 0.05, -6.35, -7.1, seam, 0.008, 1, 3);                 // outboard split line
      patch(B.P, PI-0.05, PI+0.05, -6.35, -7.1, seam, 0.008, 1, 3);
      patch(B.P, 0, 2*PI, -6.33, -6.37, seam, 0.007, 16, 1);                    // hinge line
      patch(B.P, 0.1, PI-0.1, -6.4, -7.05, midB, 0.009, 4, 3);                   // upper petal
      patch(B.P, -PI+0.1, -0.1, -6.4, -7.05, lgtB, 0.009, 4, 3);                 // lower petal
      [[-3.3,-3.85],[-3.95,-4.5],[-4.6,-5.15],[-5.25,-5.7],[-5.8,-6.25]].forEach(([a,b]) => { patch(B.P, 0.15, PI-0.15, a, b, pick(midA,midB), 0.008, 3, 2); patch(B.P, -PI+0.15, -0.15, a, b, pick(lgtA,lgtB), 0.008, 3, 2); });
    });

    // ---------- gun, vents, lights ----------
    {
      const p = F.P(PI-0.12, 2.75);                                               // M61 muzzle port (port side)
      add(box(0.32, 0.07, 0.05, 0.02), soot, p[0], p[1], p[2]-0.01);
      for(let k=0;k<3;k++){ const q = F.P(PI-0.15, 2.4 - k*0.16); add(box(0.1, 0.03, 0.03, 0.008), soot, q[0], q[1], q[2]-0.005); }
    }
    [1,-1].forEach(sd => {
      const th = sd > 0 ? 0.35 : PI-0.35;
      for(let k=0;k<6;k++){ const q = F.P(th, -3.7 - k*0.12); add(box(0.06, 0.12, 0.02, 0.006), seam, q[0], q[1], q[2]); }   // engine bay louvres
      const l = I.P(sd>0 ? 0.0 : PI, 2.7); add(new THREE.SphereGeometry(0.035, 10, 8), sd>0 ? grnL : redL, l[0], l[1], l[2]); // position lights
      // formation strip lights
      const f1 = F.P(sd>0 ? 0.08 : PI-0.08, 5.0); add(box(0.32, 0.05, 0.015, 0.006), slime, f1[0], f1[1], f1[2]);
      const f2 = F.P(sd>0 ? 0.26 : PI-0.26, -5.0); add(box(0.32, 0.05, 0.015, 0.006), slime, f2[0], f2[1], f2[2]);
      add(box(0.3, 0.05, 0.012, 0.005), slime, -5.15, 3.3, sd*0.06);
      // chaff / flare dispensers on the lower aft fuselage
      const d = F.P(sd>0 ? -0.95 : PI+0.95, -4.85);
      const dg = group(d[0], d[1], d[2]); dg.rotation.x = sd*0.6;
      add(box(0.42, 0.03, 0.2, 0.008), drk, 0, 0, 0, dg);
      for(let a=0;a<6;a++) for(let b=0;b<3;b++) add(cyl(0.022, 0.022, 0.012, 8), soot, -0.17 + a*0.068, -0.016, -0.06 + b*0.06, dg);
    });
    // arresting hook (stowed)
    {
      const p = F.P(-PI/2, -5.7);
      bar(V3(-5.4, p[1]+0.02, 0), V3(-6.3, p[1]-0.06, 0), 0.06, 0.05, M(0x2c2c2c));
      bar(V3(-6.28, p[1]-0.06, 0), V3(-6.38, p[1]-0.03, 0), 0.07, 0.05, M(0xd8c63a));
    }

    // ---------- team stripes along the fuselage ----------
    [1,-1].forEach(sd => {
      const t0 = sd > 0 ? 0.13 : PI-0.37, t1 = sd > 0 ? 0.37 : PI-0.13;
      for(let x=5.55; x>1.75; x-=0.52) patch(F.P, t0, t1, x, x-0.4, team, 0.016, 4, 3);
      const r0 = sd > 0 ? 0.48 : PI-0.8, r1 = sd > 0 ? 0.8 : PI-0.48;
      for(let x=-3.5; x>-6.2; x-=0.52) patch(F.P, r0, r1, x, x-0.4, team, 0.016, 4, 3);
    });

    // ================= STORES =================
    STORES(side);
    EXTRA(side);
  }
  function EXTRA(side){
    const spY = x => interp(spTop, x)[0], pick = (a, b) => rnd() < 0.5 ? a : b;
    // ---- open main-gear bays (white liners with ribs and plumbing) ----
    [1,-1].forEach(sd => {
      const ta = sd > 0 ? -1.12 : PI+0.42, tb = sd > 0 ? -0.42 : PI+1.12;
      patch(F.P, ta, tb, -1.05, -2.65, white, 0.013, 4, 3);
      for(let k=0;k<6;k++){ const x = -1.15 - k*0.28; patch(F.P, ta+0.05, tb-0.05, x, x-0.035, hubM, 0.06, 3, 1); }
      [0.3, 0.6].forEach(f => { const th = ta + (tb-ta)*f; const a = F.P(th, -1.1, 0.03), b = F.P(th, -2.6, 0.03); rod(V3(...a), V3(...b), 0.012, M(0x9a8a50), 6); });
      // retraction actuator and brake line on the leg
      rod(V3(-1.55, 1.52, 0.48*sd), V3(-1.87, 0.95, 0.85*sd), 0.028, chrome, 8);
      rod(V3(-1.82, 1.45, 0.70*sd), V3(-1.86, 0.45, 0.99*sd), 0.008, M(0x222222), 5);
      add(box(0.1, 0.1, 0.06, 0.015), white, -1.86, 1.0, 0.86*sd);              // brace joint
      add(box(0.12, 0.08, 0.05, 0.015), metalD, -1.82, 1.32, 0.73*sd);          // uplock fitting
    });
    // nose-gear bay liner
    patch(I.P, -PI/2-0.32, -PI/2+0.32, 2.62, 1.48, white, 0.013, 4, 3);
    for(let k=0;k<4;k++){ const x = 2.5 - k*0.3; patch(I.P, -PI/2-0.28, -PI/2+0.28, x, x-0.03, hubM, 0.05, 3, 1); }
    add(box(0.12, 0.1, 0.1, 0.02), white, 2.09, 0.98, 0);                       // steering collar
    rod(V3(2.12, 1.0, 0.06), V3(2.1, 0.5, 0.05), 0.008, M(0x222222), 5);

    // ---- engine: turbine blades behind the flame holder, nozzle actuator fairings ----
    {
      const G = group(-6.45, 1.80, 0);
      for(let k=0;k<24;k++){ const a = k/24*PI*2; const b = add(new THREE.BoxGeometry(0.02, 0.27, 0.045), metalD, -0.15, Math.sin(a)*0.31, Math.cos(a)*0.31, G); b.rotation.x = -a + PI/2; b.rotation.y = 0.35; }
      for(let k=0;k<12;k++){ const a = k/12*PI*2 + 0.13; const f = add(box(0.26, 0.035, 0.06, 0.01), metalD, -0.1, Math.sin(a)*0.595, Math.cos(a)*0.595, G); f.rotation.x = -a + PI/2; }
    }
    // ---- compressor face blades ----
    { const s = I.at(2.25);
      for(let k=0;k<16;k++){ const a = k/16*PI*2 + 0.2; const b = add(new THREE.BoxGeometry(0.015, 0.16, 0.06), metal, 2.24, s.yc + Math.sin(a)*0.12*0.9, Math.cos(a)*0.2*0.9); b.rotation.x = -a + PI/2; b.rotation.y = 0.5; } }

    // ---- extra engine-bay louvres ----
    [1,-1].forEach(sd => {
      [[0.28, -2.4], [0.18, -5.6]].forEach(([th0, x0]) => {
        const th = sd > 0 ? th0 : PI - th0;
        for(let k=0;k<6;k++){ const q = F.P(th, x0 - k*0.1); add(box(0.05, 0.1, 0.02, 0.006), seam, q[0], q[1], q[2]); }
      });
    });
    // ---- pylon access panels and ejector feet ----
    const pyl = [[3.8,-1.55,-2.95,0.04,0.17],[3.0,-1.1,-2.95,0.06,0.27],[2.15,-0.35,-2.75,0.07,0.39]];
    pyl.forEach(([zz, x0, x1, hw, dep]) => [1,-1].forEach(sd => [1,-1].forEach(f => {
      add(box((x0-x1)*0.35, dep*0.35, 0.008, 0.003), lgtB, (x0+x1)/2 + 0.15, WY - dep*0.5, sd*zz + f*hw);
      add(box(0.1, 0.03, 0.006, 0.002), seam, (x0+x1)/2 - (x0-x1)*0.25, WY - dep*0.4, sd*zz + f*(hw+0.002));
    })));
    // ---- extra tyre grooves ----
    [[2.03, 0.23, 0, 0.15], [-1.9, 0.355, 1.18, 0.22], [-1.9, 0.355, -1.18, 0.22]].forEach(([x,r,z,w]) => {
      [-0.3, 0.3].forEach(f => add(new THREE.TorusGeometry(r*0.985, 0.005, 4, 32), mats.dark, x, r, z + f*w));
    });
    // ---- LE-flap actuator fairings under the wing ----
    wings.forEach(w => [0.15, 0.4, 0.65, 0.88].forEach(s => { const p = w.dn(0.12, s, 0.005); add(box(0.22, 0.035, 0.05, 0.012), lgtB, p[0]-0.04, p[1]-0.01, p[2]); }));
    // ---- small antennas on the intake and lower fuselage ----
    [1,-1].forEach(sd => {
      const q = I.P(sd>0 ? -0.6 : -PI+0.6, -0.3); const g = blade2(q, sd*0.9);
      const r = F.P(sd>0 ? -0.5 : PI+0.5, -4.1); blade2(r, sd*1.1);
      const t = F.P(sd>0 ? 0.05 : PI-0.05, -6.0); add(cyl(0.03, 0.03, 0.04, 10), drk, t[0], t[1], t[2]).rotation.x = PI/2;  // aft RWR
    });
    function blade2(p, rx){ const G = group(p[0], p[1], p[2]); G.rotation.x = rx; add(box(0.12, 0.015, 0.06, 0.005), lgtB, 0, 0, 0, G); add(new THREE.BoxGeometry(0.08, 0.1, 0.012), lgtB, -0.01, 0.05, 0, G).rotation.z = 0.3; return G; }
    // ---- ECM pod and Sniper detail panels ----
    [[0.3,1],[0.3,-1],[-0.5,1],[-0.5,-1],[1.3,1],[1.3,-1]].forEach(([x,f]) => add(box(0.36, 0.14, 0.012, 0.004), lgtB, -0.8 + x, 0.83, f*0.155));
    // ---- spine panels and vents ----
    for(let k=0;k<8;k++){ const x = 0.95 - k*0.5; if(x < 0.45 && x > -0.05) continue; const y = spY(x-0.2); add(box(0.42, 0.012, SP.at(x-0.2).hw*1.1, 0.004), pick(drkA, drkB), x-0.2, y-0.004, 0); }
    [1,-1].forEach(sd => { for(let k=0;k<3;k++){ const x = -1.2 - k*0.5; add(box(0.12, 0.03, 0.04, 0.008), seam, x, spY(x)-0.06, sd*SP.at(x).hw*0.85); } });
    // ---- denser intake skin with hatches ----
    for(let i=0;i<4;i++) for(let j=0;j<7;j++){
      if(rnd() < 0.35) continue;
      const xa = 2.82 - i*0.52, ta = -PI - 0.15 + j*((PI+0.3)/7), tb = ta + (PI+0.3)/7;
      const cu = (ta+tb)/2, cv = xa - 0.26 + (rnd()-0.5)*0.15;
      patch(I.P, cu-0.1, cu+0.1, cv+0.1, cv-0.1, pick(lgtA, lgtB), 0.011, 2, 1);
    }
    // ---- ventral fin panels ----
    [1,-1].forEach(sd => [[-4.55,0.18],[-5.1,0.2],[-4.75,0.42]].forEach(([x, d]) => {
      const g = group(0, 1.55, sd*0.60); g.rotation.x = -sd*0.26;
      add(box(0.36, 0.12, 0.05, 0.006), lgtB, x, -d, 0, g);
    }));
    // ---- stabilator & fin access hatches ----
    stabs.forEach(w => [w.up, w.dn].forEach((fn, i) => [[0.25,0.3],[0.55,0.6],[0.4,0.8]].forEach(([u,s0]) => patch(fn, u-0.06, u+0.06, s0-0.05, s0+0.05, i ? lgtA : midA, 0.011, 1, 1))));
    [fin.up, fin.dn].forEach(fn => [[0.2,0.2],[0.5,0.42],[0.3,0.8]].forEach(([u,s0]) => patch(fn, u-0.06, u+0.06, s0-0.04, s0+0.04, midB, 0.011, 1, 1)));
    // ---- nozzle petal hinge blocks ----
    { const G = group(-6.45, 1.80, 0);
      for(let k=0;k<16;k++){ const a = k/16*PI*2; const h = add(box(0.08, 0.03, 0.1, 0.008), metalD, -0.2, Math.sin(a)*0.565, Math.cos(a)*0.565, G); h.rotation.x = -a + PI/2; } }
    // ---- tank panels ----
    [1,-1].forEach(sd => [2.4, 1.0].forEach(a => [1,-1].forEach(f => add(box(0.3, 0.012, 0.16, 0.004), lgtB, -3.55 + a, WY-0.39-0.33 + f*0.326, sd*2.15))));
  }

  function STORES(side){
    const wingLow = (w, x) => WY;   // pylons are rooted inside the wing at its chord plane
    function pylon(x0, x1, z, yTop, yBot, mat=lgt, th=0.11){
      const L = x0 - x1;
      return side([[x0, yTop],[x1, yTop],[x1+L*0.08, yBot+0.05],[x1+L*0.18, yBot],[x0-L*0.12, yBot],[x0-L*0.02, yBot+0.07]], th, mat, z, 0.02);
    }
    function sway(x, z, yPy, yStore, half){
      [-1,1].forEach(f => rod(V3(x, yPy, z + f*0.03), V3(x, yStore, z + f*half), 0.012, metalD, 6));
    }
    function fins(G, n, a0, root, tip, span, sweep, r, mat, th=0.012, phase=PI/4){
      for(let k=0;k<n;k++){ const f = add(finGeo(root, tip, span, sweep, th), mat, a0, 0, 0, G); f.geometry.translate(0, r-0.004, 0); f.rotation.x = phase + k*2*PI/n; }
    }
    // AIM-120C AMRAAM; G origin at tail centre, +x forward, hangers toward +y
    function aim120(G){
      latheX([[0,0],[0.075,0],[0.089,0.04],[0.089,3.2],[0.08,3.36],[0.058,3.5],[0.028,3.61],[0,3.65]], msl, 0,0,0, G, 18);
      add(cyl(0.091, 0.091, 0.03, 18), mslG, 3.0, 0, 0, G).rotation.z = PI/2;
      add(cyl(0.091, 0.091, 0.025, 18), yellowB, 2.6, 0, 0, G).rotation.z = PI/2;
      add(cyl(0.091, 0.091, 0.025, 18), brownB, 1.2, 0, 0, G).rotation.z = PI/2;
      fins(G, 4, 1.78, 0.42, 0.14, 0.12, 0.26, 0.089, mslG, 0.012);
      fins(G, 4, 0.03, 0.30, 0.14, 0.16, 0.13, 0.089, mslG, 0.012);
      add(box(1.6, 0.02, 0.03, 0.006), mslG, 1.6, 0.09, 0, G);       // wiring tunnel
      [0.7, 2.3].forEach(a => add(box(0.1, 0.05, 0.05, 0.01), metalD, a, 0.1, 0, G));
    }
    function aim9x(G){
      latheX([[0,0],[0.055,0],[0.0635,0.03],[0.0635,2.86],[0.05,2.95],[0.03,3.0],[0,3.02]], mslG, 0,0,0, G, 16);
      add(new THREE.SphereGeometry(0.035, 10, 8), seeker, 2.99, 0, 0, G);
      add(cyl(0.065, 0.065, 0.025, 16), yellowB, 2.3, 0, 0, G).rotation.z = PI/2;
      fins(G, 4, 2.45, 0.14, 0.06, 0.045, 0.06, 0.0635, mslG, 0.01);
      fins(G, 4, 0.04, 0.22, 0.1, 0.12, 0.1, 0.0635, mslG, 0.012);
      add(box(1.2, 0.02, 0.025, 0.006), mslG, 1.4, 0.065, 0, G);
      [0.6, 1.9].forEach(a => add(box(0.08, 0.045, 0.045, 0.01), metalD, a, 0.075, 0, G));
    }
    function harm(G){
      latheX([[0,0],[0.11,0],[0.127,0.04],[0.127,3.6],[0.112,3.82],[0.075,4.0],[0.025,4.14],[0,4.17]], msl, 0,0,0, G, 18);
      add(cyl(0.129, 0.129, 0.03, 18), mslG, 3.55, 0, 0, G).rotation.z = PI/2;
      add(cyl(0.129, 0.129, 0.03, 18), yellowB, 3.0, 0, 0, G).rotation.z = PI/2;
      add(cyl(0.129, 0.129, 0.03, 18), brownB, 1.3, 0, 0, G).rotation.z = PI/2;
      fins(G, 4, 2.2, 0.95, 0.16, 0.30, 0.7, 0.127, mslG, 0.016);
      fins(G, 4, 0.03, 0.48, 0.2, 0.24, 0.24, 0.127, mslG, 0.014);
      add(box(2.4, 0.025, 0.04, 0.008), mslG, 1.9, 0.128, 0, G);
      [0.9, 2.7].forEach(a => add(box(0.12, 0.05, 0.06, 0.01), metalD, a, 0.14, 0, G));
    }
    function tank(G){ // 370 US gal wing tank, origin tail centre
      latheX([[0,0],[0.06,0.0],[0.16,0.25],[0.27,0.62],[0.33,1.05],[0.33,3.3],[0.285,3.75],[0.19,4.15],[0.08,4.48],[0,4.6]], lgt, 0,0,0, G, 22);
      [1.6, 2.7].forEach(a => add(cyl(0.334, 0.334, 0.02, 22), seam, a, 0, 0, G).rotation.z = PI/2);
      add(cyl(0.05, 0.05, 0.03, 10), metalD, 2.2, 0.325, 0, G);              // filler cap
      [1.4, 3.0].forEach(a => add(box(0.12, 0.04, 0.08, 0.01), metalD, a, 0.33, 0, G)); // lugs
      add(box(0.7, 0.012, 0.05, 0.004), seam, 2.2, -0.33, 0, G);
    }

    // ---- wingtip LAU-129 rails + AIM-120C ----
    wings.forEach((w, wi) => {
      const sd = wi ? -1 : 1, zt = 4.55*sd;
      side([[-0.85, WY+0.035],[-3.28, WY+0.035],[-3.33, WY-0.035],[-0.95, WY-0.05],[-0.7, WY]], 0.15, lgt, zt + sd*0.06, 0.02).name = 'tiprail';
      const G = group(-3.32, WY-0.01, zt + sd*0.225); G.rotation.x = -sd*PI/2; aim120(G);
      add(box(2.2, 0.03, 0.025, 0.008), metalD, -1.9, WY-0.01, zt + sd*0.14);
    });

    // ---- stations 2/8: AIM-9X on LAU-129 under small pylons ----
    wings.forEach((w, wi) => {
      const sd = wi ? -1 : 1, z = 3.8*sd;
      pylon(-1.55, -2.95, z, WY, WY-0.17, lgt, 0.08);
      side([[-1.25, WY-0.16],[-3.05, WY-0.16],[-3.1, WY-0.23],[-1.35, WY-0.25]], 0.09, lgt, z, 0.015);
      const G = group(-3.35, WY-0.32, z); aim9x(G);
    });
    // ---- stations 3/7: AGM-88 HARM on LAU-118 ----
    wings.forEach((w, wi) => {
      const sd = wi ? -1 : 1, z = 3.0*sd;
      pylon(-1.1, -2.95, z, WY, WY-0.27, lgt, 0.12);
      side([[-0.75, WY-0.26],[-3.15, WY-0.26],[-3.2, WY-0.36],[-0.85, WY-0.39]], 0.14, lgt, z, 0.02);
      const G = group(-3.4, WY-0.38-0.135, z); harm(G);
    });
    // ---- stations 4/6: 370 gal tanks ----
    wings.forEach((w, wi) => {
      const sd = wi ? -1 : 1, z = 2.15*sd;
      pylon(-0.35, -2.75, z, WY, WY-0.39, lgt, 0.14);
      const G = group(-3.55, WY-0.39-0.33, z); tank(G);
      [-0.9, -2.2].forEach(x => sway(x, z, WY-0.37, WY-0.39-0.06, 0.18));
      add(box(1.6, 0.03, 0.03, 0.008), seam, -1.55, WY-0.2, z + sd*0.071);
    });
    // ---- station 5: ALQ-184 ECM pod on the centreline ----
    {
      const yTop = I.at(-0.8).yc - I.at(-0.8).rb + 0.04;
      pylon(0.25, -1.85, 0, yTop, 1.0, lgt, 0.12);
      const P = body([
        [1.98, 0.00, 0.78, 0.00, 0.00, 2.0],
        [1.85, 0.10, 0.78, 0.12, 0.13, 2.2],
        [1.55, 0.15, 0.78, 0.20, 0.21, 2.6],
        [-1.55,0.15, 0.78, 0.20, 0.21, 2.6],
        [-1.85,0.10, 0.78, 0.12, 0.13, 2.2],
        [-1.98,0.00, 0.78, 0.00, 0.00, 2.0],
      ]);
      const L = []; for(let x=1.98; x>=-1.98; x-=0.11) L.push(P.loop(x, 24)); L.push(P.loop(-1.98, 24));
      const pod = loft(L, lgt); pod.position.x = -0.8; pod.name = 'ecm';
      [1.75, -1.75].forEach(x => { const s = add(cyl(0.1, 0.1, 0.12, 14), drk, -0.8 + x*0.97, 0.78, 0); s.rotation.z = PI/2; });
      [[0.9,1],[0.9,-1],[-0.9,1],[-0.9,-1]].forEach(([x,f]) => add(box(0.34, 0.12, 0.05, 0.02), lgtB, -0.8+x, 0.68, f*0.15));
      [-0.3, 0.4].forEach(x => add(box(0.5, 0.012, 0.25, 0.004), seam, -0.8+x, 0.995, 0));
      add(box(0.6, 0.04, 0.12, 0.01), lgtB, -0.8, 0.565, 0);
      [-0.15, -1.45].forEach(x => sway(x, 0, 1.02, 0.95, 0.12));
    }
    // ---- intake chin stations: Sniper pod (stbd) and HTS pod (port) ----
    [1,-1].forEach(sd => {
      const z = 0.6*sd, xs = 1.35;
      const sTop = I.P(sd>0 ? -0.55 : -PI+0.55, xs);
      side([[xs+0.45, sTop[1]+0.05],[xs-0.45, sTop[1]+0.05],[xs-0.4, sTop[1]-0.14],[xs+0.35, sTop[1]-0.16]], 0.09, lgt, sTop[2]*1.02, 0.02);
      if(sd > 0){
        const G = group(xs-1.25, sTop[1]-0.16-0.15, sTop[2]*1.02);
        latheX([[0,0],[0.09,0],[0.15,0.15],[0.15,1.9],[0.148,2.0]], lgt, 0,0,0, G, 18);
        add(new THREE.SphereGeometry(0.148, 16, 12), lgt, 2.05, 0, 0, G);
        add(cyl(0.15, 0.15, 0.1, 18), seam, 1.98, 0, 0, G).rotation.z = PI/2;
        const win = add(box(0.03, 0.14, 0.14, 0.01), seeker, 2.16, -0.02, 0, G); win.rotation.y = 0.0;
        add(cyl(0.12, 0.12, 0.02, 14), metalD, 2.19, 0, 0, G).rotation.z = PI/2;
        [0.6, 1.3].forEach(a => add(cyl(0.152, 0.152, 0.02, 18), seam, a, 0, 0, G).rotation.z = PI/2);
        add(box(0.5, 0.05, 0.08, 0.01), lgtB, 1.0, -0.14, 0, G);
      } else {
        const G = group(xs-0.75, sTop[1]-0.16-0.1, sTop[2]*1.02);
        latheX([[0,0],[0.07,0],[0.1,0.1],[0.1,1.25],[0.07,1.38],[0,1.44]], lgt, 0,0,0, G, 16);
        [0.35, 0.8].forEach(a => add(box(0.22, 0.06, 0.06, 0.012), drk, a, -0.1, 0, G));
        add(cyl(0.102, 0.102, 0.02, 16), seam, 1.1, 0, 0, G).rotation.z = PI/2;
      }
    });
  }
}});
