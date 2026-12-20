// CAIC Z-10 "Fierce Thunderbolt" attack helicopter (China)
// +X = nose, +Y = up, +Z = starboard. Units: metres.
registerVehicle({ id:'z10', name:'CAIC Z-10 Fierce Thunderbolt', nation:'China', role:'Attack helicopter', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const V3 = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  const UP = V3(0,1,0);

  // ---------- materials ----------
  const body   = paint(0x4b5446);              // PLA Army Aviation dark grey-green
  const bodyD  = paint(0x424a3e);              // slightly darker access panels
  const bodyL  = paint(0x566050);
  const seam   = M(0x323830);
  const rivet  = M(0x3c4338);
  const blade  = paint(0x34382f);
  const glass  = mats.glass;
  const frameM = paint(0x3f473b);
  const steel  = mats.steel, dark = mats.dark, rubber = mats.rubber;
  const metal  = M(0x6a6e6a, {roughness:0.5, metalness:0.3});
  const soot   = M(0x1e1f1c);
  const white  = M(0xd9d6cc);
  const warnY  = M(0xc9a227);
  const red    = mats.red, lamp = mats.lamp;
  const sensor = M(0x2b3a44, {roughness:0.25});

  // ---------- generic helpers ----------
  function bar(a, b, r, mat, seg=8, rTop){
    const d = V3().subVectors(b, a), L = d.length();
    const m = add(cyl(rTop===undefined ? r : rTop, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  // orient a mesh so its local X follows tx and local Y follows ny
  function orient(m, tx, ny){
    const Y = ny.clone().normalize();
    const X = tx.clone().sub(Y.clone().multiplyScalar(tx.dot(Y))).normalize();
    const Z = V3().crossVectors(X, Y);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    return m;
  }
  // triangle soup -> mesh; each tri carries a reference point that lies INSIDE the solid
  function soup(tris, mat, parent=root){
    const pos = [], uv = [];
    const ab = V3(), ac = V3(), n = V3(), m = V3();
    for(const [a,b,c,r] of tris){
      ab.subVectors(b,a); ac.subVectors(c,a); n.crossVectors(ab,ac);
      m.copy(a).add(b).add(c).multiplyScalar(1/3).sub(r);
      const o = n.dot(m) < 0 ? [a,c,b] : [a,b,c];
      for(const p of o){ pos.push(p.x,p.y,p.z); uv.push(p.x*0.5 + p.z*0.35, p.y*0.5 + p.z*0.35); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return add(g, mat, 0, 0, 0, parent);
  }
  const root = K.root;

  // Faceted lofted body: stations (descending x) with a 6-sided section
  // section points: 0 top-left, 1 top-right, 2 chine-right, 3 bottom-right, 4 bottom-left, 5 chine-left
  // facets: 0 top, 1 upper-right, 2 lower-right, 3 bottom, 4 lower-left, 5 upper-left
  function loft(st, mat, parent=root, caps=true){
    const sec = s => { const z = s.zc||0, y = s.yo||0; return [[s.yT+y, z-s.t],[s.yT+y, z+s.t],[s.yC+y, z+s.c],[s.yB+y, z+s.b],[s.yB+y, z-s.b],[s.yC+y, z-s.c]]; };
    const keys = ['yB','yC','yT','b','c','t','zc','yo'];
    function at(x){
      if(x >= st[0].x) return Object.assign({}, st[0], {x});
      for(let i=0;i<st.length-1;i++){
        const A = st[i], B = st[i+1];
        if(x <= A.x && x >= B.x){
          const k = (A.x - x) / Math.max(1e-6, A.x - B.x), s = {x};
          keys.forEach(q => s[q] = (A[q]||0) + ((B[q]||0) - (A[q]||0)) * k);
          return s;
        }
      }
      return Object.assign({}, st[st.length-1], {x});
    }
    const pts = x => sec(at(x)).map(([y,z]) => V3(x,y,z));
    const cen = x => { const p = pts(x); const c = V3(); p.forEach(q => c.add(q)); return c.multiplyScalar(1/p.length); };
    const P = (x,f,t) => { const p = pts(x); return p[f].clone().lerp(p[(f+1)%6], t); };
    function N(x,f,t=0.5){
      const e = 0.02, T = V3().subVectors(P(x-e,f,t), P(x+e,f,t));
      const p = pts(x), E = V3().subVectors(p[(f+1)%6], p[f]);
      const n = V3().crossVectors(E, T).normalize();
      if(n.dot(V3().subVectors(P(x,f,t), cen(x))) < 0) n.negate();
      return n;
    }
    const tris = [];
    for(let i=0;i<st.length-1;i++){
      const A = pts(st[i].x), B = pts(st[i+1].x), r = cen((st[i].x+st[i+1].x)/2);
      for(let k=0;k<6;k++){ const j=(k+1)%6; tris.push([A[k],A[j],B[j],r],[A[k],B[j],B[k],r]); }
    }
    if(caps){
      [0, st.length-1].forEach(i => { const p = pts(st[i].x), c = cen(st[i].x), r = c.clone().add(V3(i?1:-1,0,0).multiplyScalar(0.05));
        for(let k=0;k<6;k++) tris.push([c, p[k], p[(k+1)%6], r]); });
    }
    const mesh = soup(tris, mat, parent);
    // conformal brick on the surface: x0..x1 along facet f from t0..t1, raised h
    function skin(x0, x1, f, t0, t1, h, m, nu=3, nv=1, inset=-0.006){
      const O = [], I = [];
      for(let u=0;u<=nu;u++){ const x = x0 + (x1-x0)*u/nu; O.push([]); I.push([]);
        for(let v=0;v<=nv;v++){ const t = t0 + (t1-t0)*v/nv, p = P(x,f,t), n = N(x,f,t);
          O[u].push(p.clone().addScaledVector(n, h)); I[u].push(p.clone().addScaledVector(n, inset)); } }
      const tr = [], cc = V3(); let cnt = 0;
      O.forEach((row,u) => row.forEach((p,v) => { cc.add(p).add(I[u][v]); cnt += 2; })); cc.multiplyScalar(1/cnt);
      for(let u=0;u<nu;u++) for(let v=0;v<nv;v++){
        tr.push([O[u][v],O[u+1][v],O[u+1][v+1],I[u][v]],[O[u][v],O[u+1][v+1],O[u][v+1],I[u][v]]);
        tr.push([I[u][v],I[u+1][v],I[u+1][v+1],O[u][v]],[I[u][v],I[u+1][v+1],I[u][v+1],O[u][v]]);
      }
      const side = (a,b,c,d) => { tr.push([a,b,c,cc],[a,c,d,cc]); };
      for(let u=0;u<nu;u++){ side(O[u][0],O[u+1][0],I[u+1][0],I[u][0]); side(O[u][nv],O[u+1][nv],I[u+1][nv],I[u][nv]); }
      for(let v=0;v<nv;v++){ side(O[0][v],O[0][v+1],I[0][v+1],I[0][v]); side(O[nu][v],O[nu][v+1],I[nu][v+1],I[nu][v]); }
      return soup(tr, m, parent);
    }
    // place a mesh on the surface, local Y along the normal, local X along the body axis
    function on(x, f, t, geo, m, lift=0){
      const p = P(x,f,t), n = N(x,f,t);
      const mesh = add(geo, m, 0,0,0, parent);
      mesh.position.copy(p).addScaledVector(n, lift);
      orient(mesh, V3(1,0,0), n);
      return mesh;
    }
    return {mesh, at, P, N, pts, cen, skin, on};
  }

  // =====================================================================
  // FUSELAGE
  // =====================================================================
  const S = (x,yB,yC,yT,b,c,t) => ({x,yB,yC,yT,b,c,t});
  const fus = loft([
    S( 6.86, 0.86, 1.04, 1.20, 0.16, 0.20, 0.11),
    S( 6.50, 0.74, 1.10, 1.40, 0.26, 0.34, 0.18),
    S( 6.00, 0.70, 1.15, 1.58, 0.32, 0.44, 0.27),
    S( 5.20, 0.68, 1.18, 1.66, 0.36, 0.50, 0.38),
    S( 4.40, 0.67, 1.20, 1.70, 0.37, 0.52, 0.40),
    S( 4.18, 0.67, 1.21, 1.86, 0.37, 0.52, 0.40),
    S( 3.20, 0.68, 1.24, 1.88, 0.38, 0.53, 0.40),
    S( 2.60, 0.70, 1.26, 1.95, 0.38, 0.53, 0.40),
    S( 1.50, 0.72, 1.28, 2.04, 0.38, 0.53, 0.40),
    S( 0.00, 0.76, 1.30, 2.05, 0.37, 0.52, 0.39),
    S(-1.30, 0.90, 1.35, 2.00, 0.32, 0.46, 0.34),
    S(-2.40, 1.18, 1.45, 1.88, 0.22, 0.30, 0.22),
    S(-3.20, 1.30, 1.50, 1.82, 0.19, 0.26, 0.19),
    S(-6.40, 1.47, 1.60, 1.76, 0.12, 0.17, 0.12),
    S(-7.05, 1.52, 1.62, 1.72, 0.09, 0.12, 0.08),
  ], body);

  // ---------- canopies (stepped tandem, flat-panel glazing) ----------
  const cf = [[5.95,-0.17],[5.95,0.17],[5.55,0.36],[4.36,0.38],[4.36,-0.38],[5.55,-0.36]];
  const ct = [[5.22,-0.09],[5.22,0.09],[5.02,0.20],[4.50,0.21],[4.50,-0.21],[5.02,-0.20]];
  frustum(cf, ct, 1.58, 2.17, glass);
  const rf = [[4.42,-0.19],[4.42,0.19],[4.16,0.38],[2.62,0.39],[2.62,-0.39],[4.16,-0.38]];
  const rt = [[3.72,-0.09],[3.72,0.09],[3.52,0.21],[2.86,0.22],[2.86,-0.22],[3.52,-0.21]];
  frustum(rf, rt, 1.84, 2.52, glass);

  const MF = f => (6 - f) % 6;          // mirror facet (starboard <-> port); t -> 1-t
  const sides = fn => [1,-1].forEach(fn);

  // ---------- spine / transmission & engine deck fairing ----------
  const SP = (x,yB,yC,yT,b,c,t) => ({x,yB,yC,yT,b,c,t});
  const spine = loft([
    SP( 2.78, 1.90, 2.02, 2.05, 0.30, 0.34, 0.18),
    SP( 2.25, 1.90, 2.26, 2.58, 0.34, 0.37, 0.25),
    SP(-0.70, 1.90, 2.26, 2.58, 0.33, 0.36, 0.24),
    SP(-1.25, 1.88, 2.06, 2.24, 0.28, 0.31, 0.16),
  ], body);

  // ---------- engine nacelles ----------
  const nac = {};
  sides(s => {
    const z = 0.62*s, N = (x,yB,yC,yT,b,c,t) => ({x,yB,yC,yT,b,c,t,zc:z});
    nac[s] = loft([
      N( 1.82, 1.68, 1.94, 2.15, 0.14, 0.20, 0.12),
      N( 1.45, 1.56, 1.93, 2.27, 0.20, 0.27, 0.18),
      N(-0.55, 1.56, 1.93, 2.27, 0.20, 0.27, 0.18),
      N(-1.30, 1.66, 1.96, 2.20, 0.17, 0.23, 0.15),
    ], body);
    // intake: lip frame, dark throat, FOD screen grid
    const ix = 1.83;
    add(box(0.06, 0.40, 0.34, 0.015), dark, ix-0.01, 1.92, z);
    bar(V3(ix+0.02,1.72,z-0.17*s*0+(-0.17)), V3(ix+0.02,1.72,z+0.17), 0.02, frameM, 6);
    bar(V3(ix+0.02,2.12,z-0.15), V3(ix+0.02,2.12,z+0.15), 0.02, frameM, 6);
    bar(V3(ix+0.02,1.72,z-0.17), V3(ix+0.02,2.12,z-0.15), 0.02, frameM, 6);
    bar(V3(ix+0.02,1.72,z+0.17), V3(ix+0.02,2.12,z+0.15), 0.02, frameM, 6);
    for(let k=1;k<5;k++){ const zz = z - 0.16 + k*0.064; bar(V3(ix+0.03,1.73,zz), V3(ix+0.03,2.11,zz), 0.007, steel, 4); }
    for(let k=1;k<6;k++){ const yy = 1.72 + k*0.067; bar(V3(ix+0.035,yy,z-0.16), V3(ix+0.035,yy,z+0.16), 0.007, steel, 4); }
    // IR-suppressed exhaust: duct turned aft/outward/up, louvred outlet
    const G = group(-1.24, 1.97, z + 0.02*s); G.rotation.set(0, s*0.55, -0.16);
    add(box(0.90, 0.30, 0.28, 0.04), body, -0.42, 0, 0, G);
    add(box(0.06, 0.34, 0.32, 0.015), bodyD, -0.86, 0, 0, G);
    add(box(0.02, 0.26, 0.24, 0.005), soot, -0.89, 0, 0, G);
    for(let k=0;k<5;k++) add(box(0.03, 0.012, 0.25, 0.003), steel, -0.90, -0.10 + k*0.05, 0, G);
    add(box(0.50, 0.012, 0.24, 0.003), soot, -0.55, 0.155, 0, G);          // heat-stained top
    for(let k=0;k<4;k++) add(box(0.10, 0.015, 0.20, 0.004), seam, -0.25 - k*0.13, 0.158, 0, G);  // cooling slots
    add(box(0.05, 0.31, 0.29, 0.01), seam, -0.12, 0, 0, G);              // clamp ring
    // engine bay doors with hinges and latches
    nac[s].skin(1.25, 0.15, s>0?1:5, 0.12, 0.88, 0.008, bodyD, 2, 1);
    nac[s].skin(0.05, -0.85, s>0?1:5, 0.12, 0.88, 0.008, bodyD, 2, 1);
    nac[s].skin(1.25, 0.15, s>0?2:4, 0.1, 0.85, 0.008, bodyD, 2, 1);
    nac[s].skin(0.05, -0.85, s>0?2:4, 0.1, 0.85, 0.008, bodyD, 2, 1);
    // cooling grille on top of each nacelle
    nac[s].skin(0.95, 0.35, 0, 0.18, 0.82, 0.006, seam, 2, 1);
    for(let k=0;k<7;k++) nac[s].on(0.91 - k*0.085, 0, 0.5, box(0.025, 0.02, 0.20, 0.004), dark, 0.008);
  });

  // ---------- stub wings with pylons ----------
  const wings = {};
  sides(s => {
    const W = group(0.50, 1.22, 0.40*s); W.rotation.x = s*0.07; wings[s] = W;
    plate([[0.56,0],[0.36,1.80*s],[-0.40,1.80*s],[-0.60,0]], -0.075, 0.075, body, W, 0.03);
    // leading-edge cap & trailing-edge flap strip
    const le = bar(V3(0.555,0,0.02*s), V3(0.36,0,1.78*s), 0.05, bodyL, 6); W.add(le);
    plate([[-0.40,0.06*s],[-0.40,1.72*s],[-0.58,1.72*s],[-0.62,0.06*s]], -0.035, 0.035, bodyD, W, 0.01).position.y = 0;
    // wingtip sensor pod (missile-approach warning) and nav light
    add(box(0.70, 0.16, 0.14, 0.04), bodyD, 0.0, 0, 1.84*s, W);
    const d1 = add(new THREE.SphereGeometry(0.06, 10, 8), sensor, 0.36, 0, 1.84*s, W);
    const d2 = add(new THREE.SphereGeometry(0.055, 10, 8), sensor, -0.36, 0, 1.84*s, W);
    add(box(0.08, 0.05, 0.03, 0.01), s>0 ? M(0x2fbf5a) : red, 0.12, 0.0, 1.92*s, W);
    // pylons
    [0.82, 1.45].forEach((pz, i) => {
      add(box(0.80, 0.24, 0.08, 0.025), bodyD, 0.02, -0.19, pz*s, W);
      add(box(0.70, 0.03, 0.12, 0.01), steel, 0.02, -0.31, pz*s, W);          // ejector rail plate
      [-0.22, 0.26].forEach(bx => { const sb = add(box(0.04, 0.12, 0.20, 0.01), steel, bx, -0.30, pz*s, W); }); // sway braces
      for(let k=0;k<4;k++) add(box(0.03, 0.03, 0.09, 0.006), rivet, -0.25 + k*0.17, -0.12, pz*s, W);
      if(i === 0){
        // 19-tube rocket pod
        const py = -0.53, L = 1.45, R = 0.21;
        const pod = add(cyl(R, R, L, 20), bodyL, 0.08, py, pz*s, W); pod.rotation.z = Math.PI/2;
        [0.08+L/2, 0.08-L/2].forEach((ex, e) => {
          const rim = add(new THREE.TorusGeometry(R-0.012, 0.016, 6, 20), seam, ex, py, pz*s, W); rim.rotation.y = Math.PI/2;
          const face = add(cyl(R-0.01, R-0.01, 0.02, 20), dark, ex + (e?-0.002:0.002), py, pz*s, W); face.rotation.z = Math.PI/2;
          const holes = [[0,0]];
          for(let k=0;k<6;k++) holes.push([Math.cos(k*Math.PI/3)*0.072, Math.sin(k*Math.PI/3)*0.072]);
          for(let k=0;k<6;k++) holes.push([Math.cos(k*Math.PI/3)*0.144, Math.sin(k*Math.PI/3)*0.144]);
          for(let k=0;k<6;k++) holes.push([Math.cos(k*Math.PI/3+Math.PI/6)*0.125, Math.sin(k*Math.PI/3+Math.PI/6)*0.125]);
          holes.forEach(([hy,hz]) => {
            const ring = add(new THREE.TorusGeometry(0.026, 0.007, 4, 10), bodyL, ex + (e?-0.012:0.012), py+hy, pz*s+hz, W); ring.rotation.y = Math.PI/2;
            if(!e){ const nose = add(cyl(0.004, 0.022, 0.05, 8), white, ex + 0.005, py+hy, pz*s+hz, W); nose.rotation.z = -Math.PI/2; }
          });
        });
        [-0.25, 0.45].forEach(bx => { const band = add(cyl(R+0.012, R+0.012, 0.05, 20), seam, bx, py, pz*s, W); band.rotation.z = Math.PI/2; });
        [-0.25, 0.45].forEach(bx => add(box(0.08, 0.06, 0.06, 0.01), steel, bx, py+R+0.01, pz*s, W));   // suspension lugs
      } else {
        // HJ-10 quad launcher: central frame + 4 missiles on rails
        add(box(1.10, 0.60, 0.05, 0.015), steel, 0.05, -0.62, pz*s, W);
        add(box(1.20, 0.05, 0.12, 0.01), steel, 0.05, -0.34, pz*s, W);
        [-0.50, -0.80].forEach(my => {
          [-1,1].forEach(side => {
            const mz = pz*s + side*0.145;
            add(box(1.25, 0.04, 0.06, 0.008), dark, 0.05, my, pz*s + side*0.05, W);   // launch rail
            const mg = group(0.12, my, mz, W);
            const bodyM = add(cyl(0.085, 0.085, 1.30, 14), bodyL, 0, 0, 0, mg); bodyM.rotation.z = Math.PI/2;
            const n1 = add(cyl(0.045, 0.085, 0.22, 14), bodyL, 0.76, 0, 0, mg); n1.rotation.z = -Math.PI/2;
            add(new THREE.SphereGeometry(0.046, 10, 8), sensor, 0.87, 0, 0, mg);
            const nz = add(cyl(0.06, 0.07, 0.05, 12), soot, -0.67, 0, 0, mg); nz.rotation.z = Math.PI/2;
            const bd = add(cyl(0.088, 0.088, 0.03, 14), warnY, 0.45, 0, 0, mg); bd.rotation.z = Math.PI/2;
            const bd2 = add(cyl(0.088, 0.088, 0.03, 14), seam, -0.2, 0, 0, mg); bd2.rotation.z = Math.PI/2;
            for(let k=0;k<4;k++){
              const a = Math.PI/4 + k*Math.PI/2;
              const fin = add(box(0.18, 0.012, 0.11, 0.004), bodyL, -0.55, Math.sin(a)*0.12, Math.cos(a)*0.12, mg); fin.rotation.x = -a;
              const can = add(box(0.07, 0.008, 0.05, 0.003), bodyL, 0.55, Math.sin(a)*0.1, Math.cos(a)*0.1, mg); can.rotation.x = -a;
            }
            add(box(0.20, 0.05, 0.04, 0.008), steel, 0.0, 0, -side*0.075, mg);         // rail shoe
          });
        });
      }
    });
  });

  // ---------- chin gun turret (23 mm) ----------
  {
    const gx = 5.85;
    add(cyl(0.20, 0.22, 0.08, 16), bodyD, gx, 0.67, 0);
    add(cyl(0.17, 0.17, 0.10, 16), steel, gx, 0.60, 0);
    add(box(0.46, 0.22, 0.34, 0.05), bodyD, gx+0.06, 0.47, 0);
    [-1,1].forEach(s => add(box(0.30, 0.16, 0.03, 0.01), seam, gx+0.06, 0.47, s*0.175));
    const jk = add(cyl(0.065, 0.065, 0.50, 12), steel, gx+0.52, 0.46, 0); jk.rotation.z = Math.PI/2;
    const br = add(cyl(0.035, 0.035, 1.05, 10), dark, gx+1.20, 0.46, 0); br.rotation.z = Math.PI/2;
    const mb = add(cyl(0.05, 0.05, 0.16, 10), dark, gx+1.78, 0.46, 0); mb.rotation.z = Math.PI/2;
    for(let k=0;k<3;k++) add(box(0.025, 0.012, 0.11, 0.003), soot, gx+1.73+k*0.05, 0.46, 0);
    bar(V3(gx-0.18, 0.47, 0.12), V3(gx-0.55, 0.69, 0.18), 0.05, steel, 8);   // ammo feed chute
    for(let k=0;k<4;k++) add(box(0.05, 0.08, 0.12, 0.01), dark, gx-0.24 - k*0.08, 0.50 + k*0.045, 0.125 + k*0.015);
  }

  // ---------- nose sensor turret ----------
  {
    const nx = 6.98, ny = 1.00;
    const yoke = add(cyl(0.16, 0.18, 0.18, 14), bodyD, 6.88, ny, 0); yoke.rotation.z = Math.PI/2;
    add(new THREE.SphereGeometry(0.27, 18, 14), bodyD, nx, ny, 0);
    const sr = add(new THREE.TorusGeometry(0.268, 0.012, 6, 24), seam, nx, ny, 0); sr.rotation.y = Math.PI/2;
    add(box(0.06, 0.20, 0.26, 0.02), sensor, nx+0.245, ny+0.02, 0);
    add(box(0.05, 0.07, 0.07, 0.01), sensor, nx+0.23, ny-0.13, 0.08);
    add(box(0.05, 0.07, 0.07, 0.01), sensor, nx+0.23, ny-0.13, -0.08);
    add(box(0.03, 0.035, 0.035, 0.005), M(0x6b2a2a, {roughness:0.2}), nx+0.25, ny+0.15, 0);
  }

  // ---------- canopy frames ----------
  function frameFrustum(bot, top, y0, y1, r){
    const B = bot.map(([x,z]) => V3(x,y0+0.01,z)), T = top.map(([x,z]) => V3(x,y1,z));
    for(let i=0;i<B.length;i++){ const j=(i+1)%B.length;
      bar(B[i], B[j], r, frameM, 6); bar(T[i], T[j], r, frameM, 6); bar(B[i], T[i], r, frameM, 6);
      // mid rail on side panels
      if(i===2 || i===3 || i===5) bar(B[i].clone().lerp(T[i],0.5), B[j].clone().lerp(T[j],0.5), r*0.8, frameM, 6);
    }
    return {B, T};
  }
  const F1 = frameFrustum(cf, ct, 1.58, 2.17, 0.026);
  const F2 = frameFrustum(rf, rt, 1.84, 2.52, 0.026);
  // windscreen wipers, blast frame, door hinges & handles
  bar(F1.B[0].clone().lerp(F1.T[0],0.1).add(V3(0.03,0,0.05)), F1.B[0].clone().lerp(F1.T[0],0.55).add(V3(0.03,0,0.03)), 0.008, dark, 4);
  bar(F2.B[0].clone().lerp(F2.T[0],0.1).add(V3(0.03,0,0.05)), F2.B[0].clone().lerp(F2.T[0],0.55).add(V3(0.03,0,0.03)), 0.008, dark, 4);
  // canopy latches and hinges sitting on the side frames
  [F1, F2].forEach(F => [[2,3],[5,4]].forEach(([i,j]) => {
    const a = F.B[i].clone().lerp(F.T[i], 0.5), b = F.B[j].clone().lerp(F.T[j], 0.5);
    [0.25, 0.75].forEach(k => add(box(0.09, 0.035, 0.035, 0.006), steel, ...a.clone().lerp(b, k).toArray()));
    add(box(0.10, 0.03, 0.03, 0.006), dark, ...F.B[i].clone().lerp(F.B[j], 0.5).add(V3(0, 0.03, 0)).toArray());
  }));
  // air-data booms above the front windscreen
  sides(s => {
    bar(V3(5.75, 1.62, 0.20*s), V3(6.45, 1.66, 0.22*s), 0.012, metal, 5);
    add(box(0.12, 0.05, 0.05, 0.01), bodyD, 5.72, 1.62, 0.20*s);
  });

  // =====================================================================
  // MAIN ROTOR (5 blades, static, all attached to the hub)
  // =====================================================================
  const RX = 0.65, HY = 3.36;
  add(cyl(0.30, 0.36, 0.14, 10), bodyD, RX, 2.63, 0);              // mast base fairing
  add(cyl(0.125, 0.14, 0.72, 12), steel, RX, 2.97, 0);              // mast
  add(cyl(0.27, 0.27, 0.05, 16), metal, RX, 2.86, 0);               // swashplate (fixed)
  add(cyl(0.25, 0.25, 0.04, 16), steel, RX, 2.91, 0);               // swashplate (rotating)
  for(let k=0;k<3;k++){ const a = k*2.094+0.5; bar(V3(RX+Math.cos(a)*0.33, 2.66, Math.sin(a)*0.33), V3(RX+Math.cos(a)*0.25, 2.86, Math.sin(a)*0.25), 0.022, metal, 6); } // servo rams
  add(cyl(0.30, 0.30, 0.13, 5), steel, RX, HY, 0);                  // hub plate
  add(new THREE.SphereGeometry(0.20, 14, 8, 0, Math.PI*2, 0, Math.PI/2), bodyD, RX, HY+0.06, 0);  // hub cap
  add(cyl(0.05, 0.07, 0.10, 8), dark, RX, HY+0.28, 0);
  const BL = 6.50;
  for(let b=0;b<5;b++){
    const ang = (36 + b*72) * Math.PI/180;
    const G = group(RX, HY, 0); G.rotation.y = ang;
    const D = group(0, 0, 0, G); D.rotation.z = -0.018;           // slight static droop
    add(box(0.50, 0.09, 0.20, 0.02), steel, 0.38, 0, 0, D);         // hub arm / flexbeam
    add(cyl(0.085, 0.085, 0.16, 10), dark, 0.26, 0, 0, D).rotation.x = Math.PI/2;   // elastomeric bearing
    add(box(0.62, 0.14, 0.30, 0.03), metal, 0.82, 0, 0, D);         // blade grip / cuff
    [0.66, 0.98].forEach(bx => { add(cyl(0.025,0.025,0.18,6), dark, bx, 0, 0.06, D); add(cyl(0.025,0.025,0.18,6), dark, bx, 0, -0.06, D); });
    add(box(0.12, 0.05, 0.16, 0.01), steel, 0.60, -0.06, -0.20, D);    // pitch horn
    const pl = bar(V3(0.22, 2.93-HY, -0.16), V3(0.60, -0.08, -0.25), 0.016, metal, 6); D.add(pl);   // pitch link (in local space)
    const dmp = bar(V3(0.22, 0.02, 0.15), V3(0.72, 0.02, 0.17), 0.03, dark, 8); D.add(dmp);         // lead-lag damper
    add(box(BL-1.05, 0.075, 0.48, 0.025), blade, 0.95 + (BL-1.05)/2 - 0.0, 0, 0, D);           // blade
    for(let k=0;k<6;k++) add(box(0.88, 0.05, 0.04, 0.01), metal, 1.30 + k*0.89, 0, -0.245, D); // erosion strip segments
    for(let k=0;k<6;k++) add(box(0.025, 0.082, 0.46, 0.004), seam, 1.75 + k*0.80, 0, 0.0, D);   // blade pocket joints
    add(box(0.32, 0.015, 0.10, 0.004), blade, 4.6, 0, 0.27, D);       // trim tab
    add(box(0.12, 0.078, 0.485, 0.01), warnY, 5.95, 0, 0, D);        // tip warning bands
    add(box(0.12, 0.078, 0.485, 0.01), warnY, 6.18, 0, 0, D);
    add(box(0.10, 0.072, 0.44, 0.02), metal, BL-0.05, 0, 0.01, D);   // tip cap
    add(box(0.05, 0.08, 0.05, 0.01), dark, 1.15, 0.0, 0.18, D);      // balance weight pocket
  }

  // =====================================================================
  // TAIL: fin, tailplane with endplates, ventral fin, scissor tail rotor
  // =====================================================================
  const finPts = [[-5.78,1.70],[-6.62,3.25],[-6.74,3.55],[-7.12,3.55],[-7.16,1.60]];
  const fin = K.extrude(finPts, 0.16, body, 0, root, 0.04);
  const xLE = y => -5.78 - 0.84*(y-1.70)/1.55;
  sides(s => {   // fin team bands
    const t = K.extrude([[xLE(2.02),2.02],[xLE(2.30),2.30],[-7.10,2.30],[-7.13,2.02]], 0.02, team, 0.085*s, root, 0.004);
    K.extrude([[xLE(3.00)-0.02,3.00],[xLE(3.10)-0.03,3.10],[-7.10,3.10],[-7.10,3.00]], 0.012, seam, 0.082*s, root, 0.002);
  });
  bar(V3(-6.80,3.53,0), V3(-6.80,3.78,0), 0.012, dark, 5);   // fin-tip antenna
  add(box(0.08, 0.05, 0.06, 0.01), red, -6.98, 3.575, 0);       // anti-collision beacon
  // tailplane through the boom, with endplates
  plate([[-6.28,-0.95],[-6.28,0.95],[-6.80,0.90],[-6.80,-0.90]], 1.57, 1.65, body, root, 0.02);
  sides(s => {
    K.extrude([[-6.24,1.50],[-6.40,1.92],[-6.66,1.92],[-6.84,1.48]], 0.04, body, 0.96*s, root, 0.01);
    add(box(0.40, 0.015, 0.05, 0.004), seam, -6.70, 1.61, 0.55*s);    // elevator hinge line
    add(box(0.06, 0.03, 0.04, 0.008), lamp, -6.78, 1.61, 0.80*s);
  });
  // ventral fin + tail wheel
  K.extrude([[-5.92,1.52],[-6.40,0.66],[-6.75,0.64],[-6.88,1.56]], 0.10, body, 0, root, 0.02);
  {
    const tx = -6.55;
    bar(V3(tx+0.02,0.70,0.07), V3(tx,0.17,0.075), 0.028, steel, 6);
    bar(V3(tx+0.02,0.70,-0.07), V3(tx,0.17,-0.075), 0.028, steel, 6);
    add(box(0.18, 0.06, 0.20, 0.015), steel, tx+0.02, 0.69, 0);
    bar(V3(tx-0.25,1.00,0), V3(tx,0.60,0), 0.035, metal, 8);
    const ax = add(cyl(0.025,0.025,0.18,6), steel, tx, 0.17, 0); ax.rotation.x = Math.PI/2;
  }
  // tail rotor gearbox + scissor rotor (starboard side)
  const TRX = -6.88, TRY = 2.60;
  add(box(0.36, 0.30, 0.16, 0.04), bodyD, TRX, TRY, 0.12);
  const tsh = add(cyl(0.06, 0.07, 0.30, 10), steel, TRX, TRY, 0.30); tsh.rotation.x = Math.PI/2;
  [[0.40, 20],[0.47, 75]].forEach(([tz, a0]) => {
    const hub = add(cyl(0.10, 0.10, 0.06, 10), metal, TRX, TRY, tz); hub.rotation.x = Math.PI/2;
    [a0, a0+180].forEach(a => {
      const G = group(TRX, TRY, tz); G.rotation.z = a*Math.PI/180;
      add(box(0.28, 0.10, 0.06, 0.015), steel, 0.17, 0, 0, G);
      add(box(1.02, 0.20, 0.035, 0.01), blade, 0.77, 0, 0, G);
      add(box(0.10, 0.205, 0.04, 0.008), warnY, 1.20, 0, 0, G);
      add(box(0.92, 0.03, 0.04, 0.006), metal, 0.77, 0.10, 0, G);
    });
  });
  add(cyl(0.05, 0.03, 0.08, 8), dark, TRX, TRY, 0.53).rotation.x = Math.PI/2;
  // =====================================================================
  // LANDING GEAR (tailwheel layout)
  // =====================================================================
  const WR = 0.29, WX = 3.70, WZ = 0.98;
  [-1,1].forEach(s => {
    const z = WZ*s;
    const tyre = add(new THREE.TorusGeometry(WR-0.085, 0.085, 10, 22), rubber, WX, WR, z);
    const hub = add(cyl(0.15,0.15,0.17,16), metal, WX, WR, z); hub.rotation.x = Math.PI/2;
    // trailing arm + oleo
    bar(V3(WX+0.05, WR, z - s*0.09), V3(WX-0.35, 0.86, s*0.40), 0.055, steel);
    bar(V3(WX, WR+0.05, z - s*0.09), V3(WX+0.25, 0.95, s*0.42), 0.045, metal);
    const ax = bar(V3(WX, WR, z - s*0.12), V3(WX, WR, z + s*0.02), 0.04, steel);
  });
  // tail wheel under the ventral fin
  const TX = -6.55, TR = 0.17;
  add(new THREE.TorusGeometry(TR-0.05, 0.05, 8, 18), rubber, TX, TR, 0.0);
  const thub = add(cyl(0.08,0.08,0.1,12), metal, TX, TR, 0); thub.rotation.x = Math.PI/2;

  // =====================================================================
  // DETAIL: panel seams, fasteners, access panels, markings, sensors
  // =====================================================================
  const RIV = new THREE.BoxGeometry(0.026, 0.018, 0.026);
  const FAST = new THREE.CylinderGeometry(0.022, 0.022, 0.02, 6);
  const hidden = (x, f, t) =>
    (f === 0 && x > -1.30 && x < 5.98) ||
    (((f === 1 && t < 0.72) || (f === 5 && t > 0.28)) && x > -1.40 && x < 1.88) ||
    ((f === 2 && t < 0.2 || f === 4 && t > 0.8) && x > -0.15 && x < 1.10);
  // circumferential panel seams with fastener rows either side
  [6.55, 6.05, 5.30, 4.55, 3.75, 2.95, 2.15, 1.35, 0.55, -0.25, -1.05, -1.85, -2.70, -3.55, -4.40, -5.25, -6.05].forEach(x => {
    for(let f=0; f<6; f++){
      if(f === 0 && x > -1.30 && x < 5.98) continue;
      const nac = x > -1.40 && x < 1.88;
      let t0 = 0, t1 = 1;
      if(nac && f === 1) t0 = 0.72; if(nac && f === 5) t1 = 0.28;
      fus.skin(x-0.011, x+0.011, f, t0, t1, 0.005, seam, 1, 1);
      [0.14, 0.38, 0.62, 0.86].forEach(t => [-0.05, 0.05].forEach(dx => {
        if(!hidden(x+dx, f, t)) fus.on(x+dx, f, t, RIV, rivet, 0.002);
      }));
    }
  });
  // fastener rows along both chines
  for(let x = 6.35; x > -6.7; x -= 0.20){
    [[1,0.93],[2,0.07],[5,0.07],[4,0.93]].forEach(([f,t]) => { if(!hidden(x,f,t)) fus.on(x, f, t, RIV, rivet, 0.002); });
  }
  // access panels (raised doors) with corner fasteners and a latch
  const panels = [
    [6.45,5.35,1,0.15,0.85],[6.45,5.35,2,0.10,0.70],[5.15,4.62,2,0.15,0.75],[4.10,3.30,2,0.15,0.75],
    [4.10,3.30,1,0.20,0.80],[2.85,2.25,1,0.20,0.80],[2.85,1.55,2,0.15,0.80],[1.05,-0.55,2,0.35,0.88],
    [-1.20,-1.75,2,0.15,0.80],[-1.20,-1.75,1,0.25,0.80],[-2.85,-3.40,2,0.15,0.80],[-3.70,-4.20,1,0.25,0.75],
  ];
  sides(s => panels.forEach(([x0,x1,f,t0,t1]) => {
    const ff = s > 0 ? f : MF(f), a = s > 0 ? t0 : 1-t1, b = s > 0 ? t1 : 1-t0;
    fus.skin(x0, x1, ff, a, b, 0.009, bodyD, 2, 1);
    [[x0-0.04,a+0.05],[x0-0.04,b-0.05],[x1+0.04,a+0.05],[x1+0.04,b-0.05]].forEach(([px,pt]) => fus.on(px, ff, pt, FAST, dark, 0.008));
    fus.on((x0+x1)/2, ff, s > 0 ? b-0.06 : a+0.06, box(0.07, 0.02, 0.025, 0.004), steel, 0.012);
  }));
  [[5.00,3.50],[2.40,0.40],[-0.20,-1.20]].forEach(([x0,x1]) => {
    fus.skin(x0, x1, 3, 0.2, 0.8, 0.009, bodyD, 2, 1);
    [[x0-0.05,0.25],[x0-0.05,0.75],[x1+0.05,0.25],[x1+0.05,0.75]].forEach(([px,pt]) => fus.on(px, 3, pt, FAST, dark, 0.008));
  });
  // tail-rotor drive-shaft cover along the boom top, with fasteners and bearing humps
  fus.skin(-2.25, -5.85, 0, 0.12, 0.88, 0.035, bodyL, 6, 1);
  for(let x = -2.35; x > -5.8; x -= 0.24) [0.17, 0.83].forEach(t => fus.on(x, 0, t, FAST, dark, 0.038));
  [-3.10, -4.10, -5.10].forEach(x => fus.on(x, 0, 0.5, box(0.16, 0.05, 0.12, 0.02), bodyL, 0.05));

  // ---------- team colour: segmented band along both sides of the tail boom ----------
  for(let x = -2.50; x > -5.80; x -= 0.53){
    fus.skin(x, x-0.44, 1, 0.18, 0.82, 0.013, team, 2, 1);
    fus.skin(x, x-0.44, 5, 0.18, 0.82, 0.013, team, 2, 1);
  }
  // team bands around each engine housing
  sides(s => {
    const a = s > 0 ? 1 : 5, b = s > 0 ? 2 : 4;
    nac[s].skin(0.22, -0.12, a, 0, 1, 0.016, team, 1, 1);
    nac[s].skin(0.22, -0.12, b, 0, 1, 0.016, team, 1, 1);
    nac[s].skin(0.22, -0.12, 0, 0, 1, 0.016, team, 1, 1);
  });

  // ---------- countermeasure dispensers on the boom root ----------
  sides(s => {
    const f = s > 0 ? 2 : 4;
    [-2.05, -2.62].forEach(dx => {
      fus.on(dx, f, 0.5, box(0.46, 0.06, 0.20, 0.015), bodyD, 0.02);
      for(let i=0;i<5;i++) for(let j=0;j<3;j++)
        fus.on(dx - 0.16 + i*0.08, f, 0.5 + (j-1)*0.22*(s>0?1:-1), box(0.05, 0.02, 0.04, 0.004), soot, 0.05);
    });
  });

  // ---------- spine detail ----------
  for(let x = 2.15; x > -0.65; x -= 0.19){
    [[1,0.08],[1,0.92],[5,0.08],[5,0.92],[0,0.06],[0,0.94]].forEach(([f,t]) => spine.on(x, f, t, RIV, rivet, 0.002));
  }
  spine.skin(1.95, 1.20, 1, 0.15, 0.85, 0.009, bodyD, 2, 1);
  spine.skin(1.95, 1.20, 5, 0.15, 0.85, 0.009, bodyD, 2, 1);
  spine.skin(0.05, -0.55, 1, 0.15, 0.85, 0.009, bodyD, 2, 1);
  spine.skin(0.05, -0.55, 5, 0.15, 0.85, 0.009, bodyD, 2, 1);
  spine.skin(-0.05, -0.62, 0, 0.12, 0.88, 0.006, seam, 2, 1);                          // oil-cooler grille
  for(let k=0;k<7;k++) spine.on(-0.10 - k*0.075, 0, 0.5, box(0.022, 0.02, 0.36, 0.004), dark, 0.008);
  spine.skin(2.20, 1.95, 0, 0.2, 0.8, 0.006, dark, 1, 1);                              // transmission air scoop
  spine.on(1.62, 0, 0.5, new THREE.CylinderGeometry(0.07, 0.08, 0.04, 12), bodyL, 0.01);   // GPS puck
  // spine blade antenna
  { const a = spine.on(-0.85, 0, 0.5, box(0.30, 0.02, 0.04, 0.01), bodyD, 0.01);
    K.extrude([[-0.72,2.58],[-0.98,2.58],[-1.06,2.86],[-0.96,2.86]], 0.025, bodyD, 0, root, 0.006); }

  // ---------- nacelle detail ----------
  sides(s => {
    const a = s > 0 ? 1 : 5, b = s > 0 ? 2 : 4, ta = s > 0 ? 0.08 : 0.92;
    for(let x = 1.35; x > -0.55; x -= 0.15){
      nac[s].on(x, a, ta, RIV, rivet, 0.002);
      nac[s].on(x, a, 1-ta, RIV, rivet, 0.002);
      nac[s].on(x, b, s > 0 ? 0.92 : 0.08, RIV, rivet, 0.002);
      nac[s].on(x, 0, s > 0 ? 0.9 : 0.1, RIV, rivet, 0.002);
    }
    // laser warning receiver + missile approach sensor on the intake cheek
    nac[s].on(1.55, a, 0.35, box(0.12, 0.06, 0.10, 0.02), bodyD, 0.02);
    nac[s].on(1.55, a, 0.35, new THREE.SphereGeometry(0.045, 10, 8), sensor, 0.06);
    // exhaust soot streak on the nacelle tail
    nac[s].skin(-0.75, -1.25, a, 0.2, 0.9, 0.004, soot, 2, 1);
    // door hinges along the top edge
    [0.95, 0.45, -0.25, -0.65].forEach(x => nac[s].on(x, a, s > 0 ? 0.08 : 0.92, box(0.08, 0.03, 0.03, 0.006), steel, 0.012));
  });

  // ---------- nose & cockpit-side detail ----------
  sides(s => {
    const a = s > 0 ? 1 : 5, b = s > 0 ? 2 : 4, T = t => s > 0 ? t : 1-t;
    // radar warning receivers
    fus.on(6.30, a, T(0.55), box(0.16, 0.06, 0.12, 0.02), bodyD, 0.02);
    fus.on(6.30, a, T(0.55), new THREE.SphereGeometry(0.05, 10, 8), sensor, 0.055);
    // boarding steps and grab handles
    [[4.95,0.45],[3.95,0.40],[3.55,0.75]].forEach(([x,t]) => {
      fus.on(x, b, T(t), box(0.16, 0.03, 0.08, 0.006), dark, 0.0);
      fus.on(x, b, T(t)+(s>0?0.06:-0.06), box(0.14, 0.03, 0.025, 0.006), steel, 0.03);
    });
    fus.on(4.30, a, T(0.20), box(0.18, 0.04, 0.03, 0.006), steel, 0.025);
    fus.on(3.05, a, T(0.22), box(0.18, 0.04, 0.03, 0.006), steel, 0.025);
    // static ports & vents
    fus.on(6.05, b, T(0.25), new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), dark, 0.005);
    fus.on(2.40, b, T(0.40), box(0.18, 0.02, 0.10, 0.006), dark, 0.006);
    // formation light strips on the boom end
    fus.on(-6.38, a, T(0.5), box(0.22, 0.02, 0.05, 0.006), lamp, 0.008);
    fus.on(-2.20, a, T(0.5), box(0.24, 0.02, 0.04, 0.006), lamp, 0.008);
  });
  // belly: landing light, antennas, radar-altimeter plates, hoist point
  fus.on(6.25, 3, 0.5, new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), lamp, 0.0);
  fus.on(6.25, 3, 0.5, new THREE.TorusGeometry(0.09, 0.015, 6, 14).rotateX(Math.PI/2), steel, 0.01);
  [[2.05,0.5],[-0.70,0.5]].forEach(([x,t]) => {
    fus.on(x, 3, t, box(0.30, 0.02, 0.06, 0.006), bodyD, 0.0);
    const yb = fus.P(x,3,t).y;
    K.extrude([[x+0.12,yb+0.02],[x-0.10,yb+0.02],[x-0.18,yb-0.22],[x-0.06,yb-0.22]], 0.022, bodyD, 0, root, 0.006);
  });
  [[1.20,0.32],[1.20,0.68]].forEach(([x,t]) => fus.on(x, 3, t, box(0.22, 0.02, 0.18, 0.006), seam, 0.0));
  fus.on(0.65, 3, 0.5, box(0.16, 0.06, 0.16, 0.02), steel, 0.02);
  bar(fus.P(-4.6,3,0.5), fus.P(-4.6,3,0.5).add(V3(-0.35,-0.42,0)), 0.008, dark, 4);   // whip aerial
  fus.on(-4.6, 3, 0.5, new THREE.CylinderGeometry(0.035, 0.04, 0.03, 8), dark, 0.005);
  // boom top antenna
  { const yb = fus.P(-5.55,0,0.5).y + 0.035;
    K.extrude([[-5.45,yb],[-5.70,yb],[-5.80,yb+0.22],[-5.72,yb+0.22]], 0.022, bodyD, 0, root, 0.006); }

  // ---------- main gear detail: treads, hubs, brakes, leg fairings ----------
  sides(s => {
    const z = WZ*s;
    for(let k=0;k<22;k++){ const a = k/22*Math.PI*2;
      const lug = add(box(0.06, 0.035, 0.13, 0.008), rubber, WX + Math.cos(a)*(WR-0.012), WR + Math.sin(a)*(WR-0.012), z); lug.rotation.z = a + Math.PI/2; }
    for(let k=0;k<6;k++){ const a = k/6*Math.PI*2;
      const bt = add(cyl(0.018,0.018,0.03,6), steel, WX + Math.cos(a)*0.09, WR + Math.sin(a)*0.09, z + s*0.09); bt.rotation.x = Math.PI/2; }
    add(cyl(0.05,0.05,0.04,8), dark, WX, WR, z + s*0.10).rotation.x = Math.PI/2;
    add(box(0.10, 0.12, 0.05, 0.01), dark, WX+0.08, WR+0.09, z - s*0.10);                 // brake caliper
    const p = fus.P(WX-0.35, s>0?2:4, s>0?0.55:0.45);
    add(box(0.40, 0.14, 0.10, 0.03), bodyD, WX-0.30, 0.88, s*0.43);                      // leg root fairing
    bar(V3(WX-0.10, 0.62, s*0.68), V3(WX+0.12, 0.70, s*0.66), 0.02, steel, 6);           // torque link
  });
  for(let k=0;k<14;k++){ const a = k/14*Math.PI*2;
    const lug = add(box(0.04, 0.025, 0.08, 0.006), rubber, TX + Math.cos(a)*(TR-0.008), TR + Math.sin(a)*(TR-0.008), 0); lug.rotation.z = a + Math.PI/2; }

  // ---------- wing detail ----------
  sides(s => {
    const W = wings[s];
    for(let k=0;k<9;k++){
      const zz = (0.15 + k*0.19)*s;
      add(box(0.03, 0.02, 0.03, 0.004), rivet, 0.25 - k*0.02, 0.078, zz, W);
      add(box(0.03, 0.02, 0.03, 0.004), rivet, -0.30 - k*0.01, 0.078, zz, W);
    }
    [0.35, 1.05, 1.60].forEach(zz => add(box(0.20, 0.06, 0.05, 0.015), bodyD, -0.55, -0.05, zz*s, W)); // flap hinge fairings
    add(box(0.55, 0.008, 0.50, 0.003), seam, 0.0, 0.077, 0.35*s, W);                            // walkway
    add(box(0.30, 0.03, 0.03, 0.006), steel, 0.10, -0.08, 0.12*s, W);                           // root fillet strap
  });

  // ---------- rotor head extras: scissor link, hub bolts ----------
  bar(V3(RX+0.14, 2.75, 0.0), V3(RX+0.26, 2.88, 0.0), 0.02, metal, 6);
  bar(V3(RX+0.26, 2.93, 0.0), V3(RX+0.13, 3.06, 0.0), 0.02, metal, 6);
  for(let k=0;k<10;k++){ const a = k/10*Math.PI*2;
    add(cyl(0.022,0.022,0.04,6), dark, RX + Math.cos(a)*0.22, HY+0.075, Math.sin(a)*0.22); }
  add(cyl(0.16, 0.16, 0.06, 12), metal, RX, HY-0.11, 0);

  // ---------- fin & tailplane detail ----------
  sides(s => {
    for(let y = 1.90; y < 3.45; y += 0.12){
      add(box(0.025, 0.025, 0.012, 0.003), rivet, xLE(y) - 0.10, y, 0.084*s);
      add(box(0.025, 0.025, 0.012, 0.003), rivet, -7.06, y, 0.084*s);
    }
    add(box(0.40, 0.30, 0.012, 0.004), bodyD, -6.62, 3.32, 0.084*s);                 // gearbox access panel
    [[-6.80,3.45],[-6.44,3.45],[-6.80,3.19],[-6.44,3.19]].forEach(([px,py]) => { const f = add(cyl(0.018,0.018,0.016,6), dark, px, py, 0.092*s); f.rotation.x = Math.PI/2; });
    add(box(0.012, 1.0, 0.014, 0.003), seam, -6.95, 2.60, 0.083*s);                  // rudder-tab line
    for(let k=0;k<6;k++) add(box(0.025, 0.012, 0.025, 0.003), rivet, -6.34 - k*0.08, 1.655, (0.22 + k*0.11)*s);
    add(box(0.03, 0.10, 0.03, 0.006), dark, -6.80, 1.60, 0.30*s);                   // static discharger mount
  });
}});
