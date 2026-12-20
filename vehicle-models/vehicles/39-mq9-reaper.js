// General Atomics MQ-9 Reaper — armed long-endurance drone, parked on its tricycle gear.
// Built from scratch: lofted fuselage with the satcom hump, lofted tapered wings and Y-tail,
// rear pusher turboprop, MTS-B sensor ball, 4 Hellfire + 2 GBU-12 on underwing pylons.
registerVehicle({ id:'mq9-reaper', name:'MQ-9 Reaper', nation:'United States', role:'Armed long-endurance drone', build(K){
  const {THREE, add, box, cyl, extrude, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const V3 = THREE.Vector3, PI = Math.PI;
  const S = {flatShading:false};

  // ---------- materials ----------
  const skin    = paint(0x8f959b, S);          // USAF light grey
  const skinD   = paint(0x80868c, S);          // access panels
  const radomeM = paint(0x9ba1a6, S);          // radomes / dielectric panels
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
    [-4.98,0.165,1.40,1.70],[-4.80,0.21,1.38,1.715],[-4.40,0.27,1.35,1.735],[-3.80,0.32,1.30,1.76],
    [-3.00,0.36,1.24,1.80],[-2.00,0.40,1.17,1.84],[-1.00,0.43,1.11,1.87],[0.00,0.45,1.08,1.89],
    [1.00,0.46,1.06,1.91],[1.90,0.48,1.04,1.98],[2.60,0.505,1.03,2.10],[3.30,0.525,1.03,2.20],
    [4.00,0.53,1.05,2.235],[4.60,0.51,1.09,2.19],[5.05,0.43,1.18,2.05],[5.30,0.32,1.28,1.91],
    [5.45,0.19,1.38,1.78],[5.52,0.05,1.49,1.64]];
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

  // ---------- shared specs ----------
  const HS = 10.05;                                  // wing half-span
  const tipK = z => z < 9.7 ? 1 : Math.sqrt(Math.max(0.08, 1 - ((z-9.7)/0.36)**2));
  const WS = {                                       // starboard wing (z = 0 .. 10.05)
    le: z => 0.93 - 0.30*z/HS - (1-tipK(z))*0.35*(1.52-0.94*z/HS),
    c:  z => (1.52 - 0.94*z/HS)*tipK(z),
    y:  z => 1.90 + 0.024*z,
    tc: z => 0.165 - 0.045*z/HS,
    cam: 0.018 };
  const TSPAN = 3.05;                                // V-tail panel span (local frame)
  const TS = {
    le: z => -3.55 - 0.90*z/TSPAN, c: z => 1.15 - 0.60*z/TSPAN, y: () => 0, tc: () => 0.12, cam: 0 };
  const VS = {                                       // ventral fin (local frame, span downward)
    le: z => -3.72 - 0.62*z/1.03, c: z => 1.12 - 0.52*z/1.03, y: () => 0, tc: () => 0.11, cam: 0 };
  const wingZs = (a, b, n) => { const r = []; for(let i=0;i<=n;i++) r.push(a + (b-a)*i/n); return r; };


  // ---------- stores ----------
  function finSet(par, x0, y, z, n, rIn, pts, th, mat, roll=PI/4){
    for(let k=0;k<n;k++){
      const fg = group(x0, y, z, par); fg.rotation.x = roll + k*2*PI/n;
      extrude(pts.map(([x,h]) => [x, rIn + h]), th, mat, 0, fg, 0.003);
    }
  }
  function hellfire(par, x0, y, z){
    const r = 0.089;
    const body = add(cyl(r, r, 1.22, 14), olive, x0 - 0.1, y, z, par); body.rotation.z = -PI/2;   // x0-0.71 .. x0+0.51
    const nose = add(cyl(0.062, r, 0.2, 14), olive, x0 + 0.61, y, z, par); nose.rotation.z = -PI/2;
    const dome = add(new THREE.SphereGeometry(0.062, 12, 8, 0, 2*PI, 0, PI/2), glassM, x0 + 0.71, y, z, par); dome.rotation.z = -PI/2;
    const yb = add(cyl(r + 0.004, r + 0.004, 0.05, 14), yellow, x0 + 0.36, y, z, par); yb.rotation.z = -PI/2;
    const bb = add(cyl(r + 0.004, r + 0.004, 0.05, 14), brown, x0 - 0.25, y, z, par); bb.rotation.z = -PI/2;
    const nz = add(cyl(0.06, 0.07, 0.05, 12), blackM, x0 - 0.73, y, z, par); nz.rotation.z = -PI/2;
    finSet(par, x0, y, z, 4, r - 0.01, [[0.2, 0], [-0.12, 0], [-0.1, 0.055], [0.12, 0.055]], 0.008, oliveD);
    finSet(par, x0, y, z, 4, r - 0.01, [[-0.55, 0], [-0.7, 0], [-0.7, 0.065], [-0.6, 0.065]], 0.008, oliveD);
    [0.25, -0.35].forEach(dx => add(box(0.06, 0.03, 0.035, 0.006), darkM, x0 + dx, y + r + 0.006, z, par));
  }
  function gbu12(par, x0, y, z, rackBottom){
    const pts = [[0.11,-1.1],[0.125,-0.95],[0.137,-0.72],[0.137,0.2],[0.13,0.38],[0.115,0.55],[0.1,0.75]].map(([r,h]) => new THREE.Vector2(r, h));
    const body = add(new THREE.LatheGeometry(pts, 18), bombG, x0, y, z, par); body.rotation.z = -PI/2; body.name = 'GBU-12';
    const band = add(cyl(0.134, 0.136, 0.05, 18), yellow, x0 + 0.32, y, z, par); band.rotation.z = -PI/2;
    const tk = add(cyl(0.11, 0.125, 0.48, 16), M(0x6f7468, S), x0 - 1.34, y, z, par); tk.rotation.z = -PI/2;
    const tc = add(cyl(0.125, 0.09, 0.06, 16), darkM, x0 - 1.61, y, z, par); tc.rotation.z = -PI/2;
    finSet(par, x0, y, z, 4, 0.1, [[-1.15,0],[-1.6,0],[-1.6,0.16],[-1.3,0.16]], 0.012, M(0x6f7468));
    const gs = add(cyl(0.085, 0.1, 0.42, 16), M(0x7c8174, S), x0 + 0.96, y, z, par); gs.rotation.z = -PI/2;
    finSet(par, x0, y, z, 4, 0.08, [[1.05,0],[0.82,0],[0.86,0.12],[0.96,0.12]], 0.01, M(0x7c8174));
    const sk = add(cyl(0.062, 0.07, 0.3, 14), M(0x7c8174, S), x0 + 1.32, y, z, par); sk.rotation.z = -PI/2;
    const ring = add(new THREE.TorusGeometry(0.085, 0.022, 6, 16), M(0x7c8174), x0 + 1.3, y, z, par); ring.rotation.y = PI/2;
    const dm = add(new THREE.SphereGeometry(0.062, 12, 8, 0, 2*PI, 0, PI/2), glassM, x0 + 1.47, y, z, par); dm.rotation.z = -PI/2;
    [-0.18, 0.18].forEach(dx => add(box(0.05, rackBottom - (y + 0.137) + 0.02, 0.04, 0.006), darkM, x0 + dx, (rackBottom + y + 0.137)/2, z, par));
    [-0.3, 0.3].forEach(dx => [-1, 1].forEach(sd => {
      const sb = add(box(0.04, 0.12, 0.03, 0.006), darkM, x0 + dx, rackBottom - 0.04, z + sd*0.075, par); sb.rotation.x = sd*0.5;
    }));
  }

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
  // ---------- one side of the aircraft (built for starboard, mirrored for port) ----------
  function half(s){
    const g = group(); if(s < 0) g.scale.z = -1;

    // ---- wing: main box, fixed trailing edge pieces, flaps, ailerons ----
    const mainZs = wingZs(0, 9.6, 16).concat([9.7, 9.8, 9.88, 9.95, 10.0, 10.05]);
    foil(WS, 0, 0.77, mainZs, skin, g).name = 'wing';
    foil(WS, 0.775, 1, wingZs(0, 0.56, 2), skin, g);
    foil(WS, 0.775, 1, [9.56, 9.62, 9.7, 9.8, 9.88, 9.95, 10.0, 10.05], skin, g);
    [[0.575, 3.0], [3.02, 5.6], [5.62, 7.8], [7.82, 9.545]].forEach(([a,b]) => foil(WS, 0.778, 1, wingZs(a, b, 3), skin, g));

    // ---- main landing gear ----
    const wx = -0.32, wy = 0.27, wz = 1.17;          // wheel centre
    const mp = FP(-0.22, -1.05), mn = FN(-0.22, -1.05);
    const mount = add(box(0.34, 0.14, 0.16, 0.03), gearM, mp.x, mp.y - 0.02, mp.z - 0.02, g);
    orientY(mount, mn);
    rod([mp.x, mp.y - 0.04, mp.z], [wx, wy + 0.03, wz - 0.12], 0.06, 0.045, gearM, g).name = 'main leg';
    const mid = new V3(mp.x, mp.y - 0.04, mp.z).lerp(new V3(wx, wy + 0.03, wz - 0.12), 0.55);
    const dp = FP(0.32, -1.15);
    rod([dp.x, dp.y + 0.01, dp.z], [mid.x, mid.y, mid.z], 0.025, 0.025, darkM, g);
    rod([wx, wy, wz - 0.16], [wx, wy, wz + 0.12], 0.03, 0.03, chromeM, g);           // axle
    const wheel = group(wx, wy, wz, g);
    add(new THREE.TorusGeometry(0.19, 0.075, 10, 28), tyreM, 0, 0, 0, wheel);
    for(let k=0;k<24;k++){
      const a = k/24*2*PI, t = add(box(0.036, 0.018, 0.11, 0.004), tyreM, Math.cos(a)*0.262, Math.sin(a)*0.262, 0, wheel);
      t.rotation.z = a + PI/2;
    }
    const hub = add(cyl(0.125, 0.125, 0.13, 16), hubM, 0, 0, 0, wheel); hub.rotation.x = PI/2;
    const cap = add(cyl(0.06, 0.08, 0.04, 12), hubM, 0, 0, 0.08, wheel); cap.rotation.x = PI/2;
    for(let k=0;k<5;k++){ const a = k/5*2*PI; const b = add(cyl(0.012,0.012,0.03,6), darkM, Math.cos(a)*0.095, Math.sin(a)*0.095, 0.07, wheel); b.rotation.x = PI/2; }
    add(box(0.12, 0.1, 0.05, 0.01), darkM, 0.06, -0.03, -0.085, wheel);             // brake calliper
    const door = add(box(0.55, 0.22, 0.02, 0.008), skin, mp.x - 0.05, mp.y - 0.08, mp.z + 0.05, g);
    door.rotation.x = -0.35;


    // ---- underwing stores ----
    const lowY = (f, z) => foilPt(WS, f, z, -1).y;
    function pylon(z, fa, fb, depth, mat=skin){
      const pts = [];
      for(let i=0;i<=8;i++){ const f = fa + (fb-fa)*i/8; pts.push([WS.le(z) - f*WS.c(z), lowY(f, z) + 0.03]); }
      const xa = pts[0][0], xb = pts[8][0], yb = Math.min(...pts.map(p => p[1])) - depth;
      pts.push([xb + 0.12, yb], [xa - 0.22, yb], [xa - 0.04, yb + depth*0.55]);
      extrude(pts, 0.075, mat, z, g, 0.02);
      return {xa, xb, yb};
    }
    // inboard station: GBU-12 Paveway II on a bomb rack
    {
      const z = 2.3, py = pylon(z, 0.04, 0.72, 0.26);
      const bx = (py.xa + py.xb)/2 + 0.1, rackY = py.yb - 0.05;
      add(box(0.7, 0.1, 0.13, 0.02), darkM, bx, rackY, z, g);
      const by = rackY - 0.05 - 0.137;
      gbu12(g, bx + 0.05, by, z, rackY - 0.05);
    }
    // middle station: twin-rail Hellfire launcher
    {
      const z = 3.9, py = pylon(z, 0.06, 0.7, 0.22);
      const lx = (py.xa + py.xb)/2 + 0.05, ly = py.yb - 0.05;
      add(box(1.15, 0.1, 0.34, 0.025), oliveD, lx, ly, z, g);                    // launcher beam
      add(box(0.2, 0.09, 0.3, 0.02), oliveD, lx + 0.62, ly - 0.005, z, g);        // forward fairing
      add(box(0.18, 0.12, 0.16, 0.02), darkM, lx - 0.48, ly + 0.02, z, g);        // electronics box
      [-1, 1].forEach(sd => {
        add(box(1.1, 0.035, 0.05, 0.01), darkM, lx, ly - 0.065, z + sd*0.13, g);  // rail
        hellfire(g, lx + 0.03, ly - 0.083 - 0.089, z + sd*0.13);
      });
    }
    // outer station: empty light pylon
    pylon(5.6, 0.1, 0.55, 0.14);

    // ---- engine exhaust stack ----
    {
      const ep = FP(-4.3, -0.2), en = FN(-4.3, -0.2);
      const tip = ep.clone().addScaledVector(en, 0.12).add(new V3(-0.1, -0.02, 0));
      rod([ep.x - en.x*0.04, ep.y - en.y*0.04, ep.z - en.z*0.04], [tip.x, tip.y, tip.z], 0.06, 0.055, M(0x3a3632), g, 12);
      const lip = add(cyl(0.068, 0.062, 0.04, 12), M(0x5a524a), tip.x, tip.y, tip.z, g);
      orientY(lip, tip.clone().sub(ep));
      const hole = add(cyl(0.045, 0.045, 0.02, 10), blackM, tip.x, tip.y, tip.z, g);
      orientY(hole, tip.clone().sub(ep)); hole.position.addScaledVector(tip.clone().sub(ep).normalize(), 0.012);
      fusPatch(-4.95, -4.4, -0.38, 0.02, stainM, g, 0.004, -0.004, 4, 3);
    }

    // ---- pitot / air-data probe on the lower nose ----
    {
      const pp = FP(4.95, -0.55), pn = FN(4.95, -0.55);
      const base = add(cyl(0.025, 0.035, 0.1, 8), darkM, pp.x, pp.y, pp.z, g); orientY(base, pn);
      const tipP = pp.clone().addScaledVector(pn, 0.06);
      rod([tipP.x - 0.02, tipP.y, tipP.z], [tipP.x + 0.42, tipP.y, tipP.z + 0.02], 0.011, 0.008, chromeM, g, 6);
    }

    // ---- wingtip lights and static dischargers ----
    {
      const z = 9.98, lp = foilPt(WS, 0.2, z, 0);
      add(box(0.12, 0.05, 0.06, 0.01), s > 0 ? lampG : lampR, lp.x, lp.y, z + 0.02, g);
      const sp2 = foilPt(WS, 0.6, z, 0);
      add(box(0.08, 0.04, 0.05, 0.01), lampW, sp2.x, sp2.y, z + 0.02, g);
      [6.4, 7.4, 8.4, 9.2].forEach(zz => {
        const tp = foilPt(WS, 1, zz, 0);
        const d = add(cyl(0.006, 0.006, 0.16, 5), darkM, tp.x - 0.07, tp.y, zz, g); d.rotation.z = PI/2;
      });
    }
    // ---- control-surface hinge / actuator fairings under the wing ----
    [0.9, 2.75, 4.5, 6.3, 7.4, 8.6].forEach(z => {
      const f = 0.83, p = foilPt(WS, f, z, -1);
      add(box(0.42, 0.06, 0.045, 0.012), skin, p.x - 0.02, p.y - 0.01, z, g);
    });
    // ---- fuel filler caps on top of the wing ----
    [1.6, 4.8].forEach(z => { const p = foilPt(WS, 0.35, z, 1); add(cyl(0.05, 0.05, 0.02, 10), darkM, p.x, p.y, z, g); });

    // ---- team-colour markings: segmented fuselage band, wingtip band ----
    for(let k=0;k<8;k++){
      const x1 = 2.95 - k*0.85, x0 = x1 - 0.66;
      fusPatch(x0, x1, -0.26, 0.04, team, g, 0.012, -0.004, 6, 3).name = 'team band';
    }
    foil(WS, 0, 1, [8.6, 8.95], team, g, 0.006).name = 'team wing band';

    // ---- access panels on the fuselage side ----
    [[3.45,4.25,0.24,0.52],[1.25,2.0,0.24,0.5],[-1.3,-0.6,0.24,0.48],[-3.2,-2.5,0.24,0.46],
     [2.3,3.0,-0.62,-0.46],[0.4,1.0,-0.62,-0.46],[-2.2,-1.6,-0.62,-0.46]].forEach(([a,b,c,d]) => {
      fusPatch(a, b, c, d, skinD, g, 0.005, -0.004, 4, 3);
      // quick-release fasteners around the panel edge
      const nx = Math.max(3, Math.round((b-a)/0.12)), nt = 2;
      for(let i=0;i<=nx;i++) [c + 0.025, d - 0.025].forEach(t => { const x = a + 0.03 + (b-a-0.06)*i/nx; rivetAt(FP(x, t), FN(x, t), g, 0.008); });
      for(let i=1;i<nt;i++) [a + 0.03, b - 0.03].forEach(x => { const t = c + (d-c)*i/nt; rivetAt(FP(x, t), FN(x, t), g, 0.008); });
    });
    // ---- engine-bay cooling louvres and flush NACA inlets on the rear fuselage ----
    for(let k=0;k<8;k++){
      const x = -3.75 - k*0.075, t = 0.38, p = FP(x, t), n = FN(x, t);
      const l = add(box(0.03, 0.012, 0.16, 0.004), darkM, p.x, p.y, p.z, g);
      l.quaternion.setFromUnitVectors(new V3(0,1,0), n); l.translateY(0.004);
    }
    [[-2.35, 0.3], [-3.3, -0.5]].forEach(([x, t]) => fusPatch(x - 0.2, x, t - 0.05, t + 0.05, blackM, g, 0.003, -0.004, 2, 2));
    // ---- leading-edge ice-protection strip ----
    foil(WS, 0, 0.05, wingZs(0.5, 9.6, 12), M(0x6f757b, S), g, 0.003);

    // ---- fuselage side rivet rows ----
    [0.62, 0.16, -0.38, -0.7].forEach(th => {
      for(let x=4.9; x>=-4.6; x-=0.09){
        if(th === -0.38 && x < -4.0) continue;                         // exhaust soot area
        if(th === -0.7 && Math.abs(x + 0.22) < 0.25) continue;         // main gear mount
        fusRivet(x, th, g);
      }
    });
    // ---- wing rivets: spar lines top and bottom, rib lines on top ----
    const skipZ = [[2.22,2.38],[3.82,3.98],[5.52,5.68],[8.55,9.0]];
    [0.14, 0.62].forEach(f => [1, -1].forEach(side => {
      for(let z=0.6; z<=9.6; z+=0.085){ if(!inAny(z, skipZ)) foilRivet(WS, f, z, side, g); }
    }));
    for(let z=1.0; z<=9.2; z+=0.8){
      if(inAny(z, skipZ)) continue;
      for(let f=0.06; f<=0.71; f+=0.09) foilRivet(WS, f, z, 1, g);
    }
    return g;
  }
  half(1); half(-1);


  // ---------- MTS-B sensor ball under the nose ----------
  {
    const bx = 3.25, top = FB(bx);
    add(cyl(0.17, 0.17, 0.2, 16), darkM, bx, top - 0.05, 0).name = 'ball mount';
    add(cyl(0.23, 0.21, 0.12, 18), M(0x3a3d40, S), bx, top - 0.18, 0);
    const by = top - 0.24 - 0.26;
    add(new THREE.SphereGeometry(0.27, 22, 16), M(0x4a4e52, S), bx, by, 0).name = 'MTS-B';
    [-1, 1].forEach(sd => { const e = add(cyl(0.14, 0.14, 0.06, 14), M(0x3a3d40, S), bx, by, sd*0.265); e.rotation.x = PI/2; });
    const look = new V3(Math.cos(-0.35), Math.sin(-0.35), 0);
    const fr = add(box(0.06, 0.3, 0.34, 0.03), M(0x2e3134), bx + look.x*0.25, by + look.y*0.25, 0); fr.rotation.z = -0.35;
    [[0, 0.07, 0.085], [0.09, -0.08, 0.042], [-0.09, -0.08, 0.042], [0, -0.09, 0.03]].forEach(([dz, dy, r]) => {
      const w = add(cyl(r, r, 0.03, 14), lensM, bx + look.x*0.28 + dy*Math.sin(0.35), by + look.y*0.28 + dy*Math.cos(0.35), dz);
      w.rotation.z = -PI/2 - 0.35;
    });
  }
  // ---------- ventral engine-air scoop and dorsal cooling scoop ----------
  {
    frustum([[-2.5,-0.17],[-2.5,0.17],[-3.55,0.1],[-3.55,-0.1]], [[-2.45,-0.2],[-2.45,0.2],[-3.6,0.13],[-3.6,-0.13]], FB(-2.5) - 0.16, FB(-2.5) + 0.12, skin).name = 'intake scoop';
    add(box(0.04, 0.12, 0.3, 0.01), blackM, -2.49, FB(-2.5) - 0.085, 0);
    add(box(0.05, 0.02, 0.36, 0.008), darkM, -2.49, FB(-2.5) - 0.16, 0);
    const dy = FT(-1.3);
    frustum([[-1.0,-0.09],[-1.0,0.09],[-1.6,0.11],[-1.6,-0.11]], [[-1.05,-0.08],[-1.05,0.08],[-1.6,0.1],[-1.6,-0.1]], dy - 0.06, dy + 0.1, skin).name = 'dorsal scoop';
    add(box(0.03, 0.1, 0.15, 0.008), blackM, -1.04, dy + 0.035, 0);
  }
  // ---------- blade antennas, GPS patches, beacons ----------
  function blade(x, up, h, ln){
    const y0 = up ? FT(x) - 0.02 : FB(x) + 0.02, sgn = up ? 1 : -1;
    add(box(ln + 0.06, 0.03, 0.08, 0.01), darkM, x, y0 + sgn*0.015, 0);
    extrude([[x + ln/2, y0], [x - ln/2, y0], [x - ln/2 - h*0.5, y0 + sgn*h], [x - ln/2 - h*0.25, y0 + sgn*h]], 0.014, darkM, 0, K.root, 0.004);
  }
  blade(-2.0, true, 0.2, 0.14); blade(-2.7, true, 0.28, 0.16); blade(-3.4, true, 0.16, 0.12);
  blade(1.7, false, 0.18, 0.13); blade(-1.0, false, 0.22, 0.15); blade(0.6, false, 0.14, 0.1);
  [2.2, 1.5].forEach(x => add(cyl(0.07, 0.075, 0.03, 12), M(0xd8d8d2), x, FT(x) + 0.005, 0));
  add(cyl(0.035, 0.045, 0.06, 10), lampR, -0.75, FT(-0.75) + 0.02, 0);          // top beacon behind the wing
  add(cyl(0.035, 0.045, 0.06, 10), lampR, -1.7, FB(-1.7) - 0.02, 0);            // bottom beacon
  add(new THREE.SphereGeometry(0.11, 14, 8, 0, 2*PI, 0, PI/2), radomeM, 2.5, FB(2.5) + 0.03, 0).rotation.x = PI; // LOS antenna dome
  // radome panels: satcom dish on the hump, Lynx radar and camera window on the nose
  fusPatch(2.9, 4.75, PI/2 - 0.9, PI/2 + 0.9, radomeM, K.root, 0.006, -0.004, 8, 8).name = 'satcom radome';
  fusPatch(4.7, 5.27, 1.22*PI, 1.78*PI, radomeM, K.root, 0.006, -0.004, 6, 6);
  fusPatch(5.3, 5.43, 1.3*PI, 1.7*PI, glassM, K.root, 0.006, -0.004, 3, 4);

  // ---------- fuselage seam rings with fastener rows ----------
  const wingRoot = x => x < 0.95 && x > -0.62;
  [5.1, 4.72, 2.85, 2.0, 1.1, -0.8, -1.85, -2.95, -3.68, -4.5].forEach(x => {
    fusPatch(x, x + 0.022, 0, 2*PI, seamM, K.root, 0.004, -0.003, 1, 48, true);
    for(let j=0;j<40;j++){
      const th = j/40*2*PI;
      if(inAny(th, [[-0.01,0.09],[2*PI-0.3,2*PI],[PI-0.09,PI+0.31]])) continue;   // team bands
      if(wingRoot(x) && th > 0.6 && th < PI-0.6) continue;
      if(x > 2.8 && x < 4.8 && th > PI/2-0.95 && th < PI/2+0.95) continue;         // satcom radome
      fusRivet(x + 0.05, th);
    }
  });
  // centreline rows top and bottom
  for(let x=-4.55; x<=2.85; x+=0.09){
    if(wingRoot(x) || inAny(x, [[-2.15,-1.85],[-2.9,-2.5],[-3.55,-3.25],[-1.65,-0.95],[-0.85,-0.65],[2.1,2.3],[1.4,1.6]])) continue;
    fusRivet(x, PI/2);
  }
  for(let x=-2.3; x<=4.6; x+=0.09){
    if(inAny(x, [[-1.25,-0.75],[-1.8,-1.6],[0.5,0.72],[1.55,1.85],[2.3,2.7],[2.95,3.55],[4.4,4.85]])) continue;
    fusRivet(x, 1.5*PI);
  }
  // ---------- Y-tail ----------
  [1, -1].forEach(s => {
    const tg = group(0, 1.56, 0); tg.rotation.x = -s*PI/4;   // up-and-out at 45°
    const tz = wingZs(0, TSPAN-0.12, 8).concat([TSPAN-0.06, TSPAN]);
    // build in a mirrored sub-frame for the port side so the local span axis is +z on both
    const fr = group(0, 0, 0, tg); if(s < 0) fr.scale.z = -1;
    foil(TS, 0, 0.72, tz, skin, fr).name = 'tail';
    foil(TS, 0.725, 1, wingZs(0, 0.35, 1), skin, fr);
    foil(TS, 0.728, 1, wingZs(0.36, TSPAN-0.2, 4), skin, fr);   // ruddervator
    foil(TS, 0.725, 1, [TSPAN-0.19, TSPAN-0.12, TSPAN-0.06, TSPAN], skin, fr);
    foil(TS, 0, 1, [1.75, 2.15], team, fr, 0.006).name = 'team tail band';
    [0.15, 0.6].forEach(f => [1, -1].forEach(side => {
      for(let z=0.45; z<=2.9; z+=0.095){ if(!inAny(z, [[1.7,2.2]])) foilRivet(TS, f, z, side, fr); }
    }));
    [1.2, 2.5].forEach(z => { const tp = foilPt(TS, 1, z, 0); const d = add(cyl(0.006, 0.006, 0.15, 5), darkM, tp.x - 0.065, tp.y, z, fr); d.rotation.z = PI/2; });
    const tl = foilPt(TS, 0.3, TSPAN, 0); add(box(0.1, 0.035, 0.05, 0.01), lampW, tl.x, tl.y, TSPAN + 0.01, fr);
  });
  // ventral fin with tail bumper
  {
    const vg = group(0, 1.44, 0); vg.rotation.x = PI/2;
    foil(VS, 0, 1, wingZs(0, 1.03, 6), skin, vg).name = 'ventral fin';
    [0.15, 0.6].forEach(f => [1, -1].forEach(side => { for(let z=0.25; z<=0.95; z+=0.09) foilRivet(VS, f, z, side, vg); }));
    const bp = foilPt(VS, 0.5, 1.03, 0);
    add(box(0.5, 0.06, 0.08, 0.02), darkM, bp.x, 0, 1.04, vg);                     // tail bumper skid
  }

  // ---------- nose gear ----------
  {
    const nx = 4.62, nwy = 0.22;
    const top = FB(nx);
    add(box(0.26, 0.1, 0.22, 0.02), gearM, nx, top + 0.02, 0);
    rod([nx, top + 0.04, 0], [nx, 0.58, 0], 0.05, 0.05, gearM).name = 'nose leg';
    rod([nx, 0.62, 0], [nx - 0.02, 0.33, 0], 0.034, 0.034, chromeM);
    add(box(0.12, 0.08, 0.22, 0.015), gearM, nx - 0.02, 0.33, 0);               // fork crown
    [-1, 1].forEach(sd => add(box(0.08, 0.16, 0.025, 0.008), gearM, nx - 0.02, 0.25, sd*0.1));
    const nwh = group(nx - 0.02, nwy, 0);
    add(new THREE.TorusGeometry(0.152, 0.063, 10, 24), tyreM, 0, 0, 0, nwh);
    for(let k=0;k<20;k++){
      const a = k/20*2*PI, t = add(box(0.03, 0.016, 0.09, 0.004), tyreM, Math.cos(a)*0.211, Math.sin(a)*0.211, 0, nwh);
      t.rotation.z = a + PI/2;
    }
    const nh = add(cyl(0.095, 0.095, 0.115, 14), hubM, 0, 0, 0, nwh); nh.rotation.x = PI/2;
    rod([nx - 0.02, nwy, -0.115], [nx - 0.02, nwy, 0.115], 0.022, 0.022, chromeM);
    // torque links, steering actuator, taxi light, gear doors
    rod([nx + 0.04, 0.6, 0], [nx + 0.12, 0.47, 0], 0.016, 0.016, gearM);
    rod([nx + 0.12, 0.47, 0], [nx + 0.02, 0.36, 0], 0.016, 0.016, gearM);
    rod([nx - 0.04, 0.95, 0.04], [nx - 0.18, top + 0.02, 0.1], 0.018, 0.022, darkM);
    add(box(0.08, 0.06, 0.08, 0.01), darkM, nx + 0.06, 0.8, 0);
    add(cyl(0.03, 0.03, 0.02, 10), lampW, nx + 0.105, 0.8, 0).rotation.z = PI/2;
    [-1, 1].forEach(sd => { const d = add(box(0.46, 0.15, 0.015, 0.006), skin, nx - 0.05, top - 0.045, sd*0.15); d.rotation.x = sd*0.08; });
  }

  // ---------- spinner + three-blade pusher propeller ----------
  {
    const pts = [];
    for(let i=0;i<=10;i++){ const t = i/10; pts.push(new THREE.Vector2(Math.max(0.004, 0.168*Math.sqrt(1 - t*t)), -t*0.58)); }
    const sp_ = add(new THREE.LatheGeometry(pts, 18), M(0x4a4e52, S), FXMIN + 0.03, FC(FXMIN), 0);
    sp_.rotation.z = -PI/2; sp_.name = 'spinner';
    const hubX = -5.13, hubY = FC(FXMIN);
    const shp = new THREE.Shape();
    [[-0.045,0.1],[0.055,0.1],[0.095,0.42],[0.085,0.95],[0.05,1.17],[-0.01,1.2],[-0.055,1.05],[-0.075,0.55]].forEach((p,i) => i ? shp.lineTo(p[0],p[1]) : shp.moveTo(p[0],p[1]));
    const bladeG = new THREE.ExtrudeGeometry(shp, {depth:0.03, bevelEnabled:true, bevelThickness:0.006, bevelSize:0.006, bevelSegments:1});
    bladeG.translate(0, 0, -0.015);
    [90, 210, 330].forEach(deg => {
      const bg = group(hubX, hubY, 0); bg.rotation.x = deg/180*PI - PI/2;
      const bl = add(bladeG, propM, 0, 0, 0, bg); bl.rotation.y = PI/2 + 0.32; bl.name = 'blade';
      add(cyl(0.042, 0.05, 0.2, 10), propM, 0, 0.2, 0, bg);                      // blade cuff
      const tipc = add(box(0.11, 0.08, 0.042, 0.012), M(0xc9cdd0), 0.02, 1.14, 0, bg); tipc.rotation.y = 0.32;   // erosion tip cap
      const boot = add(box(0.025, 0.5, 0.044, 0.008), M(0x1a1b1c), 0.055, 0.55, 0, bg); boot.rotation.y = 0.32; boot.rotation.z = -0.03; // de-ice boot
    });
  }
}});
