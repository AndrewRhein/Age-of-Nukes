// Mil Mi-28NM "Havoc" — Russian attack helicopter. Built from scratch for the RTS kit.
// +X nose, +Y up, +Z starboard. Metres.
registerVehicle({ id:'mi28nm', name:'Mil Mi-28NM (Havoc)', nation:'Russia', role:'Attack helicopter', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const SM = {flatShading:false};
  const body  = paint(0x3c4441, SM);      // Russian dark grey-green
  const bodyD = paint(0x323936, SM);      // darker panels
  const bodyL = paint(0x48504b, SM);      // lighter access panels
  const metal = M(0x2c2f2f, {roughness:0.6, metalness:0.3, flatShading:false});
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber;
  const black = M(0x121313, SM);
  const glass = M(0x1d4459, {roughness:0.25, metalness:0.2});
  const lens  = M(0x2a3c48, {roughness:0.15, metalness:0.5, flatShading:false});
  const bladeM = paint(0x272b2a, SM);
  const tipM  = M(0x9aa09c, SM);
  const redL = M(0xc0261c, {emissive:0x400000}), grnL = M(0x22a845, {emissive:0x003300});
  const white = M(0xd8d8d0);
  const rk = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);

  // ---------- generic helpers ----------
  const sg = v => v < 0 ? -1 : 1;
  const Y = V(0,1,0), X1 = V(1,0,0);
  function bar(a, b, r, mat, seg=8, parent){
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(Y, d.normalize());
    return m;
  }
  const cx = (rt, rb, len, seg=16) => { const g = cyl(rt, rb, len, seg); g.rotateZ(-Math.PI/2); return g; }; // along +X (rt at +x)
  const cz = (rt, rb, len, seg=16) => { const g = cyl(rt, rb, len, seg); g.rotateX(Math.PI/2); return g; };  // along Z
  const sph = (r, ws=16, hs=10) => new THREE.SphereGeometry(r, ws, hs);
  function frame(pos, dir, parent){ // group whose local +X points along dir
    const g = group(pos.x, pos.y, pos.z, parent);
    g.quaternion.setFromUnitVectors(X1, dir.clone().normalize());
    return g;
  }

  // ---------- superellipse loft ----------
  function Loft(st, zc=0){ this.st = st.slice().sort((a,b)=>b.x-a.x); this.zc = zc; }
  Loft.prototype.sec = function(x){
    const s = this.st; if(x >= s[0].x) return s[0]; if(x <= s[s.length-1].x) return s[s.length-1];
    for(let i=0;i<s.length-1;i++){ const a=s[i], b=s[i+1]; if(x<=a.x && x>=b.x){ const t=(a.x-x)/(a.x-b.x);
      return {x, w:a.w+(b.w-a.w)*t, yb:a.yb+(b.yb-a.yb)*t, yt:a.yt+(b.yt-a.yt)*t, n:a.n+(b.n-a.n)*t}; } }
  };
  Loft.prototype.raw = function(x, th){
    const s = this.sec(x), c = Math.cos(th), si = Math.sin(th), yc = (s.yb+s.yt)/2, h = (s.yt-s.yb)/2;
    return V(x, yc + h*sg(si)*Math.pow(Math.abs(si), 2/s.n), this.zc + s.w*sg(c)*Math.pow(Math.abs(c), 2/s.n));
  };
  Loft.prototype.nrm = function(x, th){
    const e = 0.004, p = this.raw(x, th);
    const t1 = new THREE.Vector3().subVectors(this.raw(x, th+e), this.raw(x, th-e));
    const t2 = new THREE.Vector3().subVectors(this.raw(x+0.02, th), this.raw(x-0.02, th));
    const n = new THREE.Vector3().crossVectors(t2, t1).normalize();
    const s = this.sec(x), out = V(0, p.y-(s.yb+s.yt)/2, p.z-this.zc);
    if(n.dot(out) < 0) n.negate();
    if(!isFinite(n.x)) return out.normalize();
    return n;
  };
  Loft.prototype.pt = function(x, th, off=0){ const p = this.raw(x, th); if(off) p.addScaledVector(this.nrm(x, th), off); return p; };
  Loft.prototype.inside = function(p, m=0){
    const s = this.st; if(p.x > s[0].x || p.x < s[s.length-1].x) return false;
    const q = this.sec(p.x), yc=(q.yb+q.yt)/2, h=(q.yt-q.yb)/2;
    return Math.pow(Math.abs((p.z-this.zc)/q.w), q.n) + Math.pow(Math.abs((p.y-yc)/h), q.n) < 1 - m;
  };
  function loftGeo(L, x0, x1, nx, th0, th1, nth, off=0, caps=false){
    const pos=[], uv=[], idx=[];
    for(let i=0;i<=nx;i++){ const x = x0+(x1-x0)*i/nx;
      for(let j=0;j<=nth;j++){ const th = th0+(th1-th0)*j/nth; const p = L.pt(x, th, off); pos.push(p.x,p.y,p.z); uv.push(x*0.5, th*0.5); } }
    const R = nth+1;
    for(let i=0;i<nx;i++) for(let j=0;j<nth;j++){ const a=i*R+j, b=a+1, c=a+R, d=c+1; idx.push(a,c,b, b,c,d); }
    // orientation check against outward normal
    const A = V(pos[0],pos[1],pos[2]), C = V(pos[R*3],pos[R*3+1],pos[R*3+2]), B = V(pos[3],pos[4],pos[5]);
    const fn = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(C,A), new THREE.Vector3().subVectors(B,A));
    const flip = fn.dot(L.nrm(x0, th0+(th1-th0)*0.5/nth)) < 0;
    if(caps){
      [[x0,0],[x1,nx]].forEach(([x,ii]) => {
        const s = L.sec(x), ci = pos.length/3; pos.push(x, (s.yb+s.yt)/2, L.zc); uv.push(0,0);
        const front = (x === Math.max(x0,x1));
        for(let j=0;j<nth;j++){ const a = ii*R+j, b = a+1;
          // want normal along +x for front cap, -x for back cap
          const pa=V(pos[a*3],pos[a*3+1],pos[a*3+2]), pb=V(pos[b*3],pos[b*3+1],pos[b*3+2]), pc=V(x,(s.yb+s.yt)/2,L.zc);
          const n = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(pb,pc), new THREE.Vector3().subVectors(pa,pc));
          let good = front ? n.x > 0 : n.x < 0; if(flip) good = !good; // will be flipped globally below
          if(good) idx.push(ci,b,a); else idx.push(ci,a,b);
        }
      });
    }
    if(flip) for(let k=0;k<idx.length;k+=3){ const t=idx[k+1]; idx[k+1]=idx[k+2]; idx[k+2]=t; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function onLoft(L, x, th, geo, mat, off=0, spin=0){
    const p = L.pt(x, th, off), n = L.nrm(x, th);
    const m = add(geo, mat, p.x, p.y, p.z);
    m.quaternion.setFromUnitVectors(Y, n); if(spin) m.rotateY(spin);
    return m;
  }

  // ======================================================================
  // 1. FUSELAGE
  // ======================================================================
  const F = new Loft([
    {x: 7.05, w:0.36, yb:1.12, yt:1.78, n:2.6},
    {x: 6.70, w:0.50, yb:1.00, yt:1.86, n:3.0},
    {x: 6.20, w:0.60, yb:0.92, yt:1.86, n:3.6},
    {x: 5.50, w:0.68, yb:0.85, yt:1.84, n:4.2},
    {x: 4.40, w:0.74, yb:0.78, yt:1.84, n:4.5},
    {x: 4.20, w:0.76, yb:0.77, yt:2.26, n:4.5},
    {x: 2.70, w:0.80, yb:0.72, yt:2.30, n:4.5},
    {x: 2.10, w:0.84, yb:0.70, yt:2.62, n:4.5},
    {x: 0.80, w:0.86, yb:0.70, yt:2.66, n:4.5},
    {x:-1.00, w:0.84, yb:0.76, yt:2.66, n:4.2},
    {x:-2.00, w:0.70, yb:1.05, yt:2.60, n:3.6},
    {x:-2.90, w:0.52, yb:1.50, yt:2.52, n:3.0},
    {x:-4.50, w:0.42, yb:1.68, yt:2.46, n:2.6},
    {x:-7.00, w:0.32, yb:1.82, yt:2.44, n:2.5},
    {x:-8.70, w:0.24, yb:1.95, yt:2.44, n:2.5},
  ]);
  add(loftGeo(F, 7.05, -8.70, 110, -Math.PI/2, Math.PI*1.5, 56, 0, true), body).name = 'fuselage';

  // engine nacelles (each side of the upper fuselage)
  const NAC = [1,-1].map(s => new Loft([
    {x: 2.05, w:0.30, yb:2.15, yt:2.75, n:2.2},
    {x: 1.70, w:0.40, yb:2.03, yt:2.88, n:2.4},
    {x:-1.00, w:0.42, yb:2.02, yt:2.90, n:2.4},
    {x:-1.75, w:0.36, yb:2.10, yt:2.82, n:2.4},
  ], s*0.98));
  NAC.forEach(L => add(loftGeo(L, 2.05, -1.75, 30, -Math.PI/2, Math.PI*1.5, 36, 0, true), body).name = 'nacelle');

  // main gearbox fairing on the spine
  const G = new Loft([
    {x: 1.85, w:0.22, yb:2.45, yt:2.70, n:2.5},
    {x: 1.40, w:0.50, yb:2.42, yt:3.02, n:3.0},
    {x:-0.90, w:0.54, yb:2.42, yt:3.14, n:3.0},
    {x:-1.70, w:0.36, yb:2.45, yt:2.86, n:2.6},
    {x:-2.40, w:0.14, yb:2.45, yt:2.60, n:2.5},
  ]);
  add(loftGeo(G, 1.85, -2.40, 30, -Math.PI/2, Math.PI*1.5, 36, 0, true), body).name = 'gearbox fairing';

  // canopies: stepped tandem cockpits with flat panes
  const gB = [[5.95,-0.48],[5.95,0.48],[4.25,0.62],[4.25,-0.62]], gT = [[5.15,-0.36],[5.15,0.36],[4.30,0.44],[4.30,-0.44]];
  const pB = [[4.30,-0.55],[4.30,0.55],[2.55,0.66],[2.55,-0.66]], pT = [[3.55,-0.40],[3.55,0.40],[2.65,0.46],[2.65,-0.46]];
  const canopies = [{B:gB,T:gT,y0:1.70,y1:2.30},{B:pB,T:pT,y0:2.10,y1:2.80}];
  canopies.forEach(c => {
    frustum(c.B, c.T, c.y0, c.y1, glass).name = 'canopy glass';
    const B = c.B.map(([x,z]) => V(x, c.y0+0.02, z)), T = c.T.map(([x,z]) => V(x, c.y1, z));
    // metal roof
    const roofPts = c.T.map(([x,z]) => [x + (x > (c.T[0][0]+c.T[2][0])/2 ? 0.03 : -0.03), z*1.08]);
    plate(roofPts, c.y1-0.02, c.y1+0.07, body, undefined, 0.03);
    // frame edges
    for(let i=0;i<4;i++){ const j=(i+1)%4; bar(B[i], B[j], 0.035, body); bar(T[i], T[j], 0.03, body); bar(B[i], T[i], 0.035, body); }
    // side pane splits (two per side) and windscreen frame inset
    [1,2].forEach(k => { [[1,2],[0,3]].forEach(([a,b]) => {
      const t = k/3; bar(B[a].clone().lerp(B[b], t), T[a].clone().lerp(T[b], t), 0.025, body); }); });
    // horizontal side rail at mid height
    [[1,2],[0,3]].forEach(([a,b]) => { bar(B[a].clone().lerp(T[a],0.5), B[b].clone().lerp(T[b],0.5), 0.02, body); });
    // windscreen wiper
    const wb = B[0].clone().lerp(B[1], 0.5).add(V(-0.02,0.04,0)), wt = wb.clone().lerp(T[0].clone().lerp(T[1],0.5), 0.55);
    bar(wb, wt, 0.012, black);
    add(box(0.06,0.05,0.06,0.01), black, wb.x, wb.y, wb.z);
  });
  // armoured sill rails along the canopy bases
  canopies.forEach(c => [[1,2],[0,3]].forEach(([a,b]) => {
    const A = V(c.B[a][0], c.y0+0.03, c.B[a][1]*1.04), Bv = V(c.B[b][0], c.y0+0.03, c.B[b][1]*1.04);
    bar(A, Bv, 0.045, bodyD, 6);
  }));
  // gunner rear bulkhead (metal behind gunner canopy)
  add(box(0.06, 0.5, 1.0), body, 4.27, 2.0, 0);

  // door handles & hinges: gunner door left (-z), pilot door right (+z)
  [[5.1, 1.95, -1, gB, 1.70, 2.30], [3.4, 2.38, 1, pB, 2.10, 2.80]].forEach(([x, y, s, Bp, y0, y1]) => {
    // interpolate half width at x on bottom edge
    const zb = Bp[0][1]*s < 0 ? 0 : 0;
    const t = (Bp[0][0]-x)/(Bp[0][0]-Bp[2][0]), hw = Math.abs(Bp[1][1]) + (Math.abs(Bp[2][1])-Math.abs(Bp[1][1]))*t;
    add(box(0.18, 0.03, 0.03, 0.01), steel, x, y0+0.12, s*(hw+0.02));
    for(const yy of [y0+0.15, y0+0.42]) add(box(0.06, 0.08, 0.04, 0.01), steel, x-0.55, yy, s*(hw+0.01));
  });

  // ---- nose sight turret (TOES) ----
  add(cyl(0.34, 0.34, 0.46, 24), bodyD, 7.15, 1.45, 0).name = 'sight turret';
  { const d1 = add(sph(0.34, 24, 12), bodyD, 7.15, 1.68, 0); d1.scale.set(1, 0.35, 1);
    const d2 = add(sph(0.34, 24, 12), bodyD, 7.15, 1.22, 0); d2.scale.set(1, 0.35, 1); }
  add(box(0.12, 0.3, 0.46, 0.03), bodyD, 7.45, 1.45, 0);           // flat window face
  add(box(0.03, 0.2, 0.17, 0.01), lens, 7.52, 1.48, -0.11);
  add(box(0.03, 0.2, 0.17, 0.01), lens, 7.52, 1.48, 0.11);
  add(box(0.03, 0.07, 0.09, 0.01), lens, 7.52, 1.30, 0.0);
  [-0.21,0,0.21].forEach(z => add(box(0.04, 0.3, 0.025, 0.006), black, 7.52, 1.45, z));
  [1.35, 1.60].forEach(y => add(box(0.04, 0.02, 0.46, 0.006), black, 7.52, y, 0));
  add(cyl(0.36, 0.36, 0.05, 24), dark, 7.15, 1.19, 0);              // turret ring
  // laser warning / ESM sensor blisters on nose sides
  [1,-1].forEach(s => { const m = onLoft(F, 6.55, s>0?0.15:Math.PI-0.15, sph(0.09, 12, 8), bodyD, 0); m.scale.set(1.3,0.6,1);
    onLoft(F, 6.55, s>0?0.15:Math.PI-0.15, cyl(0.05,0.05,0.02,10), lens, 0.05); });
  // pitot probes on the nose top corners
  [1,-1].forEach(s => { const b = F.pt(6.6, s>0?0.75:Math.PI-0.75, 0);
    add(box(0.18,0.08,0.06,0.02), bodyD, b.x, b.y+0.02, b.z);
    bar(V(b.x+0.05, b.y+0.04, b.z), V(b.x+0.85, b.y+0.08, b.z), 0.014, steel);
    add(cx(0.008, 0.02, 0.12, 8), steel, b.x+0.88, b.y+0.08, b.z); });

  // ---- chin gun: 30 mm 2A42 in NPPU-28 mount, ammo boxes either side ----
  add(cyl(0.30, 0.34, 0.12, 20), bodyD, 5.65, 0.84, 0).name = 'gun ring';
  add(cyl(0.22, 0.24, 0.14, 16), dark, 5.65, 0.73, 0);
  add(box(0.36, 0.22, 0.28, 0.04), bodyD, 5.72, 0.60, 0);            // gun cradle yoke
  add(box(1.20, 0.18, 0.18, 0.03), metal, 5.85, 0.52, 0).name = 'gun receiver';
  add(cx(0.075, 0.085, 0.55, 12), metal, 6.65, 0.52, 0);              // barrel jacket
  add(cx(0.045, 0.045, 1.10, 10), metal, 7.45, 0.52, 0);              // barrel
  add(cx(0.06, 0.06, 0.16, 10), metal, 8.05, 0.52, 0);                // muzzle brake
  [7.99, 8.05, 8.11].forEach(x => add(cx(0.064, 0.064, 0.025, 10), dark, x, 0.52, 0));
  add(cx(0.03, 0.03, 0.02, 8), black, 8.14, 0.52, 0);
  [1,-1].forEach(s => {
    add(box(1.05, 0.26, 0.22, 0.04), bodyD, 5.70, 0.55, s*0.21).name = 'ammo box';
    [5.35, 5.60, 5.85, 6.10].forEach(x => add(box(0.04, 0.28, 0.235, 0.008), dark, x, 0.55, s*0.21));
    add(cx(0.10, 0.10, 0.06, 12), dark, 6.25, 0.55, s*0.21);          // box front cap
    bar(V(5.55, 0.68, s*0.21), V(5.62, 0.78, s*0.12), 0.03, metal);   // feed chute
  });
  [5.4, 5.6, 5.8, 6.0, 6.2, 6.4].forEach(x => add(box(0.03, 0.02, 0.20, 0.005), dark, x, 0.62, 0));

  // ======================================================================
  // 2. ENGINES: intakes with dust protectors, cowlings, down-turned exhausts
  // ======================================================================
  NAC.forEach((L, ni) => {
    const s = ni === 0 ? 1 : -1, zc = L.zc, thOut = s > 0 ? 0 : Math.PI;
    const ring = new THREE.TorusGeometry(0.29, 0.05, 8, 28); ring.rotateY(Math.PI/2);
    add(ring, metal, 2.07, 2.45, zc).name = 'intake lip';
    add(cx(0.27, 0.27, 0.04, 24), black, 2.06, 2.45, zc);
    add(cx(0.05, 0.20, 0.32, 16), bodyD, 2.22, 2.45, zc).name = 'dust protector';
    add(sph(0.05, 10, 6), bodyD, 2.38, 2.45, zc);
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2;
      const m = add(box(0.18, 0.02, 0.10, 0.005), metal, 2.12, 2.45 + Math.sin(a)*0.21, zc + Math.cos(a)*0.21);
      m.rotation.x = -a; }
    // intake mesh grid rings
    [0.12, 0.2].forEach(r => { const t = new THREE.TorusGeometry(r, 0.008, 4, 24); t.rotateY(Math.PI/2); add(t, steel, 2.09, 2.45, zc); });
    // cowling hinge line along top, latches, louvres
    add(loftGeo(L, 1.6, -1.6, 12, Math.PI/2-0.04, Math.PI/2+0.04, 2, 0.008), bodyD);
    [0.55, -0.55].forEach(dth => add(loftGeo(L, 1.6, -1.6, 12, thOut+dth-0.015, thOut+dth+0.015, 2, 0.006), bodyD));
    for(let i=0;i<9;i++){ const x = 1.45 - i*0.36;
      [0.55, -0.55].forEach(dth => onLoft(L, x, thOut+dth, box(0.09,0.02,0.05,0.005), steel, 0.005)); }
    // cowling ring seams
    [1.62, 0.3, -1.1].forEach(x => add(loftGeo(L, x+0.015, x-0.015, 1, -Math.PI/2, Math.PI*1.5, 36, 0.006), bodyD));
    // louvre banks on the outer cowling
    [[0.95, 0.4],[-0.4, -0.95]].forEach(([xa, xb]) => {
      add(loftGeo(L, xa+0.06, xb-0.06, 6, thOut-0.38, thOut+0.38, 8, 0.004), black);
      for(let i=0;i<10;i++){ const x = xa + (xb-xa)*i/9;
        add(loftGeo(L, x+0.012, x-0.012, 1, thOut-0.36, thOut+0.36, 8, 0.018), bodyD); }
    });
    // top-side cooling scoops
    onLoft(L, -0.6, Math.PI/2 + s*-0.6, box(0.35, 0.08, 0.16, 0.03), bodyD, 0.01);
    onLoft(L, -0.6, Math.PI/2 + s*-0.6, box(0.02, 0.06, 0.12, 0.005), black, 0.05).position.x += 0.17;

    // ---- exhaust: short straight duct then elbow turned down and outward ----
    add(box(0.55, 0.62, 0.62, 0.08), body, -1.92, 2.44, zc + s*0.02).name = 'exhaust duct';
    const st = V(-2.12, 2.30, zc + s*0.06), d = V(-0.42, -0.80, s*0.42).normalize();
    const E = frame(st, d);
    add(box(0.95, 0.52, 0.56, 0.08), body, 0.45, 0, 0, E).name = 'exhaust elbow';
    add(box(0.05, 0.46, 0.50, 0.01), black, 0.93, 0, 0, E);
    for(let k=0;k<5;k++) add(box(0.08, 0.02, 0.50, 0.004), metal, 0.92, -0.18 + k*0.09, 0, E);
    [0.15, 0.45, 0.75].forEach(lx => add(box(0.05, 0.56, 0.60, 0.01), bodyD, lx, 0, 0, E));
    for(let k=0;k<6;k++){ add(box(0.06, 0.012, 0.42, 0.004), black, 0.25 + k*0.1, 0.262, 0, E); } // slots on top face
  });
  // join exhaust elbows to fuselage with struts (world points computed manually)
  [1,-1].forEach(s => {
    const zc = s*0.98, st = V(-2.12, 2.30, zc + s*0.06), d = V(-0.42, -0.80, s*0.42).normalize();
    const mid = st.clone().addScaledVector(d, 0.6);
    const fp = F.pt(mid.x, s>0?0.1:Math.PI-0.1, -0.02);
    bar(mid, fp, 0.035, metal, 6);
  });

  // APU exhaust & oil cooler fan intake on the gearbox fairing
  onLoft(G, 1.25, Math.PI/2, cyl(0.22, 0.24, 0.08, 20), bodyD, 0.02);
  onLoft(G, 1.25, Math.PI/2, cyl(0.19, 0.19, 0.02, 20), black, 0.06);
  for(let k=0;k<6;k++){ const m = onLoft(G, 1.25, Math.PI/2, box(0.38, 0.015, 0.02, 0.003), metal, 0.07); m.rotateY(k*Math.PI/6); }
  [1,-1].forEach(s => {
    onLoft(G, -1.3, Math.PI/2 + s*-0.9, box(0.4, 0.05, 0.14, 0.02), bodyD, 0.01);
    onLoft(G, -0.2, Math.PI/2 + s*-0.85, box(0.7, 0.03, 0.2, 0.02), bodyL, 0.005);
  });
  add(cx(0.09, 0.11, 0.3, 12), metal, -2.25, 2.62, 0.0);              // APU exhaust stub
  add(cx(0.07, 0.07, 0.02, 12), black, -2.40, 2.62, 0.0);

  // ======================================================================
  // 3. STUB WINGS, PYLONS, STORES
  // ======================================================================
  const wingPts = [[0.15,-2.40],[0.40,-0.70],[0.40,0.70],[0.15,2.40],[-0.80,2.40],[-0.95,0.70],[-0.95,-0.70],[-0.80,-2.40]];
  plate(wingPts, 1.56, 1.78, body, undefined, 0.06).name = 'stub wing';
  const LE = z => 0.40 - (Math.abs(z)-0.70)*(0.25/1.70), TE = z => -0.95 + (Math.abs(z)-0.70)*(0.15/1.70);
  [1,-1].forEach(s => {
    // wing root fillet
    add(box(1.2, 0.34, 0.12, 0.05), body, -0.27, 1.67, s*0.80);
    // leading edge strip and trailing-edge strip
    bar(V(0.40, 1.67, s*0.85), V(0.16, 1.67, s*2.36), 0.07, bodyD, 8);
    add(box(0.12, 0.05, 1.6, 0.01), bodyD, -0.87, 1.775, s*1.55);
    // top panel and fastener rows
    add(box(0.6, 0.012, 1.1, 0.004), bodyL, -0.30, 1.785, s*1.55);
    for(let i=0;i<14;i++){ const z = s*(0.95 + i*0.105);
      add(cyl(0.014,0.014,0.012,6), steel, LE(z)-0.14, 1.786, z);
      add(cyl(0.014,0.014,0.012,6), steel, TE(z)+0.14, 1.786, z); }
    for(let i=0;i<7;i++){ const x = 0.0 - i*0.1;
      add(cyl(0.014,0.014,0.012,6), steel, x, 1.786, s*0.99); add(cyl(0.014,0.014,0.012,6), steel, x, 1.786, s*2.1); }

    // ---- wingtip pod with flare/chaff dispensers ----
    const zt = s*2.50;
    add(cx(0.14, 0.14, 1.10, 16), body, -0.30, 1.67, zt).name = 'wingtip pod';
    add(box(0.9, 0.16, 0.2, 0.04), body, -0.30, 1.67, s*2.40);
    { const n = add(sph(0.14, 16, 10), body, 0.25, 1.67, zt); n.scale.set(1.8,1,1); }
    add(cx(0.06, 0.14, 0.25, 16), body, -0.97, 1.67, zt);
    add(sph(0.045, 10, 6), s>0 ? grnL : redL, 0.42, 1.70, zt + s*0.07);   // nav light
    add(sph(0.035, 10, 6), white, -1.10, 1.67, zt);                     // tail light
    // dispenser block on outer face, 8x3 cells
    add(box(0.66, 0.22, 0.07, 0.015), dark, -0.35, 1.67, zt + s*0.15);
    for(let i=0;i<8;i++) for(let j=0;j<3;j++)
      add(box(0.06, 0.05, 0.02, 0.004), black, -0.63 + i*0.08, 1.60 + j*0.07, zt + s*0.19);
    // second dispenser block angled downward
    const db = add(box(0.66, 0.06, 0.2, 0.015), dark, -0.35, 1.52, zt + s*0.06); db.rotation.x = s*0.5;
    for(let i=0;i<8;i++) for(let j=0;j<2;j++){
      const c = add(box(0.06, 0.02, 0.06, 0.004), black, -0.63 + i*0.08, 1.49 - j*0.035, zt + s*(0.0 + j*0.07));
      c.rotation.x = s*0.5; }
  });

  // pylons and stores
  [1,-1].forEach(s => {
    // inner pylon: B-8V20 rocket pod
    const zi = s*1.48;
    add(box(1.05, 0.30, 0.10, 0.03), bodyD, -0.25, 1.43, zi).name = 'inner pylon';
    add(box(0.9, 0.04, 0.14, 0.01), dark, -0.25, 1.29, zi);
    const py = 1.02, rp = 0.26;
    add(cx(rp, rp, 2.0, 24), bodyD, -0.25, py, zi).name = 'B-8V20 pod';
    add(cx(rp*0.95, rp, 0.12, 24), bodyD, 0.81, py, zi);
    add(cx(0.14, rp, 0.42, 24), bodyD, -1.46, py, zi);
    add(cx(0.12, 0.12, 0.04, 16), black, -1.68, py, zi);
    [0.55, -0.25, -1.05].forEach(x => add(cx(rp+0.012, rp+0.012, 0.06, 24), dark, x, py, zi));
    add(cx(rp*0.93, rp*0.93, 0.02, 24), dark, 0.875, py, zi);
    // 20 tube mouths: 1 centre, 7 inner ring, 12 outer ring
    const tubes = [[0,0]];
    for(let k=0;k<7;k++){ const a = k/7*Math.PI*2; tubes.push([Math.cos(a)*0.10, Math.sin(a)*0.10]); }
    for(let k=0;k<12;k++){ const a = k/12*Math.PI*2 + 0.13; tubes.push([Math.cos(a)*0.19, Math.sin(a)*0.19]); }
    tubes.forEach(([a,b]) => {
      add(cx(0.036, 0.036, 0.04, 10), metal, 0.885, py + b, zi + a);
      add(cx(0.026, 0.026, 0.02, 8), black, 0.90, py + b, zi + a);
    });
    // sway braces and lugs
    [0.25, -0.75].forEach(x => { [1,-1].forEach(q => bar(V(x, 1.30, zi + q*0.05), V(x, 1.22, zi + q*0.16), 0.02, steel, 6)); });
    [0.05, -0.55].forEach(x => add(box(0.06, 0.06, 0.05, 0.01), steel, x, 1.28, zi));

    // outer pylon: 4-tube Ataka launcher
    const zo = s*2.02;
    add(box(0.95, 0.26, 0.09, 0.03), bodyD, -0.25, 1.45, zo).name = 'outer pylon';
    add(box(1.7, 0.08, 0.40, 0.02), dark, -0.20, 1.29, zo).name = 'launcher beam';
    const TY = [1.155, 0.975], TZ = [-0.095, 0.095];
    TY.forEach(y => TZ.forEach(dz => {
      add(cx(0.088, 0.088, 1.80, 14), M(0x4b5440, SM), -0.20, y, zo + dz).name = 'Ataka tube';
      add(cx(0.085, 0.085, 0.02, 14), M(0x6f7663), 0.71, y, zo + dz);
      add(cx(0.06, 0.06, 0.02, 12), dark, 0.725, y, zo + dz);
      add(cx(0.085, 0.085, 0.03, 14), dark, -1.11, y, zo + dz);
      [0.45, -0.85].forEach(x => add(cx(0.094, 0.094, 0.04, 14), dark, x, y, zo + dz));
    }));
    // launcher straps holding the tubes to the beam
    [0.35, -0.2, -0.75].forEach(x => {
      add(box(0.05, 0.40, 0.03, 0.008), steel, x, 1.07, zo - 0.2);
      add(box(0.05, 0.40, 0.03, 0.008), steel, x, 1.07, zo + 0.2);
      add(box(0.05, 0.03, 0.42, 0.008), steel, x, 0.875, zo);
      add(box(0.05, 0.03, 0.42, 0.008), steel, x, 1.065, zo);
    });
    add(box(0.25, 0.08, 0.2, 0.02), dark, -0.95, 1.29, zo + s*0.05);   // connector box
    [0.2, -0.7].forEach(x => [1,-1].forEach(q => bar(V(x, 1.33, zo + q*0.045), V(x, 1.31, zo + q*0.17), 0.018, steel, 6)));
  });

  // ======================================================================
  // 4. LANDING GEAR (fixed mains on trailing arms, tailwheel)
  // ======================================================================
  function wheel(x, y, z, r, w, treads, parent){
    add(cz(r, r, w, 28), rubber, x, y, z).name = 'tyre';
    add(cz(r*0.55, r*0.55, w+0.02, 18), steel, x, y, z);
    add(cz(r*0.25, r*0.25, w+0.06, 12), metal, x, y, z);
    for(let k=0;k<treads;k++){ const a = k/treads*Math.PI*2;
      const t = add(box(0.05, 0.025, w*0.85, 0.006), black, x + Math.cos(a)*r, y + Math.sin(a)*r, z); t.rotation.z = a + Math.PI/2; }
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2;
      [1,-1].forEach(q => add(cz(0.018,0.018,0.02,6), dark, x + Math.cos(a)*r*0.4, y + Math.sin(a)*r*0.4, z + q*(w/2+0.015))); }
  }
  [1,-1].forEach(s => {
    const wx = 2.15, wr = 0.36, wz = s*1.18;
    wheel(wx, wr, wz, wr, 0.28, 40);
    // fuselage fitting
    add(box(0.5, 0.32, 0.22, 0.05), bodyD, 2.68, 0.95, s*0.80);
    add(box(0.3, 0.2, 0.18, 0.04), bodyD, 2.70, 0.85, s*0.94);
    // trailing arm
    bar(V(2.72, 0.86, s*0.98), V(wx, wr, s*0.98), 0.075, metal, 10);
    add(cz(0.09, 0.09, 0.14, 12), metal, 2.72, 0.86, s*0.98);
    add(cz(0.08, 0.08, 0.14, 12), metal, wx, wr, s*1.0);
    // oleo shock strut up to the fuselage side
    const top = V(2.38, 1.50, s*0.80), botm = V(wx+0.06, wr+0.08, s*0.98);
    bar(top, top.clone().lerp(botm, 0.55), 0.07, metal, 10);
    bar(top.clone().lerp(botm, 0.5), botm, 0.045, steel, 10);
    add(box(0.22, 0.14, 0.12, 0.03), bodyD, 2.38, 1.50, s*0.80);
    // torque links and brake line
    bar(V(2.30, 0.70, s*0.98), V(2.22, 0.52, s*0.98), 0.02, steel, 6);
    bar(V(2.68, 0.98, s*0.90), V(wx+0.02, wr+0.1, s*1.02), 0.01, black, 4);
    // boarding step beside each cockpit
  });
  // tailwheel: strut from ventral fin, fork, wheel
  {
    const tx = -8.62, tr = 0.22;
    wheel(tx, tr, 0, tr, 0.13, 28);
    bar(V(-8.58, 1.40, 0), V(-8.60, 0.60, 0), 0.06, metal, 10);
    bar(V(-8.60, 0.70, 0), V(-8.61, 0.42, 0), 0.045, steel, 10);
    [1,-1].forEach(q => { add(box(0.10, 0.36, 0.03, 0.01), metal, tx+0.01, 0.36, q*0.10); add(cz(0.04,0.04,0.03,8), steel, tx, tr, q*0.115); });
    add(box(0.16, 0.06, 0.23, 0.02), metal, -8.60, 0.53, 0);
    bar(V(-8.15, 1.45, 0), V(-8.55, 0.62, 0), 0.035, steel, 8);
  }

  // ======================================================================
  // 5. TAIL: fin, stabiliser, X tail rotor
  // ======================================================================
  const finPts = [[-7.40,2.25],[-8.60,3.75],[-9.25,3.75],[-9.55,2.00],[-9.05,1.30],[-8.10,1.30],[-7.90,1.90]];
  extrude(finPts, 0.24, body, 0, undefined, 0.06).name = 'fin';
  bar(V(-9.05, 1.30, 0), V(-8.10, 1.30, 0), 0.05, dark, 6);           // tail bumper skid strip
  // rudder-like trailing edge strip and fin leading edge strip
  bar(V(-7.42, 2.27, 0), V(-8.58, 3.72, 0), 0.06, bodyD, 8);
  bar(V(-9.24, 3.70, 0), V(-9.52, 2.05, 0), 0.04, bodyD, 6);
  // fin root fairing
  add(box(1.0, 0.25, 0.32, 0.08), body, -7.85, 2.30, 0);
  // horizontal stabiliser through the boom
  const stabPts = [[-6.95,-0.30],[-6.95,0.30],[-7.25,1.25],[-7.75,1.25],[-7.80,0.30],[-7.80,-0.30],[-7.75,-1.25],[-7.25,-1.25]];
  plate(stabPts, 2.10, 2.20, body, undefined, 0.035).name = 'stabiliser';
  [1,-1].forEach(s => {
    add(box(0.5, 0.2, 0.03, 0.01), body, -7.50, 2.15, s*1.26);      // endplates
    add(box(0.12, 0.015, 0.9, 0.004), bodyD, -7.72, 2.205, s*0.8);   // elevator hinge line
    for(let i=0;i<5;i++) add(box(0.04,0.02,0.06,0.005), steel, -7.65, 2.205, s*(0.45+i*0.18));
  });
  // tail rotor gearbox on the starboard side of the fin
  const TRH = V(-8.95, 3.30, 0);
  add(cz(0.20, 0.24, 0.20, 16), body, TRH.x, TRH.y, 0.20).name = 'tail gearbox';
  add(cz(0.12, 0.15, 0.18, 14), bodyD, TRH.x, TRH.y, 0.38);
  add(cz(0.07, 0.07, 0.24, 12), metal, TRH.x, TRH.y, 0.52);
  { const c = add(sph(0.09, 12, 8), metal, TRH.x, TRH.y, 0.64); c.scale.set(1,1,0.6); }
  // intermediate gearbox bulge at fin root on top of boom
  add(sph(0.22, 14, 10), body, -7.65, 2.48, 0).scale.set(1.6, 0.8, 1);
  // tail rotor: two 2-blade pairs at different stations (scissor X)
  [[70, 0.46],[108, 0.58]].forEach(([deg, zz]) => {
    const g = group(TRH.x, TRH.y, zz); g.rotation.z = deg*Math.PI/180;
    add(box(0.40, 0.12, 0.07, 0.02), metal, 0, 0, 0, g);              // yoke
    [1,-1].forEach(q => {
      const bg = group(0, 0, 0, g); bg.rotation.z = q > 0 ? 0 : Math.PI;
      add(box(0.25, 0.10, 0.06, 0.02), metal, 0.27, 0, 0, bg);         // grip
      const bl = add(box(1.55, 0.25, 0.035, 0.012), bladeM, 1.15, 0, 0, bg); bl.name = 'tail blade';
      bl.rotation.x = 0.12;
      add(box(0.20, 0.25, 0.04, 0.01), tipM, 1.82, 0, 0, bg).rotation.x = 0.12;
      add(box(1.4, 0.03, 0.045, 0.008), steel, 1.1, -0.12, 0, bg);    // leading edge strip
      bar(V(0.3, 0.07, 0), V(0.15, 0.10, q*0.0 + (zz>0.5?-0.06:0.06)), 0.012, steel, 4, bg); // pitch link
    });
  });
  bar(V(TRH.x, TRH.y, 0.40), V(TRH.x, TRH.y, 0.66), 0.03, steel, 8);   // shaft through both hubs

  // ======================================================================
  // 6. MAIN ROTOR: mast, swashplate, 5-blade hub, radar dome
  // ======================================================================
  const HX = 0.25, HY = 3.78;
  add(cyl(0.16, 0.18, 0.75, 16), metal, HX, 3.40, 0).name = 'mast';
  add(cyl(0.36, 0.36, 0.05, 24), steel, HX, 3.32, 0);                // swashplate lower
  add(cyl(0.34, 0.34, 0.05, 24), metal, HX, 3.38, 0);                // swashplate upper
  add(cyl(0.22, 0.26, 0.12, 16), dark, HX, 3.25, 0);
  add(cyl(0.30, 0.30, 0.22, 20), metal, HX, HY, 0).name = 'hub';
  add(cyl(0.38, 0.38, 0.05, 20), steel, HX, HY+0.13, 0);
  add(cyl(0.38, 0.38, 0.05, 20), steel, HX, HY-0.13, 0);
  for(let k=0;k<5;k++) add(box(0.06, 0.05, 0.06, 0.01), dark, HX + Math.cos(k*1.2566+0.6)*0.33, HY+0.17, Math.sin(k*1.2566+0.6)*0.33);
  // radar dome (N025) on a stalk above the hub
  add(cyl(0.12, 0.14, 0.32, 14), metal, HX, HY+0.32, 0);
  add(cyl(0.2, 0.2, 0.05, 16), steel, HX, HY+0.48, 0);
  { const d = add(sph(0.50, 28, 16), bodyL, HX, HY+0.80, 0); d.scale.set(1, 0.68, 1); d.name = 'radar dome'; }
  add(new THREE.TorusGeometry(0.47, 0.025, 6, 32).rotateX(Math.PI/2), dark, HX, HY+0.72, 0);
  add(cyl(0.05, 0.05, 0.06, 10), dark, HX, HY+1.15, 0);
  // scissors link
  bar(V(HX+0.17, 3.42, 0), V(HX+0.22, 3.62, 0.0), 0.02, steel, 6);
  const nB = 5, R = 8.6;
  for(let b=0;b<nB;b++){
    const ang = b*2*Math.PI/nB;
    const g = group(HX, HY, 0); g.rotation.y = ang;   // local +X along blade
    // hub arm, elastomeric bearing, damper
    add(box(0.62, 0.16, 0.24, 0.04), metal, 0.52, 0, 0, g).name = 'hub arm';
    add(cx(0.12, 0.12, 0.16, 12), dark, 0.58, 0, 0, g);
    bar(V(0.22, 0.02, 0.16), V(0.78, 0.02, 0.17), 0.04, steel, 8, g);  // lead-lag damper
    add(box(0.08, 0.08, 0.08, 0.01), dark, 0.78, 0.02, 0.17, g);
    // pitch horn + pitch link down to swashplate
    add(box(0.14, 0.05, 0.16, 0.01), steel, 0.62, -0.05, -0.18, g);
    bar(V(0.62, -0.06, -0.24), V(0.34, -0.40, -0.18), 0.018, steel, 6, g);
    const gd = group(0.82, 0, 0, g); gd.rotation.z = -0.03; gd.rotation.x = 0.05; // droop + pitch
    add(box(0.55, 0.13, 0.30, 0.03), metal, 0.25, 0, 0, gd).name = 'blade cuff';
    [0.08, 0.42].forEach(x => [1,-1].forEach(q => add(cyl(0.022,0.022,0.15,6), steel, x, 0, q*0.08, gd)));
    // root transition and main blade
    add(box(0.5, 0.10, 0.55, 0.03), bladeM, 0.65, 0, -0.02, gd);
    const L = R - 0.82 - 0.9 - 0.3;
    add(box(L, 0.085, 0.67, 0.02), bladeM, 0.9 + L/2, 0, 0, gd).name = 'main blade';
    // leading-edge erosion strip and spanwise pocket seams
    add(box(L, 0.05, 0.05, 0.008), steel, 0.9 + L/2, 0, -0.33, gd);
    const nSeg = 14;
    for(let i=1;i<nSeg;i++){ const x = 0.9 + L*i/nSeg; add(box(0.02, 0.092, 0.55, 0.004), black, x, 0, 0.04, gd); }
    // trim tabs at trailing edge
    [0.55, 0.62].forEach(f => add(box(0.35, 0.02, 0.06, 0.005), steel, 0.9 + L*f, 0, 0.36, gd));
    // swept tip
    const tipShape = new THREE.Shape([new THREE.Vector2(0,-0.335), new THREE.Vector2(0.15,-0.335), new THREE.Vector2(0.30,-0.25), new THREE.Vector2(0.30,0.20), new THREE.Vector2(0,0.335)]);
    const tg = new THREE.ExtrudeGeometry(tipShape, {depth:0.06, bevelEnabled:false}); tg.rotateX(Math.PI/2); tg.translate(0, 0.03, 0);
    add(tg, tipM, 0.9 + L, 0, 0, gd).name = 'blade tip';
    add(box(0.02, 0.09, 0.67, 0.004), dark, 0.9 + L, 0, 0, gd);
  }

  // ======================================================================
  // 7. FUSELAGE DETAIL: armour plates with bolts, panels, steps, antennas
  // ======================================================================
  // cockpit side armour plates (flat ceramic panels) with bolt rows
  const armour = [[5.80, 4.40, 1.08, 1.56],[4.10, 2.75, 1.35, 1.98]];
  [1,-1].forEach(s => armour.forEach(([xa, xb, ya, yb]) => {
    const xm = (xa+xb)/2, ym = (ya+yb)/2;
    const th = (ang => ang)(0), sideTh = s > 0 ? 0 : Math.PI;
    // find theta with y ≈ ym on side
    const s0 = F.sec(xm), yc = (s0.yb+s0.yt)/2, h = (s0.yt-s0.yb)/2;
    const u = (ym-yc)/h, thy = Math.asin(Math.sign(u)*Math.pow(Math.abs(u), s0.n/2));
    const thc = s > 0 ? thy : Math.PI - thy;
    const p = F.pt(xm, thc, 0.015), n = F.nrm(xm, thc);
    const pl = add(box(xa-xb, yb-ya, 0.04, 0.015), bodyD, p.x, p.y, p.z);
    pl.quaternion.setFromUnitVectors(V(0,0,1), n);
    for(let i=0;i<=12;i++) for(const yy of [ya+0.05, yb-0.05, ym]){
      if(yy === ym && i%3) continue;
      const x = xb + 0.06 + (xa-xb-0.12)*i/12;
      const q = p.clone().add(V(x-xm, yy-ym, 0)); q.z = p.z + s*0.025 - n.y*(yy-ym)*s*0;
      const bt = add(cyl(0.02,0.02,0.02,6), steel, q.x, q.y, q.z); bt.quaternion.setFromUnitVectors(Y, n);
    }
  }));

  // boarding steps, handholds below each door
  [[5.0,-1],[3.4,1],[4.6,1],[3.0,-1]].forEach(([x, s]) => {
    const p = F.pt(x, s>0? -0.55 : Math.PI+0.55, 0);
    add(box(0.28, 0.03, 0.16, 0.01), steel, x, p.y-0.02, p.z + s*0.08);
    bar(V(x-0.12, p.y-0.02, p.z + s*0.12), V(x-0.12, p.y+0.12, p.z - s*0.01), 0.015, steel, 6);
    bar(V(x+0.12, p.y-0.02, p.z + s*0.12), V(x+0.12, p.y+0.12, p.z - s*0.01), 0.015, steel, 6);
    const hp = F.pt(x-0.3, s>0? 0.35 : Math.PI-0.35, 0);
    bar(V(hp.x-0.12, hp.y, hp.z), V(hp.x-0.12, hp.y, hp.z + s*0.05), 0.012, steel, 4);
    bar(V(hp.x+0.12, hp.y, hp.z), V(hp.x+0.12, hp.y, hp.z + s*0.05), 0.012, steel, 4);
    bar(V(hp.x-0.12, hp.y, hp.z + s*0.05), V(hp.x+0.12, hp.y, hp.z + s*0.05), 0.012, steel, 4);
  });

  // equipment-bay access panels with Dzus fasteners
  const hidden = p => NAC.some(L => L.inside(p, -0.02)) || G.inside(p, -0.02) ||
    (p.x < 0.45 && p.x > -1.0 && p.y > 1.50 && p.y < 1.84 && Math.abs(p.z) < 2.5) ||
    (p.x > 4.2 && p.x < 6.0 && p.y > 1.66) || (p.x > 2.5 && p.x < 4.35 && p.y > 2.05) ||
    (p.x < -7.35 && Math.abs(p.z) < 0.16);
  const panel = (x0, x1, th0, th1) => {
    add(loftGeo(F, x0, x1, 4, th0, th1, 6, 0.006), bodyL);
    const fx = n => { for(let i=0;i<=n;i++){ const x = x0+(x1-x0)*i/n;
      [th0+0.02*Math.sign(th1-th0), th1-0.02*Math.sign(th1-th0)].forEach(th => { const p = F.pt(x, th, 0); if(!hidden(p)) onLoft(F, x, th, cyl(0.016,0.016,0.02,6), steel, 0.004); }); } };
    fx(Math.max(2, Math.round(Math.abs(x1-x0)/0.15)));
    const nt = Math.max(1, Math.round(Math.abs(th1-th0)/0.12));
    for(let j=1;j<nt;j++){ const th = th0+(th1-th0)*j/nt; [x0-0.02*Math.sign(x0-x1), x1+0.02*Math.sign(x0-x1)].forEach(x => onLoft(F, x, th, cyl(0.016,0.016,0.02,6), steel, 0.004)); }
  };
  [1,-1].forEach(s => {
    const T = th => s > 0 ? th : Math.PI - th;
    panel(6.45, 6.0, T(-0.15), T(0.45));     // nose avionics bay
    panel(6.45, 5.95, T(-0.75), T(-0.25));
    panel(2.45, 1.6, T(-0.25), T(0.35));     // aft of cockpit
    panel(1.45, 0.55, T(-0.65), T(-0.2));
    panel(-1.15, -1.95, T(-0.35), T(0.25));  // rear equipment bay
    panel(-1.15, -1.95, T(-0.95), T(-0.45));
    panel(-3.2, -3.9, T(-0.3), T(0.3));      // boom access
    panel(-5.6, -6.1, T(-0.25), T(0.25));
    panel(2.45, 1.6, T(-1.05), T(-0.55));
  });
  // ring seams with rivet rows
  [6.55, 2.42, -1.05, -2.05, -3.05, -4.10, -5.15, -6.20, -7.25].forEach(x => {
    add(loftGeo(F, x+0.018, x-0.018, 1, -Math.PI/2, Math.PI*1.5, 56, 0.006), bodyD);
    for(let j=0;j<36;j++){ const th = -Math.PI/2 + j/36*Math.PI*2;
      [x+0.06, x-0.06].forEach(xx => { const p = F.pt(xx, th, 0); if(!hidden(p)) onLoft(F, xx, th, cyl(0.013,0.013,0.016,5), steel, 0.004); }); }
  });
  // longitudinal rivet lines along the fuselage and boom
  [0.62, -0.62, Math.PI-0.62, Math.PI+0.62, -1.25, Math.PI+1.25+0.0].forEach(th => {
    for(let x=6.9; x>-8.5; x-=0.17){ const p = F.pt(x, th, 0); if(!hidden(p)) onLoft(F, x, th, cyl(0.013,0.013,0.016,5), steel, 0.004); }
  });
  [0.2, Math.PI-0.2].forEach(th => {  // boom side lines
    for(let x=-2.4; x>-7.3; x-=0.17){ const p = F.pt(x, th, 0); if(!hidden(p)) onLoft(F, x, th, cyl(0.013,0.013,0.016,5), steel, 0.004); }
  });


  // ---- extra rivet lines: nacelles, gearbox fairing, fin, stabiliser ----
  const rv = () => cyl(0.013,0.013,0.016,5);
  NAC.forEach((L, ni) => { const thOut = ni === 0 ? 0 : Math.PI;
    [0.25, -0.25, 1.0, -1.0, Math.PI/2*(ni===0?1:-1)+ (ni===0?0.3:-0.3)].forEach(dth => {
      for(let x=1.62; x>-1.65; x-=0.17){ const th = thOut + dth, p = L.pt(x, th, 0);
        if(!F.inside(p, -0.01) && !G.inside(p, -0.01)) onLoft(L, x, th, rv(), steel, 0.004); } }); });
  [0.5, -0.5].forEach(d => { for(let x=1.5; x>-1.7; x-=0.17){ const th = Math.PI/2 + d, p = G.pt(x, th, 0);
    if(!NAC.some(L => L.inside(p, -0.01))) onLoft(G, x, th, rv(), steel, 0.004); } });
  [1,-1].forEach(s => {
    const zf = s*0.123;
    for(let i=0;i<=10;i++){ const t = i/10;
      [[V(-7.62,2.40,0), V(-8.62,3.62,0)], [V(-9.18,3.62,0), V(-9.42,2.15,0)], [V(-8.55,3.55,0), V(-9.15,3.55,0)], [V(-8.2,1.42,0), V(-8.95,1.42,0)]].forEach(([a,b]) => {
        const q = a.clone().lerp(b, t); const r = add(rv(), steel, q.x, q.y, zf + s*0.004); r.rotation.x = Math.PI/2; });
    }
    for(let i=0;i<10;i++){ const z = s*(0.35 + i*0.09); add(rv(), steel, -7.22, 2.205, z); add(rv(), steel, -7.58, 2.205, z); }
  });
  // tail drive-shaft cover along the boom top, segmented with latches
  for(let i=0;i<8;i++){
    const x = -2.55 - i*0.62;
    onLoft(F, x, Math.PI/2, box(0.58, 0.10, 0.26, 0.03), bodyD, 0.03).name = 'shaft cover';
    onLoft(F, x-0.31, Math.PI/2, cyl(0.07, 0.07, 0.10, 10), metal, 0.05).rotation.x = Math.PI/2; // bearing hump
    [1,-1].forEach(q => { onLoft(F, x+0.15, Math.PI/2 + q*0.25, box(0.06, 0.03, 0.04, 0.005), steel, 0.02); onLoft(F, x-0.15, Math.PI/2 + q*0.25, box(0.06, 0.03, 0.04, 0.005), steel, 0.02); });
  }

  // antennas, beacons, sensors
  const antBase = (L, x, th, h, lean=0.4) => {
    onLoft(L, x, th, box(0.14, 0.03, 0.07, 0.01), dark, 0.005);
    const b = onLoft(L, x, th, box(0.12, h, 0.025, 0.008), dark, h/2); b.rotation.z += lean*0.5;
    return b;
  };
  antBase(F, -3.4, Math.PI/2+0.45, 0.28);
  antBase(F, -4.8, Math.PI/2-0.45, 0.25);
  antBase(F, 1.9, -Math.PI/2, 0.30);
  antBase(F, -1.6, -Math.PI/2, 0.25);
  antBase(F, -4.0, -Math.PI/2, 0.22);
  antBase(F, 6.2, -Math.PI/2, 0.18);
  // whip antennas
  [[-6.6, Math.PI/2+0.5],[-6.6, Math.PI/2-0.5]].forEach(([x, th]) => {
    onLoft(F, x, th, cyl(0.03, 0.04, 0.05, 8), dark, 0.02);
    onLoft(F, x, th, cyl(0.006, 0.01, 0.9, 6), dark, 0.47);
  });
  // anti-collision beacons
  onLoft(F, -5.4, Math.PI/2, cyl(0.06, 0.07, 0.05, 12), dark, 0.04);
  onLoft(F, -5.4, Math.PI/2, sph(0.055, 10, 6), redL, 0.08);
  onLoft(F, 0.0, -Math.PI/2, cyl(0.06, 0.07, 0.05, 12), dark, 0.02);
  onLoft(F, 0.0, -Math.PI/2, sph(0.055, 10, 6), redL, 0.05);
  // retractable landing / search lights under the nose
  [[4.0, 0.25],[4.0, -0.25]].forEach(([x, z]) => {
    const p = V(x, F.sec(x).yb, z);
    add(cyl(0.12, 0.12, 0.05, 14), dark, x, p.y+0.03, z);
    const l = add(cyl(0.09, 0.1, 0.08, 14), metal, x, p.y-0.03, z);
    add(cyl(0.08, 0.08, 0.01, 14), M(0xf4f1e8, {emissive:0x333333}), x, p.y-0.075, z);
  });
  // missile approach warning sensors (L-140 Otklik / Vitebsk) on nose and tail
  [[6.1, 0.55],[6.1, Math.PI-0.55],[-6.9, 0.35],[-6.9, Math.PI-0.35],[1.7, -Math.PI/2+0.4],[1.7, -Math.PI/2-0.4]].forEach(([x, th]) => {
    onLoft(F, x, th, cyl(0.07, 0.08, 0.05, 12), dark, 0.02);
    onLoft(F, x, th, sph(0.055, 10, 6), lens, 0.05);
  });
  // IR jammer behind the gearbox fairing
  add(box(0.35, 0.22, 0.32, 0.04), bodyD, -2.65, 2.63, 0);
  add(cyl(0.12, 0.14, 0.22, 12), metal, -2.65, 2.82, 0);
  add(sph(0.12, 12, 8), lens, -2.65, 2.93, 0).scale.set(1,0.7,1);
  // GPS / satcom dome on spine
  onLoft(G, -1.55, Math.PI/2, cyl(0.09, 0.1, 0.03, 12), dark, 0.0);
  onLoft(G, -1.55, Math.PI/2, sph(0.08, 10, 6), white, 0.03).scale.set(1,0.5,1);
  // engine fire extinguisher ports & small vents on fuselage sides
  [1,-1].forEach(s => [[-0.4, -0.3],[-0.8,-0.6],[0.9,-0.75],[5.2,-0.5],[3.6,-0.3]].forEach(([x, th]) => {
    const tt = s > 0 ? th : Math.PI - th;
    onLoft(F, x, tt, cyl(0.04, 0.04, 0.03, 10), black, 0.005);
    onLoft(F, x, tt, cyl(0.05, 0.05, 0.012, 10), steel, 0.0);
  }));
  // static-discharge wicks on stabiliser and fin
  [1,-1].forEach(s => bar(V(-7.75, 2.15, s*1.1), V(-7.95, 2.15, s*1.1), 0.006, black, 4));
  [2.6, 3.0, 3.4].forEach(y => bar(V(-9.55 + (y-2.0)/1.75*0.3, y, 0), V(-9.72 + (y-2.0)/1.75*0.3, y, 0), 0.006, black, 4));

  // ======================================================================
  // 8. TEAM COLOUR MARKINGS
  // ======================================================================
  // segmented band along both sides of the tail boom
  for(let i=0;i<6;i++){
    const x0 = -3.0 - i*0.68, x1 = x0 - 0.58;
    add(loftGeo(F, x0, x1, 4, -0.16, 0.10, 6, 0.012), team).name = 'team stripe R';
    add(loftGeo(F, x0, x1, 4, Math.PI-0.10, Math.PI+0.16, 6, 0.012), team).name = 'team stripe L';
  }
  // forward fuselage band (segment continues the line under the cockpit)
  [1,-1].forEach(s => [[1.55, 0.6],[0.45,-0.5],[-0.6,-1.55]].forEach(([a,b]) => {
    add(loftGeo(F, a, b, 4, s>0?-0.50:Math.PI+0.24, s>0?-0.24:Math.PI+0.50, 4, 0.012), team);
  }));
  // band around each engine housing
  NAC.forEach((L, ni) => {
    const thOut = ni === 0 ? 0 : Math.PI;
    add(loftGeo(L, 0.18, -0.15, 3, thOut-1.45, thOut+1.45, 18, 0.02), team).name = 'team engine band';
  });
  // band on each side of the tail fin
  [1,-1].forEach(s => {
    extrude([[-7.70,2.60],[-9.44,2.60],[-9.39,2.85],[-7.90,2.85]], 0.02, team, s*0.125, undefined, 0.004).name = 'team fin band';
  });
  // small team number plates on nose
  [1,-1].forEach(s => {
    const m = onLoft(F, 6.3, s>0?0.15:Math.PI-0.15, box(0.34, 0.012, 0.2, 0.004), team, 0.01);
    [-0.09, 0.0, 0.09].forEach(dx => { const d = onLoft(F, 6.3+dx, s>0?0.15:Math.PI-0.15, box(0.05, 0.012, 0.13, 0.003), white, 0.018); });
  });
}});
