// Saab JAS 39E Gripen E — light canard-delta multirole fighter (Sweden)
// Built from scratch. Units: metres. +X nose, +Y up, +Z starboard.
registerVehicle({ id:'gripen-e', name:'Saab JAS 39E Gripen E', nation:'Sweden', role:'Light canard-delta multirole fighter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const team = mats.team;
  const PI = Math.PI, V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  const SM = {flatShading:false};

  // ---------- materials (Swedish medium grey) ----------
  const grey   = paint(0x737a7e, SM);
  const greyF  = paint(0x737a7e);
  const greyD  = paint(0x676e72, SM);          // radome / darker panels
  const panelM = paint(0x6a7175, SM);          // access panels (slightly darker)
  const panelF = paint(0x6a7175);
  const lineM  = M(0x4c5256, SM);              // panel lines
  const lineF  = M(0x4c5256);
  const gearM  = M(0xc9cccd, {roughness:0.6, flatShading:false});
  const gearF  = M(0xc9cccd, {roughness:0.6});
  const chrome = M(0xd8dcde, {roughness:0.25, metalness:0.5, flatShading:false});
  const metal  = M(0x55595b, {roughness:0.5, metalness:0.35, flatShading:false});
  const metalF = M(0x55595b, {roughness:0.5, metalness:0.35});
  const burnt  = M(0x3e3a37, {roughness:0.6, metalness:0.3, flatShading:false});
  const burntF = M(0x3e3a37, {roughness:0.6, metalness:0.3});
  const dark   = mats.dark, darkS = M(0x202224, SM);
  const rubber = M(0x1a1a1a, {roughness:0.95, flatShading:false});
  const glass  = M(0x34444a, {roughness:0.12, metalness:0.15, transparent:true, opacity:0.62, flatShading:false});
  const white  = M(0xe9e9e4, SM), whiteF = M(0xe9e9e4);
  const navR = M(0xd23a2a, {emissive:new THREE.Color(0x400a05), flatShading:false});
  const navG = M(0x2fbf55, {emissive:new THREE.Color(0x053a12), flatShading:false});
  const lampM = M(0xf8f6ee, {emissive:new THREE.Color(0x3a3a30), flatShading:false});
  const redF = M(0xb3261e), yellowF = M(0xd9b21c);
  const missileW = paint(0xe2e3df, SM), missileWF = paint(0xe2e3df);
  const missileG = paint(0x9ea4a6, SM);
  const tankM = paint(0x8a9194, SM);

  // ---------- generic helpers ----------
  const se = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2/n);
  // stations: [x, yc, zc, hw, hh, n] with x descending; Hermite interpolation per component
  function mkProf(st){
    const N = st.length;
    const slope = (i, c) => {
      const a = st[Math.max(0,i-1)], b = st[Math.min(N-1,i+1)];
      return (a[c]-b[c]) / (a[0]-b[0]);
    };
    return x => {
      if(x >= st[0][0]) return st[0].slice(1);
      if(x <= st[N-1][0]) return st[N-1].slice(1);
      let i = 0; while(x < st[i+1][0]) i++;
      const a = st[i], b = st[i+1], h = a[0]-b[0], t = (a[0]-x)/h;
      const t2=t*t, t3=t2*t, h00=2*t3-3*t2+1, h10=t3-2*t2+t, h01=-2*t3+3*t2, h11=t3-t2;
      const out = [];
      for(let c=1;c<6;c++) out.push(h00*a[c] + h10*(-h*slope(i,c)) + h01*b[c] + h11*(-h*slope(i+1,c)));
      return out;
    };
  }
  const sp = (P, th, lift=0) => [P[0] + (P[3]+lift)*se(Math.cos(th),P[4]), P[1] + (P[2]+lift)*se(Math.sin(th),P[4])];
  function loftGeo(prof, x0, x1, nx, th0, th1, ns, lift=0){
    const pos = [], idx = [];
    for(let i=0;i<=nx;i++){
      const x = x0 + (x1-x0)*i/nx, P = prof(x);
      for(let j=0;j<=ns;j++){ const [y,z] = sp(P, th0+(th1-th0)*j/ns, lift); pos.push(x,y,z); }
    }
    const W = ns+1;
    for(let i=0;i<nx;i++) for(let j=0;j<ns;j++){ const a=i*W+j, b=a+1, c=a+W, d=c+1; idx.push(a,c,b, b,c,d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx); g.computeVertexNormals();
    const uv = new Float32Array(pos.length/3*2); for(let i=0;i<uv.length/2;i++){ uv[i*2]=pos[i*3]; uv[i*2+1]=pos[i*3+1]+pos[i*3+2]; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv,2));
    return g;
  }
  const sPt = (prof, x, th, lift=0) => { const [y,z] = sp(prof(x), th, lift); return V3(x,y,z); };
  function sNrm(prof, x, th){
    const e = 0.01, a = sPt(prof,x,th), b = sPt(prof,x-e,th), c = sPt(prof,x,th+e);
    return new THREE.Vector3().crossVectors(b.sub(a), c.sub(a)).normalize();
  }
  // orient a mesh on a loft surface: local Y = surface normal, local X = along body
  function onSurf(mesh, prof, x, th, lift=0, spin=0){
    const p = sPt(prof,x,th,lift), n = sNrm(prof,x,th);
    const t = V3(1,0,0).sub(n.clone().multiplyScalar(n.x)).normalize();
    const b = new THREE.Vector3().crossVectors(t, n);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, n, b));
    if(spin) mesh.rotateY(spin);
    mesh.position.copy(p);
    return mesh;
  }
  const skin = (prof, x0, x1, th0, th1, lift, mat, nx=6, ns=6) => add(loftGeo(prof, x0, x1, nx, th0, th1, ns, lift), mat);

  // superellipse disc (in the y-z plane) facing +X (dir=1) or -X (dir=-1)
  function seDisc(hw, hh, n, dir=1, seg=28){
    const s = new THREE.Shape();
    for(let j=0;j<seg;j++){ const th=j/seg*2*PI; const y=hh*se(Math.cos(th),n), z=hw*se(Math.sin(th),n); j? s.lineTo(-z*dir, y) : s.moveTo(-z*dir, y); }
    const g = new THREE.ShapeGeometry(s); g.rotateY(dir*PI/2); return g;
  }

  // lifting surface: stations [{s, le, te, t}] by span s; map(x, off, s) -> Vector3 ; xa/xb pick chord sub-range
  const airfoil = u => 2.6*Math.sqrt(Math.max(0,Math.min(1,u)))*(1-Math.min(1,u));
  function stAt(st, s){
    if(s <= st[0].s) return st[0]; if(s >= st[st.length-1].s) return st[st.length-1];
    let i=0; while(s > st[i+1].s) i++;
    const a=st[i], b=st[i+1], k=(s-a.s)/(b.s-a.s);
    return {s, le:a.le+(b.le-a.le)*k, te:a.te+(b.te-a.te)*k, t:a.t+(b.t-a.t)*k};
  }
  function surfGeo(st, s0, s1, map, xa, xb, nu=8, minHalf=0.003){
    const ss = [s0, ...st.map(o=>o.s).filter(s => s > s0+1e-4 && s < s1-1e-4), s1];
    const rows = ss.map(s => {
      const o = stAt(st, s), A = xa(o), B = xb(o), top=[], bot=[];
      for(let v=0; v<=nu; v++){
        const x = A + (B-A)*v/nu, u = (o.le - x)/(o.le - o.te);
        const h = Math.max(minHalf, o.t*airfoil(u)/2);
        top.push(map(x, h, s)); bot.push(map(x, -h, s));
      }
      return {s, top, bot, A, B};
    });
    const pos = [];
    const tri = (a,b,c,out) => {
      const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
      if(n.lengthSq() < 1e-12) return;
      if(n.dot(out) < 0) pos.push(a.x,a.y,a.z, c.x,c.y,c.z, b.x,b.y,b.z); else pos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z);
    };
    for(let r=0;r<rows.length-1;r++){
      const R0=rows[r], R1=rows[r+1];
      for(let v=0;v<nu;v++){
        const upT = map(0,1,R0.s).sub(map(0,0,R0.s));
        tri(R0.top[v],R0.top[v+1],R1.top[v+1],upT); tri(R0.top[v],R1.top[v+1],R1.top[v],upT);
        const dn = upT.clone().negate();
        tri(R0.bot[v],R0.bot[v+1],R1.bot[v+1],dn); tri(R0.bot[v],R1.bot[v+1],R1.bot[v],dn);
      }
      const fA = V3(Math.sign(R0.A-R0.B),0,0), fB = fA.clone().negate();
      tri(R0.top[0],R0.bot[0],R1.bot[0],fA); tri(R0.top[0],R1.bot[0],R1.top[0],fA);
      tri(R0.top[nu],R0.bot[nu],R1.bot[nu],fB); tri(R0.top[nu],R1.bot[nu],R1.top[nu],fB);
    }
    [[rows[0], rows[1]], [rows[rows.length-1], rows[rows.length-2]]].forEach(([R, Ro]) => {
      const out = map(0,0,R.s).sub(map(0,0,Ro.s));
      const ring = [...R.top, ...R.bot.slice().reverse()], c = new THREE.Vector3();
      ring.forEach(p => c.add(p)); c.multiplyScalar(1/ring.length);
      for(let i=0;i<ring.length;i++) tri(c, ring[i], ring[(i+1)%ring.length], out);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.computeVertexNormals();
    return g;
  }
  // a stick between two points (cylinder)
  function rod(a, b, r, mat, seg=8){
    const d = b.clone().sub(a), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize());
    return m;
  }
  // a box spanning two points (long axis = local X)
  function bar(a, b, w, h, mat, bev=0.01){
    const d = b.clone().sub(a), L = d.length();
    const m = add(box(L, h, w, bev), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V3(1,0,0), d.normalize());
    return m;
  }

  // ======================================================================
  // FUSELAGE
  // ======================================================================
  const FUS = mkProf([
    [ 7.05, 1.70, 0, 0.025, 0.025, 2  ],
    [ 6.80, 1.71, 0, 0.17, 0.17, 2    ],
    [ 6.30, 1.73, 0, 0.32, 0.33, 2    ],
    [ 5.60, 1.76, 0, 0.45, 0.47, 2    ],
    [ 5.00, 1.79, 0, 0.52, 0.56, 2.1  ],
    [ 4.30, 1.82, 0, 0.55, 0.62, 2.3  ],
    [ 3.40, 1.85, 0, 0.56, 0.66, 2.5  ],
    [ 2.40, 1.88, 0, 0.57, 0.70, 2.6  ],
    [ 1.40, 1.92, 0, 0.62, 0.74, 2.8  ],
    [ 0.00, 1.93, 0, 0.66, 0.76, 3.0  ],
    [-1.80, 1.92, 0, 0.69, 0.74, 3.0  ],
    [-3.40, 1.88, 0, 0.69, 0.70, 2.8  ],
    [-4.80, 1.85, 0, 0.63, 0.62, 2.5  ],
    [-5.90, 1.82, 0, 0.55, 0.54, 2.2  ],
    [-6.70, 1.80, 0, 0.50, 0.49, 2.0  ],
    [-6.90, 1.80, 0, 0.485,0.475,2.0  ],
  ]);
  const X_RADOME = 5.05;
  add(loftGeo(FUS, 7.05, X_RADOME, 24, -PI, PI, 40), greyD).name = 'radome';
  add(loftGeo(FUS, X_RADOME, -6.9, 96, -PI, PI, 48), grey).name = 'fuselage';
  const tailCap = add(seDisc(0.485, 0.475, 2, -1), metal, -6.9, 1.80, 0);
  // fuselage half-width at a given height (for fitting things to the skin)
  function fusZ(x, y){
    const [yc,,hw,hh,n] = FUS(x); const c = (y-yc)/hh; if(Math.abs(c) >= 1) return 0;
    return hw * Math.pow(1 - Math.pow(Math.abs(c), n), 1/n);
  }
  function fusTopY(x){ const P = FUS(x); return P[0] + P[3]; }
  function fusBotY(x){ const P = FUS(x); return P[0] - P[3]; }

  // ---------- intakes (D-shaped, splitter plates, trunks fair into fuselage) ----------
  const INT = [1,-1].map(s => mkProf([
    [ 2.42, 1.63, s*0.86, 0.245, 0.40, 2.4 ],
    [ 2.34, 1.63, s*0.86, 0.265, 0.425,2.5 ],
    [ 1.50, 1.63, s*0.85, 0.285, 0.445,2.8 ],
    [ 0.00, 1.65, s*0.80, 0.295, 0.45, 3.0 ],
    [-1.80, 1.68, s*0.70, 0.28,  0.42, 3.0 ],
    [-3.20, 1.74, s*0.50, 0.20,  0.30, 2.8 ],
    [-3.90, 1.78, s*0.36, 0.12,  0.20, 2.5 ],
  ]));
  [1,-1].forEach((s,k) => {
    const P = INT[k];
    add(loftGeo(P, 2.42, -3.9, 60, -PI, PI, 40), grey).name = 'intake';
    // dark duct face
    const [yc,zc] = P(2.38);
    add(seDisc(0.235, 0.385, 2.4, 1), darkS, 2.38, yc, zc);
    // compressor face hint deep in duct
    add(seDisc(0.20, 0.33, 2.4, 1), M(0x2d2f31,SM), 2.30, yc, zc);
  });

  // ---------- canopy (one-piece, fitted to the fuselage) ----------
  const canStations = [[4.62,0.04,0.02],[4.20,0.28,0.18],[3.60,0.41,0.37],[2.85,0.45,0.45],[2.15,0.43,0.41],[1.55,0.34,0.27],[1.12,0.15,0.07]];
  function fitY(x, hw){ // height on fuselage where its half-width equals hw
    let lo = FUS(x)[0], hi = fusTopY(x);
    for(let i=0;i<30;i++){ const m=(lo+hi)/2; if(fusZ(x,m) > hw) lo = m; else hi = m; }
    return (lo+hi)/2;
  }
  const CAN = mkProf(canStations.map(([x, hw, rise]) => {
    const yb = fitY(x, hw*0.96) - 0.01; const top = fusTopY(x) + rise;
    return [x, yb, 0, hw, Math.max(0.02, top - yb), 2.2];
  }));
  add(loftGeo(CAN, 4.62, 1.12, 48, -PI/2, PI/2, 32), glass).name = 'canopy';

  // ======================================================================
  // WINGS, CANARDS, FIN
  // ======================================================================
  const YW = 1.55;
  const WING = [ {s:0.55, le:-0.25, te:-5.52, t:0.24}, {s:2.50, le:-2.255, te:-5.32, t:0.135}, {s:2.52, le:-2.19, te:-5.32, t:0.134}, {s:4.00, le:-3.80, te:-5.16, t:0.06} ];
  const ELEV = 0.72; // elevon chord
  const wMap = s => (x, off, sp) => V3(x, YW + off, s*sp);
  [1,-1].forEach(s => {
    const map = wMap(s);
    add(surfGeo(WING, 0.55, 0.98, map, o=>o.le, o=>o.te, 10), greyF).name = 'wingRoot';
    add(surfGeo(WING, 0.98, 3.86, map, o=>o.le, o=>o.te+ELEV, 10), greyF).name = 'wing';
    add(surfGeo(WING, 3.86, 4.00, map, o=>o.le, o=>o.te, 10), greyF).name = 'wingTip';
    // elevons (inboard / outboard)
    [[1.0,2.45],[2.55,3.84]].forEach(([a,b]) => {
      add(surfGeo(WING, a, b, map, o=>o.te+ELEV-0.005, o=>o.te, 4), panelF).name = 'elevon';
    });
  });
  // canards (all-moving, on the intake trunks)
  const CAN_ST = [ {s:0.90, le:1.58, te:0.08, t:0.09}, {s:2.02, le:0.56, te:-0.03, t:0.035} ];
  const YC = 1.97;
  [1,-1].forEach(s => {
    add(surfGeo(CAN_ST, 0.90, 2.02, (x,off,sp) => V3(x, YC+off, s*sp), o=>o.le, o=>o.te, 8), greyF).name = 'canard';
  });
  // fin + rudder
  const FIN = [ {s:2.10, le:-3.05, te:-7.02, t:0.24}, {s:2.55, le:-3.80, te:-6.97, t:0.20}, {s:4.55, le:-5.86, te:-6.84, t:0.08} ];
  const fMap = (x, off, sp) => V3(x, sp, off);
  add(surfGeo(FIN, 2.10, 2.62, fMap, o=>o.le, o=>o.te, 10), greyF).name = 'finRoot';
  add(surfGeo(FIN, 2.62, 4.42, fMap, o=>o.le, o=>o.te+0.62, 10), greyF).name = 'fin';
  add(surfGeo(FIN, 4.42, 4.55, fMap, o=>o.le, o=>o.te, 10), greyF).name = 'finTip';
  add(surfGeo(FIN, 2.64, 4.41, fMap, o=>o.te+0.615, o=>o.te, 4), panelF).name = 'rudder';

  // ======================================================================
  // ENGINE NOZZLE (GE F414G)
  // ======================================================================
  const NY = 1.80;
  add(cyl(0.488, 0.488, 0.12, 32), metal, -6.95, NY, 0).rotation.z = PI/2;
  const NP = 24;
  for(let i=0;i<NP;i++){
    const ph = i/NP*2*PI;
    const r = 0.445;
    const p = add(box(0.62, 0.035, 0.125, 0.008), burntF, -7.28, NY + r*Math.cos(ph), r*Math.sin(ph));
    p.rotation.set(ph, 0, 0.09, 'XYZ');
    const q = add(box(0.58, 0.03, 0.08, 0.006), metalF, -7.27, NY + (r-0.035)*Math.cos(ph+PI/NP), (r-0.035)*Math.sin(ph+PI/NP));
    q.rotation.set(ph+PI/NP, 0, 0.09, 'XYZ');
  }
  add(seDisc(0.43, 0.43, 2, -1), M(0x181818,SM), -7.0, NY, 0);
  const cone = add(cyl(0.02, 0.17, 0.3, 16), burnt, -7.12, NY, 0); cone.rotation.z = PI/2;

  // one surface (top +1 / bottom -1) of a lifting surface, lifted off the skin: panels, bay openings, bands
  function surfSkin(st, s0, s1, map, xa, xb, side, lift, mat, nu=4, nsub=2){
    const ss = []; for(let i=0;i<=nsub;i++) ss.push(s0 + (s1-s0)*i/nsub);
    const pos = [];
    const rows = ss.map(s => { const o = stAt(st, s), A = xa(o), B = xb(o), r = [];
      for(let v=0; v<=nu; v++){ const x = A+(B-A)*v/nu, u=(o.le-x)/(o.le-o.te); r.push(map(x, side*(Math.max(0.003, o.t*airfoil(u)/2)+lift), s)); }
      return r; });
    const out = map(0, side, ss[0]).sub(map(0, 0, ss[0]));
    for(let r=0;r<rows.length-1;r++) for(let v=0;v<nu;v++){
      [[rows[r][v], rows[r][v+1], rows[r+1][v+1]], [rows[r][v], rows[r+1][v+1], rows[r+1][v]]].forEach(([a,b,c]) => {
        const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
        if(n.lengthSq() < 1e-12) return;
        if(n.dot(out) < 0) pos.push(a.x,a.y,a.z, c.x,c.y,c.z, b.x,b.y,b.z); else pos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z);
      });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals();
    return add(g, mat);
  }
  const thickAt = (st, s, x) => { const o = stAt(st, s), u = (o.le - x)/(o.le - o.te); return o.t*airfoil(u); };
  const wingBot = (x, z) => YW - thickAt(WING, Math.abs(z), x)/2;
  const wingTop = (x, z) => YW + thickAt(WING, Math.abs(z), x)/2;
  function lathe(pr, mat, seg=20){ // pr: [[r, x]...] around the X axis
    const g = new THREE.LatheGeometry(pr.map(([r,x]) => new THREE.Vector2(Math.max(r,0.0005), x)), seg); g.rotateZ(-PI/2);
    return g;
  }
  // thin fin (plan polygon in local (x,h)), extruded thickness th; returns geometry lying in x-y plane
  function finGeo(pts, th){
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, {depth:th, bevelEnabled:false}); g.translate(0,0,-th/2); return g;
  }

  // ======================================================================
  // LANDING GEAR  (model ground plane is y = GY; the viewer drops the model so the tyres sit at 0)
  // ======================================================================
  const GY = 0.12;
  function wheel(x, y, z, R, W, hubR, out){
    const g = group(x, y, z);
    const prof = [[hubR*0.95,-W/2],[R-0.05,-W/2],[R-0.018,-W/2+0.022],[R-0.004,-W/4],[R-0.004,W/4],[R-0.018,W/2-0.022],[R-0.05,W/2],[hubR*0.95,W/2]];
    const tg = new THREE.LatheGeometry(prof.map(([r,a]) => new THREE.Vector2(r,a)), 32); tg.rotateX(PI/2);
    add(tg, rubber, 0,0,0, g).name = 'tyre';
    [-W*0.22, 0, W*0.22].forEach(zz => { const t = add(cyl(R, R, W*0.13, 32), rubber, 0,0,zz, g); t.rotation.x = PI/2; t.name='tread'; });
    const hub = add(cyl(hubR, hubR, W*1.02, 20), gearM, 0,0,0, g); hub.rotation.x = PI/2;
    const rim = add(new THREE.TorusGeometry(hubR*0.98, 0.012, 6, 24), metal, 0,0,out*W*0.51, g);
    const cap = add(cyl(hubR*0.42, hubR*0.5, 0.05, 14), metal, 0,0,out*(W*0.51+0.02), g); cap.rotation.x = PI/2;
    for(let i=0;i<8;i++){ const a=i/8*2*PI; const b = add(cyl(0.013,0.013,0.03,6), metal, Math.cos(a)*hubR*0.68, Math.sin(a)*hubR*0.68, out*(W*0.51+0.012), g); b.rotation.x = PI/2; }
    const brake = add(cyl(hubR*0.8, hubR*0.8, 0.05, 16), metal, 0,0,-out*(W*0.51+0.02), g); brake.rotation.x = PI/2;
    return g;
  }
  // --- nose gear: twin wheels, steerable, taxi lights, side doors ---
  const NGX = 3.70, NR = 0.235, NAY = GY + NR;
  const nTop = fusBotY(3.53);
  rod(V3(3.53, nTop+0.14, 0), V3(3.63, 0.78, 0), 0.075, gearM, 12).name = 'noseStrut';
  rod(V3(3.62, 0.84, 0), V3(NGX, NAY, 0), 0.052, chrome, 12).name = 'nosePiston';
  add(cyl(0.095,0.095,0.08,14), gearM, 3.59, 1.02, 0).name = 'steerCollar';
  add(cyl(0.085,0.085,0.07,14), metal, 3.63, 0.80, 0);
  rod(V3(NGX, NAY, -0.25), V3(NGX, NAY, 0.25), 0.035, gearM, 10);
  add(box(0.16,0.1,0.12,0.02), gearM, NGX, NAY+0.02, 0);
  bar(V3(3.65, 0.80, 0), V3(3.80, 0.63, 0), 0.05, 0.03, metalF);
  bar(V3(3.80, 0.63, 0), V3(3.70, 0.45, 0), 0.05, 0.03, metalF);
  rod(V3(3.60, 0.96, 0), V3(2.98, fusBotY(2.98)+0.06, 0), 0.03, gearM, 8).name = 'noseDragBrace';
  // taxi / landing lights on a bracket
  add(box(0.16, 0.05, 0.22, 0.01), gearF, 3.67, 0.93, 0);
  [-0.07, 0.07].forEach(z => {
    const l = add(cyl(0.045,0.045,0.06,12), gearM, 3.77, 0.93, z); l.rotation.z = PI/2;
    const f = add(cyl(0.036,0.036,0.012,12), lampM, 3.80, 0.93, z); f.rotation.z = PI/2;
  });
  [-0.17, 0.17].forEach(z => wheel(NGX, NAY, z, NR, 0.14, 0.12, Math.sign(z)));
  // nose bay opening + side doors
  skin(FUS, 3.93, 2.78, PI-0.30, PI+0.30, 0.004, darkS, 4, 6).name = 'noseBay';
  [-1,1].forEach(s => {
    const zz = s*0.205, top = FUS(3.38)[0] - FUS(3.38)[3]*0.95;
    const d = add(box(1.08, 0.34, 0.022, 0.008), panelF, 3.36, top-0.15, zz); d.name='noseDoor';
    [2.98, 3.73].forEach(x => add(box(0.06,0.06,0.05,0.01), metalF, x, top+0.0, zz));
  });

  // --- main gear: single wheels, wide track (Gripen E gear in the intake trunks / wing roots) ---
  const MGX = -2.20, MR = 0.33, MZ = 1.20, MAY = GY + MR;
  [1,-1].forEach(s => {
    const zt = s*MZ;
    rod(V3(MGX+0.05, wingBot(MGX, MZ)+0.06, zt), V3(MGX+0.02, 0.86, zt), 0.085, gearM, 12).name = 'mainStrut';
    rod(V3(MGX+0.02, 0.92, zt), V3(MGX, MAY, zt), 0.06, chrome, 12).name = 'mainPiston';
    add(cyl(0.1,0.1,0.07,14), metal, MGX+0.02, 0.88, zt);
    rod(V3(MGX, MAY, s*(MZ-0.06)), V3(MGX, MAY, s*(MZ+0.22)), 0.045, gearM, 10);
    add(box(0.17,0.12,0.12,0.02), gearM, MGX, MAY+0.03, zt);
    bar(V3(MGX-0.02, 0.88, zt), V3(MGX-0.18, 0.70, zt), 0.05, 0.035, metalF);
    bar(V3(MGX-0.18, 0.70, zt), V3(MGX-0.02, 0.52, zt), 0.05, 0.035, metalF);
    const iz = INT[s>0?0:1](MGX); // intake section here
    rod(V3(MGX+0.03, 1.02, zt), V3(MGX+0.03, iz[0]-iz[3]*0.8, iz[1]), 0.035, gearM, 8).name = 'sideBrace';
    rod(V3(MGX+0.04, 1.18, zt), V3(MGX+0.67, wingBot(MGX+0.67, MZ)+0.03, zt), 0.035, gearM, 8).name = 'dragBrace';
    rod(V3(MGX+0.1, 1.4, zt+s*0.05), V3(MGX+0.04, MAY+0.08, zt+s*0.07), 0.009, darkS, 5).name = 'brakeLine';
    wheel(MGX, MAY, s*(MZ+0.19), MR, 0.21, 0.17, s);
    // main bay opening (wing underside) and doors
    surfSkin(WING, 0.92, 1.38, (x,off,sp) => V3(x, YW+off, s*sp), o => MGX+0.67, o => MGX-0.58, -1, 0.004, darkS, 3, 2).name = 'mainBay';
    const dTop = wingBot(MGX+0.07, 0.95) + 0.03;
    add(box(1.28, 0.46, 0.026, 0.008), panelF, MGX+0.07, dTop-0.23, s*0.93).name = 'mainDoor';
    [MGX+0.62,MGX-0.43].forEach(x => add(box(0.07,0.06,0.05,0.01), metalF, x, dTop-0.02, s*0.93));
    const ld = add(box(0.42, 0.5, 0.024, 0.008), panelF, MGX+0.15, 1.17, zt+s*0.1); ld.name = 'legDoor';
  });
  // ======================================================================
  // STORES: pylons, Meteor x4, IRIS-T x2 (wingtip rails), drop tanks x3, Litening pod
  // ======================================================================
  function pylon(x0, x1, z, depth, w=0.09, yTopFn=wingBot){
    const yt = Math.max(yTopFn(x0,z), yTopFn(x1,z)) + 0.07, yb = Math.min(yTopFn(x0,z), yTopFn(x1,z)) - depth;
    const L = x0 - x1;
    const pts = [[x0, yt], [x1, yt], [x1+0.08*L, yb+0.04], [x1+0.14*L, yb], [x0-0.18*L, yb], [x0-0.06*L, yb+0.07]];
    const m = extrude(pts.map(p=>[p[0],p[1]]), w, greyF, z, K.root, 0.02); m.name = 'pylon';
    return yb;
  }
  const extrude = K.extrude;
  // sway braces + lugs between a pylon bottom and a store top
  function swayBraces(x, z, yb, r, spread=0.55){
    [x+spread/2, x-spread/2].forEach(xx => [-1,1].forEach(k => {
      const a = V3(xx, yb+0.01, z+k*0.03), b = V3(xx, yb-0.06, z+k*(r*0.55));
      rod(a, b, 0.012, metal, 5);
      add(box(0.05, 0.02, 0.04, 0.006), metalF, b.x, b.y, b.z);
    }));
  }
  function meteor(x, y, z, rollDeg=45){
    const g = group(x, y, z); const R = 0.089;
    add(cyl(R, R, 2.70, 18), missileG, 0.05, 0, 0, g).rotation.z = PI/2;
    add(lathe([[0,1.98],[0.03,1.94],[0.06,1.82],[0.08,1.62],[R,1.40],[R,1.38]], missileG, 18), missileG, 0,0,0, g);
    add(new THREE.SphereGeometry(0.012,6,4), dark, 1.98, 0, 0, g);
    add(cyl(R*1.01, R*1.01, 0.035, 18), lineM, 1.0, 0,0, g).rotation.z = PI/2;
    add(cyl(R*1.01, R*1.01, 0.035, 18), lineM, -0.2, 0,0, g).rotation.z = PI/2;
    add(cyl(R*0.85, R*0.8, 0.06, 16), darkS, -1.32, 0,0, g).rotation.z = PI/2;
    // ramjet intakes, two ventral at +-45 deg
    [-1,1].forEach(k => {
      const a = PI + k*0.62, yy = Math.cos(a)*(R+0.03), zz = Math.sin(a)*(R+0.03);
      const it = add(box(0.95, 0.07, 0.1, 0.015), missileG, -0.55, yy, zz, g); it.rotation.x = -a+PI;
      const mouth = add(box(0.02, 0.05, 0.075, 0.004), darkS, -0.075, yy*1.02, zz*1.02, g); mouth.rotation.x = -a+PI;
      const ramp = add(box(0.25, 0.04, 0.08, 0.01), missileG, 0.02, yy*0.9, zz*0.9, g); ramp.rotation.set(-a+PI, 0, -0.18);
    });
    // four clipped-delta tail fins (x configuration)
    for(let i=0;i<4;i++){
      const a = PI/4 + i*PI/2;
      const f = add(finGeo([[0,0],[0.32,0],[0.2,0.15],[0.04,0.15]], 0.012), missileWF, -1.25, 0, 0, g);
      f.rotation.set(a - PI/2, 0, 0); // fin plane radial
      f.position.set(-1.28, 0, 0); f.translateY(R*0.9);
    }
    // seeker cover remove-before-flight streamer
    return g;
  }
  function irisT(x, y, z){
    const g = group(x, y, z); const R = 0.0635;
    add(cyl(R, R, 2.45, 16), missileW, -0.12, 0, 0, g).rotation.z = PI/2;
    add(lathe([[0,1.35],[0.035,1.33],[0.055,1.27],[R,1.15],[R,1.10]], missileW, 16), missileW, 0,0,0, g);
    add(new THREE.SphereGeometry(0.034, 12, 8, 0, 2*PI, 0, PI/2), M(0x2b3a40,{roughness:0.1, flatShading:false}), 1.335, 0, 0, g).rotation.z = -PI/2;
    add(cyl(R*1.02, R*1.02, 0.03, 16), yellowF, 0.95, 0,0, g).rotation.z = PI/2;
    add(cyl(R*1.02, R*1.02, 0.03, 16), lineM, 0.2, 0,0, g).rotation.z = PI/2;
    add(cyl(R*0.8, R*0.75, 0.05, 12), darkS, -1.36, 0,0, g).rotation.z = PI/2;
    for(let i=0;i<4;i++){
      const a = PI/4 + i*PI/2;
      const st = add(finGeo([[0,0],[1.05,0],[0.95,0.035],[0.1,0.035]], 0.008), missileWF, 0, 0, 0, g);
      st.rotation.set(a - PI/2, 0, 0); st.position.set(-0.6, 0, 0); st.translateY(R*0.9);
      const tf = add(finGeo([[0,0],[0.17,0],[0.12,0.11],[0.02,0.11]], 0.01), missileWF, 0, 0, 0, g);
      tf.rotation.set(a - PI/2, 0, 0); tf.position.set(-1.32, 0, 0); tf.translateY(R*0.9);
    }
    return g;
  }
  function dropTank(x, y, z, L=3.6, R=0.27){
    const pr = [[0, L/2], [R*0.35, L/2-0.12], [R*0.7, L/2-0.42], [R*0.95, L/2-0.85], [R, L/2-1.2], [R, -L/2+1.1], [R*0.92, -L/2+0.6], [R*0.6, -L/2+0.2], [R*0.18, -L/2+0.02], [0, -L/2]];
    const g = group(x, y, z);
    add(lathe(pr, tankM, 24), tankM, 0,0,0, g).name = 'dropTank';
    add(cyl(R*1.005, R*1.005, 0.025, 24), lineM, L/2-1.2, 0, 0, g).rotation.z = PI/2;
    add(cyl(R*1.005, R*1.005, 0.025, 24), lineM, -L/2+1.1, 0, 0, g).rotation.z = PI/2;
    add(cyl(0.035,0.035,0.03,10), metal, 0.4, R-0.005, 0, g);
    return g;
  }
  // inboard wing stations: drop tanks
  [1,-1].forEach(s => {
    const z = s*1.86;
    const yb = pylon(-2.15, -4.25, z, 0.24, 0.1);
    swayBraces(-3.2, z, yb, 0.27, 0.8);
    dropTank(-3.15, yb - 0.27 + 0.015, z);
  });
  // mid and outer wing stations: Meteor on launch rails
  [[2.66, -2.70, -4.35, -3.40], [3.36, -3.45, -4.85, -3.85]].forEach(([zz, x0, x1, xm]) => [1,-1].forEach(s => {
    const z = s*zz;
    const yb = pylon(x0, x1, z, 0.2, 0.085);
    const rail = add(box(2.1, 0.07, 0.075, 0.015), greyF, (x0+x1)/2, yb-0.03, z); rail.name = 'launchRail';
    add(box(0.25, 0.04, 0.06, 0.01), metalF, (x0+x1)/2 + 0.9, yb-0.075, z);
    add(box(0.25, 0.04, 0.06, 0.01), metalF, (x0+x1)/2 - 0.9, yb-0.075, z);
    meteor(xm, yb - 0.07 - 0.089, z);
  }));
  // wingtip launch rails with IRIS-T
  [1,-1].forEach(s => {
    const z = s*4.07;
    const rail = add(box(2.3, 0.11, 0.12, 0.02), greyF, -4.35, YW - 0.01, z); rail.name = 'tipRail';
    add(box(0.7, 0.06, 0.1, 0.02), greyF, -3.35, YW - 0.03, z);  // rail nose fairing
    const ns = add(cyl(0.0, 0.055, 0.25, 10), greyF, -3.1, YW - 0.03, z); ns.rotation.z = -PI/2;
    add(box(2.0, 0.04, 0.07, 0.01), metalF, -4.4, YW - 0.08, z);
    irisT(-4.35, YW - 0.08 - 0.064, z);
  });
  // centreline tank
  { const yb = pylon(-0.95, -3.1, 0, 0.17, 0.12, (x) => fusBotY(x));
    swayBraces(-2.0, 0, yb, 0.27, 0.8);
    dropTank(-2.0, yb - 0.27 + 0.015, 0, 3.4, 0.27); }
  // Litening targeting pod on the right intake station
  { const pz = 0.80, px0 = 0.95, px1 = -0.55;
    const ybot = x => { const P = INT[0](x); return P[0] - P[3]*0.97; };
    const yb = pylon(px0, px1, pz, 0.14, 0.1, ybot);
    const g = group(0.2, yb - 0.2 + 0.015, pz);
    add(cyl(0.2, 0.2, 1.7, 20), M(0x6b7174, SM), 0, 0, 0, g).rotation.z = PI/2;
    add(lathe([[0.2,-0.85],[0.17,-1.02],[0.08,-1.12],[0,-1.14]], M(0x6b7174,SM), 20), M(0x6b7174,SM), 0,0,0, g);
    add(cyl(0.2, 0.2, 0.08, 20), lineM, 0.88, 0, 0, g).rotation.z = PI/2;
    const head = add(new THREE.SphereGeometry(0.19, 20, 14), M(0x5c6265, SM), 1.0, 0, 0, g);
    const win = add(box(0.06, 0.16, 0.14, 0.02), M(0x2f4a52,{roughness:0.1}), 1.17, -0.02, 0, g);
    [-1,1].forEach(k => { const f = add(finGeo([[0,0],[0.3,0],[0.22,0.12],[0.05,0.12]], 0.015), M(0x6b7174), -0.82, 0, k*0.12, g); f.rotation.x = k*PI*0.75; f.translateY(0.17); });
  }
  // ======================================================================
  // INTAKE DETAIL: splitter plates, diverters, lips, bleed grilles, aux doors, canard pivots
  // ======================================================================
  [1,-1].forEach((s,k) => {
    const P = INT[k];
    const sp = extrude([[2.64,2.03],[2.64,1.25],[2.30,1.21],[1.75,1.30],[1.75,1.98],[2.30,2.07]], 0.02, panelF, s*0.574, K.root, 0.006); sp.name = 'splitter';
    [1.40, 1.88].forEach(y => { const d = add(box(0.55, 0.05, 0.06, 0.01), panelF, 2.2, y, s*0.55); d.name = 'diverter'; });
    skin(P, 2.425, 2.36, -PI, PI, 0.004, lineM, 2, 40).name = 'intakeLip';
    // boundary-layer bleed grille on the inboard top of the trunk
    skin(P, 1.95, 1.55, -s*0.62, -s*0.30, 0.004, darkS, 2, 3);
    for(let i=0;i<5;i++) onSurf(add(box(0.025, 0.02, 0.15, 0.004), panelF), P, 1.92 - i*0.085, -s*0.46, 0.006);
    // auxiliary inlet doors (closed), outer side
    [[1.92,1.62],[1.55,1.25]].forEach(([a,b]) => {
      skin(P, a, b, s*1.42, s*1.44, 0.004, lineM, 2, 1); skin(P, a, b, s*1.88, s*1.90, 0.004, lineM, 2, 1);
      skin(P, a, a-0.02, s*1.42, s*1.90, 0.004, lineM, 1, 3); skin(P, b+0.02, b, s*1.42, s*1.90, 0.004, lineM, 1, 3);
    });
    // trunk panel lines
    [0.9, -0.4, -1.6].forEach(x => skin(P, x, x-0.022, s*0.6, s*2.6, 0.003, lineM, 1, 10));
    // canard pivot fairing
    const pf = add(new THREE.SphereGeometry(0.12, 14, 10), grey, 0.75, YC, s*1.0); pf.scale.set(2.6, 0.75, 0.9); pf.name = 'canardPivot';
    // nav lights at the trunk front (red port / green starboard)
    onSurf(add(new THREE.SphereGeometry(0.035, 10, 6, 0, 2*PI, 0, PI/2), s>0?navG:navR), P, 2.15, s*1.57, 0.0);
    // number plate (team colour) on the trunk side
    skin(P, 0.35, -0.55, s*1.35, s*1.75, 0.006, team, 3, 3).name = 'teamPlate';
  });

  // ======================================================================
  // CANOPY FRAME, COCKPIT, NOSE SENSORS
  // ======================================================================
  const frame = M(0x3d4245, SM);
  [1,-1].forEach(s => { const a = s*PI/2; skin(CAN, 4.55, 1.16, a - s*0.16, a, 0.012, frame, 30, 2).name = 'canopySill'; });
  skin(CAN, 1.30, 1.14, -PI/2, PI/2, 0.014, frame, 2, 24).name = 'canopyRearFrame';
  skin(CAN, 4.62, 4.48, -PI/2, PI/2, 0.012, frame, 2, 16).name = 'canopyNoseFrame';
  add(box(0.2, 0.08, 0.14, 0.02), frame, 1.0, fusTopY(1.0)+0.02, 0).name = 'canopyHinge';
  // cockpit interior (seen through the canopy)
  { const yb = fusTopY(2.6);
    add(box(0.28, 0.5, 0.46, 0.04), M(0x2e3236,SM), 2.38, yb-0.02, 0).name = 'seat';
    add(box(0.16, 0.16, 0.32, 0.03), M(0x3a3f43,SM), 2.30, yb+0.27, 0).name = 'seatHead';
    const yh = add(new THREE.TorusGeometry(0.05, 0.011, 6, 12, PI), yellowF, 2.30, yb+0.34, 0); yh.rotation.y = PI/2;
    [-1,1].forEach(k => add(box(0.8, 0.12, 0.12, 0.02), M(0x2a2d30,SM), 2.75, yb+0.02, k*0.3));
    add(box(0.25, 0.14, 0.6, 0.03), M(0x26292b,SM), 3.42, yb+0.05, 0).name = 'coaming';
    const hud = add(box(0.02, 0.16, 0.18, 0.004), M(0x5e8a72,{roughness:0.1, transparent:true, opacity:0.5}), 3.5, yb+0.22, 0); hud.rotation.z = 0.35;
    add(box(0.05, 0.05, 0.2, 0.01), frame, 3.55, yb+0.13, 0);
  }
  // pitot boom with probe vanes
  rod(V3(6.98, 1.70, 0), V3(7.50, 1.70, 0), 0.022, metal, 10).name = 'pitot';
  rod(V3(7.48, 1.70, 0), V3(7.62, 1.70, 0), 0.011, chrome, 8);
  [[0,1],[1,0]].forEach(([a,b]) => add(box(0.06, 0.004+0.05*a, 0.004+0.05*b, 0.002), metalF, 7.32, 1.70, 0));
  // AoA vanes and side probes on the nose
  [1,-1].forEach(s => {
    const b = onSurf(add(cyl(0.025,0.03,0.02,10), metal), FUS, 5.75, s*1.45, 0.0);
    const v = onSurf(add(box(0.09, 0.008, 0.05, 0.003), metalF), FUS, 5.73, s*1.45, 0.025); v.name = 'aoaVane';
    const pb = onSurf(add(cyl(0.02,0.025,0.02,8), metal), FUS, 4.95, s*1.85, 0.0);
    const pp = onSurf(add(box(0.12, 0.012, 0.012, 0.003), chrome), FUS, 4.98, s*1.85, 0.03);
  });
  // Skyward-G IRST ahead of the windscreen (starboard of centre)
  { const b = onSurf(add(cyl(0.1, 0.13, 0.08, 16), greyD), FUS, 4.92, 0.28, 0.0); b.name = 'irstBase';
    const ball = onSurf(add(new THREE.SphereGeometry(0.095, 16, 10, 0, 2*PI, 0, PI/2), M(0x2b3a42,{roughness:0.08, flatShading:false})), FUS, 4.92, 0.28, 0.05); ball.name = 'irst'; }
  // radome joint fasteners
  for(let i=0;i<18;i++){ const th = -PI + i/18*2*PI; onSurf(add(cyl(0.012,0.012,0.012,6), lineM), FUS, 5.0, th, 0.002); }
  // retracted refuelling probe door (port side) and probe tip
  skin(FUS, 4.35, 2.55, -1.70, -1.66, 0.004, lineM, 8, 1); skin(FUS, 4.35, 2.55, -1.96, -1.92, 0.004, lineM, 8, 1);
  skin(FUS, 4.37, 4.33, -1.96, -1.66, 0.004, lineM, 1, 2);
  onSurf(add(cyl(0.04,0.05,0.04,10), metal), FUS, 4.28, -1.81, 0.0).name = 'probeTip';
  // gun port (BK-27, under the port intake trunk)
  { const P = INT[1];
    const bl = onSurf(add(new THREE.SphereGeometry(0.09, 12, 8), grey), P, 0.2, PI+0.55, -0.02); bl.scale.set(3.2, 0.9, 1.0); bl.name = 'gunFairing';
    onSurf(add(cyl(0.035,0.035,0.06,10), darkS), P, 0.48, PI+0.55, 0.035).rotation.z = 0;
    skin(P, 0.75, 0.25, PI+0.35, PI+0.75, 0.003, panelM, 3, 3).name = 'gunBlastPanel'; }

  // ======================================================================
  // FUSELAGE PANELS, LINES, ANTENNAS, VENTS, AIRBRAKES, LIGHTS
  // ======================================================================
  [5.05, 4.70, 0.95, -0.30, -1.50, -2.70, -3.90, -5.00, -5.90, -6.50].forEach(x => skin(FUS, x, x-0.022, -PI, PI, 0.003, lineM, 1, 48).name = 'panelLine');
  [0.52, -0.52].forEach(th => skin(FUS, 0.9, -6.4, th-0.011, th+0.011, 0.003, lineM, 40, 1).name = 'panelLine');
  [PI-0.35, PI+0.35].forEach(th => skin(FUS, 4.5, -6.4, th-0.011, th+0.011, 0.003, lineM, 40, 1).name = 'panelLine');
  const panelsSide = [[4.62,4.12,1.36,1.76],[4.05,3.35,1.62,2.15],[-0.55,-1.35,0.62,1.0],[-1.7,-2.5,0.62,1.0],[-2.85,-3.7,0.66,1.04],[-4.1,-4.85,1.36,1.7],[-5.1,-5.8,0.62,1.0],[-0.4,-1.3,2.55,2.9],[-2.0,-2.9,2.55,2.9]];
  const fastener = (prof, x, th) => onSurf(add(cyl(0.011,0.011,0.012,6), lineM), prof, x, th, 0.004);
  function panel(prof, x0, x1, t0, t1, mat=panelM){
    skin(prof, x0, x1, t0, t1, 0.003, mat, 3, 3).name = 'panel';
    const xm = (x0+x1)/2, tm = (t0+t1)/2, ix = (x0-x1)*0.1, it = (t1-t0)*0.12;
    [[x0-ix,t0+it],[x0-ix,t1-it],[x1+ix,t0+it],[x1+ix,t1-it],[xm,t0+it],[xm,t1-it]].forEach(([x,t]) => fastener(prof, x, t));
  }
  [1,-1].forEach(s => panelsSide.forEach(([a,b,c,d]) => panel(FUS, a, b, s*Math.min(c,d), s*Math.max(c,d))));
  [[0.70,0.05],[-0.45,-1.25],[-1.6,-2.35],[-2.55,-3.05]].forEach(([a,b]) => panel(FUS, a, b, -0.3, 0.3));
  [[2.55,1.95],[0.6,-0.6],[-3.4,-4.4],[-4.7,-5.6]].forEach(([a,b]) => panel(FUS, a, b, PI-0.28, PI+0.28));
  // blade antennas (UHF/VHF, datalink, IFF, GPS) on spine and belly
  function blade(prof, x, th, h, L, mat=greyD){
    const g = finGeo([[0,0],[L,0],[L*0.55,h],[L*0.25,h]], 0.018);
    const m = add(g, mat); onSurf(m, prof, x, th, -0.01); m.translateX(-L/2);
    onSurf(add(box(L*1.05, 0.012, 0.06, 0.004), lineM), prof, x, th, 0.0);
    return m;
  }
  blade(FUS, 0.55, 0, 0.18, 0.32); blade(FUS, -2.35, 0, 0.13, 0.26); blade(FUS, -4.3, 0, 0.1, 0.22);
  blade(FUS, 2.4, PI, 0.15, 0.28); blade(FUS, -0.95, PI, 0.12, 0.24); blade(FUS, -4.0, PI, 0.18, 0.3); blade(FUS, 4.75, PI, 0.1, 0.2);
  // flat SATCOM/GPS domes on the spine (Gripen E)
  [[-0.05,0.0],[-1.0,0.22],[-1.0,-0.22],[-3.3,0.0]].forEach(([x,th]) => { const d = onSurf(add(new THREE.SphereGeometry(0.09,14,8,0,2*PI,0,PI/2), greyD), FUS, x, th, -0.01); d.scale.y = 0.35; });
  // heat-exchanger louvres on the spine
  [1,-1].forEach(s => {
    skin(FUS, -1.3, -1.82, s*0.18, s*0.42, 0.003, darkS, 2, 3);
    for(let i=0;i<7;i++) onSurf(add(box(0.025, 0.02, 0.2, 0.004), panelF), FUS, -1.34 - i*0.075, s*0.30, 0.006);
  });
  // ram-air scoop at the fin root
  { const sc = onSurf(add(box(0.45, 0.14, 0.2, 0.03), grey), FUS, -2.9, 0, 0.02); sc.name = 'finRootScoop';
    onSurf(add(box(0.02, 0.1, 0.15, 0.004), darkS), FUS, -2.67, 0, 0.04); }
  // airbrakes on the rear fuselage sides (closed) with hinge and actuator fairings
  [1,-1].forEach(s => {
    skin(FUS, -5.62, -6.45, s*1.5, s*1.92, 0.008, panelM, 4, 4).name = 'airbrake';
    onSurf(add(box(0.12, 0.04, 0.12, 0.01), metalF), FUS, -5.59, s*1.71, 0.01);
    onSurf(add(box(0.5, 0.05, 0.08, 0.015), panelF), FUS, -5.32, s*1.71, 0.01);
    // formation light strips
    onSurf(add(box(0.38, 0.012, 0.05, 0.004), M(0xc8e8b0,{emissive:new THREE.Color(0x1a2a10)})), FUS, 4.0, s*1.48, 0.004);
    onSurf(add(box(0.38, 0.012, 0.05, 0.004), M(0xc8e8b0,{emissive:new THREE.Color(0x1a2a10)})), FUS, -5.5, s*1.48, 0.004);
    // static ports and small vents
    [4.5, 4.4].forEach(x => onSurf(add(cyl(0.022,0.022,0.01,8), lineM), FUS, x, s*1.3, 0.003));
    [[-3.3,1.55],[-3.55,1.55],[-0.9,1.15],[2.0,1.95],[-6.2,1.7]].forEach(([x,t]) => onSurf(add(box(0.12, 0.02, 0.05, 0.006), darkS), FUS, x, s*t, 0.003));
    // NACA ducts on the rear fuselage
    onSurf(add(finGeo([[0,-0.03],[0.28,-0.06],[0.28,0.06],[0,0.03]], 0.01), darkS), FUS, -4.35, s*1.15, 0.0).rotation.x += PI/2;
  });
  // anti-collision beacons
  onSurf(add(new THREE.SphereGeometry(0.045,10,6,0,2*PI,0,PI/2), navR), FUS, -1.95, 0, 0.0);
  onSurf(add(new THREE.SphereGeometry(0.045,10,6,0,2*PI,0,PI/2), navR), FUS, 0.9, PI, 0.0);

  // ======================================================================
  // WING / CANARD / FIN DETAIL
  // ======================================================================
  [1,-1].forEach(s => {
    const map = wMap(s);
    // leading-edge flap hinge lines (outboard of the dogtooth), spar lines, top panels
    [1,-1].forEach(side => {
      surfSkin(WING, 2.53, 3.95, map, o=>o.le-0.36, o=>o.le-0.385, side, 0.002, lineF, 1, 3);
      surfSkin(WING, 0.75, 3.95, map, o=>o.le-(o.le-o.te)*0.42, o=>o.le-(o.le-o.te)*0.42-0.022, side, 0.002, lineF, 1, 4);
      surfSkin(WING, 0.98, 3.86, map, o=>o.te+ELEV+0.03, o=>o.te+ELEV+0.008, side, 0.002, lineF, 1, 4);
    });
    [[1.25,1.85,o=>-2.2,o=>-3.0],[2.0,2.45,o=>-2.9,o=>-3.65],[2.75,3.3,o=>-3.55,o=>-4.15],[1.1,1.6,o=>-3.4,o=>-4.1]].forEach(([a,b,xa,xb]) => {
      surfSkin(WING, a, b, map, xa, xb, 1, 0.002, panelF, 2, 2).name = 'wingPanel';
      [[a+0.05, xa(0)-0.05],[a+0.05, xb(0)+0.05],[b-0.05, xa(0)-0.05],[b-0.05, xb(0)+0.05]].forEach(([sp, x]) => add(cyl(0.011,0.011,0.01,6), lineM, x, wingTop(x, sp)+0.004, s*sp));
    });
    // fuel filler cap
    add(cyl(0.035,0.035,0.012,10), lineM, -2.8, wingTop(-2.8, 1.55)+0.004, s*1.55);
    // elevon hinge / actuator fairings under the wing
    [[1.35,0.62],[2.15,0.55],[2.85,0.5],[3.55,0.42]].forEach(([sp, L]) => {
      const o = stAt(WING, sp), xh = o.te + ELEV;
      const f = add(box(L, 0.07, 0.08, 0.025), panelF, xh - L*0.25, wingBot(xh, sp) - 0.028, s*sp); f.name = 'hingeFairing';
      add(cyl(0.012, 0.012, 0.1, 6), metal, xh - L*0.6, wingBot(xh, sp) - 0.04, s*sp).rotation.z = PI/2;
    });
    // static dischargers on the elevon trailing edges
    [1.3, 1.9, 2.4, 2.9, 3.4, 3.8].forEach(sp => { const o = stAt(WING, sp); const d = add(cyl(0.006,0.006,0.14,5), dark, o.te - 0.06, YW, s*sp); d.rotation.z = PI/2; d.name = 'discharger'; });
    // wingtip rail rear discharger & light
    add(cyl(0.006,0.006,0.16,5), dark, -5.56, YW, s*4.07).rotation.z = PI/2;
    add(new THREE.SphereGeometry(0.03, 8, 6), lampM, -3.22, YW + 0.02, s*4.07);
    // canard detail: panel line, dischargers
    surfSkin(CAN_ST, 0.95, 2.0, (x,off,sp) => V3(x, YC+off, s*sp), o=>o.te+0.32, o=>o.te+0.30, 1, 0.002, lineF, 1, 2);
    [1.6, 1.95].forEach(sp => { const o = stAt(CAN_ST, sp); const d = add(cyl(0.006,0.006,0.12,5), dark, o.te - 0.05, YC, s*sp); d.rotation.z = PI/2; });
    // team bands: wing tips and canard tips (top surfaces)
    surfSkin(WING, 3.52, 3.80, map, o=>o.le, o=>o.te+ELEV+0.02, 1, 0.004, team, 6, 2).name = 'teamWingBand';
    surfSkin(CAN_ST, 1.72, 1.92, (x,off,sp) => V3(x, YC+off, s*sp), o=>o.le, o=>o.te, 1, 0.004, team, 6, 1).name = 'teamCanardBand';
  });
  // fin: dielectric tip panel, EW pod, tail light, rudder hinges, dischargers
  [1,-1].forEach(side => surfSkin(FIN, 4.1, 4.45, fMap, o=>o.le, o=>o.le-0.45, side, 0.003, greyD, 3, 2));
  { const pod = add(cyl(0.075, 0.075, 1.05, 14), grey, -6.35, 4.535, 0); pod.rotation.z = PI/2; pod.name = 'finTipPod';
    const pc = add(cyl(0.0, 0.075, 0.22, 14), greyD, -5.72, 4.535, 0); pc.rotation.z = -PI/2;
    add(new THREE.SphereGeometry(0.05, 10, 6), lampM, -6.88, 4.535, 0);
    [-1,1].forEach(k => add(box(0.3, 0.06, 0.012, 0.004), greyD, -6.2, 4.535, k*0.07)); }
  [2.9, 3.4, 3.9].forEach(h => add(box(0.18, 0.06, 0.07, 0.015), panelF, stAt(FIN, h).te + 0.62, h, 0).name = 'rudderHinge');
  [3.3, 4.0].forEach(h => { const d = add(cyl(0.006,0.006,0.13,5), dark, stAt(FIN, h).te - 0.05, h, 0); d.rotation.z = PI/2; });
  // team bands on both sides of the fin and rudder
  { const band = FIN.map(o => ({...o, t:o.t + 0.016}));
    add(surfGeo(band, 3.55, 3.86, fMap, o=>o.le+0.004, o=>o.te+0.62, 8, 0.008), team).name = 'teamFinBand';
    add(surfGeo(band, 3.55, 3.86, fMap, o=>o.te+0.615, o=>o.te-0.004, 3, 0.008), team).name = 'teamRudderBand'; }

  // ======================================================================
  // NOZZLE INTERNALS
  // ======================================================================
  add(new THREE.TorusGeometry(0.26, 0.02, 6, 24), burnt, -7.04, NY, 0).rotation.y = PI/2;
  for(let i=0;i<10;i++){ const a = i/10*2*PI; const v = add(box(0.03, 0.2, 0.02, 0.004), burntF, -7.03, NY + Math.cos(a)*0.32, Math.sin(a)*0.32); v.rotation.x = -a; }
  for(let i=0;i<8;i++){ const a = (i+0.5)/8*2*PI; const r = 0.49; const ac = add(box(0.22, 0.035, 0.05, 0.01), metalF, -6.98, NY + Math.cos(a)*r, Math.sin(a)*r); ac.rotation.x = -a; }

  // ======================================================================
  // TEAM COLOUR: segmented band along both fuselage sides
  // ======================================================================
  [1,-1].forEach(s => {
    for(let x = 4.55; x > -6.3; x -= 0.9){
      skin(FUS, x, Math.max(x-0.78, -6.35), s*1.10, s*1.30, 0.012, team, 6, 3).name = 'teamBand';
    }
  });

  // ======================================================================
  // GROUND KIT: boarding ladder, wheel chocks, remove-before-flight tags
  // ======================================================================
  { const xL = 3.0, top = sPt(FUS, xL, -1.25, 0.02), foot = V3(xL+0.05, GY, -1.25);
    const rails = [-0.2, 0.2].map(dx => { const a = V3(top.x+dx, top.y, top.z), b = V3(foot.x+dx, GY+0.03, foot.z); rod(a, b, 0.022, M(0xd0d2d0,SM), 8).name = 'ladderRail'; return [a,b]; });
    for(let i=1;i<=7;i++){ const k = i/8; const a = rails[0][0].clone().lerp(rails[0][1], k), b = rails[1][0].clone().lerp(rails[1][1], k); rod(a, b, 0.016, M(0x9a9c9a,SM), 6); }
    rails.forEach(([a,b]) => { add(box(0.1, 0.03, 0.12, 0.01), rubber, b.x, GY+0.015, b.z); const h = add(box(0.06, 0.12, 0.05, 0.01), M(0xd0d2d0,SM), a.x, a.y+0.04, a.z+0.03); });
    add(box(0.55, 0.035, 0.08, 0.01), M(0xd0d2d0,SM), xL, top.y+0.08, top.z+0.03);
  }
  function chocks(x, z, R, W){
    const d = Math.sqrt(R*R - (R-0.075)*(R-0.075)) + 0.085;
    [1,-1].forEach(k => { const c = extrude([[-0.09,0],[0.09,0],[0.09*k>0?0.02:-0.02,0.15],[-0.09*k>0?0.02:-0.02,0.15]].map(p=>[x + k*d + p[0], GY + p[1]]), W+0.06, yellowF, z, K.root, 0.01); c.name='chock'; });
    rod(V3(x+d, GY+0.08, z + (W/2+0.05)*Math.sign(z||1)), V3(x-d, GY+0.08, z + (W/2+0.05)*Math.sign(z||1)), 0.012, M(0xc8c0a0,SM), 5).name = 'chockRope';
  }
  chocks(MGX, 1.39, MR, 0.21); chocks(MGX, -1.39, MR, 0.21); chocks(NGX, 0, NR, 0.48);
  function rbf(a, drop=0.25){ // remove-before-flight streamer hanging from point a
    const r = rod(a, V3(a.x, a.y-0.05, a.z), 0.006, dark, 4);
    const t = add(box(0.05, drop, 0.006, 0.002), redF, a.x, a.y-0.05-drop/2, a.z); t.name = 'rbfTag';
  }
  rbf(V3(7.40, 1.68, 0), 0.22);
  rbf(V3(NGX-0.1, 0.9, 0.08), 0.18); [1,-1].forEach(s => rbf(V3(MGX+0.08, 1.1, s*(MZ-0.09)), 0.18));
  // ======================================================================
  // FINE DETAIL: fastener rows, compressor faces, more panels, belly antennas, pylon hardware
  // ======================================================================
  const bandHit = th => Math.abs(th) > 1.04 && Math.abs(th) < 1.36;
  function visTh(x){ if(x > 2.45) return 2.5; if(x > -3.2) return 1.45; return 1.95; }
  [4.70, 0.95, -0.30, -1.50, -2.70, -3.90, -5.00, -5.90, -6.50].forEach(x => {
    const lim = visTh(x), xf = x - 0.05;
    for(let th = -lim; th <= lim + 1e-6; th += 0.13){
      if(bandHit(th)) continue;
      if(x > 1.0 && x < 4.75 && Math.abs(th) < 0.95) continue;    // under the canopy
      if(x < -2.6 && Math.abs(th) < 0.2) continue;                 // fin root / scoop
      if(x < -5.5 && x > -6.55 && Math.abs(th) > 1.45) continue;    // airbrakes
      fastener(FUS, xf, th);
    }
  });
  [0.52, -0.52].forEach(th => { for(let x = 0.7; x > -6.3; x -= 0.24) fastener(FUS, x, th + Math.sign(th)*0.05); });
  // compressor faces inside the intakes (spinner + blades)
  [1,-1].forEach((s,k) => {
    const [yc, zc] = INT[k](2.3);
    const sp = add(cyl(0.0, 0.075, 0.12, 12), metal, 2.33, yc - 0.03, zc); sp.rotation.z = -PI/2;
    for(let i=0;i<12;i++){ const a = i/12*2*PI; const b = add(box(0.02, 0.17, 0.035, 0.004), metalF, 2.305, yc - 0.03 + Math.cos(a)*0.13, zc + Math.sin(a)*0.13*0.62); b.rotation.set(-a, 0, 0); b.rotateY(0.5); }
  });
  // intake trunk side panels
  [1,-1].forEach((s,k) => {
    [[1.15,0.55,1.95,2.35],[-0.75,-1.45,1.6,2.1],[-1.7,-2.4,1.7,2.2]].forEach(([a,b,c,d]) => panel(INT[k], a, b, s*Math.min(c,d), s*Math.max(c,d)));
  });
  // engine-bay doors on the belly with hinge lines and latches
  [[-3.0,-4.6],[-4.75,-5.9]].forEach(([a,b]) => [1,-1].forEach(s => {
    skin(FUS, a, b, s*(PI-0.55), s*(PI-0.12), 0.003, panelM, 4, 3).name = 'engineDoor';
    [a-0.25, (a+b)/2, b+0.25].forEach(x => onSurf(add(box(0.08, 0.016, 0.04, 0.005), lineM), FUS, x, s*(PI-0.5), 0.004));
  }));
  // belly antenna farm (Gripen E EW / datalink)
  [[2.2,PI-0.5],[2.2,PI+0.5],[-0.3,PI-0.62],[-0.3,PI+0.62],[-5.4,PI],[-6.1,PI-0.4],[-6.1,PI+0.4]].forEach(([x,th]) => { const d = onSurf(add(new THREE.SphereGeometry(0.06,10,6,0,2*PI,0,PI/2), greyD), FUS, x, th, -0.005); d.scale.y = 0.5; });
  blade(FUS, -5.0, PI-0.45, 0.11, 0.2); blade(FUS, -5.0, PI+0.45, 0.11, 0.2);
  // radar altimeter antennas under the nose
  [4.45, 4.85].forEach(x => onSurf(add(box(0.16, 0.012, 0.12, 0.004), greyD), FUS, x, PI-0.42, 0.0));
  // kick-in boarding steps and handhold, port side below the cockpit
  [[3.2,-1.95],[3.05,-2.35]].forEach(([x,th]) => { skin(FUS, x+0.07, x-0.07, th-0.05, th+0.05, 0.003, darkS, 1, 1); onSurf(add(box(0.12, 0.012, 0.012, 0.003), metalF), FUS, x, th-0.04, 0.008); });
  // rescue / ejection-seat warning markings near the canopy (red triangles, yellow arrow)
  [1,-1].forEach(s => {
    const tri = onSurf(add(finGeo([[0,0],[0.14,0],[0.07,0.12]], 0.004), redF), FUS, 3.25, s*1.45, 0.006); tri.rotation.x += -PI/2;
    const arr = onSurf(add(box(0.22, 0.005, 0.04, 0.001), yellowF), FUS, 3.05, s*1.45, 0.006);
    // intake danger marking
    onSurf(add(box(0.35, 0.005, 0.05, 0.001), redF), INT[s>0?0:1], 2.05, s*1.2, 0.006);
  });
  // wing undersides: access panels with fasteners, LE-flap actuator bumps, fuel vent
  [1,-1].forEach(s => {
    const map = wMap(s);
    [[1.45,1.75,o=>-1.6,o=>-2.1],[2.05,2.5,o=>-3.8,o=>-4.4],[2.8,3.2,o=>-4.1,o=>-4.6],[3.45,3.8,o=>-3.7,o=>-4.2]].forEach(([a,b,xa,xb]) => {
      surfSkin(WING, a, b, map, xa, xb, -1, 0.002, panelF, 2, 2).name = 'wingPanelLower';
      [[a+0.05, xa(0)-0.05],[a+0.05, xb(0)+0.05],[b-0.05, xa(0)-0.05],[b-0.05, xb(0)+0.05]].forEach(([sp, x]) => add(cyl(0.011,0.011,0.01,6), lineM, x, wingBot(x, sp)-0.004, s*sp));
    });
    [2.8, 3.25, 3.7].forEach(sp => { const o = stAt(WING, sp); const b = add(box(0.3, 0.035, 0.06, 0.012), panelF, o.le - 0.4, wingBot(o.le-0.4, sp) - 0.012, s*sp); });
    add(cyl(0.015, 0.015, 0.12, 6), metal, -5.25, wingBot(-5.2, 1.0) - 0.01, s*1.0).rotation.z = PI/2;
    // wing-top spar fastener rows
    for(let sp = 1.0; sp < 3.9; sp += 0.2){ const o = stAt(WING, sp), x = o.le-(o.le-o.te)*0.42 - 0.045; add(cyl(0.01,0.01,0.01,6), lineM, x, wingTop(x, sp)+0.004, s*sp); }
    for(let sp = 1.1; sp < 3.8; sp += 0.2){ const o = stAt(WING, sp), x = o.te + ELEV + 0.07; add(cyl(0.01,0.01,0.01,6), lineM, x, wingTop(x, sp)+0.004, s*sp); }
  });
  // fin panels with fasteners
  [1,-1].forEach(side => {
    [[2.75,3.35,o=>-4.6,o=>-5.3],[3.95,4.05,o=>-5.6,o=>-6.1]].forEach(([a,b,xa,xb]) => {
      surfSkin(FIN, a, b, fMap, xa, xb, side, 0.002, panelF, 2, 2);
      [[a+0.04,xa(0)-0.05],[b-0.04,xa(0)-0.05],[a+0.04,xb(0)+0.05],[b-0.04,xb(0)+0.05]].forEach(([h,x]) => { const f = add(cyl(0.01,0.01,0.01,6), lineM, x, h, side*(thickAt(FIN, h, x)/2+0.004)); f.rotation.x = PI/2; });
    });
    for(let h = 2.7; h < 4.35; h += 0.15){ const o = stAt(FIN, h), x = o.te + 0.68; const f = add(cyl(0.01,0.01,0.01,6), lineM, x, h, side*(thickAt(FIN, h, x)/2+0.004)); f.rotation.x = PI/2; }
  });
  // pylon hardware: ejector release units, pylon panel lines, rail end caps
  [[1.86,-2.15,-4.25],[2.66,-2.7,-4.35],[3.36,-3.45,-4.85]].forEach(([zz,x0,x1]) => [1,-1].forEach(s => {
    const z = s*zz, xm = (x0+x1)/2, yb = Math.min(wingBot(x0,zz), wingBot(x1,zz));
    add(box(0.5, 0.05, 0.1, 0.01), lineF, xm, yb - 0.09, z);
    add(box(0.02, 0.12, 0.1, 0.004), lineF, xm + 0.45, yb - 0.06, z);
    add(box(0.02, 0.12, 0.1, 0.004), lineF, xm - 0.45, yb - 0.06, z);
  }));
  // more fuselage side panels (rear) and spine strips
  [1,-1].forEach(s => {
    [[-6.0,-6.45,0.6,1.0],[-6.0,-6.45,1.4,1.85],[1.0,0.2,1.42,1.75],[2.35,1.6,1.4,1.62]].forEach(([a,b,c,d]) => panel(FUS, a, b, s*c, s*d));
  });
  // ---------- more fine detail ----------
  // belly panel-line fastener rows
  [PI-0.35, PI+0.35].forEach(th => { for(let x = 4.3; x > -6.3; x -= 0.3){ if(x < 4.0 && x > 2.7) continue; fastener(FUS, x, th + (th > PI ? 0.05 : -0.05)); } });
  // canopy sill frame screws
  [1,-1].forEach(s => { for(let x = 4.35; x > 1.3; x -= 0.2) onSurf(add(cyl(0.01,0.01,0.01,6), lineM), CAN, x, s*(PI/2-0.07), 0.016); });
  // intake trunk panel-line fastener rows
  [1,-1].forEach((s,k) => [0.9, -0.4, -1.6].forEach(x => { for(let th = 0.75; th < 2.5; th += 0.2) fastener(INT[k], x - 0.05, s*th); }));
  // canard fasteners along the hinge line and root plates
  [1,-1].forEach(s => {
    for(let sp = 1.05; sp < 1.95; sp += 0.15){ const o = stAt(CAN_ST, sp), x = o.te + 0.36; add(cyl(0.009,0.009,0.01,6), lineM, x, YC + thickAt(CAN_ST, sp, x)/2 + 0.004, s*sp); }
    const rp = add(box(0.9, 0.012, 0.1, 0.004), panelF, 0.85, YC + 0.05, s*1.02); rp.name = 'canardRootPlate';
  });
  // fin leading-edge fastener rows
  [1,-1].forEach(side => { for(let h = 2.7; h < 4.35; h += 0.15){ const o = stAt(FIN, h), x = o.le - 0.12; const f = add(cyl(0.01,0.01,0.01,6), lineM, x, h, side*(thickAt(FIN, h, x)/2+0.004)); f.rotation.x = PI/2; } });
  // missile and store extras: datalink nubs, umbilicals, RBF tags on seekers
  function meteorExtras(x, y, z){
    const R = 0.089;
    add(box(0.12, 0.03, 0.04, 0.01), missileG, x + 0.2, y + R + 0.01, z);
    add(box(0.18, 0.035, 0.05, 0.01), missileG, x - 0.9, y + R + 0.012, z);
    add(new THREE.TorusGeometry(R*0.85, 0.01, 5, 16), metal, x - 1.35, y, z).rotation.y = PI/2;
    rbf(V3(x + 1.9, y - 0.02, z), 0.16);
  }
  [[2.66, -3.40, -2.70, -4.35], [3.36, -3.85, -3.45, -4.85]].forEach(([zz, xm, x0, x1]) => [1,-1].forEach(s => {
    const yb = Math.min(wingBot(x0,zz), wingBot(x1,zz)) - 0.2;
    meteorExtras(xm, yb - 0.07 - 0.089, s*zz);
  }));
  [1,-1].forEach(s => { const y = YW - 0.08 - 0.064; add(box(0.15, 0.03, 0.04, 0.01), missileW, -4.1, y + 0.07, s*4.07); add(new THREE.TorusGeometry(0.052, 0.008, 5, 14), metal, -5.7, y, s*4.07).rotation.y = PI/2; rbf(V3(-3.05, y - 0.02, s*4.07), 0.14); });
  // drop-tank details: fuel/air connectors and tail cones
  [[-3.15, 1.86, 3.6], [-3.15, -1.86, 3.6], [-2.0, 0, 3.4]].forEach(([x, z, L]) => {
    const yt = (z ? Math.min(wingBot(-2.15,Math.abs(z)), wingBot(-4.25,Math.abs(z))) - 0.24 : Math.min(fusBotY(-0.95), fusBotY(-3.1)) - 0.17) + 0.015;
    add(box(0.25, 0.04, 0.1, 0.01), metalF, x + 0.1, yt - 0.01, z);
    add(cyl(0.03, 0.03, 0.04, 8), metal, x - 0.25, yt - 0.01, z);
    const yc = yt - 0.27;
    add(cyl(0.012, 0.012, 0.08, 6), metal, x - L/2 + 0.02, yc, z).rotation.z = PI/2;
  });
  // nose-gear uplock and main-gear pins/spacers
  add(box(0.12, 0.08, 0.1, 0.02), metalF, NGX-0.14, nTop + 0.02, 0);
  [1,-1].forEach(s => {
    [0.88, 0.70, 0.52].forEach(y => add(cyl(0.02, 0.02, 0.09, 8), metal, y===0.70? MGX-0.18 : MGX-0.02, y, s*MZ).rotation.x = PI/2);
    add(cyl(0.055, 0.055, 0.05, 10), metal, MGX, MAY, s*(MZ+0.065)).rotation.x = PI/2;
  });
  [0.80, 0.63, 0.45].forEach((y,i) => add(cyl(0.018, 0.018, 0.07, 8), metal, NGX + [-0.05,0.10,0][i], y, 0).rotation.x = PI/2);
  // Litening pod RBF + hardware
  rbf(V3(1.37, 0.80, 0.80), 0.12);
  // canopy rear-view mirrors on the forward frame, and canopy external release handles
  [-0.13, 0, 0.13].forEach(z => add(box(0.03, 0.04, 0.08, 0.008), frame, 4.0, CAN(4.0)[0] + CAN(4.0)[3]*0.82, z));
  [1,-1].forEach(s => { onSurf(add(box(0.1, 0.012, 0.03, 0.004), yellowF), FUS, 2.0, s*1.05, 0.006); onSurf(add(box(0.12, 0.012, 0.02, 0.004), whiteF), FUS, 2.0, s*0.97, 0.006); });

  // nozzle mounting bolts, wing walkway outlines, gear tie-down rings
  for(let i=0;i<12;i++){ const a = (i+0.25)/12*2*PI; const b = add(cyl(0.014,0.014,0.03,6), lineM, -6.89, NY + Math.cos(a)*0.47, Math.sin(a)*0.46); b.rotation.z = PI/2; }
  [1,-1].forEach(s => [0.82, 1.15].forEach(sp => surfSkin(WING, sp, sp+0.025, wMap(s), o=>o.le-0.9, o=>o.te+ELEV+0.4, 1, 0.003, whiteF, 3, 1).name = 'walkway'));
  [1,-1].forEach(s => { const t = add(new THREE.TorusGeometry(0.04, 0.01, 5, 10), metal, MGX+0.02, 0.98, s*(MZ-0.09)); t.rotation.y = PI/2; });
  [1,-1].forEach(s => { const t = add(new THREE.TorusGeometry(0.035, 0.009, 5, 10), metal, NGX-0.06, 0.70, s*0.056); t.rotation.y = 0; });
//@@REST@@
}});
