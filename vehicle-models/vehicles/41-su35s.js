// Sukhoi Su-35S "Flanker-E" — Russian air-superiority fighter. Parked, gear down.
// Real size: length 21.9 m, span 15.3 m (with wingtip ECM pods), height 5.9 m.
// Axes: +X nose, +Y up, +Z starboard. Units metres.
registerVehicle({ id:'su35s', name:'Sukhoi Su-35S "Flanker-E"', nation:'Russia', role:'Air-superiority fighter', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, camo, M, mats} = K;
  const team = mats.team;
  const PI = Math.PI;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const SM = {flatShading:false};
  const LIFT = 0.25;                 // airframe raised on its gear; gy() converts ground heights to airframe-local
  const gy = y => y - LIFT;
  const AF = group(0, LIFT, 0);

  // ---------------- materials ----------------
  const body   = camo(['#8995a0','#5a6a7c','#76838f'], {flatShading:false, scale:1.1, seed:11});
  const bodyF  = camo(['#8995a0','#5a6a7c','#76838f'], {scale:1.1, seed:11});
  const radome = paint(0x7c868d, SM);
  const dielec = paint(0x5f6870, SM);
  const panelM = camo(['#7e8a95','#56667a','#6f7c89'], {flatShading:false, scale:1.1, seed:11});
  const lineM  = M(0x4d565f, {roughness:0.8});
  const seamM  = M(0x5d6670, {roughness:0.85});
  const glass  = M(0x27485e, {roughness:0.22, metalness:0.15, flatShading:false});
  const frameM = paint(0x6f7b86, SM);
  const gearM  = paint(0xc3c7c6, SM);
  const gearF  = paint(0xc3c7c6);
  const chrome = M(0xc9ccd0, {roughness:0.25, metalness:0.7, flatShading:false});
  const hubM   = paint(0x3d6b4b, SM);
  const rubber = M(0x1c1c1c, {roughness:0.95, flatShading:false});
  const noz    = M(0x5e5953, {roughness:0.45, metalness:0.5, flatShading:false});
  const nozF   = M(0x5e5953, {roughness:0.45, metalness:0.5});
  const burnt  = M(0x6e5a46, {roughness:0.5, metalness:0.45, flatShading:false});
  const sootM  = M(0x2a2826, {flatShading:false});
  const msl    = paint(0xd9dbd6, SM);
  const mslF   = paint(0xd9dbd6);
  const mslG   = paint(0xa9aeb0, SM);
  const mslGF  = paint(0xa9aeb0);
  const pylonM = paint(0x8e99a3);
  const podM   = paint(0x8a959f, SM);
  const lampG  = M(0x3fbf5a, {roughness:0.3}), lampR = M(0xd03a2c, {roughness:0.3}), lampW = mats.lamp;
  const dark = mats.dark, steel = mats.steel;

  // ---------------- math helpers ----------------
  function pchip(xs, ys){
    const n = xs.length; if(n === 1) return () => ys[0];
    const h = [], d = [];
    for(let i=0;i<n-1;i++){ h[i] = xs[i+1]-xs[i]; d[i] = (ys[i+1]-ys[i])/h[i]; }
    const m = new Array(n); m[0] = d[0]; m[n-1] = d[n-2];
    for(let i=1;i<n-1;i++){
      if(d[i-1]*d[i] <= 0) m[i] = 0;
      else { const w1 = 2*h[i]+h[i-1], w2 = h[i]+2*h[i-1]; m[i] = (w1+w2)/(w1/d[i-1]+w2/d[i]); }
    }
    return x => {
      if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
      let i = 0; while(i < n-2 && x > xs[i+1]) i++;
      const t = (x-xs[i])/h[i], t2 = t*t, t3 = t2*t;
      return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h[i]*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h[i]*m[i+1];
    };
  }
  const range = (a, b, n) => { const r = []; for(let i=0;i<=n;i++) r.push(a + (b-a)*i/n); return r; };
  function geoFrom(pos, idx, uvs){
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if(uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if(idx) g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // orient a mesh so its local +Y is n and local +X follows t
  function orient(m, n, t){
    const y = n.clone().normalize();
    const x = t.clone().sub(y.clone().multiplyScalar(t.dot(y))).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    return m;
  }
  function stick(geo, mat, p, n, t, parent, lift=0){
    const m = add(geo, mat, p.x + n.x*lift, p.y + n.y*lift, p.z + n.z*lift, parent);
    return orient(m, n, t);
  }
  function rod(p1, p2, r, mat, parent, seg=10, r2){
    const d = p2.clone().sub(p1), L = d.length();
    const m = add(cyl(r2===undefined?r:r2, r, L, seg), mat, (p1.x+p2.x)/2, (p1.y+p2.y)/2, (p1.z+p2.z)/2, parent);
    m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
    return m;
  }

  // ---------------- loft: superellipse sections along X ----------------
  function makeLoft(keys, xs, nTh, mat, parent, caps=[true,true]){
    const ks = keys.map(k => Object.assign({cz:0, e:2}, k)).sort((a,b) => a.x-b.x);
    const X = ks.map(k => k.x), F = {};
    ['cy','cz','hw','ht','hb','e'].forEach(p => F[p] = pchip(X, ks.map(k => k[p])));
    const sec = x => ({cy:F.cy(x), cz:F.cz(x), hw:Math.max(1e-3,F.hw(x)), ht:Math.max(1e-3,F.ht(x)), hb:Math.max(1e-3,F.hb(x)), e:F.e(x)});
    const P = (x, th) => {
      const s = sec(x), c = Math.cos(th), sn = Math.sin(th), ex = 2/s.e;
      return V(x, s.cy + (sn>=0?s.ht:s.hb)*Math.sign(sn)*Math.pow(Math.abs(sn),ex), s.cz + s.hw*Math.sign(c)*Math.pow(Math.abs(c),ex));
    };
    const N = (x, th) => { const e = 2e-3; const a = P(x+e,th).sub(P(x-e,th)), b = P(x,th+e).sub(P(x,th-e)); return a.cross(b).normalize(); };
    const xsS = xs.slice().sort((a,b) => a-b), pos = [], uv = [], idx = [];
    xsS.forEach(x => { for(let j=0;j<nTh;j++){ const p = P(x, j/nTh*2*PI); pos.push(p.x,p.y,p.z); uv.push(p.x, p.y+p.z); } });
    const nx = xsS.length;
    for(let i=0;i<nx-1;i++) for(let j=0;j<nTh;j++){
      const a = i*nTh+j, b = (i+1)*nTh+j, c = (i+1)*nTh+(j+1)%nTh, d = i*nTh+(j+1)%nTh;
      idx.push(a,b,c, a,c,d);
    }
    [[0,0],[nx-1,1]].forEach(([i,end]) => {
      if(!caps[end]) return;
      const s = sec(xsS[i]), base = pos.length/3;
      pos.push(xsS[i], s.cy, s.cz); uv.push(xsS[i], s.cy+s.cz);
      for(let j=0;j<nTh;j++){ pos.push(pos[(i*nTh+j)*3], pos[(i*nTh+j)*3+1], pos[(i*nTh+j)*3+2]); uv.push(0,0); }
      for(let j=0;j<nTh;j++){ const p = base+1+j, q = base+1+(j+1)%nTh; if(end===0) idx.push(base,p,q); else idx.push(base,q,p); }
    });
    const mesh = add(geoFrom(pos, idx, uv), mat, 0, 0, 0, parent);
    return {mesh, P, N, sec};
  }

  // ---------------- wing: NACA-like section lofted along Z ----------------
  function makeWing(secs, nc, ns, mat, parent, caps=[true,true]){
    const S0 = secs.slice().sort((a,b) => a.z-b.z);
    const yt = u => 5*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
    const S = z => {
      let i = 0; while(i < S0.length-2 && z > S0[i+1].z) i++;
      const a = S0[i], b = S0[i+1], t = Math.max(0, Math.min(1, (z-a.z)/(b.z-a.z)));
      const L = k => a[k] + (b[k]-a[k])*t;
      return {xle:L('xle'), xte:L('xte'), y:L('y'), t:L('t')};
    };
    const P = (z, u, side) => { const s = S(z); return V(s.xle + u*(s.xte-s.xle), s.y + side*s.t*yt(Math.max(0,Math.min(1,u))), z); };
    const N = (z, u, side) => {
      const e = 2e-3, uu = Math.max(e, Math.min(1-e, u));
      const pu = P(z,uu+e,side).sub(P(z,uu-e,side)), pz = P(z+e,uu,side).sub(P(z-e,uu,side));
      return pu.cross(pz).multiplyScalar(side).normalize();
    };
    const us = []; for(let k=0;k<=nc;k++) us.push((1-Math.cos(PI*k/nc))/2);
    const ring = []; for(let k=nc;k>=0;k--) ring.push([us[k], 1]); for(let k=1;k<nc;k++) ring.push([us[k], -1]);
    const R = ring.length, zs = [];
    for(let i=0;i<S0.length-1;i++){ const n = Array.isArray(ns) ? ns[i] : ns; for(let k=(i?1:0);k<=n;k++) zs.push(S0[i].z + (S0[i+1].z-S0[i].z)*k/n); }
    const pos = [], uv = [], idx = [];
    zs.forEach(z => ring.forEach(([u,sd]) => { const p = P(z,u,sd); pos.push(p.x,p.y,p.z); uv.push(p.x, p.z+p.y); }));
    for(let i=0;i<zs.length-1;i++) for(let j=0;j<R;j++){
      const a = i*R+j, b = (i+1)*R+j, c = (i+1)*R+(j+1)%R, d = i*R+(j+1)%R;
      idx.push(a,b,c, a,c,d);
    }
    [[0,0],[zs.length-1,1]].forEach(([i,end]) => {
      if(!caps[end]) return;
      const s = S(zs[i]), base = pos.length/3;
      pos.push(s.xle + 0.45*(s.xte-s.xle), s.y, zs[i]); uv.push(0,0);
      for(let j=0;j<R;j++){ pos.push(pos[(i*R+j)*3], pos[(i*R+j)*3+1], pos[(i*R+j)*3+2]); uv.push(0,0); }
      for(let j=0;j<R;j++){ const p = base+1+j, q = base+1+(j+1)%R; if(end===0) idx.push(base,p,q); else idx.push(base,q,p); }
    });
    const mesh = add(geoFrom(pos, idx, uv), mat, 0, 0, 0, parent);
    return {mesh, P, N, S};
  }

  // ---------------- slab following a parametric surface (markings, panels, frames) ----------------
  // F(u,v) -> point, Nf(u,v) -> outward normal. Slab spans out0 .. out1 along the normal.
  function slab(F, Nf, u0, u1, v0, v1, nu, nv, out0, out1, mat, parent=AF){
    const G = (u,v,o) => { const p = F(u,v), n = Nf(u,v); return [p.x+n.x*o, p.y+n.y*o, p.z+n.z*o]; };
    const pos = [];
    const tri = (a,b,c,ex) => {
      const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
      const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
      if(nx*ex.x+ny*ex.y+nz*ex.z < 0) pos.push(...a,...c,...b); else pos.push(...a,...b,...c);
    };
    const U = i => u0+(u1-u0)*i/nu, W = j => v0+(v1-v0)*j/nv;
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
      const uc = (U(i)+U(i+1))/2, vc = (W(j)+W(j+1))/2, n = Nf(uc, vc);
      const o = [G(U(i),W(j),out1), G(U(i+1),W(j),out1), G(U(i+1),W(j+1),out1), G(U(i),W(j+1),out1)];
      const n2 = n.clone().negate();
      const q = [G(U(i),W(j),out0), G(U(i+1),W(j),out0), G(U(i+1),W(j+1),out0), G(U(i),W(j+1),out0)];
      tri(o[0],o[1],o[2],n); tri(o[0],o[2],o[3],n); tri(q[0],q[1],q[2],n2); tri(q[0],q[2],q[3],n2);
    }
    const du = (u,v) => { const e=1e-3; return F(u+e,v).sub(F(u-e,v)).normalize(); };
    const dv = (u,v) => { const e=1e-3; return F(u,v+e).sub(F(u,v-e)).normalize(); };
    const wall = (pa, pb, ex) => { const a1=G(...pa,out1), b1=G(...pb,out1), a0=G(...pa,out0), b0=G(...pb,out0); tri(a0,b0,b1,ex); tri(a0,b1,a1,ex); };
    for(let i=0;i<nu;i++){ wall([U(i),v0],[U(i+1),v0], dv(U(i),v0).negate()); wall([U(i),v1],[U(i+1),v1], dv(U(i),v1)); }
    for(let j=0;j<nv;j++){ wall([u0,W(j)],[u0,W(j+1)], du(u0,W(j)).negate()); wall([u1,W(j)],[u1,W(j+1)], du(u1,W(j))); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uvs = []; for(let k=0;k<pos.length;k+=3) uvs.push(pos[k], pos[k+1]+pos[k+2]);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return add(g, mat, 0, 0, 0, parent);
  }
  const loftSlab = (L, xa, xb, ta, tb, nu, nv, o0, o1, mat, parent) =>
    slab((u,v) => L.P(u,v), (u,v) => L.N(u,v), xa, xb, ta, tb, nu, nv, o0, o1, mat, parent);
  const wingSlab = (Wg, za, zb, ua, ub, side, nu, nv, o0, o1, mat, parent) =>
    slab((u,v) => Wg.P(u,v,side), (u,v) => Wg.N(u,v,side), za, zb, ua, ub, nu, nv, o0, o1, mat, parent);

  // ---------------- wheels ----------------
  function wheel(parent, x, y, z, r, w, hubR, spokes){
    const g = group(x, y, z, parent);
    const t = add(cyl(r, r, w, 30), rubber, 0, 0, 0, g); t.rotation.x = PI/2;
    [-1,1].forEach(sd => { const sw = add(cyl(r*0.93, r*0.93, 0.02, 30), rubber, 0, 0, sd*(w/2+0.005), g); sw.rotation.x = PI/2; });
    [-0.28, 0, 0.28].forEach(f => { const gr = add(cyl(r+0.002, r+0.002, 0.012, 30), dark, 0, 0, f*w, g); gr.rotation.x = PI/2; });
    [-1,1].forEach(sd => {
      const h = add(cyl(hubR, hubR, 0.05, 20), hubM, 0, 0, sd*(w/2+0.02), g); h.rotation.x = PI/2;
      const c = add(cyl(hubR*0.35, hubR*0.42, 0.05, 12), gearM, 0, 0, sd*(w/2+0.06), g); c.rotation.x = PI/2;
      for(let k=0;k<spokes;k++){
        const a = k/spokes*2*PI;
        add(box(0.03, 0.03, 0.03, 0.006), steel, Math.cos(a)*hubR*0.62, Math.sin(a)*hubR*0.62, sd*(w/2+0.05), g);
        const rib = add(box(hubR*0.5, 0.025, 0.02, 0.005), hubM, Math.cos(a+PI/spokes)*hubR*0.75, Math.sin(a+PI/spokes)*hubR*0.75, sd*(w/2+0.05), g);
        rib.rotation.z = a + PI/spokes;
      }
    });
    return g;
  }

  // =====================================================================
  // FUSELAGE
  // =====================================================================
  const FUSK = [
    {x:11.0,  cy:2.40, hw:0.03, ht:0.03, hb:0.03, e:2},
    {x:10.85, cy:2.41, hw:0.15, ht:0.15, hb:0.15, e:2},
    {x:10.5,  cy:2.43, hw:0.31, ht:0.31, hb:0.31, e:2},
    {x:10.0,  cy:2.46, hw:0.47, ht:0.47, hb:0.48, e:2},
    {x:9.4,   cy:2.50, hw:0.59, ht:0.59, hb:0.61, e:2},
    {x:8.8,   cy:2.53, hw:0.67, ht:0.67, hb:0.70, e:2},
    {x:8.4,   cy:2.55, hw:0.71, ht:0.71, hb:0.75, e:2.1},
    {x:7.6,   cy:2.58, hw:0.76, ht:0.76, hb:0.82, e:2.2},
    {x:6.6,   cy:2.60, hw:0.80, ht:0.78, hb:0.88, e:2.3},
    {x:5.5,   cy:2.60, hw:0.84, ht:0.77, hb:0.92, e:2.4},
    {x:4.4,   cy:2.58, hw:0.90, ht:0.78, hb:0.90, e:2.6},
    {x:3.2,   cy:2.56, hw:0.96, ht:0.80, hb:0.82, e:2.8},
    {x:1.5,   cy:2.54, hw:0.96, ht:0.78, hb:0.70, e:2.8},
    {x:-1.0,  cy:2.50, hw:0.90, ht:0.62, hb:0.55, e:2.6},
    {x:-3.5,  cy:2.45, hw:0.80, ht:0.42, hb:0.45, e:2.4},
    {x:-5.5,  cy:2.40, hw:0.68, ht:0.28, hb:0.40, e:2.2},
    {x:-7.3,  cy:2.32, hw:0.50, ht:0.14, hb:0.30, e:2.2},
  ];
  const xsR = [11.0, 10.98, 10.95, 10.9, ...range(10.85, 8.4, 14)];
  const xsF = [...range(8.4, 3.0, 22), ...range(2.8, -7.3, 26)];
  const RAD = makeLoft(FUSK, xsR, 48, radome, AF, [false, true]);
  const FUS = makeLoft(FUSK, xsF, 48, body, AF, [true, true]);

  // flat lifting centre body (between and above the engine nacelles)
  const CB = makeLoft([
    {x:5.0,  cy:2.40, hw:0.90, ht:0.15, hb:0.20, e:4},
    {x:3.5,  cy:2.38, hw:1.50, ht:0.26, hb:0.42, e:4},
    {x:1.5,  cy:2.36, hw:2.00, ht:0.30, hb:0.48, e:4},
    {x:-1.0, cy:2.35, hw:2.30, ht:0.30, hb:0.48, e:4},
    {x:-4.0, cy:2.33, hw:2.35, ht:0.28, hb:0.42, e:4},
    {x:-6.5, cy:2.30, hw:2.15, ht:0.22, hb:0.36, e:4},
    {x:-8.2, cy:2.25, hw:1.60, ht:0.13, hb:0.28, e:4},
    {x:-8.8, cy:2.22, hw:1.20, ht:0.05, hb:0.18, e:4},
  ], range(5.0, -8.8, 40), 48, body, AF);

  // tail stinger (brake-chute housing)
  const STG = makeLoft([
    {x:-7.0,   cy:2.10, hw:0.45, ht:0.32, hb:0.38},
    {x:-9.0,   cy:2.06, hw:0.40, ht:0.31, hb:0.35},
    {x:-10.35, cy:2.02, hw:0.31, ht:0.27, hb:0.29},
    {x:-10.8,  cy:2.00, hw:0.17, ht:0.16, hb:0.16},
    {x:-10.9,  cy:2.00, hw:0.03, ht:0.03, hb:0.03},
  ], range(-7.0, -10.9, 24), 32, body, AF);

  // canopy bubble
  const CAN = makeLoft([
    {x:7.05, cy:3.31, hw:0.04, ht:0.03, hb:0.08},
    {x:6.75, cy:3.34, hw:0.30, ht:0.21, hb:0.13},
    {x:6.30, cy:3.34, hw:0.42, ht:0.42, hb:0.15},
    {x:5.40, cy:3.33, hw:0.45, ht:0.55, hb:0.15},
    {x:4.50, cy:3.33, hw:0.44, ht:0.50, hb:0.15},
    {x:3.90, cy:3.33, hw:0.38, ht:0.36, hb:0.15},
    {x:3.40, cy:3.32, hw:0.27, ht:0.18, hb:0.15},
  ], range(7.05, 3.4, 30), 40, glass, AF);

  // =====================================================================
  // PER-SIDE STRUCTURE (built for +Z, mirrored for port)
  // =====================================================================
  const SIDE = {};
  function buildSide(s){
    const g = group(0, 0, 0, AF); g.scale.z = s;
    const S = SIDE[s] = {g};

    // ---- engine nacelle ----
    S.NAC = makeLoft([
      {x:2.35,  cy:1.68, cz:1.52, hw:0.48, ht:0.62, hb:0.63, e:6},
      {x:0.5,   cy:1.70, cz:1.52, hw:0.58, ht:0.60, hb:0.64, e:5},
      {x:-2.5,  cy:1.72, cz:1.48, hw:0.66, ht:0.58, hb:0.64, e:4},
      {x:-5.5,  cy:1.76, cz:1.35, hw:0.66, ht:0.55, hb:0.60, e:3},
      {x:-7.6,  cy:1.80, cz:1.20, hw:0.62, ht:0.58, hb:0.60, e:2.3},
      {x:-8.35, cy:1.80, cz:1.16, hw:0.60, ht:0.60, hb:0.60, e:2},
    ], range(2.35, -8.35, 40), 40, body, g);

    // ---- intake (raked, lower lip forward) ----
    const ia = Math.atan2(0.7, 1.25); // rake from vertical
    extrude([[2.2,1.05],[3.45,1.05],[2.75,2.3],[2.2,2.3]], 0.96, bodyF, 1.52, g, 0.03);
    const fn = V(Math.cos(ia), Math.sin(ia), 0), fm = V(3.1, 1.675, 1.52);
    const mouth = add(box(0.05, 1.3, 0.8, 0.01), dark, fm.x + fn.x*0.02, fm.y + fn.y*0.02, 1.52, g); mouth.rotation.z = ia;
    // lip frame
    [[0, 0.68, 0.96, 0.06], [0, -0.68, 0.96, 0.06]].forEach(([_,o,w,hh]) => {
      const lp = add(box(0.07, hh, w, 0.015), bodyF, fm.x + o*(-Math.sin(ia)), fm.y + o*Math.cos(ia), 1.52, g); lp.rotation.z = ia;
    });
    [-1,1].forEach(sd => { const lp = add(box(0.07, 1.42, 0.06, 0.015), bodyF, fm.x, fm.y, 1.52 + sd*0.45, g); lp.rotation.z = ia; });
    // variable ramp seen inside the mouth
    const rp = add(box(0.04, 0.5, 0.78, 0.01), seamM, fm.x + fn.x*0.05 - Math.sin(ia)*0.3, fm.y + fn.y*0.05 + Math.cos(ia)*0.3, 1.52, g); rp.rotation.z = ia;

    // ---- wing with LERX ----
    S.W = makeWing([
      {z:0.95, xle:5.2,   xte:-5.40, y:2.42, t:0.34},
      {z:1.6,  xle:2.7,   xte:-5.45, y:2.41, t:0.32},
      {z:2.45, xle:0.6,   xte:-5.50, y:2.40, t:0.30},
      {z:7.35, xle:-3.95, xte:-5.75, y:2.19, t:0.085},
    ], 22, [4, 6, 22], body, g, [false, true]);

    // ---- tail beam ----
    extrude([[-3.8,2.43],[-3.8,2.3],[-5.4,1.98],[-9.2,1.98],[-9.6,2.12],[-9.6,2.3],[-9.35,2.47],[-4.6,2.47]], 0.46, bodyF, 2.35, g, 0.04);

    // ---- vertical fin ----
    const fg = group(0, 2.45, 2.35, g); fg.rotation.x = -PI/2;
    S.FIN = makeWing([
      {z:-0.06, xle:-5.55, xte:-9.45, y:0, t:0.2},
      {z:2.78,  xle:-7.93, xte:-9.75, y:0, t:0.08},
      {z:3.2,   xle:-8.29, xte:-9.8,  y:0, t:0.065},
    ], 18, [16, 3], body, fg);
    S.fg = fg;

    // ---- ventral fin ----
    extrude([[-6.5,2.0],[-7.2,1.35],[-8.1,1.3],[-8.35,1.4],[-8.3,2.0]], 0.08, bodyF, 2.35, g, 0.02);

    // ---- taileron ----
    S.TAIL = makeWing([
      {z:2.45, xle:-6.9, xte:-10.15, y:2.2, t:0.16},
      {z:4.95, xle:-9.3, xte:-10.32, y:2.2, t:0.05},
    ], 16, 12, body, g, [false, true]);
    const piv = add(cyl(0.09, 0.09, 0.14, 12), steel, -8.4, 2.2, 2.6, g); piv.rotation.x = PI/2;

    return S;
  }
  buildSide(1); buildSide(-1);

  K.__s = {FUS, CB, STG, CAN, RAD, SIDE, stick, rod, slab, loftSlab, wingSlab, wheel, makeLoft, makeWing};
  stage2(); stage3();

  // =====================================================================
  // STAGE 2: nozzles, gear, cockpit, stores
  // =====================================================================
  function stage2(){
    // ---------- thrust-vectoring nozzles ----------
    [1,-1].forEach(s => {
      const g = SIDE[s].g, cz = 1.16, cy = 1.8;
      const ng = group(-8.35, cy, cz, g);
      ng.rotation.y = -0.03; // slight toe-out of the vectoring nozzle
      // swivel ring and actuator ring
      const r1 = add(cyl(0.61, 0.61, 0.16, 32), noz, -0.08, 0, 0, ng); r1.rotation.z = PI/2;
      const r2 = add(cyl(0.6, 0.6, 0.06, 32), burnt, -0.2, 0, 0, ng); r2.rotation.z = PI/2;
      // outer petals
      const NP = 18;
      for(let k=0;k<NP;k++){
        const a = k/NP*2*PI, pg = group(-0.22, 0, 0, ng); pg.rotation.x = a;
        const p = add(box(0.95, 0.04, 0.2, 0.012), nozF, -0.47, 0.56, 0, pg); p.rotation.z = 0.09;
        const sl = add(box(0.9, 0.02, 0.04, 0.005), sootM, -0.47, 0.585, 0.1, pg); sl.rotation.z = 0.09;
      }
      // TVC actuators
      for(let k=0;k<3;k++){
        const a = PI/6 + k*2*PI/3, pg = group(0, 0, 0, ng); pg.rotation.x = a;
        add(box(0.5, 0.07, 0.07, 0.015), steel, -0.25, 0.64, 0, pg);
        add(box(0.12, 0.1, 0.1, 0.02), steel, 0.0, 0.63, 0, pg);
      }
      // inner liner and flame holder
      const inner = add(new THREE.CylinderGeometry(0.46, 0.5, 0.62, 28, 1, true), M(0x2a2826, {flatShading:false, side:THREE.DoubleSide}), -0.78, 0, 0, ng); inner.rotation.z = PI/2;
      const back = add(cyl(0.47, 0.47, 0.04, 28), dark, -0.5, 0, 0, ng); back.rotation.z = PI/2;
      const cone = add(cyl(0.05, 0.2, 0.3, 16), burnt, -0.62, 0, 0, ng); cone.rotation.z = PI/2;
      for(let k=0;k<8;k++){ const a = k/8*2*PI; const fh = add(box(0.03, 0.26, 0.03, 0.005), burnt, -0.56, Math.sin(a)*0.3, Math.cos(a)*0.3, ng); fh.rotation.x = -a; }
      const ring = add(new THREE.TorusGeometry(0.3, 0.02, 6, 24), burnt, -0.56, 0, 0, ng); ring.rotation.y = PI/2;
    });

    // ---------- nose gear (twin wheels, retracts forward) ----------
    {
      const x = 5.55, R = 0.31, ax = gy(R + 0.003), P0 = AF;
      const top = FUS.P(x, -PI/2).y;                   // bay roof (airframe-local)
      rod(V(x+0.05, top+0.1, 0), V(x, gy(0.82), 0), 0.075, gearM, P0, 14);
      rod(V(x, gy(0.84), 0), V(x-0.02, ax+0.06, 0), 0.05, chrome, P0, 12);
      add(box(0.16, 0.12, 0.42, 0.02), gearF, x-0.02, ax+0.02, 0, P0);          // fork / axle housing
      const axl = add(cyl(0.035, 0.035, 0.62, 10), steel, x-0.02, ax, 0, P0); axl.rotation.x = PI/2;
      [-1,1].forEach(sd => wheel(P0, x-0.02, ax, sd*0.2, R, 0.17, 0.17, 6));
      // torque links
      rod(V(x+0.06, gy(1.05), 0), V(x+0.22, gy(0.82), 0), 0.025, gearM, P0, 8);
      rod(V(x+0.22, gy(0.82), 0), V(x+0.04, gy(0.55), 0), 0.025, gearM, P0, 8);
      // drag braces to the bay (forward)
      rod(V(x, gy(1.3), 0), V(x+0.9, top+0.05, 0), 0.04, gearM, P0, 10);
      rod(V(x, gy(1.3), 0.08), V(x+0.75, top+0.04, 0.2), 0.03, gearM, P0, 8);
      rod(V(x, gy(1.3), -0.08), V(x+0.75, top+0.04, -0.2), 0.03, gearM, P0, 8);
      // steering collar and taxi/landing lights
      add(cyl(0.11, 0.11, 0.12, 14), gearM, x+0.03, gy(1.32), 0, P0);
      add(box(0.16, 0.12, 0.34, 0.02), gearF, x+0.12, gy(1.55), 0, P0);
      [-0.11, 0.11].forEach(z => {
        const l = add(cyl(0.065, 0.065, 0.05, 14), lampW, x+0.21, gy(1.55), z, P0); l.rotation.z = PI/2;
        const lr = add(cyl(0.075, 0.075, 0.04, 14), steel, x+0.19, gy(1.55), z, P0); lr.rotation.z = PI/2;
      });
      // spray deflector bracket over the wheels
      add(box(0.06, 0.06, 0.5, 0.01), gearF, x+0.1, ax+0.2, 0, P0);
      // bay doors hanging down on both sides
      const yb = FUS.P(x, -PI/2).y;
      [-1,1].forEach(sd => {
        const zz = sd*0.34;
        add(box(1.9, 0.62, 0.03, 0.01), bodyF, x-0.1, yb - 0.25, zz, P0);
        add(box(0.08, 0.08, 0.06, 0.01), steel, x+0.5, yb - 0.02, zz, P0);
        add(box(0.08, 0.08, 0.06, 0.01), steel, x-0.7, yb - 0.02, zz, P0);
        add(box(1.7, 0.03, 0.035, 0.005), seamM, x-0.1, yb - 0.45, zz + sd*0.015, P0);
      });
    }

    // ---------- main gear ----------
    [1,-1].forEach(s => {
      const g = SIDE[s].g, NAC = SIDE[s].NAC;
      const x = -0.35, R = 0.515, ax = gy(R + 0.003), zl = 2.24;
      const nacOut = NAC.P(x, 0).z;
      rod(V(x, 1.75, nacOut + 0.06), V(x, gy(1.0), zl), 0.1, gearM, g, 16);
      rod(V(x, gy(1.02), zl), V(x, ax+0.05, zl), 0.07, chrome, g, 14);
      add(box(0.24, 0.2, 0.2, 0.03), gearF, x, ax+0.02, zl, g);
      const axl = add(cyl(0.05, 0.05, 0.36, 10), steel, x, ax, zl+0.18, g); axl.rotation.x = PI/2;
      wheel(g, x, ax, 2.52, R, 0.35, 0.29, 8);
      // torque links behind the oleo
      rod(V(x-0.05, gy(1.2), zl), V(x-0.28, gy(0.9), zl), 0.03, gearM, g, 8);
      rod(V(x-0.28, gy(0.9), zl), V(x-0.05, gy(0.62), zl), 0.03, gearM, g, 8);
      // drag strut forward to the nacelle, side brace to the wing root
      rod(V(x, gy(1.35), zl), V(x+1.1, 1.5, nacOut-0.02), 0.05, gearM, g, 10);
      rod(V(x, gy(1.5), zl), V(x-0.2, 2.25, 2.62), 0.045, gearM, g, 10);
      // retraction jack
      rod(V(x+0.05, gy(1.7), zl-0.02), V(x+0.95, 1.95, nacOut-0.04), 0.055, steel, g, 10);
      // brake line
      rod(V(x+0.1, gy(1.7), zl+0.1), V(x+0.06, ax+0.1, zl+0.1), 0.012, dark, g, 5);
      // big outer bay door (hangs from the wing root)
      const wy = SIDE[s].W.P(2.85, 0.6, -1).y, db = gy(1.45);
      add(box(2.0, wy-db, 0.035, 0.01), bodyF, x-0.35, (wy+db)/2 + 0.02, 2.85, g);
      add(box(1.8, 0.03, 0.045, 0.005), seamM, x-0.35, db + 0.08, 2.86, g);
      [x+0.4, x-1.1].forEach(hx => add(box(0.1, 0.1, 0.08, 0.01), steel, hx, wy - 0.02, 2.85, g));
      // small door on the leg
      add(box(0.5, 0.6, 0.03, 0.01), bodyF, x+0.05, gy(1.45), zl+0.12, g);
    });

    // ---------- cockpit: canopy frames, IRST, windscreen arch ----------
    loftSlab(CAN, 6.48, 6.62, 0.12, PI-0.12, 1, 14, -0.005, 0.02, frameM);   // windscreen arch
    loftSlab(CAN, 6.22, 6.3, 0.1, PI-0.1, 1, 14, -0.005, 0.018, frameM);     // canopy front bow
    loftSlab(CAN, 3.42, 3.6, 0.15, PI-0.15, 1, 10, -0.005, 0.02, frameM);    // rear edge
    [1,-1].forEach(sd => {
      const t0 = sd > 0 ? 0.08 : PI-0.2, t1 = sd > 0 ? 0.2 : PI-0.08;
      loftSlab(CAN, 3.42, 7.0, t0, t1, 20, 1, -0.005, 0.022, frameM);         // sill rails
    });
    // IRST ball ahead of the windscreen, offset to starboard
    {
      const x = 7.3, th = PI/2 - 0.28, p = FUS.P(x, th), n = FUS.N(x, th);
      const base = stick(cyl(0.2, 0.24, 0.12, 20), frameM, p, n, V(1,0,0), AF, 0.02);
      const ball = add(new THREE.SphereGeometry(0.16, 20, 14), glass, 0, 0.1, 0, base);
      const hood = add(new THREE.SphereGeometry(0.18, 16, 10, 0, PI*2, 0, PI/2), frameM, -0.05, 0.06, 0, base);
      hood.scale.set(0.9, 0.9, 1.0); hood.rotation.z = 0.9;
      SIDE.irst = base;
    }

    // ---------- stores ----------
    stores();
  }

  // ---------------- missiles ----------------
  function r77(parent, x, y, z){
    const g = group(x, y, z, parent); const L = 3.6, r = 0.1;
    const b = add(cyl(r, r, L-0.45, 18), msl, -0.2, 0, 0, g); b.rotation.z = PI/2;
    const nose = add(new THREE.LatheGeometry([[0.1,0],[0.1,0.12],[0.086,0.28],[0.055,0.4],[0.012,0.45]].map(q=>new THREE.Vector2(q[0],q[1])), 18), msl, 1.375, 0, 0, g);
    nose.rotation.z = -PI/2;
    const tip = add(new THREE.SphereGeometry(0.02, 8, 6), mslG, 1.8, 0, 0, g);
    [0.95, -0.9, -1.6].forEach(bx => { const bd = add(cyl(r+0.004, r+0.004, 0.03, 18), mslG, bx, 0, 0, g); bd.rotation.z = PI/2; });
    const tail = add(cyl(0.085, r, 0.12, 18), mslG, -1.84, 0, 0, g); tail.rotation.z = PI/2;
    const nz = add(cyl(0.06, 0.06, 0.04, 12), dark, -1.92, 0, 0, g); nz.rotation.z = PI/2;
    for(let k=0;k<4;k++){
      const a = PI/4 + k*PI/2;
      const fg = group(0, 0, 0, g); fg.rotation.x = PI/2 - a;
      // narrow mid-body wings
      add(box(0.72, 0.13, 0.012, 0.004), mslF, 0.0, r + 0.06, 0, fg);
      // lattice (grid) fins at the tail
      const gg = group(-1.66, r, 0, fg);
      add(box(0.06, 0.04, 0.05, 0.008), mslGF, 0, 0.02, 0, gg);  // hinge
      const H = 0.24, Wd = 0.2, y0 = 0.04;
      add(box(0.06, 0.012, Wd, 0.003), mslGF, 0, y0, 0, gg);
      add(box(0.06, 0.012, Wd, 0.003), mslGF, 0, y0+H, 0, gg);
      add(box(0.06, H, 0.012, 0.003), mslGF, 0, y0+H/2, -Wd/2, gg);
      add(box(0.06, H, 0.012, 0.003), mslGF, 0, y0+H/2, Wd/2, gg);
      [-1,1].forEach(dd => [ -0.06, 0.06 ].forEach(off => {
        const lt = add(box(0.055, 0.26, 0.007, 0.002), mslGF, 0, y0+H/2+off*0.0, off*dd, gg); lt.rotation.x = dd*0.85;
        lt.scale.y = 0.9;
      }));
    }
    return g;
  }
  function r73(parent, x, y, z){
    const g = group(x, y, z, parent); const L = 2.9, r = 0.085;
    const b = add(cyl(r, r, L-0.3, 16), msl, -0.15, 0, 0, g); b.rotation.z = PI/2;
    const nose = add(new THREE.SphereGeometry(r, 16, 10, 0, PI*2, 0, PI/2), mslG, 1.15, 0, 0, g); nose.rotation.z = -PI/2;
    const dome = add(new THREE.SphereGeometry(0.05, 10, 8), glass, 1.22, 0, 0, g);
    [0.75, -0.3].forEach(bx => { const bd = add(cyl(r+0.004, r+0.004, 0.03, 16), mslG, bx, 0, 0, g); bd.rotation.z = PI/2; });
    const nz = add(cyl(0.06, 0.07, 0.06, 12), dark, -1.43, 0, 0, g); nz.rotation.z = PI/2;
    for(let k=0;k<4;k++){
      const a = PI/4 + k*PI/2, fg = group(0, 0, 0, g); fg.rotation.x = PI/2 - a;
      add(box(0.09, 0.07, 0.01, 0.003), mslF, 1.0, r + 0.03, 0, fg);     // destabilisers
      add(box(0.16, 0.12, 0.012, 0.003), mslF, 0.82, r + 0.06, 0, fg);   // canards
      add(box(0.36, 0.2, 0.014, 0.004), mslF, -1.15, r + 0.1, 0, fg);    // rear wings
      add(box(0.08, 0.05, 0.016, 0.004), mslGF, -1.3, r + 0.17, 0, fg);  // aileron
    }
    return g;
  }
  // launch rail with missile hanging under a point (x,y,z) = rail top
  function railWithMissile(parent, kind, x, y, z, len){
    add(box(len, 0.09, 0.11, 0.02), pylonM, x, y - 0.045, z, parent);
    add(box(len*0.9, 0.03, 0.07, 0.008), steel, x, y - 0.105, z, parent);
    for(let k=0;k<3;k++) add(box(0.06, 0.05, 0.05, 0.01), steel, x - len*0.35 + k*len*0.35, y - 0.135, z, parent);
    add(box(0.12, 0.05, 0.13, 0.01), steel, x + len/2 - 0.08, y - 0.06, z, parent);
    const r = kind === 'r77' ? 0.1 : 0.085;
    return kind === 'r77' ? r77(parent, x - 0.05, y - 0.16 - r, z) : r73(parent, x + 0.1, y - 0.16 - r, z);
  }
  function wingPylon(s, z, xc, len, depth){
    const S = SIDE[s], g = S.g;
    const yw = S.W.P(z, 0.5, -1).y;
    const yb = yw - depth;
    extrude([[xc+len*0.45, yw+0.06],[xc+len*0.5, yb+0.1],[xc+len*0.42, yb],[xc-len*0.45, yb],[xc-len*0.5, yb+0.05],[xc-len*0.42, yw+0.06]], 0.1, pylonM, z, g, 0.02);
    add(box(len*0.8, 0.02, 0.105, 0.005), seamM, xc, yb + 0.06, z, g);
    for(let k=0;k<4;k++) add(box(0.04, 0.04, 0.11, 0.008), steel, xc - len*0.3 + k*len*0.2, yb + 0.15, z, g);
    return yb;
  }
  function stores(){
    [1,-1].forEach(s => {
      const S = SIDE[s], g = S.g;
      // inboard and middle wing stations: R-77, outer: R-73
      let yb = wingPylon(s, 3.35, -2.3, 1.7, 0.42); railWithMissile(g, 'r77', -2.2, yb, 3.35, 2.6);
      yb = wingPylon(s, 4.75, -3.25, 1.4, 0.38); railWithMissile(g, 'r77', -3.0, yb, 4.75, 2.6);
      yb = wingPylon(s, 6.1, -4.3, 1.05, 0.3); railWithMissile(g, 'r73', -4.2, yb, 6.1, 1.8);
      // under-intake station: R-77
      {
        const NAC = S.NAC, xc = -0.4, yn = NAC.P(xc, -PI/2).y;
        const ybb = yn - 0.22;
        extrude([[xc+0.9, yn+0.05],[xc+0.95, ybb+0.08],[xc+0.85, ybb],[xc-0.9, ybb],[xc-0.95, ybb+0.05],[xc-0.85, yn+0.05]], 0.1, pylonM, 1.52, g, 0.02);
        railWithMissile(g, 'r77', xc - 0.1, ybb, 1.52, 2.4);
      }
      // wingtip ECM pod (Khibiny)
      {
        const zt = 7.5, xt = -4.85, yt = S.W.P(7.3, 0.5, 1).y - 0.02;
        const pg = group(xt, yt, zt, g);
        const pb = add(cyl(0.15, 0.15, 2.4, 18), podM, 0, 0, 0, pg); pb.rotation.z = PI/2;
        const fr = add(cyl(0.02, 0.15, 0.6, 18), dielec, 1.5, 0, 0, pg); fr.rotation.z = -PI/2;
        const rr = add(cyl(0.04, 0.15, 0.45, 18), dielec, -1.42, 0, 0, pg); rr.rotation.z = PI/2;
        [0.95, -0.9].forEach(bx => { const bd = add(cyl(0.155, 0.155, 0.03, 18), seamM, bx, 0, 0, pg); bd.rotation.z = PI/2; });
        add(box(1.6, 0.06, 0.2, 0.02), podM, -0.2, 0.0, -0.13, pg);       // attachment to the wingtip
        // small antennas fore and aft
        [[1.05,1],[1.05,-1],[-1.0,1],[-1.0,-1]].forEach(([bx, sd]) => { const a = add(box(0.18, 0.08, 0.02, 0.006), dielec, bx, sd*0.17, 0, pg); });
        S.pod = pg;
      }
    });
    // tunnel stations (tandem pair between the nacelles)
    const cbBot = x => CB.P(x, -PI/2).y;
    [[1.6, 2.2], [-2.6, 2.2]].forEach(([xc, len]) => {
      const yt = cbBot(xc), yb = yt - 0.25;
      extrude([[xc+len*0.45, yt+0.05],[xc+len*0.5, yb+0.08],[xc+len*0.42, yb],[xc-len*0.45, yb],[xc-len*0.5, yb+0.05],[xc-len*0.42, yt+0.05]], 0.1, pylonM, 0, AF, 0.02);
      railWithMissile(AF, 'r77', xc, yb, 0, 2.4);
    });
  }

  // =====================================================================
  // STAGE 3: markings, panel lines, fasteners, antennas, lights, sensors
  // =====================================================================
  function stage3(){
    const fastM = M(0x6a7682, {roughness:0.7});
    const fastGeo = box(0.045, 0.014, 0.045, 0.006);
    const ytf = u => 5*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
    const W1 = SIDE[1].W, T1 = SIDE[1].TAIL, N1 = SIDE[1].NAC, F1 = SIDE[1].FIN;
    // --- is an airframe-local point buried inside another body? (sides tested at |z|)
    function inLoft(L, p, x0, x1){
      if(p.x < x0 || p.x > x1) return false;
      const sc = L.sec(p.x), dy = p.y - sc.cy, dz = (p.z - sc.cz)/sc.hw;
      const yy = dy / (dy > 0 ? sc.ht : sc.hb);
      return Math.pow(Math.abs(dz), sc.e) + Math.pow(Math.abs(yy), sc.e) < 1;
    }
    function inWing(Wg, p, z0, z1){
      if(p.z < z0 || p.z > z1) return false;
      const sc = Wg.S(p.z), u = (sc.xle - p.x)/(sc.xle - sc.xte);
      if(u <= 0 || u >= 1) return false;
      return Math.abs(p.y - sc.y) < sc.t*ytf(u);
    }
    const inBox = (p, x0,x1, y0,y1, z0,z1) => p.x>x0 && p.x<x1 && p.y>y0 && p.y<y1 && p.z>z0 && p.z<z1;
    function buried(p0, self){
      const p = V(p0.x, p0.y, Math.abs(p0.z));
      const T = [
        ['fus', () => inLoft(FUS, p, -7.3, 11)],
        ['cb',  () => inLoft(CB, p, -8.8, 5.0)],
        ['stg', () => inLoft(STG, p, -10.9, -7.0)],
        ['can', () => inLoft(CAN, p, 3.4, 7.05)],
        ['nac', () => inLoft(N1, p, -8.35, 2.35)],
        ['wing',() => inWing(W1, p, 0.95, 7.35)],
        ['tail',() => inWing(T1, p, 2.45, 4.95)],
        ['fin', () => inWing(F1, V(p.x, 2.35 - p.z, p.y - 2.45), -0.06, 3.2)],
        ['beam',() => inBox(p, -9.6, -3.8, 1.98, 2.47, 2.12, 2.58)],
        ['inl', () => inBox(p, 2.2, 3.45, 1.05, 2.3, 1.04, 2.0)],
      ];
      return T.some(([k, f]) => k !== self && f());
    }
    const tang = (F, u, v) => { const e = 1e-3; return F(u+e, v).sub(F(u-e, v)); };
    // place a row of fasteners along a param line, skipping buried ones
    function dots(F, Nf, u0, v0, u1, v1, n, parent, self, mat=fastM, geo=fastGeo){
      let c = 0;
      for(let i=0;i<n;i++){
        const t = n === 1 ? 0.5 : i/(n-1), u = u0 + (u1-u0)*t, v = v0 + (v1-v0)*t;
        const p = F(u, v), nn = Nf(u, v);
        if(buried(p.clone().addScaledVector(nn, 0.012), self)) continue;
        let td = tang(F, u, v); if(td.lengthSq() < 1e-10) td = V(1,0,0);
        stick(geo, mat, p, nn, td, parent, 0.0); c++;
      }
      return c;
    }
    const LF = L => [(u,v) => L.P(u,v), (u,v) => L.N(u,v)];
    const WF = (Wg, sd) => [(u,v) => Wg.P(u,v,sd), (u,v) => Wg.N(u,v,sd)];

    // ================= FUSELAGE =================
    // radome seam and panel rings with fasteners
    loftSlab(FUS, 8.4, 8.44, 0, 2*PI, 1, 48, -0.004, 0.006, lineM);
    [7.75, 6.85].forEach(x => {
      loftSlab(FUS, x, x+0.025, -PI/2+0.25, PI/2-0.62, 1, 12, -0.004, 0.005, lineM);
      loftSlab(FUS, x, x+0.025, PI/2+0.62, 3*PI/2-0.25, 1, 12, -0.004, 0.005, lineM);
    });
    [8.33, 7.68, 6.78].forEach(x => dots(...LF(FUS), x, 0, x, 2*PI*(35/36), 36, AF, 'fus'));
    [5.2, 4.0, 2.4, 0.6, -1.4, -3.4, -5.3].forEach(x => {
      dots(...LF(FUS), x, -PI/2, x, 3*PI/2*(0.999), 40, AF, 'fus');
    });
    // longitudinal seams along the nose and spine
    [0.42, PI-0.42].forEach(th => {
      loftSlab(FUS, 4.2, 8.4, th, th+0.03, 16, 1, -0.004, 0.005, lineM);
      dots(...LF(FUS), 8.3, th+0.09, 4.3, th+0.09, 24, AF, 'fus');
    });
    [-0.55, PI+0.55].forEach(th => dots(...LF(FUS), 8.3, th, 3.0, th, 26, AF, 'fus'));
    // spine panels behind the canopy
    for(let i=0;i<6;i++){
      const x0 = 2.9 - i*1.55;
      loftSlab(FUS, x0-1.25, x0, PI/2-0.32, PI/2+0.32, 4, 6, -0.003, 0.009, panelM);
      dots(...LF(FUS), x0+0.02, PI/2-0.36, x0+0.02, PI/2+0.36, 6, AF, 'fus');
    }
    dots(...LF(FUS), 3.0, PI/2+0.4, -6.8, PI/2+0.4, 52, AF, 'fus');
    dots(...LF(FUS), 3.0, PI/2-0.4, -6.8, PI/2-0.4, 52, AF, 'fus');
    // nose side access panels
    [1,-1].forEach(sd => {
      const th = sd > 0 ? -0.05 : PI+0.05, dt = sd > 0 ? 0.36 : -0.36;
      loftSlab(FUS, 6.0, 7.5, Math.min(th, th+dt), Math.max(th, th+dt), 6, 4, -0.003, 0.008, panelM);
      loftSlab(FUS, 5.25, 5.9, Math.min(th, th+dt), Math.max(th, th+dt), 3, 4, -0.003, 0.008, panelM);
    });

    // ---- team markings: segmented band along each fuselage side ----
    [1,-1].forEach(sd => {
      const t0 = sd > 0 ? 0.26 : PI-0.5, t1 = sd > 0 ? 0.5 : PI-0.26;
      [[7.85, 7.2], [7.05, 6.4], [6.25, 5.6], [5.45, 4.8], [4.65, 4.0]].forEach(([a, b]) =>
        loftSlab(FUS, b, a, t0, t1, 6, 4, -0.004, 0.012, team));
      // small team-colour number plate under the cockpit
      const tp0 = sd > 0 ? -0.45 : PI+0.2, tp1 = sd > 0 ? -0.2 : PI+0.45;
      loftSlab(FUS, 7.3, 7.95, tp0, tp1, 4, 3, -0.004, 0.012, team);
      for(let k=0;k<3;k++){
        const tpm = (tp0+tp1)/2;
        loftSlab(FUS, 7.42 + k*0.17, 7.52 + k*0.17, tpm-0.07, tpm+0.07, 1, 2, 0.008, 0.016, M(0xf2f2ee));
      }
    });

    // ---- canopy details: mirrors, frame bolts, hinge fairing ----
    [-0.22, 0, 0.22].forEach(z => {
      const p = CAN.P(6.3, PI/2 - z*2.3), n = CAN.N(6.3, PI/2 - z*2.3);
      const st = stick(box(0.03, 0.06, 0.03, 0.006), frameM, p, n, V(1,0,0), AF, 0.02);
      add(box(0.06, 0.04, 0.09, 0.008), dark, -0.03, 0.04, 0, st);
    });
    dots(...LF(CAN), 6.55, 0.2, 6.55, PI-0.2, 12, AF, 'can', frameM, box(0.03, 0.03, 0.03, 0.006));
    [0.14, PI-0.14].forEach(th => dots(...LF(CAN), 6.9, th, 3.6, th, 18, AF, 'can', frameM, box(0.035, 0.03, 0.035, 0.006)));
    stick(box(0.5, 0.1, 0.22, 0.03), frameM, FUS.P(3.25, PI/2), FUS.N(3.25, PI/2), V(1,0,0), AF, 0.0);

    // ---- probes, vanes, sensors on the nose ----
    [1,-1].forEach(sd => {
      const th = sd > 0 ? 0.1 : PI-0.1, x = 8.15;
      const p = FUS.P(x, th), n = FUS.N(x, th);
      const base = stick(box(0.16, 0.05, 0.08, 0.01), frameM, p, n, V(1,0,0), AF, 0.0);
      add(cyl(0.012, 0.016, 0.18, 6), steel, 0.02, 0.1, 0, base);
      const pr = add(cyl(0.014, 0.014, 0.5, 8), steel, 0.27, 0.19, 0, base); pr.rotation.z = PI/2;
      const pt = add(cyl(0.004, 0.014, 0.06, 8), steel, 0.55, 0.19, 0, base); pt.rotation.z = -PI/2;
      // angle-of-attack vane
      const th2 = sd > 0 ? -0.3 : PI+0.3, p2 = FUS.P(7.6, th2), n2 = FUS.N(7.6, th2);
      const vb = stick(cyl(0.035, 0.035, 0.02, 10), steel, p2, n2, V(1,0,0), AF, 0.0);
      add(box(0.12, 0.08, 0.01, 0.003), steel, -0.04, 0.05, 0, vb);
      // static ports
      const th3 = sd > 0 ? 0.0 : PI;
      stick(cyl(0.04, 0.04, 0.012, 10), steel, FUS.P(6.95, th3), FUS.N(6.95, th3), V(1,0,0), AF, 0.0);
      stick(cyl(0.04, 0.04, 0.012, 10), steel, FUS.P(6.7, th3), FUS.N(6.7, th3), V(1,0,0), AF, 0.0);
      // missile-approach warning sensor bulges
      const th4 = sd > 0 ? -0.75 : PI+0.75;
      const mw = stick(new THREE.SphereGeometry(0.09, 12, 8, 0, PI*2, 0, PI/2), frameM, FUS.P(5.9, th4), FUS.N(5.9, th4), V(1,0,0), AF, -0.01);
      add(new THREE.SphereGeometry(0.05, 10, 6, 0, PI*2, 0, PI/2), glass, 0.0, 0.04, 0, mw);
    });
    add(box(0.06, 0.04, 0.3, 0.01), frameM, -0.18, 0.08, 0, SIDE.irst);
    // retractable refuelling probe fairing (port, ahead of the windscreen)
    {
      const th0 = PI-0.72, th1 = PI-0.45;
      loftSlab(FUS, 5.6, 7.7, th0, th1, 10, 3, -0.004, 0.05, body);
      loftSlab(FUS, 7.7, 7.86, th0+0.03, th1-0.03, 1, 3, 0.0, 0.055, frameM);
      const hd = stick(cyl(0.035, 0.05, 0.06, 10), steel, FUS.P(7.82, (th0+th1)/2), FUS.N(7.82, (th0+th1)/2), V(1,0,0), AF, 0.05);
      hd.rotateZ(PI/2);
    }
    // GSh-30-1 cannon in the starboard LERX root
    {
      const x = 3.95;
      add(box(0.5, 0.14, 0.18, 0.03), frameM, x, 2.44, 1.0, AF);
      const mz = add(cyl(0.035, 0.035, 0.5, 10), dark, x+0.2, 2.44, 1.05, AF); mz.rotation.z = PI/2;
      const mr = add(cyl(0.05, 0.05, 0.06, 10), steel, x+0.42, 2.44, 1.05, AF); mr.rotation.z = PI/2;
      for(let k=0;k<5;k++){
        const q = W1.P(1.15, 0.07 + k*0.012, 1);
        add(box(0.06, 0.03, 0.16, 0.006), dark, q.x, q.y + 0.005, 1.15, AF);
      }
    }

    // ---- spine / belly antennas, beacons ----
    const blade = (x, th, h, w) => {
      const p = FUS.P(x, th), n = FUS.N(x, th);
      const b = stick(box(w+0.08, 0.03, 0.08, 0.01), seamM, p, n, V(1,0,0), AF, 0.0);
      const a = add(box(w, h, 0.025, 0.008), dielec, -0.03, h/2, 0, b); a.rotation.z = 0.25;
      return b;
    };
    blade(1.2, PI/2, 0.28, 0.2); blade(-1.9, PI/2, 0.22, 0.16); blade(-4.6, PI/2, 0.18, 0.18);
    blade(6.2, -PI/2, 0.2, 0.14); blade(3.4, -PI/2, 0.16, 0.12);
    [[2.1, PI/2], [4.4, -PI/2]].forEach(([x, th]) => {
      const bb = stick(cyl(0.07, 0.08, 0.04, 12), steel, FUS.P(x, th), FUS.N(x, th), V(1,0,0), AF, 0.0);
      add(new THREE.SphereGeometry(0.065, 12, 8, 0, PI*2, 0, PI/2), lampR, 0, 0.02, 0, bb);
    });
    // centre-body panels and fasteners
    for(let i=0;i<5;i++){
      const x0 = 0.4 - i*1.8;
      [1,-1].forEach(sd => {
        const th = sd > 0 ? PI/2-0.55 : PI/2+0.25;
        loftSlab(CB, x0-1.4, x0, th, th+0.3, 4, 3, -0.003, 0.008, panelM);
      });
      dots(...LF(CB), x0+0.05, PI/2-0.75, x0+0.05, PI/2+0.75, 14, AF, 'cb');
    }
    [PI/2-0.9, PI/2+0.9].forEach(th => dots(...LF(CB), 3.2, th, -8.0, th, 48, AF, 'cb'));
    [-PI/2-0.25, -PI/2+0.25].forEach(th => dots(...LF(CB), 2.5, th, -7.0, th, 34, AF, 'cb'));

    // ---- tail stinger: chaff/flare dispensers, cone ----
    loftSlab(STG, -10.5, -10.46, 0, 2*PI, 1, 32, -0.004, 0.006, lineM);
    loftSlab(STG, -10.9, -10.52, 0, 2*PI, 3, 32, -0.002, 0.003, dielec);
    [1,-1].forEach(sd => {
      const th = sd > 0 ? PI/2-0.45 : PI/2+0.45;
      const blk = stick(box(1.0, 0.06, 0.26, 0.015), seamM, STG.P(-8.6, th), STG.N(-8.6, th), V(1,0,0), AF, 0.0);
      for(let i=0;i<8;i++) for(let j=0;j<3;j++) add(cyl(0.028, 0.028, 0.02, 8), dark, -0.42 + i*0.12, 0.03, -0.08 + j*0.08, blk);
    });
    dots(...LF(STG), -7.2, PI/2, -10.3, PI/2, 18, AF, 'stg');
    dots(...LF(STG), -7.2, -PI/2, -10.3, -PI/2, 18, AF, 'stg');
    [0, PI].forEach(th => dots(...LF(STG), -7.3, th, -10.3, th, 16, AF, 'stg'));

    // ================= PER SIDE =================
    [1,-1].forEach(s => {
      const S = SIDE[s], g = S.g, W = S.W, NAC = S.NAC;

      // ---- nacelle: team band (segmented) on the outer side ----
      [[1.7, 0.9], [0.65, -0.15], [-1.0, -1.8], [-2.05, -2.85], [-3.1, -3.9], [-4.15, -4.95], [-5.2, -6.0]].forEach(([a, b]) =>
        loftSlab(NAC, b, a, -0.07, 0.07, 6, 3, -0.004, 0.012, team, g));
      [1.95, 0.85, -1.4, -2.95, -4.45, -6.2, -7.55].forEach(x => {
        loftSlab(NAC, x, x+0.025, -PI+0.2, 0.95, 1, 16, -0.004, 0.005, lineM, g);
        dots(...LF(NAC), x-0.06, -PI+0.2, x-0.06, 0.95, 18, g, 'nac');
      });
      [-0.42, 0.42, -PI/2, -PI/2-0.55].forEach(th => dots(...LF(NAC), 2.1, th, -7.8, th, 44, g, 'nac'));
      [[-1.5, -2.85], [-3.05, -4.35], [-4.55, -6.05]].forEach(([a, b]) => {
        loftSlab(NAC, b, a, -PI/2-0.3, -PI/2+0.35, 6, 4, -0.003, 0.009, panelM, g);
        loftSlab(NAC, b+0.15, a-0.15, 0.25, 0.55, 5, 3, -0.003, 0.009, panelM, g);
      });
      [-2.2, -3.7, -5.2].forEach(x => {
        const sc = stick(box(0.32, 0.07, 0.12, 0.02), seamM, NAC.P(x, -0.55), NAC.N(x, -0.55), V(1,0,0), g, 0.0);
        add(box(0.02, 0.05, 0.09, 0.004), dark, 0.16, 0.0, 0, sc);
      });
      for(let k=0;k<6;k++) stick(box(0.04, 0.025, 0.26, 0.006), dark, NAC.P(-1.55 - k*0.09, 0.62), NAC.N(-1.55 - k*0.09, 0.62), V(1,0,0), g, 0.0);
      for(let k=0;k<7;k++) stick(box(0.05, 0.03, 0.7, 0.008), dark, NAC.P(2.0 - k*0.13, -PI/2), NAC.N(2.0 - k*0.13, -PI/2), V(1,0,0), g, 0.0);
      // intake top plate, lip bolts and side panel
      add(box(1.0, 0.04, 0.9, 0.01), seamM, 2.75, 2.31, 1.52, g);
      for(let k=0;k<7;k++) add(box(0.035, 0.035, 0.035, 0.005), steel, 3.42, 1.06, 1.15 + k*0.12, g);
      for(let k=0;k<6;k++) add(box(0.035, 0.035, 0.035, 0.005), steel, 3.35 - k*0.11, 1.08 + k*0.2, 2.005, g);
      for(let k=0;k<6;k++) add(box(0.035, 0.035, 0.035, 0.005), steel, 2.35, 1.15 + k*0.2, 2.005, g);
      add(box(0.7, 0.9, 0.012, 0.004), panelM, 2.55, 1.6, 2.0, g);
      for(let k=0;k<10;k++){
        const x = -7.55 - k*0.075;
        stick(box(0.035, 0.02, 0.18, 0.005), dark, NAC.P(x, 0.7), NAC.N(x, 0.7), V(1,0,0), g, 0.0);
      }

      // ---- wing ----
      wingSlab(W, 2.6, 7.2, 0.13, 0.145, 1, 26, 1, -0.003, 0.005, lineM, g);
      wingSlab(W, 2.6, 7.2, 0.13, 0.145, -1, 26, 1, -0.003, 0.005, lineM, g);
      wingSlab(W, 4.95, 4.98, 0.0, 0.14, 1, 1, 4, -0.003, 0.005, lineM, g);
      wingSlab(W, 2.75, 6.95, 0.76, 0.775, 1, 24, 1, -0.003, 0.005, lineM, g);
      wingSlab(W, 2.75, 6.95, 0.76, 0.775, -1, 24, 1, -0.003, 0.005, lineM, g);
      [2.75, 6.95, 4.9].forEach(z => wingSlab(W, z, z+0.025, 0.775, 0.99, 1, 1, 4, -0.003, 0.005, lineM, g));
      for(let i=0;i<4;i++){
        const z0 = 2.9 + i*1.05;
        wingSlab(W, z0, z0+0.8, 0.24, 0.42, 1, 4, 3, -0.003, 0.008, panelM, g);
        wingSlab(W, z0+0.1, z0+0.7, 0.5, 0.68, 1, 4, 3, -0.003, 0.008, panelM, g);
        wingSlab(W, z0, z0+0.8, 0.28, 0.5, -1, 4, 3, -0.003, 0.008, panelM, g);
      }
      wingSlab(W, 1.25, 1.9, 0.18, 0.34, 1, 3, 3, -0.003, 0.008, panelM, g);
      [[0.16, 1], [0.74, 1], [0.45, 1], [0.16, -1], [0.74, -1], [0.45, -1]].forEach(([u, sd]) =>
        dots(...WF(W, sd), 2.6, u, 7.15, u, 32, g, 'wing'));
      [[0.22, 1], [0.6, 1]].forEach(([u, sd]) => dots(...WF(W, sd), 1.35, u*0.6, 2.5, u, 10, g, 'wing'));
      dots(...WF(W, 1), 2.65, 0.15, 2.65, 0.95, 16, g, 'wing');
      dots(...WF(W, -1), 2.65, 0.15, 2.65, 0.95, 16, g, 'wing');
      [3.3, 4.6, 5.9].forEach(z => { const p = W.P(z, 0.8, -1); add(box(0.6, 0.08, 0.09, 0.02), seamM, p.x - 0.1, p.y - 0.03, z, g); });
      [6.2, 6.7, 7.15].forEach(z => { const p = W.P(z, 1, 1); const d = add(cyl(0.008, 0.01, 0.22, 5), dark, p.x - 0.09, p.y, z, g); d.rotation.z = PI/2; });
      { const p = W.P(2.1, 0.02, 1); add(new THREE.SphereGeometry(0.05, 10, 6), s > 0 ? lampG : lampR, p.x - 0.02, p.y, 2.1, g); }
      // team bands on the ECM pod
      const pg = S.pod;
      [0.55, 0.35].forEach(bx => { const bd = add(cyl(0.158, 0.158, 0.12, 18), team, bx, 0, 0, pg); bd.rotation.z = PI/2; });
      add(new THREE.SphereGeometry(0.04, 10, 6), s > 0 ? lampG : lampR, 1.25, 0, 0.09, pg);
      for(let k=0;k<6;k++) add(box(0.05, 0.02, 0.05, 0.006), fastM, -0.7 + k*0.25, 0.15, 0, pg);

      // ---- tail beam ----
      for(let k=0;k<14;k++) add(fastGeo, fastM, -5.9 - k*0.25, 2.477, 2.15, g);
      for(let k=0;k<14;k++) add(fastGeo, fastM, -5.9 - k*0.25, 2.477, 2.55, g);
      add(box(0.5, 0.012, 0.3, 0.004), panelM, -8.9, 2.475, 2.35, g);
      add(new THREE.SphereGeometry(0.05, 10, 6), lampW, -9.6, 2.22, 2.35, g);

      // ---- taileron ----
      const TL = S.TAIL;
      [[0.2, 1], [0.55, 1], [0.2, -1], [0.55, -1]].forEach(([u, sd]) => dots(...WF(TL, sd), 2.65, u, 4.8, u, 14, g, 'tail'));
      wingSlab(TL, 4.6, 4.95, 0.0, 1.0, 1, 2, 6, -0.003, 0.006, dielec, g);
      [4.2, 4.65].forEach(z => { const p = TL.P(z, 1, 1); const d = add(cyl(0.008, 0.01, 0.2, 5), dark, p.x - 0.08, p.y, z, g); d.rotation.z = PI/2; });
      add(box(0.7, 0.14, 0.12, 0.04), bodyF, -8.4, 2.2, 2.62, g);

      // ---- vertical fin ----
      const fg = S.fg, FN = S.FIN, fs = z => FN.S(z);
      const sleeve = (za, zb, mat, k) => {
        const a = fs(za), b = fs(zb);
        makeWing([{z:za, xle:a.xle+0.01, xte:a.xte-0.01, y:0, t:a.t*k + 0.012}, {z:zb, xle:b.xle+0.01, xte:b.xte-0.01, y:0, t:b.t*k + 0.012}], 18, 2, mat, fg);
      };
      sleeve(1.55, 1.98, team, 1.08);
      sleeve(2.92, 3.2, dielec, 1.05);
      sleeve(-0.02, 0.1, bodyF, 1.1);
      [1,-1].forEach(sd => {
        wingSlab(FN, 0.3, 2.65, 0.72, 0.735, sd, 12, 1, -0.003, 0.005, lineM, fg);
        [0.3, 2.65].forEach(z => wingSlab(FN, z, z+0.025, 0.735, 0.99, sd, 1, 3, -0.003, 0.005, lineM, fg));
        wingSlab(FN, 0.35, 1.4, 0.25, 0.55, sd, 4, 3, -0.003, 0.008, panelM, fg);
        wingSlab(FN, 2.1, 2.8, 0.2, 0.5, sd, 4, 3, -0.003, 0.008, panelM, fg);
        dots(...WF(FN, sd), 0.18, 0.1, 0.18, 0.95, 16, fg, 'fin');
        dots(...WF(FN, sd), 0.3, 0.2, 2.85, 0.2, 14, fg, 'fin');
        dots(...WF(FN, sd), 0.3, 0.6, 2.85, 0.6, 14, fg, 'fin');
      });
      {
        const a = fs(3.2), x0 = a.xle + 0.3*(a.xte - a.xle);
        const tip = add(cyl(0.05, 0.05, 0.9, 10), dielec, x0 - 0.2, 0, 3.15, fg); tip.rotation.z = PI/2;
        const cn = add(cyl(0.002, 0.05, 0.25, 10), dielec, x0 + 0.37, 0, 3.15, fg); cn.rotation.z = -PI/2;
        add(new THREE.SphereGeometry(0.04, 8, 6), lampW, a.xte + 0.02, 0, 3.15, fg);
        [2.4, 2.8, 3.1].forEach(z => { const q = fs(z); const d = add(cyl(0.008, 0.01, 0.2, 5), dark, q.xte - 0.08, 0, z, fg); d.rotation.z = PI/2; });
      }
      [1,-1].forEach(sd => {
        const b = stick(box(0.3, 0.02, 0.08, 0.006), seamM, FN.P(2.4, 0.35, sd), FN.N(2.4, 0.35, sd), V(1,0,0), fg, 0.0);
        add(box(0.24, 0.06, 0.05, 0.01), dielec, 0, 0.03, 0, b);
      });

      // ---- ventral fin details ----
      for(let k=0;k<5;k++) add(box(0.04, 0.04, 0.1, 0.006), fastM, -6.9 - k*0.28, 1.95, 2.35, g);
      add(box(0.6, 0.05, 0.1, 0.01), dielec, -7.7, 1.33, 2.35, g);
    });
  }
}});
