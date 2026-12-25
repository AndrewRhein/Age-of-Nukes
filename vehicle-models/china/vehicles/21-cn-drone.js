// BZK-005 style long-endurance scout drone (China): deep blended fuselage with satcom bulge, low wing, twin tail booms,
// pusher propeller between the booms, sensor ball under the chin. Unarmed. Nose +X, parked on its tricycle gear.
registerVehicle({ id:'cn-drone', name:'BZK-005 Scout Drone', nation:'China', role:'Unarmed long-endurance scout drone', build(K){
  const {THREE, add, box, cyl, extrude, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const V3 = THREE.Vector3, PI = Math.PI;
  const S = {flatShading:false};

  // ---------- materials ----------
  const skin    = paint(0x949b9f, S);          // pale grey
  const skinD   = paint(0x848b90, S);          // access panels
  const radomeM = paint(0xa1a6a8, S);          // radomes / dielectric panels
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

  // ---------- fuselage definition: stations [x, half-width, bottom y, top y] ----------
  const ST = [
    [-1.42,0.20,1.32,1.76],[-1.25,0.27,1.26,1.83],[-0.90,0.35,1.17,1.90],[-0.40,0.42,1.08,1.955],[0.40,0.50,1.00,2.00],
    [1.20,0.56,0.96,2.05],[2.00,0.61,0.95,2.13],[2.80,0.63,0.97,2.205],[3.40,0.60,1.02,2.18],[3.90,0.52,1.09,2.06],
    [4.30,0.39,1.19,1.90],[4.55,0.25,1.29,1.74],[4.70,0.10,1.41,1.60],[4.73,0.04,1.46,1.55]];
  const FXA = ST.map(s => s[0]);
  const FW = pchip(FXA, ST.map(s => s[1])), FB = pchip(FXA, ST.map(s => s[2])), FT = pchip(FXA, ST.map(s => s[3]));
  const FXMIN = ST[0][0], FXMAX = ST[ST.length-1][0];
  const FC = x => (FB(x)+FT(x))/2;
  // theta: 0 = right side (+z), PI/2 = top, PI = left, 3PI/2 = bottom
  function FP(x, th){
    const hw = FW(x), yb = FB(x), yt = FT(x), yc = (yb+yt)/2, ry = (yt-yb)/2;
    const s = Math.sin(th), c = Math.cos(th), e = s >= 0 ? 2/2.15 : 2/2.7;
    return new V3(x, yc + ry*sp(s, e), hw*sp(c, e));
  }
  function FN(x, th){
    const e = 1e-3;
    const px = FP(x+e, th).sub(FP(x-e, th)), pt = FP(x, th+e).sub(FP(x, th-e));
    const n = new V3().crossVectors(pt, px).normalize();
    const p = FP(x, th), out = new V3(0, p.y - FC(x), p.z);
    if(n.dot(out) < 0) n.negate();
    return n;
  }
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
  const fusPatch = (x0, x1, t0, t1, mat, parent=K.root, tO=0.008, tI=-0.004, nu=4, nv=4, ring=false) =>
    shell(FP, FN, x0, x1, nu, t0, t1, nv, tO, tI, mat, parent, ring);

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

  // ---------- fuselage loft ----------
  {
    const NXF = 120, NT = 40, mb = MB(), Pg = [], Ng = [];
    for(let i=0;i<=NXF;i++){
      const x = FXMIN + (FXMAX-FXMIN)*(0.5 - 0.5*Math.cos(PI*i/NXF));
      Pg[i] = []; Ng[i] = [];
      for(let j=0;j<NT;j++){ const th = j/NT*2*PI; Pg[i][j] = FP(x, th); Ng[i][j] = FN(x, th); }
    }
    for(let i=0;i<NXF;i++) for(let j=0;j<NT;j++){
      const j1 = (j+1)%NT, n = Ng[i][j].clone().add(Ng[i+1][j1]);
      mb.quad(Pg[i][j], Pg[i+1][j], Pg[i+1][j1], Pg[i][j1], n, Ng[i][j], Ng[i+1][j], Ng[i+1][j1], Ng[i][j1]);
    }
    const nose = new V3(FXMAX+0.012, FC(FXMAX), 0), tail = new V3(FXMIN-0.005, FC(FXMIN), 0);
    for(let j=0;j<NT;j++){
      mb.tri(nose, Pg[NXF][j], Pg[NXF][(j+1)%NT], new V3(1,0,0));
      mb.tri(tail, Pg[0][j], Pg[0][(j+1)%NT], new V3(-1,0,0));
    }
    mb.mesh(skin).name = 'fuselage';
  }

  const wingZs = (a, b, n) => { const r = []; for(let i=0;i<=n;i++) r.push(a + (b-a)*i/n); return r; };
  // ---------- rivet / fastener helpers ----------
  const rivG = cyl(0.014, 0.014, 0.012, 6);
  function rivetAt(p, n, parent, off=0.003){ const m = add(rivG, rivetM, p.x + n.x*off, p.y + n.y*off, p.z + n.z*off, parent); return orientY(m, n); }
  const fusRivet = (x, th, parent=K.root) => rivetAt(FP(x, th), FN(x, th), parent);
  function foilRivet(sp_, f, z, side, parent){
    const a = foilPt(sp_, f - 0.01, z, side), b = foilPt(sp_, f + 0.01, z, side);
    const n = new V3(-(b.y - a.y), b.x - a.x, 0).normalize(); if(n.y*side < 0) n.negate();
    return rivetAt(foilPt(sp_, f, z, side), n, parent);
  }
  const inAny = (v, ranges) => ranges.some(([a,b]) => v >= a && v <= b);
  // ---------- specs ----------
  const HS = 9.0, BZ = 1.28, BY = 1.46;                // half span; boom offset and height
  const tipK = z => z < 8.6 ? 1 : Math.sqrt(Math.max(0.10, 1 - ((z-8.6)/0.42)**2));
  const WS = { le: z => 1.18 - 0.42*z/HS - (1-tipK(z))*0.30*(1.40-0.80*z/HS), c: z => (1.40 - 0.80*z/HS)*tipK(z),
    y: z => 1.30 + 0.034*z, tc: z => 0.165 - 0.04*z/HS, cam: 0.022 };
  const FS = { le: z => -4.16 - 0.42*z, c: z => 0.98 - 0.30*z, y: () => 0, tc: () => 0.11, cam: 0 };           // fin (local span)
  const HSF = { le: () => -4.50, c: () => 0.66, y: () => 1.50, tc: () => 0.11, cam: 0 };                         // tailplane between the booms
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
    foil(WS, 0, 0.75, wingZs(0, 8.5, 16).concat([8.6,8.72,8.84,8.93,8.98,9.0]), skin, g).name = 'wing';
    foil(WS, 0.755, 1, wingZs(0, 1.48, 2), skin, g);
    [[1.50,3.60],[3.62,5.70],[5.72,8.40]].forEach(([a,b]) => foil(WS, 0.758, 1, wingZs(a, b, 4), skin, g));       // flaps, aileron
    foil(WS, 0.755, 1, [8.42,8.6,8.72,8.84,8.93,8.98,9.0], skin, g);
    foil(WS, 0, 0.05, wingZs(0.62, 8.5, 12), seamM, g, 0.003);                                                    // de-icing boot
    foil(WS, 0, 1, [7.35, 7.70], team, g, 0.005).name = 'team wing band';
    // wing root fillet
    foil(WS, 0, 0.752, [0.30, 0.66], skin, g, 0.022); foil(WS, 0, 0.752, [0.655, 0.74], skin, g, 0.010);

    // ---- tail boom ----
    latheX([[-5.22,0.001],[-5.18,0.035],[-5.0,0.062],[-4.2,0.082],[-3.0,0.098],[-1.6,0.118],[-0.4,0.142],[0.5,0.150],[1.0,0.140],[1.32,0.105],[1.50,0.055],[1.56,0.001]], skin, BY, BZ, g).name = 'tail boom';
    [-4.05,-2.9,-1.75,-0.55,1.02].forEach(x => { const r = x < -3 ? 0.0855 + (x+4.2)*0.0133 : x < -1.6 ? 0.098 + (x+3)*0.0143 : x < -0.4 ? 0.118 + (x+1.6)*0.02 : 0.1415; latheX([[x-0.011, r-0.01],[x-0.010, r+0.0035],[x+0.010, r+0.0035],[x+0.011, r-0.01]], seamM, BY, BZ, g);
      for(let k=0;k<8;k++){ const a = k*PI/4 + 0.2; rivetAt(new V3(x + 0.05, BY + Math.sin(a)*(r+0.001), BZ + Math.cos(a)*(r+0.001)), new V3(0, Math.sin(a), Math.cos(a)), g); } });
    [-2.4, -3.5].forEach(x => { const a = add(box(0.30, 0.012, 0.075, 0.003), skinD, x, BY + 0.105, BZ, g); a.name = 'boom access panel'; });
    // ---- canted fin with rudder on the boom end ----
    { const fg = group(0, BY, BZ, g); fg.rotation.x = -(PI/2 - 0.17);
      foil(FS, 0, 0.70, wingZs(0, 1.42, 5).concat([1.48, 1.52]), skin, fg).name = 'fin'; foil(FS, 0.705, 1, [0, 0.14], skin, fg); foil(FS, 0.71, 1, wingZs(0.15, 1.40, 3), skin, fg); foil(FS, 0.705, 1, [1.41, 1.48, 1.52], skin, fg);
      foil(FS, 0, 1, [1.08, 1.34], team, fg, 0.005).name = 'team fin band';
      [0.14, 0.60].forEach(f => [1, -1].forEach(sd => { for(let z=0.18; z<=1.0; z+=0.11) foilRivet(FS, f, z, sd, fg); }));
      [0.55, 0.95].forEach(z => add(box(0.12, 0.03, 0.03, 0.006), skinD, FS.le(z) - 0.72*FS.c(z), 0.045, z, fg));                 // rudder hinges
      const tl = foilPt(FS, 0.35, 1.52, 0); add(new THREE.SphereGeometry(0.028, 10, 8), lampW, tl.x, 0, 1.525, fg);
      // ventral fin stub
      const vg = group(0, BY, BZ, g); vg.rotation.x = PI/2; foil({ le: z => -4.35 - 0.5*z, c: z => 0.62 - 0.4*z, y: () => 0, tc: () => 0.10, cam: 0 }, 0, 1, [0, 0.2, 0.36, 0.40], skin, vg); }

    // ---- main gear: leg from the boom, trailing-link wheel ----
    { const wx = 0.02, wy = 0.25, x0 = 0.12;
      add(box(0.30, 0.10, 0.16, 0.02), gearM, x0, BY - 0.13, BZ, g);
      rod([x0, BY - 0.12, BZ], [x0, 0.62, BZ + 0.02], 0.046, 0.042, gearM, g).name = 'main leg'; rod([x0, 0.66, BZ + 0.02], [x0, 0.40, BZ + 0.02], 0.028, 0.028, chromeM, g);
      rod([x0, 0.42, BZ + 0.02], [wx, wy, BZ + 0.05], 0.034, 0.030, gearM, g); rod([x0 - 0.02, 0.86, BZ + 0.02], [wx, 0.30, BZ + 0.05], 0.018, 0.018, darkM, g);
      rod([wx, wy, BZ + 0.02], [wx, wy, BZ + 0.20], 0.024, 0.024, chromeM, g);
      rod([x0 + 0.42, BY - 0.12, BZ], [x0 + 0.02, 0.80, BZ + 0.01], 0.022, 0.022, gearM, g); wheel(wx, wy, BZ + 0.135, 0.25, 0.13, g);
      add(box(0.10, 0.09, 0.03, 0.006), darkM, wx + 0.06, wy - 0.02, BZ + 0.055, g);
      const d = add(box(0.60, 0.26, 0.016, 0.005), skin, x0 + 0.02, BY - 0.24, BZ - 0.12, g); d.rotation.x = 0.12; d.name = 'gear door';
      rod([x0, 1.12, BZ], [x0, 1.16, BZ - 0.11], 0.010, 0.010, darkM, g); rod([x0 + 0.03, 1.2, BZ + 0.045], [x0 + 0.03, 0.5, BZ + 0.06], 0.007, 0.007, blackM, g); }

    // ---- fuselage: continuous team stripe, access panels, vents ----
    fusPatch(0.30, 4.22, 0.05, 0.19, team, g, 0.008, -0.004, 20, 2).name = 'team stripe';
    [[2.15,2.95,0.36,0.72],[1.05,1.85,0.36,0.70],[-0.55,0.15,0.36,0.72],[3.15,3.75,0.36,0.66],[2.25,3.05,-0.62,-0.30],[3.25,3.7,-0.60,-0.28]].forEach(([a,b,c,d]) => {
      fusPatch(a, b, c, d, skinD, g, 0.005, -0.004, 4, 3);
      const nx = Math.max(3, Math.round((b-a)/0.15)); for(let i=0;i<=nx;i++) [c + 0.025, d - 0.025].forEach(t => { const x = a + 0.03 + (b-a-0.06)*i/nx; rivetAt(FP(x, t), FN(x, t), g, 0.007); }); });
    for(let k=0;k<7;k++){ const x = -0.62 - k*0.065, p = FP(x, 0.42), n = FN(x, 0.42); const l = add(box(0.026, 0.012, 0.17, 0.003), darkM, p.x, p.y, p.z, g); l.quaternion.setFromUnitVectors(new V3(0,1,0), n); l.translateY(0.004); }
    [0.86, 0.29, -0.72].forEach(th => { for(let x=4.2; x>=-1.2; x-=0.12) if(!(th < 0 && x < 1.35 && x > -0.3)) fusRivet(x, th, g); });
    // ---- side cooling inlet by the engine, exhaust pipe ----
    { const p = FP(-0.30, -0.12); frustum([[0.12,p.z-0.10],[0.12,p.z+0.085],[-0.72,p.z-0.02],[-0.72,p.z-0.10]], [[0.10,p.z-0.10],[0.10,p.z+0.075],[-0.72,p.z-0.03],[-0.72,p.z-0.10]], 1.50, 1.70, skin, g).name = 'side inlet';
      add(box(0.012, 0.155, 0.12, 0.003), blackM, 0.112, 1.60, p.z + 0.012, g);
      const e = FP(-1.0, -0.62), n = FN(-1.0, -0.62), t = e.clone().addScaledVector(n, 0.09).add(new V3(-0.10, 0, 0)); rod([e.x, e.y, e.z], [t.x, t.y, t.z], 0.042, 0.038, seamM, g, 12); const h = add(cyl(0.028, 0.028, 0.012, 10), blackM, t.x, t.y, t.z, g); orientY(h, t.clone().sub(e)); h.position.addScaledVector(t.clone().sub(e).normalize(), 0.003);
      fusPatch(-1.38, -1.08, -0.78, -0.46, stainM, g, 0.004, -0.004, 3, 3); }
    // ---- wing details: hinge fairings, fuel caps, lights, static wicks, rivets ----
    [2.0, 3.0, 4.2, 5.2, 6.3, 7.8].forEach(z => { const p = foilPt(WS, 0.80, z, -1); add(box(0.34, 0.05, 0.036, 0.008), skin, p.x, p.y - 0.008, z, g); });
    [1.9, 4.6].forEach(z => { const p = foilPt(WS, 0.35, z, 1); add(cyl(0.045, 0.045, 0.016, 14), darkM, p.x, p.y, z, g); });
    { const lp = foilPt(WS, 0.22, 8.93, 0); add(box(0.10, 0.04, 0.05, 0.008), s > 0 ? lampG : lampR, lp.x, lp.y, 8.97, g); [6.2, 7.1, 8.1].forEach(z => { const t = foilPt(WS, 1, z, 0); add(cyl(0.005, 0.005, 0.14, 5), darkM, t.x - 0.06, t.y, z, g).rotation.z = PI/2; }); }
    [0.14, 0.62].forEach(f => [1, -1].forEach(sd => { for(let z=1.55; z<=8.4; z+=0.135) if(!inAny(z, [[7.3,7.75]])) foilRivet(WS, f, z, sd, g); }));
    for(let z=2.3; z<=8.2; z+=0.85) if(!inAny(z, [[7.3,7.75]])) for(let f=0.08; f<=0.70; f+=0.12) foilRivet(WS, f, z, 1, g);
    { const p = FP(4.15, -0.35), n = FN(4.15, -0.35), t = p.clone().addScaledVector(n, 0.07); rod([p.x, p.y, p.z], [t.x, t.y, t.z], 0.016, 0.012, darkM, g); rod([t.x - 0.02, t.y, t.z], [t.x + 0.36, t.y, t.z], 0.010, 0.007, chromeM, g); }
    return g;
  }
  half(1); half(-1);
  // tailplane between the booms, elevator and hinge fairings
  foil(HSF, 0, 0.66, wingZs(-BZ, BZ, 4), skin, K.root).name = 'tailplane'; foil(HSF, 0.67, 1, wingZs(-BZ + 0.09, -0.01, 2), skin, K.root); foil(HSF, 0.67, 1, wingZs(0.01, BZ - 0.09, 2), skin, K.root);
  [-0.75, 0, 0.75].forEach(z => add(box(0.12, 0.05, 0.028, 0.006), skinD, -4.96, 1.475, z)); for(let z=-1.1; z<=1.1; z+=0.11) foilRivet(HSF, 0.14, z, 1, K.root);

  // ---------- radomes, seams, aerials ----------
  fusPatch(2.05, 4.05, PI/2 - 0.85, PI/2 + 0.85, radomeM, K.root, 0.006, -0.004, 10, 10).name = 'satcom radome';
  fusPatch(4.36, 4.66, 0, 2*PI, radomeM, K.root, 0.005, -0.004, 4, 32, true);
  [4.34, 3.10, 1.98, 0.92, -0.62].forEach(x => fusPatch(x, x + 0.016, 0, 2*PI, seamM, K.root, 0.0065, -0.003, 1, 48, true));
  function blade(x, up, h, ln){ const y0 = up ? FT(x) - 0.015 : FB(x) + 0.015, q = up ? 1 : -1; add(box(ln + 0.06, 0.024, 0.07, 0.006), darkM, x, y0 + q*0.012, 0);
    extrude([[x + ln/2, y0], [x - ln/2, y0], [x - ln/2 - h*0.5, y0 + q*h], [x - ln/2 - h*0.2, y0 + q*h]], 0.013, darkM, 0, K.root, 0.003); }
  blade(1.55, true, 0.22, 0.14); blade(0.65, true, 0.16, 0.12); blade(1.95, false, 0.17, 0.12); blade(0.55, false, 0.20, 0.14);
  add(cyl(0.065, 0.07, 0.028, 16), lampW, 1.15, FT(1.15) + 0.006, 0); add(cyl(0.032, 0.042, 0.055, 12), lampR, 0.15, FT(0.15) + 0.02, 0); add(cyl(0.032, 0.042, 0.055, 12), lampR, 0.10, FB(0.10) - 0.015, 0);
  // dorsal engine air scoop
  { const y = FT(-0.45); frustum([[-0.12,-0.13],[-0.12,0.13],[-1.05,0.09],[-1.05,-0.09]], [[-0.16,-0.10],[-0.16,0.10],[-0.98,0.05],[-0.98,-0.05]], y - 0.09, y + 0.13, skin).name = 'dorsal scoop'; add(box(0.012, 0.10, 0.19, 0.003), blackM, -0.136, y + 0.065, 0); add(box(0.03, 0.014, 0.23, 0.004), skinD, -0.15, y + 0.128, 0); }

  // ---------- sensor ball under the chin ----------
  { const bx = 3.62, top = FB(bx), by = top - 0.36;
    add(cyl(0.20, 0.23, 0.10, 24), darkM, bx, top - 0.01, 0).name = 'ball mount'; add(cyl(0.215, 0.20, 0.10, 24), seamM, bx, top - 0.10, 0);
    [-1, 1].forEach(q => { add(box(0.15, 0.26, 0.035, 0.01), seamM, bx, top - 0.25, q*0.212); add(cyl(0.085, 0.085, 0.05, 16), darkM, bx, by, q*0.215).rotation.x = PI/2; });
    add(new THREE.SphereGeometry(0.215, 26, 18), M(0x565b5f, S), bx, by, 0).name = 'sensor ball';
    const L = group(bx, by, 0); L.rotation.z = -0.30; const f = add(cyl(0.165, 0.185, 0.05, 24), darkM, 0.165, 0, 0, L); f.rotation.z = -PI/2;
    [[0.055, 0.045, 0.062], [0.055, -0.075, 0.040], [-0.065, 0.055, 0.046], [-0.070, -0.055, 0.034]].forEach(([y, z, r]) => { add(cyl(r + 0.008, r + 0.008, 0.022, 18), blackM, 0.188, y, z, L).rotation.z = -PI/2; add(cyl(r, r, 0.012, 18), lensM, 0.198, y, z, L).rotation.z = -PI/2; }); }

  // ---------- nose gear ----------
  { const nx = 2.62, top = FB(nx), wy = 0.21;
    add(box(0.24, 0.08, 0.20, 0.015), gearM, nx, top + 0.01, 0); rod([nx, top + 0.03, 0], [nx, 0.55, 0], 0.044, 0.042, gearM).name = 'nose leg'; rod([nx, 0.58, 0], [nx - 0.01, 0.40, 0], 0.030, 0.030, chromeM);
    add(box(0.10, 0.06, 0.20, 0.010), gearM, nx - 0.02, 0.40, 0); [-1, 1].forEach(q => { rod([nx - 0.02, 0.40, q*0.082], [nx - 0.06, wy, q*0.082], 0.018, 0.016, gearM); });
    rod([nx - 0.06, wy, -0.10], [nx - 0.06, wy, 0.10], 0.018, 0.018, chromeM); wheel(nx - 0.06, wy, 0, 0.21, 0.11, K.root);
    rod([nx + 0.04, 0.60, 0], [nx + 0.12, 0.50, 0], 0.013, 0.013, gearM); rod([nx + 0.12, 0.50, 0], [nx + 0.02, 0.41, 0], 0.013, 0.013, gearM); rod([nx - 0.46, top + 0.03, 0], [nx - 0.02, 0.72, 0], 0.020, 0.020, gearM);
    add(box(0.06, 0.05, 0.05, 0.008), darkM, nx + 0.055, 0.78, 0); add(cyl(0.032, 0.032, 0.02, 14), lampW, nx + 0.09, 0.78, 0).rotation.z = PI/2;
    [-1, 1].forEach(q => { const d = add(box(0.62, 0.20, 0.014, 0.004), skin, nx - 0.14, top - 0.075, q*0.15); d.rotation.x = q*0.12; }); }
  const PX = -1.50, PY = 1.54;

  // ---------- spinner + 3-blade pusher propeller: one group, origin on the axis, turns about local x ----------
  {
    const PR = group(PX, PY, 0); PR.name = 'propeller_1'; PR.userData.part = 'propeller';
    add(cyl(0.185*1.02, 0.185*1.02, 0.03, 24), darkM, 0.075, 0, 0, PR).rotation.z = PI/2;                    // back plate
    const pts = []; for(let i=0;i<=12;i++){ const t = i/12; pts.push(new THREE.Vector2(Math.max(0.004, 0.185*Math.sqrt(1 - t*t)), -t*0.30)); }
    const sp_ = add(new THREE.LatheGeometry(pts.reverse(), 24), skinD, 0.065, 0, 0, PR); sp_.rotation.z = -PI/2; sp_.name = 'spinner';
    for(let k=0;k<8;k++){ const a = k*PI/4, b = add(cyl(0.009, 0.009, 0.012, 6), rivetM, 0.05, Math.cos(a)*0.185*0.99, Math.sin(a)*0.185*0.99, PR); orientY(b, new V3(0, Math.cos(a), Math.sin(a))); }
    // twisted blades: chord and pitch change from root to tip
    const RS = [[0.13,0.085,1.05,1.9],[0.26,0.125,0.82,1.4],[0.45,0.140,0.58,1.1],[0.64,0.120,0.44,1.0],[0.78,0.095,0.36,0.9],[0.86,0.060,0.32,0.9]], foilP = [[-0.5,0],[-0.3,0.055],[0,0.07],[0.3,0.045],[0.5,0],[0.3,-0.025],[0,-0.035],[-0.3,-0.03]];
    const ring = ([r, c, be, th]) => foilP.map(([u, v]) => { const a = u*c, b = v*c*th; return new V3(a*Math.sin(be) + b*Math.cos(be), r, a*Math.cos(be) - b*Math.sin(be)); });
    const bladeMesh = (sts, m, grow, par) => { const mb = MB(), Q = sts.map(s => ring([s[0], s[1]*grow, s[2], s[3]*(grow > 1 ? 1.25 : 1)])), N = foilP.length;
      for(let i=0;i<Q.length-1;i++) for(let j=0;j<N;j++){ const j1 = (j+1)%N, mid = Q[i][j].clone().add(Q[i+1][j1]).multiplyScalar(0.5), ax = new V3(0, mid.y, 0), be = (sts[i][2]+sts[i+1][2])/2; const d = mid.sub(ax); const nn = new V3(Math.cos(be), 0, -Math.sin(be)), sg = foilP[j][1] + foilP[j1][1]; mb.quad(Q[i][j], Q[i+1][j], Q[i+1][j1], Q[i][j1], nn.multiplyScalar(sg).add(d.multiplyScalar(0.2))); }
      [[0,-1],[Q.length-1,1]].forEach(([i, s]) => { for(let j=1;j<N-1;j++) mb.tri(Q[i][0], Q[i][j], Q[i][j+1], new V3(0, s, 0)); });
      return mb.mesh(m, par); };
    for(let k=0;k<3;k++){
      const bg = group(-0.03, 0, 0, PR); bg.rotation.x = k*2*PI/3 + 0.3; bg.name = 'blade';
      bladeMesh(RS, propM, 1, bg); const L = RS.length;
      bladeMesh([RS[L-2], RS[L-1]].map((s, i) => i ? [s[0]-0.012, s[1], s[2], s[3]] : [RS[L-1][0]-0.07, RS[L-2][1]*0.4 + RS[L-1][1]*0.6, RS[L-1][2], s[3]]), yellow, 1.06, bg);   // warning tip
      add(cyl(0.034, 0.045, 0.14, 12), darkM, 0, 0.185 + 0.0, 0, bg);                                            // blade cuff
    }
  }
}});
