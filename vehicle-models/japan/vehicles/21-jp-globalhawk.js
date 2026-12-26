// RQ-4B Global Hawk (Japan), unarmed high-altitude scout drone: bulbous satcom nose, very long slender wings, turbofan in a
// nacelle on the back, V-tail, sensor ball under the chin and radar fairing under the belly. Nose +X, parked on its gear.
registerVehicle({ id:'jp-globalhawk', name:'RQ-4B Global Hawk', nation:'Japan', role:'Unarmed high-altitude scout drone', build(K){
  const {THREE, add, box, cyl, extrude, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const V3 = THREE.Vector3, PI = Math.PI;
  const S = {flatShading:false};

  // ---------- materials ----------
  const skin    = paint(0x9ea3a6, S);          // pale grey
  const skinD   = paint(0x8b9195, S);          // access panels
  const radomeM = paint(0xb2b5b5, S);          // radomes / dielectric panels
  const stainM  = paint(0x5d6166, S);          // exhaust soot
  const rivetM  = M(0x7a8086, {roughness:0.8});
  const seamM   = M(0x6a7076, {roughness:0.85});
  const darkM   = M(0x2b2e31, {roughness:0.7});
  const blackM  = M(0x141516, S);
  const tyreM   = M(0x1b1b1c, Object.assign({roughness:0.95}, S));
  const hubM    = M(0x9fa3a7, {roughness:0.55, metalness:0.2});
  const chromeM = M(0xc2c6ca, {roughness:0.3, metalness:0.5, flatShading:false});
  const gearM   = paint(0xa7abaf, S);
  const propM   = M(0x2a2c2e, S);
  const olive   = paint(0x505a35, S);
  const oliveD  = M(0x3d4429, S);
  const bombG   = paint(0x59613f, S);
  const yellow  = M(0xd9b021);
  const brown   = M(0x6e4b2a);
  const glassM  = M(0x1b3446, {roughness:0.18, flatShading:false});
  const lensM   = M(0x2a2d3a, {roughness:0.15, flatShading:false});
  const lampW   = M(0xf4f1e8, {emissive:new THREE.Color(0x333330)});
  const lampR   = M(0xd2281e, {emissive:new THREE.Color(0x400808)});
  const lampG   = M(0x22b04a, {emissive:new THREE.Color(0x083010)});

  // ---------- small utilities ----------
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
  const sp = (v,e) => Math.sign(v)*Math.pow(Math.abs(v), e);
  function orientY(m, dir){ m.quaternion.setFromUnitVectors(new V3(0,1,0), dir.clone().normalize()); return m; }
  // tapered rod between two points
  function rod(a, b, r0, r1, mat, parent, seg=8){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A);
    const m = add(cyl(r1, r0, d.length(), seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    return orientY(m, d);
  }
  // monotone cubic interpolation (no overshoot) for the fuselage stations
  function pchip(xs, ys){
    const n = xs.length, h = [], d = [], m = new Array(n);
    for(let i=0;i<n-1;i++){ h[i] = xs[i+1]-xs[i]; d[i] = (ys[i+1]-ys[i])/h[i]; }
    m[0] = d[0]; m[n-1] = d[n-2];
    for(let i=1;i<n-1;i++){
      if(d[i-1]*d[i] <= 0) m[i] = 0;
      else { const w1 = 2*h[i]+h[i-1], w2 = h[i]+2*h[i-1]; m[i] = (w1+w2)/(w1/d[i-1]+w2/d[i]); }
    }
    return x => {
      if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
      let i = 0; while(x > xs[i+1]) i++;
      const t = (x-xs[i])/h[i], t2 = t*t, t3 = t2*t;
      return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h[i]*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h[i]*m[i+1];
    };
  }
  // triangle-soup builder with auto-oriented faces and optional smooth normals
  function MB(){
    const P = [], N = [], ab = new V3(), ac = new V3();
    const api = {
      tri(a, b, c, dir, na, nb, nc){
        ab.subVectors(b, a); ac.subVectors(c, a);
        const f = new V3().crossVectors(ab, ac);
        if(f.lengthSq() < 1e-14) return;
        if(f.dot(dir) < 0){ [b, c] = [c, b]; [nb, nc] = [nc, nb]; f.negate(); }
        f.normalize();
        [[a,na],[b,nb],[c,nc]].forEach(([p,n]) => { P.push(p.x,p.y,p.z); const q = n || f; N.push(q.x,q.y,q.z); });
      },
      quad(a, b, c, d, dir, na, nb, nc, nd){ api.tri(a,b,c,dir,na,nb,nc); api.tri(a,c,d,dir,na,nc,nd); },
      mesh(mat, parent){
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        const uv = []; for(let i=0;i<P.length;i+=3) uv.push(P[i]*0.5 + P[i+2]*0.3, P[i+1]*0.5 + P[i+2]*0.3);
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        return add(g, mat, 0, 0, 0, parent);
      }
    };
    return api;
  }


  // ---------- lofted bodies: stations [x, half-width, bottom y, top y] ----------
  function bodyOf(ST, eT, eB){
    const X = ST.map(s => s[0]), W = pchip(X, ST.map(s => s[1])), B = pchip(X, ST.map(s => s[2])), T = pchip(X, ST.map(s => s[3]));
    // theta: 0 = right side (+z), PI/2 = top, PI = left, 3PI/2 = bottom
    const P = (x, th) => { const hw = W(x), yb = B(x), yt = T(x), s = Math.sin(th), c = Math.cos(th), e = s >= 0 ? 2/eT : 2/eB; return new V3(x, (yb+yt)/2 + (yt-yb)/2*sp(s, e), hw*sp(c, e)); };
    const N = (x, th) => { const e = 1e-3, n = new V3().crossVectors(P(x, th+e).sub(P(x, th-e)), P(x+e, th).sub(P(x-e, th))).normalize(), p = P(x, th); if(n.dot(new V3(0, p.y - (B(x)+T(x))/2, p.z)) < 0) n.negate(); return n; };
    return {W, B, T, P, N, x0:X[0], x1:X[X.length-1]};
  }
  function loft(b, NX, NT, mat, capF=true, capR=true){
    const mb = MB(), Pg = [], Ng = [];
    for(let i=0;i<=NX;i++){ const x = b.x0 + (b.x1-b.x0)*(0.5 - 0.5*Math.cos(PI*i/NX)); Pg[i] = []; Ng[i] = [];
      for(let j=0;j<NT;j++){ const th = j/NT*2*PI; Pg[i][j] = b.P(x, th); Ng[i][j] = b.N(x, th); } }
    for(let i=0;i<NX;i++) for(let j=0;j<NT;j++){ const j1 = (j+1)%NT, n = Ng[i][j].clone().add(Ng[i+1][j1]);
      mb.quad(Pg[i][j], Pg[i+1][j], Pg[i+1][j1], Pg[i][j1], n, Ng[i][j], Ng[i+1][j], Ng[i+1][j1], Ng[i][j1]); }
    const cy = x => (b.B(x)+b.T(x))/2, f = new V3(b.x1+0.012, cy(b.x1), 0), r = new V3(b.x0-0.005, cy(b.x0), 0);
    for(let j=0;j<NT;j++){ if(capF) mb.tri(f, Pg[NX][j], Pg[NX][(j+1)%NT], new V3(1,0,0)); if(capR) mb.tri(r, Pg[0][j], Pg[0][(j+1)%NT], new V3(-1,0,0)); }
    return mb.mesh(mat);
  }
  const FUS = bodyOf([[-6.10,0.09,1.98,2.20],[-5.85,0.20,1.86,2.29],[-5.2,0.40,1.62,2.37],[-4.2,0.56,1.36,2.41],[-3.0,0.67,1.14,2.42],[-1.5,0.72,1.02,2.42],[0,0.73,0.99,2.42],
    [1.5,0.73,0.99,2.45],[2.7,0.735,0.99,2.57],[3.7,0.75,1.00,2.77],[4.6,0.745,1.02,2.89],[5.4,0.69,1.07,2.84],[6.0,0.59,1.15,2.65],[6.45,0.45,1.27,2.38],[6.78,0.28,1.43,2.10],[6.95,0.12,1.60,1.89],[6.99,0.04,1.70,1.79]], 2.12, 2.6);
  const NAC = bodyOf([[-5.72,0.35,2.36,3.00],[-5.0,0.44,2.24,3.14],[-4.0,0.515,2.18,3.27],[-3.0,0.55,2.18,3.33],[-2.3,0.555,2.22,3.31],[-1.75,0.54,2.29,3.22],[-1.45,0.515,2.35,3.13],[-1.36,0.49,2.38,3.09]], 2.2, 2.6);
  const FP = FUS.P, FN = FUS.N, FT = FUS.T, FB = FUS.B, FXMAX = FUS.x1;
  loft(FUS, 120, 44, skin).name = 'fuselage'; loft(NAC, 70, 36, skin, false, false).name = 'engine nacelle';
  const fusPatch = (x0, x1, t0, t1, mat, parent=K.root, tO=0.008, tI=-0.004, nu=4, nv=4, ring=false) => shell(FP, FN, x0, x1, nu, t0, t1, nv, tO, tI, mat, parent, ring);
  const nacPatch = (x0, x1, t0, t1, mat, parent=K.root, tO=0.008, tI=-0.004, nu=4, nv=4, ring=false) => shell(NAC.P, NAC.N, x0, x1, nu, t0, t1, nv, tO, tI, mat, parent, ring);
  // curved patch on any surface (P,N functions of u,v), given real thickness so it is a closed solid
  function shell(Pf, Nf, u0, u1, nu, v0, v1, nv, tO, tI, mat, parent, ring=false){
    const mb = MB(), O = [], I = [], NN = [];
    for(let i=0;i<=nu;i++){
      O[i] = []; I[i] = []; NN[i] = [];
      for(let j=0;j<=nv;j++){
        const u = u0 + (u1-u0)*i/nu, v = v0 + (v1-v0)*j/nv, p = Pf(u, v), n = Nf(u, v);
        NN[i][j] = n; O[i][j] = p.clone().addScaledVector(n, tO); I[i][j] = p.clone().addScaledVector(n, tI);
      }
    }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
      const n = NN[i][j].clone().add(NN[i+1][j+1]);
      mb.quad(O[i][j], O[i+1][j], O[i+1][j+1], O[i][j+1], n, NN[i][j], NN[i+1][j], NN[i+1][j+1], NN[i][j+1]);
      mb.quad(I[i][j], I[i+1][j], I[i+1][j+1], I[i][j+1], n.clone().negate());
    }
    for(let j=0;j<nv;j++) [[0,1],[nu,nu-1]].forEach(([i,k]) => {
      const dir = O[i][j].clone().sub(O[k][j]);
      mb.quad(O[i][j], O[i][j+1], I[i][j+1], I[i][j], dir);
    });
    if(!ring) for(let i=0;i<nu;i++) [[0,1],[nv,nv-1]].forEach(([j,k]) => {
      const dir = O[i][j].clone().sub(O[i][k]);
      mb.quad(O[i][j], O[i+1][j], I[i+1][j], I[i][j], dir);
    });
    return mb.mesh(mat, parent);
  }
  // ---------- lifting-surface loft (wing, tails, pylons-free) ----------
  function naca(f){ f = clamp(f, 0, 1); return 5*(0.2969*Math.sqrt(f) - 0.1260*f - 0.3516*f*f + 0.2843*f*f*f - 0.1036*f*f*f*f); }
  function foilPt(sp_, f, z, side, infl=0){
    const c = sp_.c(z), x = sp_.le(z) - f*c;
    const t = naca(f)*sp_.tc(z)*c + infl, yc = sp_.cam*c*4*f*(1-f);
    return new V3(x, sp_.y(z) + yc + side*t, z);
  }
  function foil(sp_, f0, f1, zs, mat, parent, infl=0, nf=12){
    const fs = []; for(let i=0;i<=nf;i++) fs.push(f0 + (f1-f0)*(0.5 - 0.5*Math.cos(PI*i/nf)));
    const loop = [];
    for(let i=nf;i>=0;i--) loop.push([fs[i], 1]);
    for(let i=(f0===0 && infl===0 ? 1 : 0); i<=nf; i++) loop.push([fs[i], -1]);
    const Kn = loop.length;
    const R = zs.map(z => loop.map(([f,sd]) => foilPt(sp_, f, z, sd, infl)));
    const NR = R.map(ring => ring.map((p,k) => {
      const a = ring[(k-1+Kn)%Kn], b = ring[(k+1)%Kn];
      return new V3(-(b.y-a.y), b.x-a.x, 0).normalize();
    }));
    const mb = MB();
    for(let j=0;j<zs.length-1;j++) for(let k=0;k<Kn;k++){
      const k1 = (k+1)%Kn, n = NR[j][k].clone().add(NR[j][k1]);
      mb.quad(R[j][k], R[j+1][k], R[j+1][k1], R[j][k1], n, NR[j][k], NR[j+1][k], NR[j+1][k1], NR[j][k1]);
    }
    [[0, -1], [zs.length-1, 1]].forEach(([j, s]) => {
      const ring = R[j], c = new V3(); ring.forEach(p => c.add(p)); c.multiplyScalar(1/Kn);
      for(let k=0;k<Kn;k++) mb.tri(c, ring[k], ring[(k+1)%Kn], new V3(0,0,s));
    });
    return mb.mesh(mat, parent);
  }

  const wingZs = (a, b, n) => { const r = []; for(let i=0;i<=n;i++) r.push(a + (b-a)*i/n); return r; };
  // ---------- rivet / fastener helpers ----------
  const rivG = cyl(0.017, 0.017, 0.012, 6);
  function rivetAt(p, n, parent, off=0.003){ const m = add(rivG, rivetM, p.x + n.x*off, p.y + n.y*off, p.z + n.z*off, parent); return orientY(m, n); }
  const fusRivet = (x, th, parent=K.root) => rivetAt(FP(x, th), FN(x, th), parent);
  function foilRivet(sp_, f, z, side, parent){
    const a = foilPt(sp_, f - 0.01, z, side), b = foilPt(sp_, f + 0.01, z, side);
    const n = new V3(-(b.y - a.y), b.x - a.x, 0).normalize(); if(n.y*side < 0) n.negate();
    return rivetAt(foilPt(sp_, f, z, side), n, parent);
  }
  const inAny = (v, ranges) => ranges.some(([a,b]) => v >= a && v <= b);
  // ---------- specs ----------
  const HS = 19.95;                                                 // half span: 39.9 m wing
  const tipK = z => z < 19.4 ? 1 : Math.sqrt(Math.max(0.10, 1 - ((z-19.4)/0.57)**2));
  const WS = { le: z => 1.48 - 2.28*z/HS - (1-tipK(z))*0.30*0.8, c: z => (1.76 - 0.98*z/HS)*tipK(z), y: z => 1.62 + 0.004*z + 0.0009*z*z, tc: z => 0.165 - 0.035*z/HS, cam: 0.024 };
  const TSPAN = 3.42, TS = { le: z => -4.52 - 1.95*z/TSPAN, c: z => 1.50 - 0.50*z/TSPAN, y: () => 0, tc: () => 0.10, cam: 0 };   // V-tail panel (local span)
  const latheX = (pts, mat, y, z, parent) => { const m = add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[1], p[0])), 20), mat, 0, y, z, parent); m.rotation.z = -PI/2; return m; };
  function wheel(x, y, z, R, W, par){
    const g = group(x, y, z, par), t = W*0.5;
    add(new THREE.TorusGeometry(R-t, t, 10, 26), tyreM, 0, 0, 0, g);
    [-0.22, 0.22].forEach(q => add(new THREE.TorusGeometry(R-0.004, 0.006, 5, 26), blackM, 0, 0, q*W, g));
    add(cyl(R*0.58, R*0.58, W*0.86, 18), hubM, 0, 0, 0, g).rotation.x = PI/2; add(cyl(R*0.22, R*0.26, W*1.1, 12), darkM, 0, 0, 0, g).rotation.x = PI/2;
    for(let k=0;k<6;k++){ const a = k/6*2*PI; add(cyl(0.009, 0.009, W*0.94, 6), darkM, Math.cos(a)*R*0.42, Math.sin(a)*R*0.42, 0, g).rotation.x = PI/2; }
    return g; }


  // ---------- one side (built for starboard, mirrored for port) ----------
  function half(s){
    const g = group(); if(s < 0) g.scale.z = -1;
    const tz = [19.4,19.55,19.7,19.82,19.9,19.95];
    foil(WS, 0, 0.74, wingZs(0, 19.2, 26).concat(tz), skin, g).name = 'wing';
    foil(WS, 0.745, 1, wingZs(0, 1.08, 2), skin, g);
    [[1.10,4.20],[4.22,7.40],[7.42,10.60],[10.62,14.40],[14.42,18.40]].forEach(([a,b]) => foil(WS, 0.748, 1, wingZs(a, b, 5), skin, g));       // flaps, spoiler bays, ailerons
    foil(WS, 0.745, 1, [18.42,19.0].concat(tz), skin, g);
    foil(WS, 0, 0.05, wingZs(0.80, 19.2, 18), seamM, g, 0.003);                                                  // leading-edge strip
    foil(WS, 0, 1, [15.10, 15.95], team, g, 0.016).name = 'team wing band';
    foil(WS, 0, 0.742, [0.55, 0.86], skin, g, 0.026); foil(WS, 0, 0.742, [0.855, 0.98], skin, g, 0.012);          // root fillet
    [[1.6,2.7],[3.1,4.6],[5.0,6.8],[7.2,9.0]].forEach(([a,b]) => { const q = (f, z) => foilPt(WS, f, z, 1, 0.0035);                          // tank access strips on the upper skin
      const mb = MB(); [0.30,0.46].forEach((f, i, A) => { if(i) return; const r = [q(A[0],a), q(A[0],b), q(A[1],b), q(A[1],a)]; mb.quad(...r, new V3(0,1,0)); }); mb.mesh(skinD, g); });
    [4.8, 8.0, 11.4].forEach(z => { const a = foilPt(WS, 0.64, z, 1), b = foilPt(WS, 0.64, z+1.6, 1), m = add(box(0.17, 0.012, 1.6, 0.003), skinD, (a.x+b.x)/2, (a.y+b.y)/2 + 0.004, z+0.8, g); m.rotation.y = Math.atan2(b.x-a.x, 1.6); m.rotation.z = 0.10; m.name = 'spoiler'; });
    [2.0,3.6,5.2,6.6,8.2,9.8,11.8,13.6,16.4,17.8].forEach(z => { const p = foilPt(WS, 0.80, z, -1); add(box(0.44, 0.06, 0.05, 0.010), skin, p.x, p.y - 0.010, z, g); });   // hinge fairings
    [1.9, 5.8, 9.6].forEach(z => { const p = foilPt(WS, 0.24, z, 1); add(cyl(0.06, 0.06, 0.016, 14), darkM, p.x, p.y, z, g); });
    { const lp = foilPt(WS, 0.22, 19.9, 0); add(box(0.13, 0.045, 0.06, 0.008), s > 0 ? lampG : lampR, lp.x, lp.y, 19.93, g); [14.0,15.0,16.3,17.4,18.6].forEach(z => { const t = foilPt(WS, 1, z, 0); add(cyl(0.007, 0.007, 0.20, 5), darkM, t.x - 0.08, t.y, z, g).rotation.z = PI/2; }); }
    [0.14, 0.62].forEach(f => [1, -1].forEach(sd => { for(let z=1.3; z<=18.9; z+=0.42) if(!inAny(z, [[15.0,16.0]])) foilRivet(WS, f, z, sd, g); }));
    for(let z=2.9; z<=18.6; z+=1.57) if(!inAny(z, [[15.0,16.0]])) for(let f=0.10; f<=0.70; f+=0.15) foilRivet(WS, f, z, 1, g);

    // ---- V-tail panel with ruddervators ----
    { const tg = group(0, 1.98, 0.10, g); tg.rotation.x = -0.873;
      foil(TS, 0, 0.70, wingZs(0, TSPAN-0.12, 6).concat([TSPAN-0.05, TSPAN]), skin, tg).name = 'tail'; foil(TS, 0.705, 1, [0, 0.62], skin, tg); foil(TS, 0.712, 1, wingZs(0.64, 1.86, 2), skin, tg); foil(TS, 0.712, 1, wingZs(1.88, 3.14, 2), skin, tg); foil(TS, 0.705, 1, [3.16, TSPAN-0.05, TSPAN], skin, tg);
      foil(TS, 0, 0.05, [0.6, 3.3], seamM, tg, 0.003); foil(TS, 0, 1, [2.25, 2.80], team, tg, 0.014).name = 'team tail band';
      [0.14, 0.60].forEach(f => [1, -1].forEach(sd => { for(let z=0.75; z<=3.2; z+=0.20) if(!inAny(z, [[2.2,2.85]])) foilRivet(TS, f, z, sd, tg); }));
      [0.9, 1.6, 2.1, 2.95].forEach(z => add(box(0.18, 0.05, 0.035, 0.008), skinD, TS.le(z) - 0.74*TS.c(z), -0.055, z, tg));
      [2.9, 3.3].forEach(z => { const t = foilPt(TS, 1, z, 0); add(cyl(0.007, 0.007, 0.18, 5), darkM, t.x - 0.07, t.y, z, tg).rotation.z = PI/2; }); const tl = foilPt(TS, 0.4, TSPAN, 0); add(box(0.12, 0.05, 0.05, 0.01), lampW, tl.x, 0, TSPAN + 0.01, tg); }

    // ---- main gear: single leg under the wing root, twin wheels ----
    { const x0 = -0.05, wx = -0.18, wy = 0.285, z0 = 1.50, top = 1.60;
      add(box(0.36, 0.12, 0.22, 0.02), gearM, x0, top - 0.06, z0, g); rod([x0, top - 0.04, z0], [x0 - 0.06, 0.78, z0 + 0.04], 0.062, 0.056, gearM, g).name = 'main leg'; rod([x0 - 0.06, 0.82, z0 + 0.04], [wx, 0.46, z0 + 0.05], 0.040, 0.040, chromeM, g);
      add(box(0.12, 0.22, 0.12, 0.02), gearM, wx, 0.40, z0 + 0.05, g); rod([wx, wy, z0 - 0.17], [wx, wy, z0 + 0.27], 0.032, 0.032, chromeM, g); [-0.105, 0.205].forEach(d => wheel(wx, wy, z0 + d, 0.285, 0.145, g));
      rod([x0 - 0.04, 0.92, z0 - 0.02], [x0 - 0.02, 1.36, 0.60], 0.030, 0.034, gearM, g); rod([x0 + 0.02, 0.86, z0 + 0.03], [x0 + 0.62, 1.60, z0 - 0.05], 0.026, 0.026, gearM, g);                     // side and drag braces
      rod([x0 - 0.12, 0.80, z0 + 0.04], [x0 - 0.30, 0.62, z0 + 0.05], 0.015, 0.015, gearM, g); rod([x0 - 0.30, 0.62, z0 + 0.05], [wx - 0.02, 0.45, z0 + 0.05], 0.015, 0.015, gearM, g);           // torque links
      rod([x0 + 0.055, 1.45, z0 + 0.05], [wx + 0.07, 0.42, z0 + 0.10], 0.008, 0.008, blackM, g); add(box(0.11, 0.10, 0.05, 0.008), darkM, wx + 0.03, wy + 0.02, z0 - 0.01, g);
      const d = add(box(0.62, 0.62, 0.02, 0.006), skin, x0 - 0.02, 1.20, z0 + 0.155, g); d.rotation.x = -0.08; d.name = 'gear door'; rod([x0, 1.20, z0 + 0.02], [x0, 1.22, z0 + 0.15], 0.012, 0.012, darkM, g); }

    // ---- fuselage: continuous team stripe, access doors, vents ----
    fusPatch(-4.10, 6.10, 0.16, 0.27, team, g, 0.009, -0.004, 44, 2).name = 'team stripe';
    [[5.0,5.8,-0.52,-0.12],[3.9,4.7,-0.52,-0.12],[2.7,3.6,-0.52,-0.12],[1.65,2.45,-0.52,-0.12],[-1.6,-0.7,0.42,0.74],[1.0,1.9,0.42,0.74],[2.2,3.0,0.42,0.72],[-2.7,-1.8,-0.46,-0.10],[-3.9,-3.0,-0.44,-0.08]].forEach(([a,b,c,d]) => {
      fusPatch(a, b, c, d, skinD, g, 0.005, -0.004, 4, 4); const nx = Math.max(3, Math.round((b-a)/0.17)); for(let i=0;i<=nx;i++) [c + 0.025, d - 0.025].forEach(t => { const x = a + 0.03 + (b-a-0.06)*i/nx; rivetAt(FP(x, t), FN(x, t), g, 0.007); }); });
    for(let k=0;k<8;k++){ const x = -0.95 - k*0.075, p = FP(x, -0.30), n = FN(x, -0.30), l = add(box(0.030, 0.012, 0.20, 0.003), darkM, p.x, p.y, p.z, g); l.quaternion.setFromUnitVectors(new V3(0,1,0), n); l.translateY(0.004); }
    [0.90, -0.80].forEach(th => { for(let x=5.9; x>=-5.2; x-=0.24) if(!(th > 0 && x < -1.3)) fusRivet(x, th, g); });
    // nacelle: cowl doors, latches, cooling slots, soot
    [[-2.95,-1.95,0.18,0.95],[-4.10,-3.05,0.18,0.95]].forEach(([a,b,c,d]) => { nacPatch(a, b, c, d, skinD, g, 0.005, -0.004, 6, 6); for(let i=0;i<=6;i++) [c+0.03, d-0.03].forEach(t => { const x = a + 0.04 + (b-a-0.08)*i/6; rivetAt(NAC.P(x, t), NAC.N(x, t), g, 0.007); }); });
    for(let k=0;k<6;k++){ const x = -4.45 - k*0.08, p = NAC.P(x, 0.55), n = NAC.N(x, 0.55), l = add(box(0.032, 0.012, 0.20, 0.003), darkM, p.x, p.y, p.z, g); l.quaternion.setFromUnitVectors(new V3(0,1,0), n); l.translateY(0.004); }
    { const p = NAC.P(-2.1, -0.10), n = NAC.N(-2.1, -0.10); add(box(0.26, 0.10, 0.05, 0.01), blackM, p.x, p.y, p.z, g); add(box(0.30, 0.13, 0.03, 0.01), skinD, p.x - 0.02, p.y, p.z - 0.004, g); }
    { const p = FP(6.2, -0.20), n = FN(6.2, -0.20), t = p.clone().addScaledVector(n, 0.08); rod([p.x, p.y, p.z], [t.x, t.y, t.z], 0.018, 0.014, darkM, g); rod([t.x - 0.02, t.y, t.z], [t.x + 0.34, t.y, t.z], 0.012, 0.008, chromeM, g); }
    return g;
  }
  half(1); half(-1);

  // ---------- engine inlet lip, fan face, exhaust ----------
  { const lip = (b, x, r0, r1, mat, th=0.03, sgn=1) => shell((u, v) => { const p = b.P(x, v), c = (b.B(x)+b.T(x))/2; return new V3(x + sgn*0.045*Math.sin(PI*u), c + (p.y-c)*(r0+(r1-r0)*u), p.z*(r0+(r1-r0)*u)); }, (u, v) => new V3(sgn, 0, 0), 0, 1, 5, 0, 2*PI, 40, 0.004, -th, mat, K.root, true);
    lip(NAC, -1.37, 1.0, 0.86, skinD).name = 'inlet lip'; lip(NAC, -5.70, 1.0, 0.84, stainM, 0.03, -1).name = 'exhaust lip';
    const face = (x, k, mat, sgn) => { const mb = MB(), cy = (NAC.B(x)+NAC.T(x))/2, C = new V3(x, cy, 0), N = 32; for(let j=0;j<N;j++){ const f = q => { const p = NAC.P(x, q/N*2*PI); return new V3(x, cy + (p.y-cy)*k, p.z*k); }; mb.tri(C, f(j), f(j+1), new V3(sgn, 0, 0)); } return mb.mesh(mat); };
    face(-1.40, 0.88, blackM, 1); face(-5.66, 0.86, blackM, -1);
    const ex = -5.70, cy = (NAC.B(ex)+NAC.T(ex))/2, n = add(cyl(0.20, 0.235, 0.26, 24), seamM, ex + 0.04, cy, 0); n.rotation.z = PI/2; add(cyl(0.17, 0.17, 0.02, 24), blackM, ex - 0.088, cy, 0).rotation.z = PI/2; add(cyl(0.02, 0.085, 0.20, 16), darkM, ex - 0.13, cy, 0).rotation.z = PI/2;
    const ix = -1.395, iy = (NAC.B(ix)+NAC.T(ix))/2; add(cyl(0.02, 0.09, 0.14, 16), seamM, ix + 0.05, iy, 0).rotation.z = -PI/2; for(let k=0;k<14;k++){ const a = k/14*2*PI, b = add(box(0.012, 0.22, 0.045, 0.002), darkM, ix + 0.012, iy + Math.cos(a)*0.19, Math.sin(a)*0.19); b.rotation.x = a; }
    frustum([[-1.18,-0.40],[-1.18,0.40],[-2.2,0.46],[-2.2,-0.46]], [[-1.34,-0.40],[-1.34,0.40],[-2.2,0.46],[-2.2,-0.46]], 2.36, 2.47, skin).name = 'boundary layer splitter';
    [-1.62,-3.0,-4.15,-5.3].forEach(x => nacPatch(x, x + 0.018, -0.12, PI + 0.12, seamM, K.root, 0.006, -0.003, 1, 30)); nacPatch(-5.68, -5.32, -0.1, PI + 0.1, stainM, K.root, 0.004, -0.004, 3, 24); }

  // ---------- radomes, seams, aerials ----------
  fusPatch(3.05, 6.05, PI/2 - 0.92, PI/2 + 0.92, radomeM, K.root, 0.007, -0.004, 14, 14).name = 'satcom radome';
  fusPatch(6.50, 6.94, 0, 2*PI, radomeM, K.root, 0.005, -0.004, 5, 36, true);
  [6.47, 4.80, 2.60, 0.95, -0.62, -2.85, -4.3, -5.3].forEach(x => fusPatch(x, x + 0.018, 0, 2*PI, seamM, K.root, 0.0055, -0.003, 1, 52, true));
  { const m = add(new THREE.SphereGeometry(1, 26, 12), radomeM, 3.15, 1.03, 0); m.scale.set(1.15, 0.19, 0.56); m.name = 'radar fairing'; }                       // synthetic-aperture radar under the belly
  function blade(x, up, h, ln){ const y0 = up ? FT(x) - 0.015 : FB(x) + 0.015, q = up ? 1 : -1; add(box(ln + 0.08, 0.026, 0.09, 0.006), darkM, x, y0 + q*0.013, 0);
    extrude([[x + ln/2, y0], [x - ln/2, y0], [x - ln/2 - h*0.5, y0 + q*h], [x - ln/2 - h*0.2, y0 + q*h]], 0.016, darkM, 0, K.root, 0.003); }
  blade(2.35, true, 0.26, 0.17); blade(1.35, true, 0.20, 0.15); blade(0.55, true, 0.26, 0.17); blade(1.35, false, 0.20, 0.15); blade(0.25, false, 0.24, 0.17); blade(-1.7, false, 0.20, 0.15); blade(-2.9, false, 0.24, 0.17);
  [[1.85,0.085],[-0.25,0.075]].forEach(([x, r]) => add(cyl(r, r + 0.008, 0.032, 18), lampW, x, FT(x) + 0.006, 0)); add(cyl(0.036, 0.048, 0.065, 12), lampR, -0.75, FT(-0.75) + 0.022, 0); add(cyl(0.036, 0.048, 0.065, 12), lampR, -0.9, FB(-0.9) - 0.018, 0);
  for(let x=4.3; x>=-4.6; x-=0.26) if(!inAny(x, [[1.95,4.32],[1.2,1.5],[0.05,0.45],[-1.05,-0.75],[-1.9,-1.45],[-3.1,-2.7]])) fusRivet(x, 1.5*PI);
  // ---------- sensor ball under the chin ----------
  { const bx = 5.28, top = FB(bx), by = top - 0.34;
    add(cyl(0.25, 0.29, 0.12, 26), darkM, bx, top, 0).name = 'ball mount'; add(cyl(0.265, 0.25, 0.10, 26), seamM, bx, top - 0.09, 0);
    [-1, 1].forEach(q => { add(box(0.18, 0.28, 0.04, 0.01), seamM, bx, top - 0.23, q*0.255); add(cyl(0.10, 0.10, 0.05, 18), darkM, bx, by, q*0.262).rotation.x = PI/2; });
    add(new THREE.SphereGeometry(0.262, 28, 20), M(0x565b5f, S), bx, by, 0).name = 'sensor ball';
    const L = group(bx, by, 0); L.rotation.z = -0.32; add(cyl(0.20, 0.225, 0.05, 26), darkM, 0.20, 0, 0, L).rotation.z = -PI/2;
    [[0.065, 0.055, 0.078], [0.065, -0.095, 0.048], [-0.080, 0.065, 0.055], [-0.085, -0.065, 0.042]].forEach(([y, z, r]) => { add(cyl(r + 0.009, r + 0.009, 0.022, 20), blackM, 0.226, y, z, L).rotation.z = -PI/2; add(cyl(r, r, 0.012, 20), lensM, 0.236, y, z, L).rotation.z = -PI/2; }); }
  fusPatch(5.75, 6.25, 1.40*PI, 1.60*PI, glassM, K.root, 0.008, -0.004, 3, 4);                                                                                 // nose camera window

  // ---------- nose gear ----------
  { const nx = 4.22, top = FB(nx), wy = 0.225;
    add(box(0.28, 0.09, 0.24, 0.015), gearM, nx, top + 0.01, 0); rod([nx, top + 0.03, 0], [nx, 0.62, 0], 0.052, 0.050, gearM).name = 'nose leg'; rod([nx, 0.65, 0], [nx - 0.01, 0.44, 0], 0.034, 0.034, chromeM);
    add(box(0.12, 0.07, 0.22, 0.010), gearM, nx - 0.02, 0.45, 0); [-1, 1].forEach(q => rod([nx - 0.02, 0.45, q*0.092], [nx - 0.07, wy, q*0.092], 0.021, 0.018, gearM)); rod([nx - 0.07, wy, -0.115], [nx - 0.07, wy, 0.115], 0.02, 0.02, chromeM); wheel(nx - 0.07, wy, 0, 0.225, 0.13, K.root);
    rod([nx + 0.045, 0.70, 0], [nx + 0.15, 0.58, 0], 0.015, 0.015, gearM); rod([nx + 0.15, 0.58, 0], [nx + 0.02, 0.46, 0], 0.015, 0.015, gearM); rod([nx - 0.62, top + 0.03, 0], [nx - 0.02, 0.72, 0], 0.024, 0.024, gearM);
    [-0.05, 0.05].forEach(z => { add(cyl(0.040, 0.034, 0.05, 16), darkM, nx + 0.085, 0.83, z).rotation.z = -PI/2; add(cyl(0.035, 0.035, 0.012, 16), lampW, nx + 0.114, 0.83, z).rotation.z = PI/2; }); add(box(0.05, 0.06, 0.16, 0.008), darkM, nx + 0.045, 0.83, 0);
    [-1, 1].forEach(q => { const d = add(box(0.86, 0.26, 0.016, 0.005), skin, nx - 0.20, top - 0.095, q*0.19); d.rotation.x = q*0.12; }); }
}});
