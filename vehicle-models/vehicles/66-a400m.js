// Airbus A400M Atlas — four-turboprop tactical/strategic airlifter (Europe, multinational).
// Built from scratch: lofted fuselage, NACA-section wings and tail, TP400 nacelles with
// eight-blade scimitar propellers (inboard/outboard pairs counter-rotating), fuselage-side
// main-gear sponsons (three twin-wheel legs per side), twin nose wheels, upswept rear with ramp.
// Axes: +X nose, +Y up, +Z starboard. Metres.
registerVehicle({ id:'a400m', name:'Airbus A400M Atlas', nation:'Europe (multinational)',
  role:'Turboprop tactical and strategic airlifter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const TAU = Math.PI*2, PI = Math.PI;
  const S = {flatShading:false};

  // ---------------- materials ----------------
  const grey   = paint(0x7a7f84, S);          // overall operational grey
  const greyD  = paint(0x64686d, S);          // panel seams, hinge gaps
  const greyL  = paint(0x868b90, S);          // access panels, radome
  const greyM  = paint(0x6d7277, S);          // control surfaces, slightly darker
  const boot   = M(0x3b3e42, {flatShading:false, roughness:0.75});   // de-icing boots / walkway
  const black  = M(0x1a1b1d, {flatShading:false});
  const propM  = M(0x2a2c2f, {flatShading:false, roughness:0.55});
  const tipM   = M(0x4d5155, {flatShading:false, roughness:0.4, metalness:0.3});
  const glass  = M(0x1d3a4e, {flatShading:false, roughness:0.22, metalness:0.15});
  const rubber = M(0x161718, {flatShading:false, roughness:0.95});
  const hubM   = M(0x8e9398, {flatShading:false, roughness:0.45, metalness:0.2});
  const steel  = M(0x3c3f43, {flatShading:false, roughness:0.6});
  const chrome = M(0xb9bec2, {flatShading:false, roughness:0.28, metalness:0.6});
  const exhM   = M(0x2e2a27, {flatShading:false, roughness:0.8});
  const lamp   = M(0xf4f1e8, {emissive:0x3a3830});
  const navR   = M(0xd8281e, {emissive:0x501008});
  const navG   = M(0x22b246, {emissive:0x0c4018});
  const amber  = M(0xf0a020, {emissive:0x4a2a04});
  const team   = mats.team;

  // ---------------- small vector helpers ----------------
  const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  const addv = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
  const mul = (a,s) => [a[0]*s, a[1]*s, a[2]*s];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const crs = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const nrmz = a => { const l = Math.hypot(a[0],a[1],a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
  const lerp = (a,b,t) => a + (b-a)*t;
  const lerp3 = (a,b,t) => [lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t)];

  // ---------------- geometry builder: oriented grids in one BufferGeometry ----------------
  class GB {
    constructor(){ this.p = []; this.uv = []; this.ix = []; }
    // P(i,j) -> [x,y,z], i=0..nu, j=0..nv (j wraps if closeV). hint(i,j) -> desired outward dir at mid cell
    grid(P, nu, nv, closeV, hint){
      const base = this.p.length/3, cols = closeV ? nv : nv+1;
      for(let i=0;i<=nu;i++) for(let j=0;j<cols;j++){ const q = P(i,j); this.p.push(q[0],q[1],q[2]); this.uv.push(q[0]*0.5+q[2]*0.3, q[1]*0.5+q[2]*0.3); }
      const id = (i,j) => base + i*cols + (closeV ? j%nv : j);
      const t = [];
      for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a=id(i,j), b=id(i+1,j), c=id(i+1,j+1), d=id(i,j+1); t.push(a,b,c, a,c,d); }
      if(hint){
        const mi = Math.floor(nu/2), mj = Math.floor(nv/2), P3 = k => [this.p[k*3], this.p[k*3+1], this.p[k*3+2]];
        const a=P3(id(mi,mj)), b=P3(id(mi+1,mj)), c=P3(id(mi+1,mj+1)), d=P3(id(mi,mj+1));
        const n = crs(sub(c,a), sub(d,b));
        if(dot(n, hint(mi,mj)) < 0) for(let k=0;k<t.length;k+=3){ const s=t[k+1]; t[k+1]=t[k+2]; t[k+2]=s; }
      }
      this.ix.push(...t);
      return this;
    }
    geo(){
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setIndex(this.ix); g.computeVertexNormals();
      return g;
    }
  }

  // monotone cubic interpolation (no overshoot)
  function mono(xs, ys){
    const n = xs.length, d = [], m = new Array(n);
    for(let i=0;i<n-1;i++) d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
    m[0] = d[0]; m[n-1] = d[n-2];
    for(let i=1;i<n-1;i++) m[i] = (d[i-1]*d[i] <= 0) ? 0 : (d[i-1]+d[i])/2;
    for(let i=0;i<n-1;i++){
      if(d[i] === 0){ m[i] = m[i+1] = 0; continue; }
      const a = m[i]/d[i], b = m[i+1]/d[i], s = a*a+b*b;
      if(s > 9){ const t = 3/Math.sqrt(s); m[i] = t*a*d[i]; m[i+1] = t*b*d[i]; }
    }
    return x => {
      if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
      let i = 0; while(x > xs[i+1]) i++;
      const h = xs[i+1]-xs[i], t = (x-xs[i])/h, t2 = t*t, t3 = t2*t;
      return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h*m[i+1];
    };
  }
  // stations [[x,T,B,W,M],...] ascending x -> sec(x)
  function stations(st){
    const xs = st.map(s=>s[0]), f = [1,2,3,4].map(k => mono(xs, st.map(s=>s[k])));
    return { x0:xs[0], x1:xs[xs.length-1], xs, sec: x => ({T:f[0](x), B:f[1](x), W:f[2](x), M:f[3](x)}) };
  }

  // lofted body of superelliptic sections. a: 0 = top, PI/2 = +z side, PI = bottom
  function body(o){
    const nT = o.nT || 2.2, nB = o.nB || 2.8, cz = o.cz || 0, sec = o.sec;
    const raw = (x,a) => {
      const s = sec(x), c = Math.cos(a), sn = Math.sin(a), top = c >= 0, n = top ? nT : nB;
      const yy = Math.sign(c)*Math.pow(Math.abs(c), 2/n), zz = Math.sign(sn)*Math.pow(Math.abs(sn), 2/n);
      return [x, s.M + (top ? s.T-s.M : s.M-s.B)*yy, cz + s.W*zz];
    };
    const nrm = (x,a) => {
      const e = 0.004, px = sub(raw(x+e,a), raw(x-e,a)), pa = sub(raw(x,a+e), raw(x,a-e));
      let n = crs(pa, px);
      if(Math.hypot(...n) < 1e-9) n = [Math.sign(x - (o.x0+o.x1)/2), 0, 0];
      return nrmz(n);
    };
    const pt = (x,a,off=0) => off ? addv(raw(x,a), mul(nrm(x,a), off)) : raw(x,a);
    const xsamp = [];
    const keys = o.xs;
    for(let k=0;k<keys.length-1;k++){
      const n = Math.max(2, Math.ceil((keys[k+1]-keys[k])/(o.ds || 0.5)));
      for(let i=0;i<n;i++) xsamp.push(keys[k] + (keys[k+1]-keys[k])*i/n);
    }
    xsamp.push(keys[keys.length-1]);
    const na = o.na || 48, gb = new GB(), nx = xsamp.length-1;
    gb.grid((i,j) => raw(xsamp[i], j/na*TAU), nx, na, true, (i,j) => nrm(xsamp[i], j/na*TAU));
    [0, nx].forEach(i => {
      const x = xsamp[i], s = sec(x), c = [x, s.M, cz];
      gb.grid((k,j) => k ? c : raw(x, j/na*TAU), 1, na, true, () => [i ? 1 : -1, 0, 0]);
    });
    const mesh = add(gb.geo(), o.mat || grey);
    return { mesh, raw, nrm, pt, sec, cz };
  }

  // lifting surface with NACA 4-digit thickness. u: root->tip, v: 0 TE (upper) -> 0.5 LE -> 1 TE (lower)
  function surf(o){
    const r = o.root, t = o.tip, cd = o.cdir || [-1,0,0], td = o.tdir || [0,1,0], cam = o.cam || 0;
    const frame = (u,v) => {
      const le = lerp3(r.le, t.le, u), c = lerp(r.c, t.c, u), th = lerp(r.t, t.t, u);
      const ang = v*TAU, xc = (1+Math.cos(ang))/2, sg = Math.sign(Math.sin(ang));
      const yt = 5*th*(0.2969*Math.sqrt(xc) - 0.126*xc - 0.3516*xc*xc + 0.2843*xc*xc*xc - 0.1036*xc*xc*xc*xc);
      const yc = cam*4*xc*(1-xc);
      const base = addv(le, mul(cd, c*xc));
      return { le, c, xc, base, h: c*(yc + sg*yt), mid: addv(base, mul(td, c*yc)) };
    };
    const raw = (u,v) => { const f = frame(u,v); return addv(f.base, mul(td, f.h)); };
    const nrm = (u,v) => {
      const e = 0.0015, pu = sub(raw(Math.min(1,u+e),v), raw(Math.max(0,u-e),v)), pv = sub(raw(u,v+e), raw(u,v-e));
      let n = nrmz(crs(pv, pu));
      const f = frame(u,v), out = addv(sub(raw(u,v), f.mid), mul(cd, f.c*(f.xc-0.5)*0.004));
      if(dot(n,out) < 0) n = mul(n,-1);
      return n;
    };
    const pt = (u,v,off=0) => off ? addv(raw(u,v), mul(nrm(u,v), off)) : raw(u,v);
    const nu = o.nu || 24, nv = o.nv || 40, gb = new GB();
    gb.grid((i,j) => raw(i/nu, j/nv), nu, nv, true, (i,j) => nrm(i/nu, j/nv));
    [0, nu].forEach(i => {
      const u = i/nu, f = frame(u, 0.25), cmid = lerp3(f.le, addv(f.le, mul(cd, f.c)), 0.4);
      const span = sub(t.le, r.le);
      gb.grid((k,j) => k ? cmid : raw(u, j/nv), 1, nv, true, () => i ? span : mul(span,-1));
    });
    const mesh = add(gb.geo(), o.mat || grey);
    return { mesh, raw, nrm, pt, frame };
  }

  // raised panel / band that follows a surface F(u,v,off). Solid slab with side walls.
  function shell(F, u0,u1, v0,v1, o0,o1, nu,nv, mat, closeV=false, parent){
    const gb = new GB(), U = i => u0+(u1-u0)*i/nu, Vv = j => v0+(v1-v0)*j/nv;
    const nOut = (u,v) => sub(F(u,v,o1), F(u,v,o0));
    gb.grid((i,j) => F(U(i),Vv(j),o1), nu, nv, closeV, (i,j) => nOut(U(i),Vv(j)));
    gb.grid((i,j) => F(U(i),Vv(j),o0), nu, nv, closeV, (i,j) => mul(nOut(U(i),Vv(j)),-1));
    const du = (u1-u0)*1e-3, dv = (v1-v0)*1e-3;
    [[0,-1],[nu,1]].forEach(([i,sg]) => gb.grid((k,j) => F(U(i),Vv(j),k?o1:o0), 1, nv, closeV,
      (k,j) => sub(F(U(i),Vv(j),o1), F(U(i)-sg*du,Vv(j),o1))));
    if(!closeV) [[0,-1],[nv,1]].forEach(([j,sg]) => gb.grid((i,k) => F(U(i),Vv(j),k?o1:o0), nu, 1, false,
      (i,k) => sub(F(U(i),Vv(j),o1), F(U(i),Vv(j)-sg*dv,o1))));
    return add(gb.geo(), mat, 0,0,0, parent);
  }
  // convenience wrappers
  const bpatch = (B, x0,x1, a0,a1, mat, h=0.02, nu, nv) =>
    shell(B.pt, x0,x1, a0,a1, -0.01, h, nu || Math.max(1, Math.ceil((x1-x0)/0.5)), nv || Math.max(2, Math.ceil(Math.abs(a1-a0)/0.08)), mat);
  const bring = (B, x, w, mat, h=0.016, a0=0, a1=TAU) =>
    shell(B.pt, x-w/2, x+w/2, a0, a1, -0.01, h, 1, a1-a0 > 6 ? 72 : Math.max(2, Math.ceil((a1-a0)/0.08)), mat, a1-a0 > 6);
  const spatch = (W, u0,u1, v0,v1, mat, h=0.015, nu, nv) =>
    shell(W.pt, u0,u1, v0,v1, -0.006, h, nu || 4, nv || Math.max(2, Math.ceil(Math.abs(v1-v0)/0.02)), mat);
  // wing param helpers: xc (0 LE .. 1 TE) -> v on upper / lower surface
  const vUp = xc => Math.acos(2*xc-1)/TAU;            // 0..0.5
  const vLo = xc => 1 - Math.acos(2*xc-1)/TAU;        // 0.5..1

  // place a mesh at p, with its +Y axis along dir
  const up = new THREE.Vector3(0,1,0);
  function orient(m, dir){ m.quaternion.setFromUnitVectors(up, new THREE.Vector3(...nrmz(dir))); return m; }
  function rod(a, b, r, mat, seg=8, parent){
    const d = sub(b,a), L = Math.hypot(...d);
    const m = add(cyl(r, r, L, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    return orient(m, d);
  }

  // ======================================================================
  // FUSELAGE
  // ======================================================================
  const XN = 22.3;                                  // nose tip
  const ell = (x, xt, xe, vt, ve, p=2) => {         // elliptic blend: ve at xe (flat) -> vt at xt (rounded)
    const q = Math.min(1, Math.max(0, (x-xe)/(xt-xe)));
    return ve + (vt-ve)*(1 - Math.pow(1 - Math.pow(q,p), 1/p));
  };
  const tailSt = stations([
    [-21.95, 6.33, 6.20, 0.06, 6.27],
    [-21.6, 6.42, 6.08, 0.34, 6.25],
    [-20.5, 6.55, 5.74, 0.95, 6.15],
    [-18.5, 6.63, 5.00, 1.66, 5.80],
    [-16.0, 6.71, 3.95, 2.26, 5.25],
    [-13.5, 6.77, 2.78, 2.63, 4.60],
    [-11.0, 6.81, 1.74, 2.80, 4.10],
    [-9.0, 6.82, 1.15, 2.84, 3.94],
    [-7.5, 6.82, 1.05, 2.84, 3.93]]);
  const noseT = mono([15.5,17.2,18.3,18.9,19.35,19.75,20.1,20.5,21.2,21.7,22.05,22.22,22.3],
                      [6.82,6.79,6.62,6.42,6.16,5.76,5.36,5.02,4.6,4.22,3.86,3.63,3.48]);
  const fusSec = x => {
    if(x <= -7.5) return tailSt.sec(x);
    return {
      T: noseT(x),
      B: ell(x, XN, 15.6, 3.2, 1.05, 1.8),
      W: ell(x, XN, 17.0, 0.02, 2.84, 1.8),
      M: ell(x, XN, 16.6, 3.38, 3.93, 1.8) };
  };
  const fxs = [-21.95,-21.6,-20.5,-18.5,-16,-13.5,-11,-9,-7.5,0,8,14,16.2,17.4,18.6,19.6,20.4,21.1,21.6,21.95,22.15,22.25,22.3];
  const FUS = body({sec:fusSec, xs:fxs, x0:-21.95, x1:XN, na:64, ds:0.45, nT:2.15, nB:2.7});

  // main-gear sponsons (fuselage-side fairings)
  const spSt = stations([
    [-7.7, 2.45, 1.60, 0.18, 2.00],
    [-6.5, 3.75, 1.00, 1.10, 2.20],
    [-4.9, 4.25, 0.92, 1.45, 2.30],
    [3.4, 4.25, 0.92, 1.45, 2.30],
    [4.9, 3.95, 0.98, 1.24, 2.25],
    [6.7, 2.90, 1.50, 0.22, 2.10]]);
  const SPON = [1,-1].map(sd => body({sec:spSt.sec, xs:spSt.xs, x0:-7.7, x1:6.7, na:44, ds:0.5, nT:2.2, nB:3.6, cz:sd*2.3}));

  // wing-root / wing-box fairing on the crown
  const wfSt = stations([
    [-7.8, 6.86, 6.40, 0.35, 6.60],
    [-6.0, 7.30, 6.30, 1.45, 6.60],
    [-3.4, 7.92, 6.20, 2.15, 6.62],
    [-0.5, 8.10, 6.20, 2.30, 6.62],
    [3.0, 8.06, 6.20, 2.30, 6.62],
    [5.4, 7.72, 6.25, 1.95, 6.62],
    [7.2, 6.90, 6.45, 0.45, 6.62]]);
  const WFAIR = body({sec:wfSt.sec, xs:wfSt.xs, x0:-7.8, x1:7.2, na:40, ds:0.5, nT:2.6, nB:2.0});

  // ======================================================================
  // WINGS
  // ======================================================================
  const WR = {le:[5.2, 7.15, 0], c:8.0, t:0.155}, WT = {c:2.4, t:0.11};
  const WSPAN = 21.05;
  const WING = [1,-1].map(sd => surf({root:WR, tip:{le:[5.2-0.334*WSPAN, 7.0, sd*WSPAN], c:WT.c, t:WT.t}, cam:0.018, nu:30, nv:44}));
  const wingLE = z => 5.2 - 0.334*Math.abs(z), wingC = z => 8.0 - (5.6/WSPAN)*Math.abs(z), wingY = z => 7.15 - 0.15*Math.abs(z)/WSPAN;

  // ======================================================================
  // ENGINES: TP400-D6 nacelles + 8-blade scimitar propellers
  // ======================================================================
  const ENG = [];
  function engine(zc, spin){
    const le = wingLE(zc), c = wingC(zc), yw = wingY(zc), xp = le + 3.6, ya = yw - 0.55;
    const Lend = (le - c) - xp - 0.55;
    const st = stations([
      [Lend,        yw-0.10, ya+0.05, 0.10, ya+0.40],
      [Lend*0.8,    yw+0.02, ya-0.55, 0.50, ya+0.22],
      [Lend*0.55,   yw+0.10, ya-1.00, 0.72, ya],
      [-2.8,        yw+0.12, ya-1.25, 0.80, ya-0.10],
      [-1.4,        ya+0.80, ya-1.30, 0.80, ya-0.10],
      [-0.5,        ya+0.68, ya-1.05, 0.74, ya-0.05],
      [0.0,         ya+0.60, ya-0.62, 0.61, ya]].map(s => [xp+s[0], s[1], s[2], s[3], s[4]]));
    const N = body({sec:st.sec, xs:st.xs, x0:st.x0, x1:st.x1, na:36, ds:0.45, nT:2.2, nB:2.3, cz:zc});
    // spinner
    const sp = [];
    for(let i=0;i<=12;i++){ const y = 1.45*i/12; sp.push(new THREE.Vector2(Math.max(0.001, 0.62*Math.pow(1-Math.pow(y/1.45,1.7),0.5)), y)); }
    const spin_m = add(new THREE.LatheGeometry(sp, 24), greyL, xp, ya, zc);
    spin_m.rotation.z = -PI/2;
    const bp = add(cyl(0.635,0.635,0.1,24), steel, xp-0.02, ya, zc); bp.rotation.z = PI/2;
    // blades
    const R = 2.665, xb = xp + 0.36;
    for(let k=0;k<8;k++){
      const th0 = k*PI/4 + 0.12;
      const rs = [0.28,0.55,0.75,0.95,1.2,1.5,1.8,2.1,2.35,2.55,2.665];
      const chord = r => r < 0.7 ? 0.15 : r < 0.95 ? lerp(0.15,0.36,(r-0.7)/0.25) : r < 1.5 ? lerp(0.36,0.48,(r-0.95)/0.55) : r < 2.3 ? lerp(0.48,0.36,(r-1.5)/0.8) : lerp(0.36,0.08,(r-2.3)/0.365);
      const thick = r => r < 0.7 ? 0.15 : lerp(0.075, 0.02, (r-0.7)/(R-0.7));
      const rings = rs.map(r => {
        const sw = r > 0.6 ? 0.30*Math.pow((r-0.6)/(R-0.6), 2.6) : 0;
        const th = th0 - spin*sw;
        const er = [0, Math.cos(th), Math.sin(th)], et = [0, -Math.sin(th), Math.cos(th)];
        const beta = (r < 0.7 ? 64 : lerp(62, 48, (r-0.7)/(R-0.7))) * PI/180;
        const L = nrmz(addv(mul(et, spin*Math.cos(beta)), [Math.sin(beta),0,0]));
        const nT = nrmz(crs(er, L));
        const ax = [xb, ya + r*er[1], zc + r*er[2]];
        return { ax, L, nT, c: chord(r), t: thick(r), round: r < 0.7 };
      });
      const NV = 12, gb = new GB();
      const P = (i,j) => {
        const g = rings[i], ps = j/NV*TAU;
        const xi = 0.5*Math.cos(ps), eta = g.round ? 0.5*Math.sin(ps) : 0.5*Math.sin(ps)*(1 - 0.6*(xi+0.5)*(xi+0.5)) ;
        return addv(addv(g.ax, mul(g.L, g.c*(xi - (g.round ? 0 : 0.12)))), mul(g.nT, g.t*eta*(g.round ? 1 : 1)));
      };
      const last = rings.length-1;
      gb.grid(P, last-1, NV, true, (i,j) => sub(P(i,j), rings[i].ax));
      const bl = add(gb.geo(), propM);
      const gt = new GB();                                  // erosion-shielded tip as its own part
      gt.grid((i,j) => P(last-1+i, j), 1, NV, true, (i,j) => sub(P(last-1,j), rings[last-1].ax));
      gt.grid((kk,j) => kk ? rings[last].ax : P(last,j), 1, NV, true, () => sub(rings[last].ax, rings[last-1].ax));
      add(gt.geo(), tipM);
      bl.name = 'blade';
      // root cuff
      const g1 = rings[1], cf = rod(addv(g1.ax, mul(sub(rings[2].ax, g1.ax), -0.3)), addv(g1.ax, mul(sub(rings[2].ax, g1.ax), 0.5)), 0.105, steel, 10);
      const br = add(new THREE.TorusGeometry(0.1, 0.025, 6, 12), chrome, ...addv(g1.ax, mul(sub(rings[2].ax, g1.ax), 0.55)));
      br.lookAt(...rings[2].ax);

    }
    ENG.push({N, zc, xp, ya, yw, le, c, Lend});
    return N;
  }
  [1,-1].forEach(sd => { engine(sd*7.0, sd*1); engine(sd*12.6, -sd*1); });

  // ======================================================================
  // TAIL: swept fin, T-tailplane
  // ======================================================================
  const FIN = surf({root:{le:[-10.5, 6.2, 0], c:10.0, t:0.12}, tip:{le:[-16.45, 14.05, 0], c:4.45, t:0.10}, tdir:[0,0,1], nu:20, nv:40});
  const HT = [1,-1].map(sd => surf({root:{le:[-15.9, 14.18, 0], c:4.6, t:0.11}, tip:{le:[-20.75, 14.18, sd*9.8], c:1.9, t:0.09}, cam:-0.01, nu:16, nv:36}));
  const tbSt = stations([
    [-21.75, 14.22, 14.10, 0.04, 14.16],
    [-21.0, 14.42, 13.95, 0.30, 14.18],
    [-18.5, 14.62, 13.85, 0.42, 14.22],
    [-16.0, 14.58, 13.88, 0.40, 14.22],
    [-14.6, 14.35, 14.05, 0.16, 14.20]]);
  const TBUL = body({sec:tbSt.sec, xs:tbSt.xs, x0:-21.75, x1:-14.6, na:28, ds:0.4, nT:2, nB:2});

  // ======================================================================
  // LANDING GEAR
  // ======================================================================
  function tyreGeo(R, w, rin){
    const pts = [];
    const n = 14;
    for(let i=0;i<=n;i++){ const a = -PI/2 + PI*i/n; pts.push(new THREE.Vector2(rin + (R-rin)*(0.55+0.45*Math.cos(a)), (w/2)*Math.sin(a))); }
    const g = new THREE.LatheGeometry(pts, 28); g.rotateX(PI/2); return g;   // axis along Z
  }
  function wheel(x, y, z, R, w, side){
    const t = add(tyreGeo(R, w, R*0.58), rubber, x, y, z); t.name = 'tyre';
    // tread grooves
    [-0.22, 0, 0.22].forEach(f => { const g = add(new THREE.TorusGeometry(R-0.004, 0.011, 4, 36), black, x, y, z + f*w); });
    const hub = add(cyl(R*0.6, R*0.6, w*0.86, 20), hubM, x, y, z); hub.rotation.x = PI/2;
    const cap = add(cyl(R*0.26, R*0.3, w*0.12, 14), chrome, x, y, z + side*(w*0.43+0.04)); cap.rotation.x = PI/2;
    for(let k=0;k<12;k++){ const a = k*TAU/12; const b = add(cyl(0.028,0.028,0.06,6), steel, x + Math.cos(a)*R*0.42, y + Math.sin(a)*R*0.42, z + side*(w*0.43+0.02)); b.rotation.x = PI/2; }
    const rim = add(new THREE.TorusGeometry(R*0.6, 0.02, 5, 24), steel, x, y, z + side*w*0.43);
    add(box(0.03,0.08,0.03,0.005), chrome, x, y + R*0.52, z + side*(w*0.43+0.03));
    const br = add(cyl(R*0.5, R*0.5, 0.08, 16), steel, x, y, z - side*(w*0.43+0.02)); br.rotation.x = PI/2;
    return t;
  }
  // main gear: three twin-wheel legs per side
  const MR = 0.6, MW = 0.4;
  [1,-1].forEach(sd => {
    [-1.85, 0, 1.85].forEach(xw => {
      const zi = sd*2.74, zo = sd*3.3;
      wheel(xw, MR, zi, MR, MW, -sd);
      wheel(xw, MR, zo, MR, MW, sd);
      const ax = add(cyl(0.085,0.085,Math.abs(zo-zi)+MW*0.9,10), steel, xw, MR, (zi+zo)/2); ax.rotation.x = PI/2;
      rod([xw, MR, (zi+zo)/2], [xw, 1.55, (zi+zo)/2], 0.1, chrome, 10);                    // oleo slider
      rod([xw, 1.0, (zi+zo)/2], [xw, 1.9, (zi+zo)/2], 0.135, steel, 10);                   // cylinder
      rod([xw, MR+0.05, (zi+zo)/2], [xw - 0.75, 1.5, (zi+zo)/2], 0.055, steel, 8);         // trailing drag brace
    });
  });
  // nose gear: twin wheels
  const NX = 17.6, NR = 0.47, NWd = 0.3;
  [1,-1].forEach(sd => wheel(NX, NR, sd*0.3, NR, NWd, sd));
  { const ax = add(cyl(0.065,0.065,0.85,10), steel, NX, NR, 0); ax.rotation.x = PI/2; }
  rod([NX, NR, 0], [NX+0.05, 1.25, 0], 0.075, chrome, 10);
  rod([NX+0.05, 1.0, 0], [NX+0.1, 1.9, 0], 0.11, steel, 10);


  // ======================================================================
  // DETAIL HELPERS
  // ======================================================================
  const fastM = M(0x54585d, {roughness:0.6});
  const fGeo = cyl(0.04, 0.045, 0.05, 6);
  function place(Sf, u, v, geo, mat, off=0, parent){
    const p = Sf.pt(u,v,off), n = Sf.nrm(u,v);
    const m = add(geo, mat, p[0],p[1],p[2], parent); orient(m, n); return m;
  }
  const arcLen = (f) => { let L = 0, q = f(0); for(let k=1;k<=6;k++){ const r = f(k/6); L += Math.hypot(...sub(r,q)); q = r; } return L; };
  function pnl(Sf, u0,u1, v0,v1, mat, h=0.018, o0=-0.008){
    const um = (u0+u1)/2, vm = (v0+v1)/2;
    const Lu = arcLen(t => Sf.pt(lerp(u0,u1,t), vm)), Lv = arcLen(t => Sf.pt(um, lerp(v0,v1,t)));
    const nu = Math.min(60, Math.max(1, Math.ceil(Lu/0.45))), nv = Math.min(48, Math.max(2, Math.ceil(Lv/0.22)));
    return shell(Sf.pt, u0,u1, v0,v1, o0, h, nu, nv, mat);
  }
  function fpanel(Sf, u0,u1, v0,v1, mat, nbu, nbv, h=0.018){
    const m = pnl(Sf, u0,u1, v0,v1, mat, h), du = u1-u0, dv = v1-v0, iu = 0.1, iv = 0.12;
    for(let k=0;k<nbu;k++){ const u = u0 + du*(iu + (1-2*iu)*(nbu > 1 ? k/(nbu-1) : 0.5));
      place(Sf, u, v0+dv*iv, fGeo, fastM, h); place(Sf, u, v1-dv*iv, fGeo, fastM, h); }
    for(let k=1;k<nbv-1;k++){ const v = v0 + dv*(iv + (1-2*iv)*k/(nbv-1));
      place(Sf, u0+du*iu, v, fGeo, fastM, h); place(Sf, u1-du*iu, v, fGeo, fastM, h); }
    return m;
  }
  // outline of a door/hatch as four seam strips
  function outline(Sf, u0,u1, v0,v1, wu, wv, mat=greyD, h=0.02){
    pnl(Sf, u0, u1, v0, v0+wv, mat, h); pnl(Sf, u0, u1, v1-wv, v1, mat, h);
    pnl(Sf, u0, u0+wu, v0+wv, v1-wv, mat, h); pnl(Sf, u1-wu, u1, v0+wv, v1-wv, mat, h);
  }
  const SD = [1,-1];
  const aS = (sd, a) => sd > 0 ? a : TAU - a;        // mirror a fuselage angle to the port side
  const blade = (bw, bh, bt) => box(bw, bh, bt, 0.01);

  // ======================================================================
  // FUSELAGE DETAIL
  // ======================================================================
  // circumferential panel seams
  for(let x=-19.4; x<=16.6; x+=1.35) bring(FUS, x, 0.05, greyD);
  bring(FUS, 20.55, 0.06, greyD);                                    // radome joint
  bring(FUS, -20.9, 0.05, greyD);
  // longitudinal seams (upper and lower lap joints)
  SD.forEach(sd => {
    pnl(FUS, -18.5, 16.0, aS(sd,0.6)-0.012, aS(sd,0.6)+0.012, greyD, 0.016);
    pnl(FUS, -8.0, 15.5, aS(sd,2.45)-0.012, aS(sd,2.45)+0.012, greyD, 0.016);
    pnl(FUS, -18.0, 15.8, aS(sd,1.42)-0.01, aS(sd,1.42)+0.01, greyD, 0.016);
  });
  // radome slightly lighter

  // TEAM COLOUR: segmented band along both fuselage sides (follows the upswept tail)
  SD.forEach(sd => {
    for(let x0=-18.2; x0<15.6; x0+=2.55){
      const x1 = Math.min(x0+2.1, 15.8);
      pnl(FUS, x0, x1, sd > 0 ? 1.0 : TAU-1.17, sd > 0 ? 1.17 : TAU-1.0, team, 0.03);
    }
  });

  // cockpit glazing
  const winG = (x0,x1,a0,a1) => pnl(FUS, x0,x1,a0,a1, glass, 0.022);
  winG(19.3, 20.3, -0.5, -0.03); winG(19.3, 20.3, 0.03, 0.5);          // two main windscreens
  SD.forEach(sd => {
    const A = (a0,a1) => sd > 0 ? [a0,a1] : [TAU-a1, TAU-a0];
    winG(19.02, 20.12, ...A(0.56, 0.98));                                    // corner panes
    winG(18.15, 18.98, ...A(1.0, 1.3));                                      // sliding side windows
    winG(17.25, 18.05, ...A(1.02, 1.28));
    pnl(FUS, 19.0, 20.32, ...A(0.51, 0.55), grey, 0.036);                  // window posts
    pnl(FUS, 18.98, 19.08, ...A(0.98, 1.32), grey, 0.036);
    pnl(FUS, 18.06, 18.14, ...A(0.98, 1.32), grey, 0.036);
    pnl(FUS, 17.15, 17.24, ...A(0.98, 1.32), grey, 0.036);
    pnl(FUS, 17.15, 20.1, ...A(1.31, 1.35), greyD, 0.03);                    // sill
    // wipers
    const w = place(FUS, 19.4, sd*0.22, blade(0.04, 0.03, 0.55), black, 0.03); w.rotateY(0.4*sd);
  });
  pnl(FUS, 19.28, 20.32, -0.03, 0.03, grey, 0.036);                           // centre post
  pnl(FUS, 20.3, 20.42, -1.0, 1.0, greyD, 0.03);                              // lower frame
  // crew entry door (forward port) with window, handle and steps
  { const a0 = TAU-2.42, a1 = TAU-1.28;
    outline(FUS, 14.25, 15.35, a0, a1, 0.05, 0.03);
    pnl(FUS, 14.55, 15.05, TAU-1.48, TAU-1.32, glass, 0.024);
    place(FUS, 14.4, TAU-1.9, box(0.06,0.05,0.22,0.01), black, 0.02);
    for(let k=0;k<3;k++) place(FUS, 15.48, TAU-(2.2-k*0.22), box(0.14,0.05,0.08,0.01), black, 0.01);
    fpanel(FUS, 13.4, 14.0, TAU-1.35, TAU-1.15, greyL, 3, 2);
  }
  // paratroop doors aft of the gear sponsons, both sides
  SD.forEach(sd => {
    const A = (a0,a1) => sd > 0 ? [a0,a1] : [TAU-a1, TAU-a0];
    outline(FUS, -9.45, -8.35, ...A(1.25, 2.2), 0.05, 0.03);
    pnl(FUS, -9.1, -8.7, ...A(1.33, 1.47), glass, 0.024);
    place(FUS, -8.5, aS(sd,1.75), box(0.22,0.05,0.06,0.01), black, 0.02);
    [1.4, 2.05].forEach(a => place(FUS, -9.47, aS(sd,a), box(0.12,0.06,0.16,0.01), steel, 0.02));    // hinges
    // emergency exit forward
    outline(FUS, 11.6, 12.4, ...A(1.3, 1.85), 0.04, 0.025);
    place(FUS, 12.0, aS(sd,1.5), box(0.18,0.04,0.05,0.01), black, 0.02);
  });
  // portholes
  SD.forEach(sd => {
    [9.6, 6.2, 2.6, -1.2, -4.8, -10.8, -12.6].forEach(x => {
      const p = FUS.pt(x, aS(sd,1.34), 0.0), n = FUS.nrm(x, aS(sd,1.34));
      const r = add(new THREE.TorusGeometry(0.17, 0.035, 6, 16), greyD, p[0],p[1],p[2]); r.lookAt(p[0]+n[0], p[1]+n[1], p[2]+n[2]);
      const g = add(cyl(0.155,0.155,0.04,16), glass, p[0],p[1],p[2]); orient(g, n);
    });
  });
  // crown escape hatches
  [13.6, 8.6, -8.9].forEach(x => { outline(FUS, x-0.4, x+0.4, -0.3, 0.3, 0.04, 0.03); place(FUS, x, 0, box(0.22,0.05,0.07,0.01), black, 0.02); });
  // access panels with fasteners (lower fuselage, nose bays, tail)
  const fusPanels = [
    [15.0,16.4,1.6,2.05],[15.0,16.4,2.15,2.6],[12.6,13.9,2.6,2.95],[10.0,11.2,1.62,1.95],[7.8,9.0,1.48,1.62],
    [-10.6,-9.8,1.62,2.0],[-13.0,-12.0,1.5,1.85],[-15.4,-14.4,1.45,1.8],[-17.6,-16.8,1.3,1.62],[-19.6,-18.9,1.2,1.55],
    [16.6,17.0,1.5,1.9],[-6.5,-5.5,1.2,1.38],[3.8,4.8,1.2,1.38],[11.0,11.5,1.0,1.18]];
  SD.forEach(sd => fusPanels.forEach(([x0,x1,a0,a1]) => fpanel(FUS, x0,x1, sd>0?a0:TAU-a1, sd>0?a1:TAU-a0, greyL, 5, 4)));
  [[14.0,15.4,-0.28,0.28],[9.4,10.6,-0.26,0.26],[12.2,13.2,PI-0.35,PI+0.35],[15.6,16.6,PI-0.35,PI+0.35]].forEach(([x0,x1,a0,a1]) => fpanel(FUS, x0,x1,a0,a1, greyL, 5, 4));
  // cargo ramp and upper cargo door outlines on the upswept belly
  SD.forEach(sd => {
    pnl(FUS, -15.7, -9.7, aS(sd, PI-1.05)-0.012, aS(sd, PI-1.05)+0.012, greyD, 0.02);
    pnl(FUS, -19.9, -15.7, aS(sd, PI-0.95)-0.012, aS(sd, PI-0.95)+0.012, greyD, 0.02);
  });
  pnl(FUS, -9.75, -9.65, PI-1.05, PI+1.05, greyD, 0.02);
  pnl(FUS, -15.75, -15.65, PI-1.05, PI+1.05, greyD, 0.02);
  pnl(FUS, -19.95, -19.85, PI-0.95, PI+0.95, greyD, 0.02);
  [-0.75,-0.25,0.25,0.75].forEach(a => { const h = place(FUS, -9.7, PI+a, cyl(0.07,0.07,0.32,8), steel, 0.03); h.rotateZ(PI/2); });
  for(let k=0;k<6;k++) place(FUS, -15.7, PI-0.75+k*0.3, box(0.16,0.05,0.1,0.01), steel, 0.02);   // ramp/door latches
  // ramp toes (stowed extension plates) on the ramp's aft edge
  [-0.55,-0.2,0.2,0.55].forEach(a => pnl(FUS, -15.6, -14.9, PI+a-0.12, PI+a+0.12, greyM, 0.04));
  // flare dispensers on the lower aft fuselage
  SD.forEach(sd => [-11.0, -12.6].forEach(xc => {
    pnl(FUS, xc-0.45, xc+0.45, aS(sd,1.82), aS(sd,2.18), greyD, 0.03);
    for(let i=0;i<5;i++) for(let j=0;j<4;j++) place(FUS, xc-0.34+i*0.17, aS(sd, 1.87+j*0.087), box(0.12,0.03,0.1,0.005), black, 0.035);
  }));
  // in-flight refuelling probe above the cockpit
  { const PF = body({sec:stations([[15.6,6.86,6.7,0.05,6.8],[16.4,7.12,6.7,0.24,6.85],[17.6,7.16,6.7,0.24,6.85],[18.4,6.98,6.55,0.12,6.75]]).sec,
                     xs:[15.6,16.4,17.6,18.4], x0:15.6, x1:18.4, na:20, ds:0.3, nT:2, nB:2, mat:grey});
    rod([17.0, 7.0, 0], [21.7, 7.0, 0], 0.075, grey, 12);
    rod([21.55, 7.0, 0], [22.15, 7.0, 0], 0.1, steel, 12);
    rod([22.1, 7.0, 0], [22.28, 7.0, 0], 0.06, chrome, 10);
    add(new THREE.TorusGeometry(0.105, 0.02, 6, 14), chrome, 21.7, 7.0, 0).rotation.y = PI/2;
    place(PF, 18.2, 0, cyl(0.07,0.07,0.05,10), lamp, 0.0);
  }
  // pitot probes, AoA vanes, TAT, ice detectors
  SD.forEach(sd => {
    [[19.2, 1.62],[18.8, 1.78]].forEach(([x,a]) => {
      const p = FUS.pt(x, aS(sd,a)), n = FUS.nrm(x, aS(sd,a));
      rod(sub(p, mul(n,0.05)), addv(p, mul(n,0.16)), 0.025, steel, 6);
      rod(addv(p, mul(n,0.14)), addv(addv(p, mul(n,0.14)), [0.32,0,0]), 0.018, chrome, 6);
      place(FUS, x, aS(sd,a), cyl(0.06,0.06,0.03,10), fastM, 0.0);
    });
    const vn = place(FUS, 18.3, aS(sd,1.52), box(0.18,0.12,0.03,0.005), steel, 0.06); vn.rotateY(PI/2);
    place(FUS, 18.3, aS(sd,1.52), cyl(0.07,0.07,0.03,10), fastM, 0.0);
    place(FUS, 17.6, aS(sd,1.95), box(0.06,0.14,0.06,0.01), steel, 0.05);
  });
  // missile warning sensors (nose, tail) and DIRCM turrets
  SD.forEach(sd => {
    [[20.8, 1.75],[-19.6, 1.55],[16.2, 2.35],[-14.3, 2.25]].forEach(([x,a]) => {
      place(FUS, x, aS(sd,a), cyl(0.15,0.17,0.08,12), greyD, 0.02);
      place(FUS, x, aS(sd,a), new THREE.SphereGeometry(0.13, 12, 8, 0, TAU, 0, PI/2), glass, 0.06);
    });
    const tb = place(FUS, -16.8, aS(sd,1.9), cyl(0.28,0.3,0.3,14), greyD, 0.1);
    const tball = place(FUS, -16.8, aS(sd,1.9), new THREE.SphereGeometry(0.24, 14, 10), greyL, 0.32);
    place(FUS, -16.8, aS(sd,1.9), cyl(0.12,0.12,0.06,12), glass, 0.55);
  });
  // antennas: crown and belly blades on small bases
  const antenna = (x, a, h, sweep=0.35) => {
    const b = place(FUS, x, a, box(0.32, 0.04, 0.12, 0.01), fastM, 0.01);
    const n = FUS.nrm(x, a), p = FUS.pt(x, a);
    const geo = new THREE.BufferGeometry();
    const P = [[-0.14,0,0],[0.14,0,0],[-0.14+sweep*h*0.6,h,0],[-0.14+sweep*h*0.6+0.1,h,0]];
    const th = 0.022, pos = [];
    const q = (a,b,c,d,z) => pos.push(...a.slice(0,2),z, ...b.slice(0,2),z, ...c.slice(0,2),z, ...a.slice(0,2),z, ...c.slice(0,2),z, ...d.slice(0,2),z);
    q(P[0],P[1],P[3],P[2], th); q(P[0],P[2],P[3],P[1], -th);
    [[0,1],[1,3],[3,2],[2,0]].forEach(([i,j]) => { pos.push(P[i][0],P[i][1],th, P[j][0],P[j][1],th, P[j][0],P[j][1],-th, P[i][0],P[i][1],th, P[j][0],P[j][1],-th, P[i][0],P[i][1],-th); });
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); geo.computeVertexNormals();
    const m = add(geo, M(0x3e4246, {side:THREE.DoubleSide}), p[0],p[1],p[2]); orient(m, n);
    m.rotateY(-Math.atan2(0,1)); return m;
  };
  [[14.8,0,0.55],[12.0,0.2,0.3],[7.5,-0.2,0.35],[-8.4,0.15,0.4],[-12.5,0,0.45],[-15.0,0,0.3],[16.9,0.35,0.22],[16.9,-0.35,0.22]].forEach(([x,a,h]) => antenna(x, a, h));
  [[14.0,PI,0.4],[11.0,PI+0.2,0.3],[9.0,PI-0.2,0.3],[-8.2,PI,0.45],[16.4,PI+0.25,0.25],[-10.5,PI-0.6,0.3]].forEach(([x,a,h]) => antenna(x, a, h));
  // anti-collision beacons, belly lights, formation lights
  place(WFAIR, 0.5, 0, cyl(0.12,0.16,0.1,12), greyD, 0.0); place(WFAIR, 0.5, 0, new THREE.SphereGeometry(0.11,12,8,0,TAU,0,PI/2), navR, 0.05);
  place(FUS, 3.0, PI, cyl(0.12,0.16,0.1,12), greyD, 0.0); place(FUS, 3.0, PI, new THREE.SphereGeometry(0.11,12,8,0,TAU,0,PI/2), navR, 0.05);
  SD.forEach(sd => {
    [[15.6,1.26],[-17.0,1.26]].forEach(([x,a]) => pnl(FUS, x-0.5, x+0.5, aS(sd,a-0.018), aS(sd,a+0.018), navG, 0.03));
  });
  // SATCOM fairing and air-con / APU details on the wing fairing and sponsons
  { const sc = body({sec:stations([[-5.6,7.6,7.3,0.05,7.4],[-5.0,7.72,7.2,0.42,7.45],[-3.9,7.75,7.2,0.42,7.45],[-3.2,7.55,7.3,0.05,7.4]]).sec,
                     xs:[-5.6,-5.0,-3.9,-3.2], x0:-5.6, x1:-3.2, na:20, ds:0.3, nT:2, nB:2, mat:greyL}); }
  for(let x=-6.6; x<=6.0; x+=1.5) bring(WFAIR, x, 0.045, greyD, 0.016, 0.55, TAU-0.55);
  fpanel(WFAIR, 1.2, 2.4, -0.25, 0.25, greyL, 5, 4);
  fpanel(WFAIR, -2.4, -1.2, -0.25, 0.25, greyL, 5, 4);

  // ======================================================================
  // GEAR SPONSON DETAIL
  // ======================================================================
  SPON.forEach((B, i) => {
    const sd = i ? -1 : 1, A = (a0,a1) => sd > 0 ? [a0,a1] : [TAU-a1, TAU-a0];
    for(let x=-5.6; x<=4.6; x+=1.45) bring(B, x, 0.05, greyD, 0.016, ...A(0.35, 2.75));
    pnl(B, -6.2, 5.4, ...A(1.55, 1.58), greyD, 0.018);
    // wheel-well recess edges (dark) around each leg
    [-1.85, 0, 1.85].forEach(xw => { pnl(B, xw-0.82, xw+0.82, ...A(2.55, 3.05), black, 0.012); });
    // ram air intakes on the sponson nose, landing light, APU exhaust (port)
    pnl(B, 5.0, 5.6, ...A(0.9, 1.35), black, 0.03);
    place(B, 5.9, aS(sd,1.75), cyl(0.15,0.17,0.06,14), lamp, 0.01);
    place(B, 5.9, aS(sd,1.75), new THREE.TorusGeometry(0.18,0.03,6,14), greyD, 0.02).rotateX(PI/2);
    fpanel(B, -4.8, -3.4, ...A(1.0, 1.45), greyL, 5, 4);
    fpanel(B, 1.6, 3.0, ...A(1.0, 1.45), greyL, 5, 4);
    fpanel(B, -1.0, 0.6, ...A(0.9, 1.3), greyL, 6, 4);
    // steps / hand holds
    for(let k=0;k<3;k++) place(B, -6.0 + k*0.02, aS(sd, 1.9+k*0.25), box(0.25,0.05,0.07,0.01), steel, 0.03);
    // tie-down / jacking points
    [-3.2, 2.4].forEach(x => place(B, x, aS(sd, 2.3), cyl(0.09,0.09,0.06,8), steel, 0.02));
    if(sd < 0){ const e = place(B, -6.5, aS(sd,0.95), cyl(0.2,0.22,0.35,12), exhM, 0.05); place(B, -6.5, aS(sd,0.95), cyl(0.15,0.15,0.05,12), black, 0.22); }
  });
  // main gear: torque links, brake lines, bay doors
  SD.forEach(sd => [-1.85, 0, 1.85].forEach(xw => {
    const zc = sd*3.02;
    const l1 = add(box(0.06,0.38,0.08,0.01), steel, xw+0.12, 0.92, zc); l1.rotation.z = -0.5;
    const l2 = add(box(0.06,0.38,0.08,0.01), steel, xw+0.12, 1.2, zc); l2.rotation.z = 0.5;
    rod([xw-0.08, 0.6, zc - sd*0.12], [xw-0.08, 1.4, zc - sd*0.12], 0.016, black, 5);
    rod([xw-0.08, 0.6, zc + sd*0.12], [xw-0.08, 1.4, zc + sd*0.12], 0.016, black, 5);
    [[-0.9, 0.95], [0.9, 0.95]].forEach(([dx]) => {});
  }));
  // nose gear: doors, torque link, steering, taxi lights
  SD.forEach(sd => {
    const d = add(box(2.0, 0.85, 0.04, 0.01), grey, NX, 1.02, sd*0.6);
    rod([NX, 0.62, sd*0.6], [NX, 0.62, sd*0.4], 0.025, steel, 6);
    rod([NX-0.6, 1.1, sd*0.62], [NX-0.6, 1.25, sd*0.62], 0.03, steel, 6);
    rod([NX+0.6, 1.1, sd*0.62], [NX+0.6, 1.25, sd*0.62], 0.03, steel, 6);
    add(cyl(0.07,0.08,0.06,10), lamp, NX+0.17, 1.35, sd*0.1).rotation.z = PI/2;
  });
  { const l1 = add(box(0.3,0.05,0.06,0.01), steel, NX+0.16, 0.85, 0); l1.rotation.z = 0.5;
    const l2 = add(box(0.3,0.05,0.06,0.01), steel, NX+0.16, 1.07, 0); l2.rotation.z = -0.5;
    add(box(0.3,0.16,0.3,0.02), steel, NX+0.1, 1.5, 0);
    rod([NX+0.1, 1.45, 0.15], [NX+0.8, 1.55, 0.15], 0.035, chrome, 6);
    rod([NX-0.0, 0.7, 0], [NX-0.9, 1.55, 0], 0.045, steel, 8); }

  // ======================================================================
  // WING DETAIL
  // ======================================================================
  const wingTE = u => WING[0].pt(u, 0);
  WING.forEach((Wg, wi) => {
    const sd = wi ? -1 : 1;
    // control surfaces: flaps (3 per side, split at nacelles), ailerons, spoilers
    const flaps = [[0.125,0.31],[0.355,0.57],[0.615,0.72]], ails = [[0.735,0.85],[0.856,0.965]];
    flaps.concat(ails).forEach(([u0,u1], k) => {
      const xh = k < 3 ? 0.78 : 0.76;
      pnl(Wg, u0, u1, 0, vUp(xh), greyM, 0.012);
      pnl(Wg, u0, u1, vLo(xh), 1, greyM, 0.012);
      pnl(Wg, u0, u1, vUp(xh+0.008), vUp(xh-0.008), greyD, 0.02);            // hinge gaps
      pnl(Wg, u0, u1, vLo(xh-0.008), vLo(xh+0.008), greyD, 0.02);
      [u0, u1].forEach(u => pnl(Wg, u-0.002, u+0.002, 0, vUp(xh), greyD, 0.02));
      if(k >= 3) for(let j=0;j<2;j++) pnl(Wg, lerp(u0,u1,0.3+j*0.4)-0.008, lerp(u0,u1,0.3+j*0.4)+0.008, 0, vUp(xh+0.1), greyD, 0.024); // trim tab lines
    });
    // spoilers on the upper surface
    [[0.14,0.31],[0.36,0.57],[0.62,0.71]].forEach(([u0,u1]) => {
      const n = Math.max(1, Math.round((u1-u0)/0.055));
      for(let k=0;k<n;k++){ const a = lerp(u0,u1,k/n)+0.003, b = lerp(u0,u1,(k+1)/n)-0.003;
        pnl(Wg, a, b, vUp(0.77), vUp(0.64), greyL, 0.016);
        pnl(Wg, a, b, vUp(0.645), vUp(0.635), greyD, 0.022); }
    });
    // leading edge de-icing / erosion strips, split at the nacelles
    [[0.12,0.3],[0.37,0.56],[0.63,0.97]].forEach(([u0,u1]) => pnl(Wg, u0, u1, vUp(0.055), vLo(0.055), boot, 0.012));
    // panel seams: spars and chordwise ribs, upper and lower
    [0.16, 0.62].forEach(xc => { pnl(Wg, 0.12, 0.97, vUp(xc+0.004), vUp(xc-0.004), greyD, 0.016); pnl(Wg, 0.12, 0.97, vLo(xc-0.004), vLo(xc+0.004), greyD, 0.016); });
    for(let u=0.16; u<0.96; u+=0.06){
      pnl(Wg, u-0.0025, u+0.0025, vUp(0.62), vUp(0.16), greyD, 0.016);
      pnl(Wg, u-0.0025, u+0.0025, vLo(0.16), vLo(0.62), greyD, 0.016);
    }
    // lower-surface access panels (fuel tank / systems) with fasteners
    for(let u=0.15; u<0.93; u+=0.06){
      if(Math.abs(u*WSPAN - 7.0) < 0.9 || Math.abs(u*WSPAN - 12.6) < 0.9) continue;
      fpanel(Wg, u+0.008, u+0.035, vLo(0.24), vLo(0.34), greyL, 3, 3);
      fpanel(Wg, u+0.012, u+0.032, vLo(0.42), vLo(0.5), greyL, 3, 3);
    }
    // walkway on the inboard upper wing
    outline(Wg, 0.12, 0.3, vUp(0.56), vUp(0.2), 0.004, 0.006, boot, 0.016);
    // fuel filler caps and vents
    [0.36, 0.6, 0.86].forEach(u => place(Wg, u, vUp(0.4), cyl(0.09,0.09,0.03,12), fastM, 0.0));
    // flap-track fairings (canoes) under the trailing edge
    [0.235, 0.46, 0.665, 0.79].forEach(u => {
      const pTE = Wg.pt(u,0), p9 = Wg.pt(u, vLo(0.9)), p75 = Wg.pt(u, vLo(0.75)), p55 = Wg.pt(u, vLo(0.55));
      const st = stations([
        [pTE[0]-1.0, pTE[1]-0.02, pTE[1]-0.16, 0.05, pTE[1]-0.09],
        [pTE[0]-0.25, pTE[1]+0.03, pTE[1]-0.45, 0.17, pTE[1]-0.21],
        [p9[0], p9[1]+0.08, p9[1]-0.58, 0.22, p9[1]-0.26],
        [p75[0], p75[1]+0.08, p75[1]-0.5, 0.22, p75[1]-0.21],
        [p55[0], p55[1]+0.06, p55[1]-0.1, 0.06, p55[1]-0.02]]);
      const C = body({sec:st.sec, xs:st.xs, x0:st.x0, x1:st.x1, na:20, ds:0.35, nT:2, nB:2.2, cz:pTE[2]});
      bring(C, (p9[0]+p75[0])/2, 0.04, greyD, 0.012);
      place(C, pTE[0]-0.85, PI, box(0.05,0.12,0.02,0.005), steel, 0.04);
    });
    // static dischargers along the aileron trailing edges and tip
    [0.76, 0.81, 0.87, 0.92, 0.96].forEach(u => { const p = Wg.pt(u, 0); rod(addv(p,[0.04,0,0]), addv(p,[-0.3,0,0]), 0.012, black, 5); place(Wg, u, 0.002, cyl(0.03,0.03,0.04,6), fastM, 0); });
    // wing tip fairing with nav (red port / green starboard) and strobe lights
    const tle = 5.2-0.334*WSPAN, tte = tle - WT.c, yt = 7.0, zt = sd*(WSPAN+0.02);
    const tst = stations([[tte-0.25, yt+0.03, yt-0.03, 0.03, yt],[tte+0.4, yt+0.1, yt-0.08, 0.12, yt],[tle-0.5, yt+0.13, yt-0.1, 0.13, yt],[tle+0.12, yt+0.05, yt-0.05, 0.05, yt]]);
    const TIP = body({sec:tst.sec, xs:tst.xs, x0:tst.x0, x1:tst.x1, na:18, ds:0.3, nT:2, nB:2, cz:zt});
    add(new THREE.SphereGeometry(0.07, 10, 8), sd > 0 ? navG : navR, tle+0.08, yt, zt + sd*0.04);
    add(cyl(0.05,0.05,0.12,8), lamp, tte-0.12, yt+0.02, zt).rotation.z = PI/2;
    rod([tte-0.1, yt, zt], [tte-0.45, yt, zt], 0.012, black, 5);
    // TEAM COLOUR wingtip bands (upper and lower)
    pnl(Wg, 0.885, 0.93, 0, 0.5, team, 0.022);
    pnl(Wg, 0.885, 0.93, 0.5, 1, team, 0.022);
    // vortex generators ahead of the ailerons
    for(let u=0.72; u<0.97; u+=0.012){ const v = place(Wg, u, vUp(0.12), box(0.1,0.07,0.012,0.003), boot, 0.02); v.rotateY(0.3*sd); }
  });
  // wing-to-fuselage fillets and root walkway seams
  SD.forEach(sd => pnl(WING[sd>0?0:1], 0.105, 0.12, vUp(0.95), vLo(0.95), greyD, 0.02));

  // ======================================================================
  // NACELLE / PROPELLER DETAIL
  // ======================================================================
  ENG.forEach(e => {
    const N = e.N, sd = Math.sign(e.zc), xp = e.xp, ya = e.ya, zc = e.zc;
    const A = (a0,a1) => sd > 0 ? [a0,a1] : [TAU-a1, TAU-a0];
    // chin air intake with lip and splitter
    const lip = add(new THREE.TorusGeometry(0.34, 0.06, 8, 20), greyL, xp-0.2, ya-0.8, zc);
    lip.rotation.y = PI/2; lip.scale.set(1, 0.55, 1);
    const mouth = add(cyl(0.33,0.33,0.1,20), black, xp-0.24, ya-0.8, zc); mouth.rotation.z = PI/2; mouth.scale.set(0.55, 1, 1);
    add(box(0.12, 0.3, 0.03, 0.005), greyD, xp-0.28, ya-0.8, zc);
    // cowl seams and lower panel lines
    [-0.35, -1.6, -2.9, e.Lend*0.62, e.Lend*0.8].forEach(dx => bring(N, xp+dx, 0.045, greyD, 0.014, 1.0, TAU-1.0));
    pnl(N, xp+e.Lend*0.75, xp-0.4, PI-0.01, PI+0.01, greyD, 0.014);
    // cowl latches along the bottom and sides
    for(let k=0;k<6;k++){ const x = xp-0.55-k*0.42; [PI, PI-1.2, PI+1.2].forEach(a => place(N, x, a, box(0.16,0.04,0.06,0.01), fastM, 0.015)); }
    // exhaust stub on the outboard side under the wing, with soot plate
    const pe = N.pt(xp-2.3, aS(sd,1.15)), ne = N.nrm(xp-2.3, aS(sd,1.15));
    const dir = nrmz(addv(mul(ne, 1), [-0.9, 0.35, 0]));
    rod(sub(pe, mul(dir,0.25)), addv(pe, mul(dir,0.35)), 0.27, exhM, 16);
    const ex2 = add(cyl(0.2,0.2,0.06,14), black, ...addv(pe, mul(dir,0.34))); orient(ex2, dir);
    add(new THREE.TorusGeometry(0.27, 0.035, 6, 16), steel, ...addv(pe, mul(dir,0.35))).lookAt(...addv(addv(pe, mul(dir,0.35)), dir));
    pnl(N, xp-3.4, xp-2.6, ...A(0.95, 1.35), exhM, 0.016);
    // oil cooler / NACA scoops and louvres
    pnl(N, xp-1.9, xp-1.2, ...A(2.0, 2.3), greyD, 0.02);
    place(N, xp-1.25, aS(sd,2.15), box(0.14,0.08,0.2,0.01), black, 0.03);
    for(let i=0;i<4;i++) for(let j=0;j<2;j++) place(N, xp-3.4-i*0.22, PI + (j ? 0.45 : -0.45), box(0.14,0.03,0.05,0.005), black, 0.015);
    pnl(N, xp-1.2, xp-0.7, ...A(1.7, 1.9), greyD, 0.025);
    // drain mast
    place(N, xp+e.Lend*0.7, PI, box(0.06,0.18,0.14,0.01), steel, 0.08);
    // propeller: spinner seam, tip, de-icing slip ring
    add(new THREE.TorusGeometry(0.6, 0.025, 6, 24), greyD, xp+0.62, ya, zc).rotation.y = PI/2;
    const tip = add(cyl(0.05,0.12,0.18,12), chrome, xp+1.38, ya, zc); tip.rotation.z = -PI/2;
    add(new THREE.TorusGeometry(0.62, 0.03, 6, 24), steel, xp-0.04, ya, zc).rotation.y = PI/2;
  });
  // VG rows on the upper nacelle flanks
  ENG.forEach(e => { for(let k=0;k<4;k++) [1,-1].forEach(s2 => { const v = place(e.N, e.xp-1.0-k*0.3, s2*0.95 + (s2<0?TAU:0), box(0.12,0.08,0.012,0.003), boot, 0.03); }); });

  // ======================================================================
  // TAIL DETAIL
  // ======================================================================
  // dorsal fillet at the fin root
  { const st = stations([[-11.9,7.95,6.6,0.30,7.1],[-11.0,7.45,6.6,0.34,6.95],[-9.6,7.05,6.6,0.26,6.85],[-8.2,6.86,6.6,0.04,6.8]]);
    body({sec:st.sec, xs:st.xs, x0:st.x0, x1:st.x1, na:20, ds:0.3, nT:2, nB:2}); }
  // rudder (two sections), hinge gaps, leading-edge strip
  [[0.06,0.5],[0.52,0.96]].forEach(([u0,u1]) => {
    pnl(FIN, u0, u1, 0, vUp(0.68), greyM, 0.012); pnl(FIN, u0, u1, vLo(0.68), 1, greyM, 0.012);
    pnl(FIN, u0, u1, vUp(0.688), vUp(0.672), greyD, 0.02); pnl(FIN, u0, u1, vLo(0.672), vLo(0.688), greyD, 0.02);
    pnl(FIN, u1-0.004, u1+0.004, 0, vUp(0.68), greyD, 0.02); pnl(FIN, u1-0.004, u1+0.004, vLo(0.68), 1, greyD, 0.02);
  });
  pnl(FIN, 0.06, 0.98, vUp(0.04), vLo(0.04), boot, 0.012);
  for(let u=0.12; u<0.95; u+=0.11){ pnl(FIN, u-0.003, u+0.003, vUp(0.66), vUp(0.06), greyD, 0.016); pnl(FIN, u-0.003, u+0.003, vLo(0.06), vLo(0.66), greyD, 0.016); }
  [0.2, 0.45].forEach(xc => { pnl(FIN, 0.06, 0.97, vUp(xc+0.004), vUp(xc-0.004), greyD, 0.016); pnl(FIN, 0.06, 0.97, vLo(xc-0.004), vLo(xc+0.004), greyD, 0.016); });
  // TEAM COLOUR band on each side of the fin
  pnl(FIN, 0.4, 0.55, 0.004, 0.496, team, 0.03);
  pnl(FIN, 0.4, 0.55, 0.504, 0.996, team, 0.03);
  [0.3, 0.6, 0.9].forEach(u => { const p = FIN.pt(u, 0); rod(addv(p,[0.04,0,0]), addv(p,[-0.3,0,0]), 0.012, black, 5); });
  fpanel(FIN, 0.08, 0.2, vUp(0.5), vUp(0.3), greyL, 4, 4); fpanel(FIN, 0.08, 0.2, vLo(0.3), vLo(0.5), greyL, 4, 4);
  // tailplane: elevators, gaps, LE strips, dischargers, tip lights
  HT.forEach((H, hi) => {
    const sd = hi ? -1 : 1;
    [[0.06,0.5],[0.52,0.95]].forEach(([u0,u1]) => {
      pnl(H, u0, u1, 0, vUp(0.7), greyM, 0.012); pnl(H, u0, u1, vLo(0.7), 1, greyM, 0.012);
      pnl(H, u0, u1, vUp(0.708), vUp(0.692), greyD, 0.02); pnl(H, u0, u1, vLo(0.692), vLo(0.708), greyD, 0.02);
      pnl(H, u1-0.004, u1+0.004, 0, vUp(0.7), greyD, 0.02);
    });
    pnl(H, 0.06, 0.97, vUp(0.05), vLo(0.05), boot, 0.012);
    for(let u=0.15; u<0.95; u+=0.13){ pnl(H, u-0.004, u+0.004, vUp(0.68), vUp(0.07), greyD, 0.016); pnl(H, u-0.004, u+0.004, vLo(0.07), vLo(0.68), greyD, 0.016); }
    [0.55, 0.75, 0.93].forEach(u => { const p = H.pt(u, 0); rod(addv(p,[0.04,0,0]), addv(p,[-0.28,0,0]), 0.011, black, 5); });
    const tp = H.pt(1, 0.25);
    add(cyl(0.05,0.05,0.1,8), lamp, tp[0]-0.2, tp[1]-0.03, tp[2] + sd*0.02).rotation.x = PI/2;
    for(let u=0.2; u<0.9; u+=0.05){ const v = place(H, u, vLo(0.1), box(0.08,0.05,0.01,0.003), boot, 0.015); }
  });
  // tail bullet: lights and seams
  bring(TBUL, -18.0, 0.04, greyD, 0.012); bring(TBUL, -16.4, 0.04, greyD, 0.012);
  add(cyl(0.06,0.06,0.1,8), lamp, -21.72, 14.17, 0).rotation.z = PI/2;
  place(TBUL, -17.0, 0, box(0.4,0.04,0.12,0.01), fastM, 0.0);
  rod([-17.0, 14.6, 0], [-17.0, 14.7, 0], 0.012, steel, 4);
  // tail cone: tail light and static ports
  add(cyl(0.06,0.06,0.08,8), lamp, -21.98, 6.27, 0).rotation.z = PI/2;


  // ======================================================================
  // FASTENER ROWS, HINGES, SMALL FITTINGS
  // ======================================================================
  // rivet rows along the main lap joints
  SD.forEach(sd => {
    for(let x=-18.2; x<15.8; x+=0.6){ place(FUS, x, aS(sd,0.6)+0.035, fGeo, fastM, 0.0); }
    for(let x=-7.7; x<15.3; x+=0.6){ place(FUS, x, aS(sd,2.45)-0.035, fGeo, fastM, 0.0); }
    for(let x=-18.0; x<16.9; x+=0.6){ if(Math.abs(x+8.9) > 0.7 && Math.abs(x-12.0) > 0.5) place(FUS, x, aS(sd,1.42)+0.03, fGeo, fastM, 0.0); }
  });
  // rivet rows along the upper wing spars
  WING.forEach(Wg => [0.16, 0.62].forEach(xc => { for(let u=0.13; u<0.96; u+=0.028) place(Wg, u, vUp(xc+0.02), fGeo, fastM, 0.0); }));
  // control-surface hinge brackets / actuator fairings under the trailing edge
  WING.forEach(Wg => [0.15,0.22,0.29, 0.38,0.47,0.55, 0.64,0.7, 0.76,0.83,0.9,0.95].forEach(u => {
    const b = place(Wg, u, vLo(0.8), box(0.5, 0.16, 0.06, 0.01), greyM, 0.05); }));
  HT.forEach(H => [0.15,0.35,0.6,0.85].forEach(u => place(H, u, vLo(0.72), box(0.35,0.1,0.05,0.01), greyM, 0.03)));
  [0.15,0.35,0.6,0.85].forEach(u => [vUp(0.7), vLo(0.7)].forEach(v => place(FIN, u, v, box(0.3,0.08,0.05,0.01), greyM, 0.02)));
  // nacelle louvre grids on both flanks
  ENG.forEach(e => [1,-1].forEach(s2 => { for(let i=0;i<5;i++) for(let j=0;j<2;j++)
    place(e.N, e.xp-4.0-i*0.2, (s2 > 0 ? 1.7 : TAU-1.7) + j*0.12*s2, box(0.12,0.03,0.05,0.005), black, 0.012); }));
  // static ports, drain masts, grounding points
  SD.forEach(sd => {
    [[16.0,1.5],[16.0,1.62],[-6.8,1.45]].forEach(([x,a]) => { place(FUS, x, aS(sd,a), cyl(0.08,0.08,0.02,12), fastM, 0.005); place(FUS, x, aS(sd,a), cyl(0.03,0.03,0.03,8), black, 0.015); });
  });
  [[13.0,PI+0.15],[6.5,PI-0.2],[-7.4,PI+0.1],[-9.2,PI-0.1]].forEach(([x,a]) => { const d = place(FUS, x, a, box(0.05,0.22,0.16,0.01), steel, 0.1); place(FUS, x, a, box(0.2,0.03,0.1,0.01), fastM, 0.01); });
  // ======================================================================
  // (detail stage follows)
  // ======================================================================
}});
