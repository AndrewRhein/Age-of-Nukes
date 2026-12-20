// Northrop Grumman B-21 Raider — stealth flying-wing bomber, parked, gear down.
// Built from public photos and estimates: ~40 m span, ~18 m length, ~4 m tall.
// Axes: +X nose, +Y up, +Z starboard. Units metres.
registerVehicle({ id:'b21-raider', name:'B-21 Raider', nation:'United States', role:'Next-generation stealth bomber', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const team = mats.team;
  const S = {flatShading:false};

  // ---------- materials ----------
  const skin   = paint(0x8f9498, S);          // light low-observable grey
  const skinB  = paint(0x8b9094, S);          // panel variation
  const skinC  = paint(0x92979b, S);
  const skinD  = paint(0x80858a, S);          // control surfaces / edges
  const edgeM  = paint(0x6f7479, S);
  const doorM  = paint(0x898e92, S);          // access doors (barely darker than skin)          // leading-edge RAM
  const bayM   = M(0xb9bcbd, {roughness:0.8});// gear bay interior (light)
  const strutM = M(0xc8cacb, {roughness:0.5, metalness:0.2, flatShading:false}); // gear legs (white/grey)
  const chrome = M(0xd8dcdf, {roughness:0.25, metalness:0.6, flatShading:false});
  const hubM   = M(0x9a9ea2, {roughness:0.6, flatShading:false});
  const tyre   = M(0x1a1a1a, {roughness:0.95, flatShading:false});
  const glass  = M(0x2a3b44, {roughness:0.18, metalness:0.35, flatShading:false});
  const dark   = mats.dark, steel = mats.steel;
  const ductM  = M(0x2b2e30, {flatShading:false});
  const ventM  = M(0x3a3e42, {roughness:0.8});
  const exhM   = M(0x5d5a55, {roughness:0.7, flatShading:false}); // heat-treated exhaust deck
  const redM   = mats.red, lamp = mats.lamp;
  const greenL = M(0x2fbf55, {roughness:0.4}), redL = M(0xd8312a, {roughness:0.4}), whiteL = M(0xf2f2ee, {roughness:0.3});
  const yellow = M(0xe0b82a), chockM = M(0x4a4a2a);

  // ---------- planform ----------
  const B = 20;                 // semispan
  const ZA = 4.2, XA = -9.1;    // aft points of the W trailing edge
  const XC = XA + 0.62*ZA;       // centre notch
  const XT = -7.8;              // tip trailing edge
  const ZK = (XT + 0.7*B - XA + 0.75*ZA) / 1.45;      // outer kink (forward notch)
  const LE = z => 9 - 0.7*(Math.sqrt(z*z + 0.36) - 0.6);
  const TE = z => { const a = Math.abs(z);
    if (a <= ZA) return XC + (XA - XC)*(a/ZA);
    if (a <= ZK) return XA + 0.75*(a - ZA);
    return XT + 0.7*(B - a); };
  const CH = z => LE(z) - TE(z);
  const Y0 = 1.95;              // chord plane height (gear down)
  const ratio = z => 0.088 + 0.064*Math.exp(-(z/3.3)*(z/3.3));
  const TH = z => CH(z)*ratio(z) * (Math.abs(z) > 17 ? 1 - 0.25*(Math.abs(z)-17)/3 : 1);
  const fT = t => { t = Math.min(1, Math.max(0, t));
    return (0.2969*Math.sqrt(t) - 0.126*t - 0.3516*t*t + 0.2843*t*t*t - 0.1036*t*t*t*t) / 0.10031; };
  const ge = (dx, dz, p) => Math.exp(-(Math.pow(Math.abs(dx), p) + Math.pow(Math.abs(dz), p)));
  // raised cockpit head + engine humps (top only)
  function bump(x, z){
    let b = 0.62*ge((x-4.35)/1.95, z/1.35, 3.0);
    b += 0.30*ge((x+0.6)/4.4, (Math.abs(z)-2.85)/1.35, 2.2);
    b += 0.10*ge((x+1.5)/6.0, z/2.2, 2);                 // spine
    return b;
  }
  function surfY(x, z, side){
    const c = CH(z), t = (LE(z) - x)/c, f = Math.max(0, fT(t)), T = TH(z);
    if (side > 0) return Y0 + T*0.68*Math.pow(f, 1.4) + bump(x, z)*Math.sqrt(Math.max(0, f));
    return Y0 - T*0.32*Math.pow(f, 1.15);
  }
  const xAt = (t, z) => LE(z) - t*CH(z);
  function normalAt(x, z, side){
    const e = 0.02;
    const dx = (surfY(x+e, z, side) - surfY(x-e, z, side))/(2*e);
    const dz = (surfY(x, z+e, side) - surfY(x, z-e, side))/(2*e);
    const n = new THREE.Vector3(-dx, 1, -dz).normalize();
    return side > 0 ? n : n.multiplyScalar(-1);
  }

  // ---------- main wing / body loft ----------
  (function wing(){
    const zs = [0, ZA, ZK, B];
    const st = new Set(zs);
    for (let z = 0.25; z < B; z += (z < 6 ? 0.3 : 0.6)) st.add(+z.toFixed(3));
    const half = [...st].sort((a,b)=>a-b);
    const Z = [...half.slice(1).map(z=>-z).reverse(), ...half];
    const NT = 44, ts = [];
    for (let i = 0; i <= NT; i++){ const u = i/NT; ts.push(Math.pow((1 - Math.cos(Math.PI*u))/2, 1.25)); }
    const pos = [], idx = [];
    const nz = Z.length, nt = ts.length;
    const vid = (s, i, side) => {  // side 0 top, 1 bottom ; LE (i=0) shared
      if (i === 0) return s*(2*nt);
      return s*(2*nt) + (side ? nt + i - 1 : i);
    };
    for (let s = 0; s < nz; s++){
      const z = Z[s];
      for (let i = 0; i < nt; i++){ const x = xAt(ts[i], z); pos.push(x, surfY(x, z, 1), z); }
      for (let i = 1; i < nt; i++){ const x = xAt(ts[i], z); pos.push(x, surfY(x, z, -1), z); }
      pos.push(xAt(1, z), Y0, z); // pad to 2*nt per station
    }
    const P = i => [pos[i*3], pos[i*3+1], pos[i*3+2]];
    const tri = (a, b, c, ref) => {
      const A = P(a), Bv = P(b), C = P(c);
      const u = [Bv[0]-A[0], Bv[1]-A[1], Bv[2]-A[2]], v = [C[0]-A[0], C[1]-A[1], C[2]-A[2]];
      const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
      if (n[0]*ref[0] + n[1]*ref[1] + n[2]*ref[2] < 0) idx.push(a, c, b); else idx.push(a, b, c);
    };
    for (let s = 0; s < nz-1; s++) for (let i = 0; i < nt-1; i++){
      for (const side of [0, 1]){
        const ref = side ? [0,-1,0] : [0,1,0];
        const a = vid(s, i, side), b = vid(s, i+1, side), c = vid(s+1, i+1, side), d = vid(s+1, i, side);
        const r = i === 0 ? [1, side ? -0.3 : 0.3, 0] : ref;
        tri(a, b, c, r); tri(a, c, d, r);
      }
    }
    // tip caps (fan from the section centroid)
    for (const s of [0, nz-1]){
      const z = Z[s], ref = [0, 0, Math.sign(z)], o = [];
      for (let i = 0; i < nt; i++){ const x = xAt(ts[i], z); o.push([x, surfY(x, z, 1), z]); }
      for (let i = nt-1; i >= 1; i--){ const x = xAt(ts[i], z); o.push([x, surfY(x, z, -1), z]); }
      const start = pos.length/3; let cx = 0, cy = 0;
      for (const p of o){ pos.push(...p); cx += p[0]; cy += p[1]; }
      pos.push(cx/o.length, cy/o.length, z); const c = start + o.length;
      for (let k = 0; k < o.length; k++) tri(c, start + k, start + (k+1)%o.length, ref);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = add(g, skin); m.name = 'wing';
  })();

  // ---------- conforming solid patch on the skin ----------
  // map(u,v) -> [x,z]; side +1 top / -1 bottom; h height above skin
  const conformGeo = (map, side, h, nu, nv, sink = 0.03) => {
    const pos = [], nor = [];
    const O = [], I = [], N = [];
    for (let i = 0; i <= nu; i++){ O.push([]); I.push([]); N.push([]);
      for (let j = 0; j <= nv; j++){
        const [x, z] = map(i/nu, j/nv), y = surfY(x, z, side);
        const th = Math.max(0, surfY(x, z, 1) - surfY(x, z, -1)), sk = Math.min(sink, 0.3*th);
        O[i].push([x, y + side*h, z]); I[i].push([x, y - side*sk, z]); N[i].push(normalAt(x, z, side));
      }
    }
    const push3 = (a, na, b, nb, c, nc) => { pos.push(...a, ...b, ...c); nor.push(na.x,na.y,na.z, nb.x,nb.y,nb.z, nc.x,nc.y,nc.z); };
    const face = (a, b, c, na, nb, nc) => {
      const u = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), v = new THREE.Vector3(c[0]-a[0], c[1]-a[1], c[2]-a[2]);
      const n = new THREE.Vector3().crossVectors(u, v);
      const ref = na; if (n.dot(ref) < 0) push3(a, na, c, nc, b, nb); else push3(a, na, b, nb, c, nc);
    };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++){
      face(O[i][j], O[i+1][j], O[i+1][j+1], N[i][j], N[i+1][j], N[i+1][j+1]);
      face(O[i][j], O[i+1][j+1], O[i][j+1], N[i][j], N[i+1][j+1], N[i][j+1]);
    }
    // walls
    let cx = 0, cz = 0, cn = 0; for (const r of O) for (const p of r){ cx += p[0]; cz += p[2]; cn++; } cx /= cn; cz /= cn;
    const wall = (a, b, c, d) => { // a,b outer ; c,d inner (b->c)
      const mid = [(a[0]+b[0])/2, 0, (a[2]+b[2])/2];
      const u = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), v = new THREE.Vector3(c[0]-a[0], c[1]-a[1], c[2]-a[2]);
      let n = new THREE.Vector3().crossVectors(u, v).normalize();
      const out = new THREE.Vector3(mid[0]-cx, 0, mid[2]-cz);
      if (n.dot(out) < 0) n.multiplyScalar(-1);
      face(a, b, c, n, n, n); face(a, c, d, n, n, n);
    };
    const edge = [];
    for (let i = 0; i < nu; i++) edge.push([[i,0],[i+1,0]]);
    for (let j = 0; j < nv; j++) edge.push([[nu,j],[nu,j+1]]);
    for (let i = nu; i > 0; i--) edge.push([[i,nv],[i-1,nv]]);
    for (let j = nv; j > 0; j--) edge.push([[0,j],[0,j-1]]);
    for (const [[i0,j0],[i1,j1]] of edge) wall(O[i0][j0], O[i1][j1], I[i1][j1], I[i0][j0]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return g;
  };
  const quadMap = q => (u, v) => {
    const a = q[0], b = q[1], c = q[2], d = q[3];
    const x = (1-u)*(1-v)*a[0] + u*(1-v)*b[0] + u*v*c[0] + (1-u)*v*d[0];
    const z = (1-u)*(1-v)*a[1] + u*(1-v)*b[1] + u*v*c[1] + (1-u)*v*d[1];
    return [x, z];
  };
  const chordMap = (t0, t1, z0, z1) => (u, v) => { const z = z0 + (z1 - z0)*v; return [xAt(t0 + (t1 - t0)*u, z), z]; };
  function patch(map, side, h, mat, nu = 3, nv = 3, name){
    const m = add(conformGeo(map, side, h, nu, nv), mat); if (name) m.name = name; return m;
  }
  const quad = (q, side, h, mat, nu = 3, nv = 3, name) => patch(quadMap(q), side, h, mat, nu, nv, name);
  // place an object so its +Y follows the skin normal
  const UP = new THREE.Vector3(0, 1, 0);
  function onSkin(obj, x, z, side, lift = 0){
    const n = normalAt(x, z, side);
    obj.position.set(x, surfY(x, z, side) + n.y*lift, z).addScaledVector(new THREE.Vector3(n.x, 0, n.z), lift);
    obj.quaternion.setFromUnitVectors(UP, n);
    return obj;
  }

  K.__b21 = {surfY, normalAt, LE, TE, CH, xAt, Y0, B, ZA, ZK, conformGeo, quad, patch, chordMap, quadMap, onSkin, mats:{skin, skinB, skinC, skinD, edgeM, bayM, strutM, chrome, hubM, tyre, glass, ductM, ventM, exhM, greenL, redL, whiteL, yellow, chockM}};

  // ================= LANDING GEAR =================
  const wheel = (parent, x, y, z, r, w, nTread) => {
    const g = group(x, y, z, parent);
    const t = add(new THREE.TorusGeometry(r - w*0.36, w*0.42, 10, 28), tyre, 0, 0, 0, g);
    t.scale.set(1, 1, 1.15); t.name = 'tyre';
    const c = add(cyl(r*0.62, r*0.62, w*0.98, 20), hubM, 0, 0, 0, g); c.rotation.x = Math.PI/2; c.name = 'rim';
    const cap = add(cyl(r*0.22, r*0.26, w*1.08, 12), chrome, 0, 0, 0, g); cap.rotation.x = Math.PI/2;
    for (const s2 of [-1, 1]){ const sw = add(new THREE.TorusGeometry(r*0.8, 0.012, 6, 28), tyre, 0, 0, s2*w*0.47, g); sw.name = 'sidewallRib'; }
    for (let k = 0; k < 8; k++){ const a = k/8*Math.PI*2;
      for (const s of [-1, 1]){ const b = add(cyl(0.025, 0.025, 0.04, 6), steel, Math.cos(a)*r*0.4, Math.sin(a)*r*0.4, s*w*0.5, g); b.rotation.x = Math.PI/2; } }
    for (const s2 of [-1, 1]){ const br = add(cyl(r*0.5, r*0.5, 0.05, 16), steel, 0, 0, s2*w*0.36, g); br.rotation.x = Math.PI/2; br.name = 'brake'; }
    for (let k = 0; k < nTread; k++){ const a = k/nTread*Math.PI*2;
      const tb = add(box(0.06, 0.03, w*0.55, 0.008), tyre, Math.cos(a)*(r - 0.012), Math.sin(a)*(r - 0.012), 0, g);
      tb.rotation.z = a; }
    return g;
  };

  // ----- main gear (one per side) -----
  for (const sd of [-1, 1]){
    const gx = -1.2, gz = sd*3.55, r = 0.6, w = 0.42;
    const top = surfY(gx, gz, -1);
    const G = group(gx, 0, gz);
    // bay recess (dark rim + interior box set slightly into the skin)
    // oleo strut
    const axleY = r;
    const oleoTop = top + 0.2;
    const cyl1 = add(cyl(0.16, 0.16, oleoTop - (axleY + 0.65), 16), strutM, 0, (oleoTop + axleY + 0.65)/2, 0, G); cyl1.name = 'mainStrut';
    const piston = add(cyl(0.1, 0.1, 0.75, 14), chrome, 0, axleY + 0.4, 0, G);
    const fork = add(box(0.34, 0.24, 0.5, 0.04), strutM, 0, axleY + 0.06, 0, G);
    const axle = add(cyl(0.07, 0.07, 1.25, 10), steel, 0, axleY, 0, G); axle.rotation.x = Math.PI/2;
    for (const ws of [-1, 1]) wheel(G, 0, axleY, ws*0.42, r, w, 60);
    // torque links
    const tl1 = add(box(0.06, 0.32, 0.12, 0.015), steel, 0.16, axleY + 0.62, 0, G); tl1.rotation.z = 0.5;
    const tl2 = add(box(0.06, 0.32, 0.12, 0.015), steel, 0.16, axleY + 0.36, 0, G); tl2.rotation.z = -0.5;
    // drag brace (to the aft) + side brace
    const brace = (x0, y0, z0, x1, y1, z1, rad, mat = strutM) => {
      const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a);
      const m = add(cyl(rad, rad, d.length(), 10), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, G);
      m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
    };
    brace(0, axleY + 1.0, 0, -1.3, surfY(gx-1.3, gz, -1) - gx*0 + 0.05 - 0, 0, 0.07);
    brace(0, axleY + 1.05, 0, 0, surfY(gx, gz + sd*0.9, -1) + 0.05, sd*0.9, 0.06);
    brace(0.12, axleY + 1.2, 0.0, 0.5, top + 0.1, 0, 0.05, chrome); // retract actuator
    // brake lines
    brace(-0.15, axleY + 0.2, 0.12, -0.15, oleoTop, 0.12, 0.018, dark);
    brace(-0.15, axleY + 0.2, -0.12, -0.15, oleoTop, -0.12, 0.018, dark);
    // landing light on the strut
    const ll = add(box(0.16, 0.12, 0.14, 0.02), strutM, 0.2, axleY + 1.5, 0, G);
    const llg = add(cyl(0.05, 0.05, 0.03, 12), lamp, 0.29, axleY + 1.5, 0, G); llg.rotation.z = Math.PI/2;
  }

  // ----- nose gear -----
  {
    const gx = 5.6, r = 0.42, w = 0.3;
    const top = surfY(gx, 0, -1);
    const G = group(gx, 0, 0);
    add(cyl(0.12, 0.12, top + 0.2 - (r + 0.5), 14), strutM, 0, (top + 0.2 + r + 0.5)/2, 0, G).name = 'noseStrut';
    add(cyl(0.075, 0.075, 0.6, 12), chrome, 0, r + 0.32, 0, G);
    add(box(0.26, 0.2, 0.34, 0.03), strutM, -0.04, r + 0.05, 0, G);
    const ax = add(cyl(0.05, 0.05, 0.8, 10), steel, 0, r, 0); ax.position.set(gx, r, 0); ax.rotation.x = Math.PI/2;
    for (const ws of [-1, 1]) wheel(G, 0, r, ws*0.27, r, w, 48);
    // drag strut forward
    const a = new THREE.Vector3(0, r + 0.9, 0), b = new THREE.Vector3(1.1, surfY(gx + 1.1, 0, -1) + 0.05, 0), d = b.clone().sub(a);
    const ds = add(cyl(0.055, 0.055, d.length(), 10), strutM, (a.x+b.x)/2, (a.y+b.y)/2, 0, G); ds.quaternion.setFromUnitVectors(UP, d.normalize());
    // taxi lights
    add(box(0.18, 0.12, 0.3, 0.02), strutM, 0.14, r + 1.0, 0, G);
    for (const s of [-1, 1]){ const l = add(cyl(0.045, 0.045, 0.03, 12), lamp, 0.24, r + 1.0, s*0.08, G); l.rotation.z = Math.PI/2; }
    // torque links
    const t1 = add(box(0.05, 0.25, 0.1, 0.012), steel, -0.12, r + 0.5, 0, G); t1.rotation.z = -0.5;
    const t2 = add(box(0.05, 0.25, 0.1, 0.012), steel, -0.12, r + 0.3, 0, G); t2.rotation.z = 0.5;
  }

  // ================= COCKPIT =================
  {
    const H = 0.012;
    // windscreen: two raked front panes meeting on the centreline post, then small angular side windows
    const panes = [
      [[6.45,0.10],[6.02,1.02],[5.38,0.95],[5.55,0.10]],          // front pane
      [[5.86,1.13],[5.38,1.42],[4.72,1.30],[5.22,1.04]],          // side window (angled "eye")
    ];
    for (const sd of [-1, 1]){
      for (const q0 of panes){
        const q = q0.map(([x,z]) => [x, z*sd]);
        quad(q, 1, H, glass, 4, 4, 'window');
        // frame: four thin raised strips around the pane
        for (let k = 0; k < 4; k++){
          const a = q[k], b = q[(k+1)%4];
          const dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx, dz), nx = -dz/L*0.045, nzz = dx/L*0.045;
          quad([[a[0]-nx, a[1]-nzz],[b[0]-nx, b[1]-nzz],[b[0]+nx, b[1]+nzz],[a[0]+nx, a[1]+nzz]], 1, 0.03, skinD, 3, 1, 'frame');
        }
      }
    }
    // centre post between the front panes
    quad([[6.5,-0.07],[6.5,0.07],[5.5,0.07],[5.5,-0.07]], 1, 0.035, skinD, 3, 1, 'post');
  }

  // ================= DORSAL INTAKES (flush, behind and outboard of the cockpit) =================
  for (const sd of [-1, 1]){
    const Z = z => z*sd;
    const lipF = [[3.55,1.55],[2.45,3.75]], lipA = [[2.95,1.6],[1.95,3.62]];
    // ramp ahead of the opening (slightly darker treated skin)
    quad([[4.25,Z(1.5)],[3.15,Z(3.85)],[2.45,Z(3.75)],[3.55,Z(1.55)]].map(p=>[p[0],p[1]]), 1, 0.008, skinD, 6, 3, 'intakeRamp');
    // the dark slot
    quad([[3.55,Z(1.55)],[2.45,Z(3.75)],[1.95,Z(3.62)],[2.95,Z(1.6)]], 1, 0.006, ductM, 6, 3, 'intakeSlot');
    // raised aft lip
    quad([[2.98,Z(1.58)],[1.98,Z(3.64)],[1.86,Z(3.6)],[2.86,Z(1.56)]], 1, 0.09, edgeM, 8, 1, 'intakeLip');
    // inner splitter vanes seen through the slot
    for (let k = 1; k < 26; k++){
      const u = k/26, x0 = 3.55 + (2.45-3.55)*u, z0 = 1.55 + (3.75-1.55)*u, x1 = 2.95 + (1.95-2.95)*u, z1 = 1.6 + (3.62-1.6)*u;
      quad([[x0, Z(z0-0.02)],[x0, Z(z0+0.02)],[x1, Z(z1+0.02)],[x1, Z(z1-0.02)]], 1, 0.03, ventM, 1, 3, 'intakeVane');
    }
    // auxiliary inlet doors on the hump flank
    for (let k = 0; k < 3; k++) quad([[1.2-k*0.55, Z(3.95)],[1.2-k*0.55, Z(4.2)],[0.85-k*0.55, Z(4.2)],[0.85-k*0.55, Z(3.95)]], 1, 0.02, ventM, 2, 2, 'auxDoor');
  }

  // ================= EXHAUST TROUGHS (top, ahead of the aft points) =================
  for (const sd of [-1, 1]){
    const Z = z => z*sd;
    // heat-treated deck that trails aft from the nozzle
    const deck = [[-4.6,Z(1.8)],[-4.6,Z(3.9)],[-7.55,Z(4.15)],[-7.2,Z(2.15)]];
    quad(deck, 1, 0.008, exhM, 8, 6, 'exhaustDeck');
    // nozzle slot (wide, flat, dark) at the front of the deck
    quad([[-4.25,Z(1.85)],[-4.25,Z(3.85)],[-4.65,Z(3.88)],[-4.65,Z(1.82)]], 1, 0.01, ductM, 3, 6, 'nozzle');
    // overhanging upper lip
    quad([[-3.95,Z(1.75)],[-3.95,Z(3.95)],[-4.3,Z(3.95)],[-4.3,Z(1.75)]], 1, 0.11, skinD, 3, 8, 'nozzleLip');
    for (let k = 1; k < 24; k++){
      const zz = 1.85 + 2.0*k/24;
      quad([[-4.28,Z(zz-0.018)],[-4.28,Z(zz+0.018)],[-4.62,Z(zz+0.018)],[-4.62,Z(zz-0.018)]], 1, 0.06, ventM, 2, 1, 'nozzleVane');
    }
    // deck tiles
    for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++){
      const u0 = i/10 + 0.006, u1 = (i+1)/10 - 0.006, v0 = j/6 + 0.01, v1 = (j+1)/6 - 0.01;
      const P = (u, v) => { const a = deck; const x = (1-u)*(1-v)*a[0][0] + u*(1-v)*a[3][0] + u*v*a[2][0] + (1-u)*v*a[1][0];
        const z = (1-u)*(1-v)*a[0][1] + u*(1-v)*a[3][1] + u*v*a[2][1] + (1-u)*v*a[1][1]; return [x, z]; };
      quad([P(u0,v0), P(u1,v0), P(u1,v1), P(u0,v1)], 1, 0.016, (i+j)%2 ? exhM : M(0x66625c, {roughness:0.75, flatShading:false}), 2, 2, 'exhTile');
    }
  }

  // ================= TEAM MARKINGS =================
  for (const sd of [-1, 1]){
    // segmented band along the blended centre-body side
    const n = 7, x0 = 5.0, x1 = -6.6;
    for (let k = 0; k < n; k++){
      const a = x0 + (x1 - x0)*k/n - 0.2, b = x0 + (x1 - x0)*(k+1)/n + 0.2;
      const za = 4.55 + (4.95 - 4.55)*(k/n), zb = 4.55 + (4.95 - 4.55)*((k+1)/n);
      quad([[a, sd*za],[a, sd*(za+0.36)],[b, sd*(zb+0.36)],[b, sd*zb]], 1, 0.02, team, 6, 2, 'teamSide');
    }
    // solid band on the outboard flank of each engine hump
    quad([[1.4, sd*3.72],[1.4, sd*3.98],[-3.8, sd*4.05],[-3.8, sd*3.79]], 1, 0.022, team, 14, 2, 'teamHump');
  }

  // ================= SKIN PANELS (RAM coating patches, top and bottom) =================
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const inR = (v, a, b) => v >= a && v <= b;
  // access doors with sawtooth ends: [xFwd, xAft, zIn, zOut] mirrored; reserved so skin panels skip them
  const doorsTop = [[-0.2,-1.6,2.15,3.45],[-1.8,-3.3,2.2,3.5],[1.35,0.2,0.85,1.55],[1.0,-0.4,5.8,6.8],[-2.0,-3.4,6.0,7.2],[-0.5,-1.6,9.0,10.0],[-1.0,-2.1,13.2,14.0],[-4.6,-5.8,5.8,6.9],[2.8,1.8,6.2,7.1],[0.3,-0.7,11.4,12.2],[-3.0,-3.8,16.2,17.3],[-1.6,-2.5,10.4,11.2],[5.0,4.2,2.2,2.9],[-5.0,-5.9,0.25,1.0],[4.3,3.45,0.18,0.82]];
  const doorsTopC = [[-1.5,-3.0,0,0.55],[-3.3,-4.8,0,0.55]];
  const doorsBot = [[-4.2,-5.6,0.3,1.3],[1.6,0.6,2.8,4.2],[-3.4,-4.6,2.8,4.2],[0.5,-0.7,6.0,7.2],[-2.5,-3.7,7.5,8.7],[-0.5,-1.4,10.0,11.0],[-1.8,-2.6,14.0,15.0],[3.4,2.4,2.2,3.4],[-5.0,-6.2,2.4,3.6],[2.6,1.6,6.2,7.1],[-4.2,-5.1,6.4,7.3],[-0.4,-1.3,12.0,12.8],[-3.6,-4.3,16.4,17.2],[5.6,4.8,1.2,1.9]];
  const inDoor = (list, x, a, pad = 0.1) => list.some(([x0, x1, z0, z1]) => x <= x0 + pad + 0.18 && x >= x1 - pad - 0.18 && a >= z0 - pad && a <= z1 + pad);
  const exclTop = (x, z) => { const a = Math.abs(z);
    return inDoor(doorsTop, x, a) || (inR(x, -3.75, -2.85) && inR(a, 0.85, 1.55)) || inDoor(doorsTopC, x, a) || (inR(x, -0.75, -0.25) && a < 0.25) || (x > 7.05 && a < 1.6) || (inR(x, 4.45, 6.75) && a < 1.65) || (inR(x, 1.6, 4.5) && inR(a, 1.25, 4.05)) || (x < -3.7 && inR(a, 1.55, 4.35) && x > -8)
      || (inR(a, 3.55, 4.2) && inR(x, -4.0, 1.6)) || (inR(a, 4.48, 5.36) && inR(x, -6.9, 5.3)) || (a < 0.7 && inR(x, 1.0, 3.1))
      || (inR(x, -1.2, 0.2) && a < 0.6); };
  const exclBot = (x, z) => { const a = Math.abs(z);
    return inDoor(doorsBot, x, a) || (x > 7.05 && a < 1.6) || (inR(x, -4.6, -4.0) && a < 0.3) || (inR(x, -2.9, 0.4) && inR(a, 2.55, 4.6)) || (inR(x, 4.3, 7.2) && a < 0.75) || (inR(x, -3.7, 3.6) && a < 1.75)
      || (inR(x, 3.5, 4.6) && a < 0.7) || (inR(a, 4.4, 5.45) && inR(x, -6.9, 5.3)); };
  const zCuts = [0, 0.6, 1.2, 1.8, 2.4, 3.0, 3.6, ZA, 4.75, 5.3, 5.85, 6.4, 6.95, 7.5, 8.1, 8.7, 9.3, 9.9, 10.5, 11.1, 11.7, 12.2, ZK, 13.3, 13.95, 14.6, 15.25, 15.9, 16.55, 17.2, 17.85, 18.5, 19.2, B - 0.05];
  const shades = [skin, skinB, skinC, skinB, skin];
  for (const side of [1, -1]) for (const sd of [-1, 1]) for (let j = 0; j < zCuts.length - 1; j++){
    const z0 = zCuts[j], z1 = zCuts[j+1], zm = (z0 + z1)/2, c = CH(zm);
    const tEnd = zm > ZA ? 1 - (zm > ZK ? 0.62 : 1.0)/c - 0.02 : 0.975;
    const n = Math.max(2, Math.round(c*(tEnd - 0.05)/0.4));
    for (let i = 0; i < n; i++){
      const g = 0.028;
      let t0 = 0.05 + (tEnd - 0.05)*i/n, t1 = 0.05 + (tEnd - 0.05)*(i+1)/n;
      const za = z0 + g, zb = z1 - g; t0 += g/c; t1 -= g/c;
      const pts = [[t0,za],[t1,za],[t0,zb],[t1,zb],[(t0+t1)/2,(za+zb)/2]].map(([t,z]) => [xAt(t, z), z]);
      const ex = side > 0 ? exclTop : exclBot;
      if (pts.some(([x, z]) => ex(x, z))) continue;
      const L = (t1 - t0)*c;
      const map = (u, v) => { const zz = (za + (zb - za)*v)*sd; return [xAt(t0 + (t1 - t0)*u, zz), zz]; };
      patch(map, side, 0.007, shades[Math.floor(rnd()*shades.length)], Math.max(2, Math.ceil(L/0.6)), Math.max(2, Math.ceil((zb-za)/0.6)), 'panel');
    }
  }

  function accessDoor(x0, x1, za, zb, side, mirror = true){
    for (const sd of (mirror ? [-1, 1] : [1])){
      const zA = za*sd, zB = zb*sd, tooth = 0.18, nT = Math.max(2, Math.round(Math.abs(zb - za)/0.32));
      quad([[x0, zA],[x0, zB],[x1, zB],[x1, zA]], side, 0.01, doorM, Math.max(2, Math.ceil(Math.abs(x0 - x1)/0.5)), 2, 'accessDoor');
      for (const [xe, dir] of [[x0, 1], [x1, -1]]) for (let k = 0; k < nT; k++){
        const z0 = zA + (zB - zA)*k/nT, z1 = zA + (zB - zA)*(k+1)/nT, zm = (z0 + z1)/2;
        quad([[xe, z0],[xe + dir*tooth, zm],[xe + dir*tooth, zm],[xe, z1]], side, 0.01, doorM, 2, 2, 'doorTooth');
      }
      for (const ze of [zA, zB]){ const e = 0.014*Math.sign(zB - zA || 1);
        quad([[x0, ze - e],[x0, ze + e],[x1, ze + e],[x1, ze - e]], side, 0.016, edgeM, 3, 1, 'doorSeam'); }
    }
  }
  for (const d of doorsTop) accessDoor(d[0], d[1], d[2], d[3], 1);
  for (const d of doorsTopC) accessDoor(d[0], d[1], -d[3], d[3], 1, false);
  for (const d of doorsBot) accessDoor(d[0], d[1], d[2], d[3], -1);

  // ================= LEADING-EDGE RAM STRIPS =================
  {
    const cuts = [0.65]; for (let z = 1.15; z < B - 0.3; z += 0.48) cuts.push(z); cuts.push(B - 0.08);
    const seg = (z0, z1) => { for (const side of [1, -1])
      patch(chordMap(0.008, side > 0 ? 0.045 : 0.04, z0, z1), side, 0.012, edgeM, 6, Math.max(3, Math.ceil((z1 - z0)/0.15)), 'leStrip'); };
    seg(-0.62, 0.62);
    for (const sd of [-1, 1]) for (let k = 0; k < cuts.length - 1; k++){
      const a = cuts[k] + 0.02, b = cuts[k+1] - 0.02; seg(sd > 0 ? a : -b, sd > 0 ? b : -a);
    }
  }

  // ================= CONTROL SURFACES (elevons / split rudders on the trailing edge) =================
  const elevMap = (z0, z1, d, sd) => (u, v) => { const z = (z0 + (z1 - z0)*v)*sd; const te = TE(z); return [te + 0.03 + (d - 0.03)*(1 - u), z]; };
  for (const sd of [-1, 1]){
    const segs = [[ZA + 0.35, 6.3, 1.0], [6.45, 8.4, 1.0], [8.55, 10.5, 1.0], [10.65, ZK - 0.3, 1.0], [ZK + 0.3, 14.5, 0.62], [14.65, 16.3, 0.62], [16.45, 17.95, 0.62], [18.1, B - 0.12, 0.62]];
    segs.forEach(([z0, z1, d], k) => {
      for (const side of [1, -1]) patch(elevMap(z0, z1, d, sd), side, 0.012, k === 7 ? skinB : skinD, 3, Math.ceil((z1 - z0)/0.5), side > 0 ? 'elevon' : 'elevonLow');
      // hinge line strip just ahead of the surface (top)
      patch(elevMap(z0, z1, d + 0.08, sd), 1, 0.004, edgeM, 1, Math.ceil((z1 - z0)/0.5), 'hingeLine');
    });
    // centre "beaver" flap panels between the aft points
    patch((u, v) => { const z = (0.15 + (ZA - 0.35 - 0.15)*v)*sd; const te = TE(z); return [te + 0.03 + 0.9*(1 - u), z]; }, 1, 0.012, skinD, 3, 6, 'gla');
    patch((u, v) => { const z = (0.15 + (ZA - 0.35 - 0.15)*v)*sd; const te = TE(z); return [te + 0.03 + 0.9*(1 - u), z]; }, -1, 0.012, skinD, 3, 6, 'glaLow');
  }

  // ================= UNDERSIDE: GEAR BAYS AND DOORS =================
  // door hanging below the skin, side profile with sawtooth fore/aft edges, extruded across z
  function gearDoor(x0, x1, zc, hgt, teeth = 4, mat = skinB){
    const ytop = x => surfY(x, zc, -1) + 0.03;
    const pts = [];
    const nT = 6; for (let i = 0; i <= nT; i++){ const x = x0 + (x1 - x0)*i/nT; pts.push([x, ytop(x)]); }
    const yb1 = ytop(x1) - hgt;
    for (let k = 1; k <= teeth*2; k++){ const y = ytop(x1) - hgt*k/(teeth*2); pts.push([x1 + (k % 2 ? 0.16 : 0), y]); }
    const yb0 = ytop(x0) - hgt;
    pts.push([x0, yb0]);
    for (let k = teeth*2 - 1; k >= 1; k--){ const y = ytop(x0) - hgt*k/(teeth*2); pts.push([x0 - (k % 2 ? 0.16 : 0), y]); }
    // ensure correct winding for Shape (pts go x0->x1 along top, so reverse)
    const m = extrude(pts.reverse(), 0.05, mat, zc, undefined, 0.01); m.name = 'gearDoor';
    m.material = mat;
    return m;
  }
  const extrude = K.extrude;
  const bayFrame = (q) => {
    quad(q, -1, 0.004, bayM, 4, 4, 'bay');
    for (let k = 0; k < 4; k++){
      const a = q[k], b = q[(k+1)%4];
      const dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx, dz), nx = -dz/L*0.05, nzz = dx/L*0.05;
      quad([[a[0]-nx, a[1]-nzz],[b[0]-nx, b[1]-nzz],[b[0]+nx, b[1]+nzz],[a[0]+nx, a[1]+nzz]], -1, 0.03, edgeM, 3, 1, 'bayEdge');
    }
    // sawtooth RAM edging on the fore and aft bay edges
    let cx = 0, cz = 0; for (const p of q){ cx += p[0]/4; cz += p[1]/4; }
    for (const k of [0, 2]){
      const a = q[k], b = q[(k+1)%4], nT = Math.max(3, Math.round(Math.hypot(b[0]-a[0], b[1]-a[1])/0.3));
      const out = Math.sign((a[0] + b[0])/2 - cx) || 1;
      for (let i = 0; i < nT; i++){
        const p0 = [a[0] + (b[0]-a[0])*i/nT, a[1] + (b[1]-a[1])*i/nT], p1 = [a[0] + (b[0]-a[0])*(i+1)/nT, a[1] + (b[1]-a[1])*(i+1)/nT];
        const ap = [(p0[0] + p1[0])/2 + out*0.2, (p0[1] + p1[1])/2];
        quad([[p0[0] + out*0.05, p0[1]],[ap[0], ap[1]],[ap[0], ap[1]],[p1[0] + out*0.05, p1[1]]], -1, 0.012, edgeM, 2, 2, 'bayTeeth');
      }
    }
  };
  for (const sd of [-1, 1]){
    const x0 = -2.8, x1 = 0.35, za = 2.68, zb = 4.47;
    bayFrame([[x1, sd*za],[x1, sd*zb],[x0, sd*zb],[x0, sd*za]]);
    // bay ribs (structure visible in the open bay)
    for (let k = 1; k < 9; k++){ const x = x0 + (x1 - x0)*k/9;
      quad([[x - 0.03, sd*(za + 0.05)],[x - 0.03, sd*(zb - 0.05)],[x + 0.03, sd*(zb - 0.05)],[x + 0.03, sd*(za + 0.05)]], -1, 0.05, M(0x9da1a3, {roughness:0.8}), 1, 3, 'bayRib'); }
    for (const zd of [za + 0.02, zb - 0.02]){
      const d = gearDoor(x0 + 0.1, x1 - 0.1, sd*zd, 0.95);
      for (let k = 0; k < 3; k++){ const hx = x0 + 0.5 + k*1.05; add(box(0.14, 0.1, 0.12, 0.02), steel, hx, surfY(hx, sd*zd, -1) - 0.03, sd*zd); }
    }
    // door actuators (inner door)
    for (const zd of [za, zb]){
      const hx = -1.9, y1 = surfY(hx, sd*(zd + sd*0.0), -1);
      const a = new THREE.Vector3(hx, y1 - 0.02, sd*(zd + (zd === za ? 0.35 : -0.35))), b = new THREE.Vector3(hx, y1 - 0.55, sd*zd);
      const dd = b.clone().sub(a); const r = add(cyl(0.025, 0.025, dd.length(), 8), chrome, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2); r.quaternion.setFromUnitVectors(UP, dd.normalize());
    }
  }
  // nose gear bay
  {
    const x0 = 4.55, x1 = 6.85, za = 0.47;
    bayFrame([[x1, -za],[x1, za],[x0, za],[x0, -za]]);
    for (let k = 1; k < 6; k++){ const x = x0 + (x1 - x0)*k/6;
      quad([[x - 0.025, -za + 0.05],[x - 0.025, za - 0.05],[x + 0.025, za - 0.05],[x + 0.025, -za + 0.05]], -1, 0.04, M(0x9da1a3, {roughness:0.8}), 1, 3, 'bayRib'); }
    for (const sd of [-1, 1]){
      gearDoor(x0 + 0.08, x1 - 0.08, sd*(za + 0.01), 0.72, 3);
      for (let k = 0; k < 3; k++){ const hx = x0 + 0.4 + k*0.75; add(box(0.12, 0.08, 0.1, 0.02), steel, hx, surfY(hx, sd*za, -1) - 0.025, sd*(za + 0.01)); }
    }
  }

  // ================= WEAPONS BAYS (closed doors with sawtooth ends) =================
  for (const sd of [-1, 1]){
    for (const [za, zb] of [[0.14, 0.86], [0.92, 1.66]]){
      const xa = 3.0, xb = -3.45, tooth = 0.28, nT = 3;
      quad([[xa, sd*za],[xa, sd*zb],[xb, sd*zb],[xb, sd*za]], -1, 0.006, skinB, 10, 3, 'bayDoor');
      for (const [xe, dir] of [[xa, 1], [xb, -1]]){
        for (let k = 0; k < nT; k++){
          const z0 = za + (zb - za)*k/nT, z1 = za + (zb - za)*(k+1)/nT, zm = (z0 + z1)/2;
          quad([[xe, sd*z0],[xe + dir*tooth, sd*zm],[xe + dir*tooth, sd*zm],[xe, sd*z1]], -1, 0.006, skinB, 2, 2, 'bayTooth');
        }
      }
      // door seam outline on the long sides
      for (const ze of [za - 0.015, zb + 0.015]) quad([[xa, sd*(ze - 0.012)],[xa, sd*(ze + 0.012)],[xb, sd*(ze + 0.012)],[xb, sd*(ze - 0.012)]], -1, 0.01, edgeM, 10, 1, 'bayseam');
    }
  }
  quad([[3.3, -0.06],[3.3, 0.06],[-3.75, 0.06],[-3.75, -0.06]], -1, 0.012, edgeM, 12, 1, 'keel');

  // ================= CREW ENTRY HATCH + LADDER =================
  {
    const hx0 = 4.32, hx1 = 3.62, hz = 0.36;
    quad([[hx0, -hz],[hx0, hz],[hx1, hz],[hx1, -hz]], -1, 0.004, bayM, 3, 3, 'hatchWell');
    const yb = surfY(hx1, 0, -1);
    // door hinged on its aft edge, hanging down and forward
    const door = add(box(0.06, 0.72, 0.72, 0.02), skinB, hx1 + 0.12, yb - 0.34, 0); door.rotation.z = 0.28; door.name = 'hatchDoor';
    add(box(0.1, 0.06, 0.6, 0.02), steel, hx1 + 0.02, yb - 0.02, 0);
    // ladder from the hatch to the ground
    const top = new THREE.Vector3(hx0 - 0.08, surfY(hx0 - 0.08, 0, -1) + 0.02, 0), foot = new THREE.Vector3(hx0 + 0.42, 0.02, 0);
    const d = foot.clone().sub(top), L = d.length(), dn = d.clone().normalize();
    for (const sz of [-0.22, 0.22]){
      const r = add(box(0.05, L, 0.05, 0.01), strutM, (top.x + foot.x)/2, (top.y + foot.y)/2, sz); r.quaternion.setFromUnitVectors(UP, dn.clone().negate());
      add(box(0.12, 0.04, 0.09, 0.01), dark, foot.x, 0.02, sz);
    }
    for (let k = 1; k < 7; k++){ const p = top.clone().addScaledVector(dn, L*k/7.2);
      const rg = add(cyl(0.022, 0.022, 0.44, 8), steel, p.x, p.y, 0); rg.rotation.x = Math.PI/2; }
    // grab handles at the hatch
    for (const sz of [-0.3, 0.3]) add(box(0.3, 0.12, 0.03, 0.01), yellow, hx0 - 0.3, surfY(hx0 - 0.3, sz, -1) - 0.05, sz);
  }

  // ================= GROUND EQUIPMENT: chocks and remove-before-flight streamers =================
  const chock = (x, z, w, dir) => {
    const pts = [[0, 0], [0.32, 0], [0.32, 0.06], [0.08, 0.22], [0, 0.22]].map(([a, b]) => [x + dir*a, b]);
    const m = extrude(dir > 0 ? pts : pts.reverse(), w, chockM, z, undefined, 0.015); m.name = 'chock';
    add(box(0.04, 0.03, w + 0.04, 0.008), yellow, x + dir*0.16, 0.08 + 0.01, z);
  };
  for (const sd of [-1, 1]) for (const ws of [-1, 1]){
    const zc = sd*3.55 + ws*0.42;
    chock(-1.2 + 0.36, zc, 0.36, 1); chock(-1.2 - 0.36, zc, 0.36, -1);
  }
  for (const ws of [-1, 1]){ chock(5.6 + 0.24, ws*0.27, 0.26, 1); chock(5.6 - 0.24, ws*0.27, 0.26, -1); }
  const streamer = (x, y, z) => { add(box(0.05, 0.05, 0.05, 0.01), steel, x, y, z); const f = add(box(0.012, 0.5, 0.1, 0.004), redM, x + 0.02, y - 0.27, z); f.rotation.z = 0.08; f.name = 'rbf'; };
  for (const sd of [-1, 1]) streamer(-1.2 + 0.18, 1.55, sd*3.55);
  streamer(5.6 + 0.13, 1.05, 0);

  // ================= SKIN FITTINGS: air-data ports, lights, antennas, refuelling receptacle =================
  const skinGroup = (x, z, side, lift = 0) => { const g = group(0, 0, 0); onSkin(g, x, z, side, lift); return g; };
  for (const side of [1, -1]) for (const [x, a] of [[8.25, 0.45], [7.85, 0.9], [7.4, 1.35]]) for (const sd of [-1, 1]){
    const g = skinGroup(x, a*sd, side);
    add(cyl(0.07, 0.07, 0.03, 14), edgeM, 0, 0.005, 0, g).name = 'adsRing';
    add(cyl(0.035, 0.035, 0.04, 10), dark, 0, 0.01, 0, g).name = 'adsPort';
  }
  // navigation lights near the tips (top and bottom), white tail lights at the tip trailing edge
  for (const sd of [-1, 1]) for (const side of [1, -1]){
    const zt = 19.55*sd, xl = LE(19.55) - 0.32;
    const g = skinGroup(xl, zt, side);
    add(box(0.34, 0.05, 0.14, 0.015), edgeM, 0, 0.01, 0, g).name = 'navHousing';
    add(box(0.22, 0.05, 0.09, 0.015), sd < 0 ? redL : greenL, 0.02, 0.035, 0, g).name = 'navLens';
    const g2 = skinGroup(TE(19.55) + 0.28, zt, side);
    add(box(0.2, 0.04, 0.1, 0.012), edgeM, 0, 0.005, 0, g2); add(box(0.12, 0.04, 0.06, 0.01), whiteL, 0, 0.025, 0, g2);
    // formation light strips
    const fz = 18.6*sd, fx = xAt(0.45, 18.6);
    quad([[fx + 0.4, fz - 0.05],[fx + 0.4, fz + 0.05],[fx - 0.4, fz + 0.05],[fx - 0.4, fz - 0.05]], side, 0.02, M(0xc8f0b0, {roughness:0.4}), 3, 1, 'formLight');
  }
  // anti-collision beacons (top behind the cockpit spine, bottom behind the weapons bays)
  for (const [x, side] of [[-0.5, 1], [-4.3, -1]]){
    const g = skinGroup(x, 0, side);
    add(cyl(0.13, 0.15, 0.05, 16), edgeM, 0, 0.0, 0, g).name = 'beaconBase';
    const d = add(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI*2, 0, Math.PI/2), redL, 0, 0.02, 0, g); d.name = 'beacon';
  }
  // blade antennas under the body
  const bladeGeo = (() => { const sh = new THREE.Shape([[0.18,0],[-0.2,0],[-0.06,0.3],[0.02,0.3]].map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, {depth:0.03, bevelEnabled:false}); g.translate(0, -0.02, -0.015); return g; })();
  for (const [x, z] of [[2.2, 2.1], [2.2, -2.1], [-3.2, 2.15], [-3.2, -2.15], [-5.3, 0], [7.4, 0], [-1.0, 5.6], [-1.0, -5.6]]){
    const g = skinGroup(x, z, -1);
    add(box(0.42, 0.03, 0.12, 0.01), edgeM, 0, 0, 0, g).name = 'antBase';
    add(bladeGeo, skinD, 0, 0, 0, g).name = 'antenna';
  }
  // flush antenna windows on top
  for (const [x, z, w] of [[0.8, 4.6, 0.5], [-4.2, 0.95, 0.45], [6.6, 1.95, 0.4], [-6.0, 5.8, 0.5], [-2.0, 11.0, 0.4]]) for (const sd of [-1, 1])
    quad([[x + w/2, sd*(z - w/2)],[x + w/2, sd*(z + w/2)],[x - w/2, sd*(z + w/2)],[x - w/2, sd*(z - w/2)]], 1, 0.012, M(0x7a7f84, {roughness:0.85, flatShading:false}), 2, 2, 'flushAnt');
  // aerial refuelling receptacle on the spine
  {
    const slip = M(0x63686c, {roughness:0.8, flatShading:false});
    quad([[3.05, -0.52],[3.05, 0.52],[1.15, 0.32],[1.15, -0.32]], 1, 0.01, slip, 6, 3, 'slipway');
    for (const zz of [-0.2, 0, 0.2]) quad([[3.0, zz*1.5 - 0.015],[3.0, zz*1.5 + 0.015],[1.3, zz + 0.015],[1.3, zz - 0.015]], 1, 0.018, whiteL, 6, 1, 'guideLine');
    quad([[1.75, -0.16],[1.75, 0.16],[1.35, 0.16],[1.35, -0.16]], 1, 0.016, ductM, 2, 2, 'receptacle');
    for (const sd of [-1, 1]) quad([[3.1, sd*0.55],[3.1, sd*0.6],[1.1, sd*0.36],[1.1, sd*0.31]], 1, 0.016, edgeM, 6, 1, 'slipDoorSeam');
    const g = skinGroup(3.3, 0, 1); add(box(0.14, 0.05, 0.1, 0.012), edgeM, 0, 0, 0, g); add(box(0.08, 0.05, 0.06, 0.01), lamp, 0, 0.025, 0, g);
  }
  // walkway (no-step boundary) lines along the spine
  for (const sd of [-1, 1]){
    quad([[0.9, sd*0.72],[0.9, sd*0.76],[-5.6, sd*0.76],[-5.6, sd*0.72]], 1, 0.016, M(0x6b7075, {flatShading:false}), 14, 1, 'walkLine');
  }
  quad([[0.92, -0.76],[0.92, 0.76],[0.88, 0.76],[0.88, -0.76]], 1, 0.016, M(0x6b7075, {flatShading:false}), 1, 4, 'walkLine');

  // team band repeated under the body sides so it reads from below
  for (const sd of [-1, 1]){
    const n = 7, x0 = 5.0, x1 = -6.6;
    for (let k = 0; k < n; k++){
      const a = x0 + (x1 - x0)*k/n - 0.2, b = x0 + (x1 - x0)*(k+1)/n + 0.2;
      const za = 4.55 + 0.4*(k/n), zb = 4.55 + 0.4*((k+1)/n);
      quad([[a, sd*za],[a, sd*(za+0.36)],[b, sd*(zb+0.36)],[b, sd*zb]], -1, 0.02, team, 6, 2, 'teamSideLow');
    }
  }

  // ================= GEAR BAY PLUMBING, STRUT FITTINGS, CHOCK ROPES =================
  for (const sd of [-1, 1]){
    const x0 = -2.7, x1 = 0.25;
    for (const zz of [2.9, 3.15, 3.95, 4.2, 4.32]){
      const y = surfY(-1.2, sd*zz, -1) - 0.035;
      const t = add(cyl(0.02, 0.02, x1 - x0, 8), k2Mat(zz), (x0 + x1)/2, y, sd*zz); t.rotation.z = Math.PI/2; t.name = 'bayPipe';
      for (const cx of [x0 + 0.4, (x0 + x1)/2, x1 - 0.4]) add(box(0.05, 0.05, 0.06, 0.01), steel, cx, y, sd*zz).name = 'clamp';
    }
    // strut collars and uplock block
    const top = surfY(-1.2, sd*3.55, -1);
    for (const yy of [1.35, top - 0.12]){ const c = add(new THREE.TorusGeometry(0.17, 0.03, 8, 18), steel, -1.2, yy, sd*3.55); c.rotation.x = Math.PI/2; c.name = 'collar'; }
    add(box(0.24, 0.16, 0.2, 0.03), steel, -1.2 - 0.22, top - 0.08, sd*3.55).name = 'uplock';
    // chock ropes
    for (const ws of [-1, 1]){ const zc = sd*3.55 + ws*0.42; add(box(1.12, 0.03, 0.03, 0.008), yellow, -1.2, 0.06, zc + ws*0.2).name = 'chockRope'; }
  }
  function k2Mat(z){ return Math.round(z*10) % 2 ? M(0x6d7a86, {flatShading:false}) : M(0x8a7a52, {flatShading:false}); }
  for (const ws of [-1, 1]) add(box(0.8, 0.03, 0.03, 0.008), yellow, 5.6, 0.06, ws*(0.27 + ws*0.17)).name = 'chockRope';
  {
    const top = surfY(5.6, 0, -1);
    for (const yy of [0.95, top - 0.1]){ const c = add(new THREE.TorusGeometry(0.13, 0.025, 8, 16), steel, 5.6, yy, 0); c.rotation.x = Math.PI/2; c.name = 'collar'; }
    for (const zz of [-0.25, 0.25]){ const y = top - 0.03; const t = add(cyl(0.018, 0.018, 1.9, 8), k2Mat(3.1), 5.7, y, zz); t.rotation.z = Math.PI/2; t.name = 'bayPipe'; }
  }

  // ================= SMALL UNDERSIDE FITTINGS: drains, vents, bay equipment, exhaust edge scallops =================
  for (const [x, z] of [[1.0, 2.0], [-0.4, 2.2], [-4.6, 1.9], [-5.6, 2.4], [3.6, 2.0], [-2.0, 5.2], [-4.0, 5.4], [1.8, 5.0], [-6.2, 1.2], [4.6, 1.2], [0.2, 8.0], [-3.0, 9.8]])
    for (const sd of [-1, 1]){
      const g = skinGroup(x, z*sd, -1);
      add(cyl(0.035, 0.045, 0.08, 8), edgeM, 0, 0.03, 0, g).name = 'drain';
      add(box(0.18, 0.02, 0.09, 0.006), ventM, -0.12, 0.004, 0, g).name = 'vent';
    }
  for (const sd of [-1, 1]){
    // equipment boxes on the main bay ceiling
    for (const [x, zz, w, d] of [[-0.3, 3.55, 0.4, 0.3], [-2.3, 3.4, 0.35, 0.4], [-0.8, 4.3, 0.3, 0.2], [-2.0, 2.85, 0.3, 0.2]]){
      const y = surfY(x, sd*zz, -1);
      add(box(w, 0.09, d, 0.015), M(0x7f8487), x, y - 0.03, sd*zz).name = 'bayBox';
    }
    // exhaust deck edge scallops (heat shield shingles along both deck edges)
    for (let k = 0; k < 9; k++){
      const u = (k + 0.5)/9, x = -4.7 + (-7.4 + 4.7)*u;
      for (const zz of [1.82 + (2.17 - 1.82)*u - 0.08, 3.9 + (4.15 - 3.9)*u + 0.08])
        quad([[x + 0.13, sd*(zz - 0.06)],[x + 0.13, sd*(zz + 0.06)],[x - 0.13, sd*(zz + 0.06)],[x - 0.13, sd*(zz - 0.06)]], 1, 0.02, exhM, 2, 1, 'exhShingle');
    }
  }
  // nose-gear grounding cable to the ramp
  {
    const a = new THREE.Vector3(5.6, 0.7, 0.12), b = new THREE.Vector3(6.4, 0.015, 0.5), d = b.clone().sub(a);
    const c = add(cyl(0.01, 0.01, d.length(), 6), yellow, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2); c.quaternion.setFromUnitVectors(UP, d.normalize()); c.name = 'groundWire';
    add(box(0.1, 0.03, 0.06, 0.008), steel, b.x, 0.015, b.z).name = 'groundClip';
  }

  // ================= MORE FITTINGS =================
  // generic panel with sawtooth fore/aft edges from a quad [fwdIn, fwdOut, aftOut, aftIn]
  function doorQ(q, side, h = 0.014){
    quad(q, side, h, doorM, 3, 2, 'actDoor');
    for (const [a, b, dir] of [[q[0], q[1], 1], [q[3], q[2], -1]]){
      const nT = Math.max(2, Math.round(Math.hypot(b[0]-a[0], b[1]-a[1])/0.25));
      for (let i = 0; i < nT; i++){
        const p0 = [a[0] + (b[0]-a[0])*i/nT, a[1] + (b[1]-a[1])*i/nT], p1 = [a[0] + (b[0]-a[0])*(i+1)/nT, a[1] + (b[1]-a[1])*(i+1)/nT];
        const ap = [(p0[0] + p1[0])/2 + dir*0.14, (p0[1] + p1[1])/2];
        quad([p0, ap, ap, p1], side, h, doorM, 2, 2, 'actTooth');
      }
    }
  }
  // elevon actuator access panels under the wing, ahead of each control surface
  for (const sd of [-1, 1]){
    const segs = [[ZA + 0.35, 6.3, 1.0], [6.45, 8.4, 1.0], [8.55, 10.5, 1.0], [10.65, ZK - 0.3, 1.0], [ZK + 0.3, 14.5, 0.62], [14.65, 16.3, 0.62], [16.45, 17.95, 0.62], [18.1, B - 0.12, 0.62]];
    for (const [z0, z1, d] of segs){
      const zm = (z0 + z1)/2, w = Math.min(0.55, (z1 - z0)*0.3);
      const za = (zm - w/2), zb = (zm + w/2), off = d > 0.8 ? 0.25 : 0.15, len = d > 0.8 ? 0.55 : 0.4;
      const q = [[TE(za) + d + off + len, za*sd], [TE(zb) + d + off + len, zb*sd], [TE(zb) + d + off, zb*sd], [TE(za) + d + off, za*sd]];
      doorQ(q, -1);
    }
  }
  // weapons-bay door hinge fairings along the outer seams
  for (const sd of [-1, 1]) for (const ze of [0.12, 0.89, 1.68]) for (let k = 0; k < 6; k++){
    const x = 2.5 - k*1.1;
    quad([[x + 0.14, sd*(ze - 0.035)],[x + 0.14, sd*(ze + 0.035)],[x - 0.14, sd*(ze + 0.035)],[x - 0.14, sd*(ze - 0.035)]], -1, 0.035, edgeM, 2, 1, 'bayHinge');
  }
  // trailing-edge closure strips on the bare TE stretches
  for (const sd of [-1, 1]) for (const side of [1, -1]){
    for (const [z0, z1] of [[0.05, 0.14], [ZA - 0.33, ZA + 0.33], [ZK - 0.28, ZK + 0.28]])
      patch((u, v) => { const z = (z0 + (z1 - z0)*v)*sd; const te = TE(z); return [te + 0.02 + 0.35*(1 - u), z]; }, side, 0.01, edgeM, 2, 2, 'teStrip');
  }
  // static ports and small vents on top
  for (const [x, z] of [[6.9, 1.75], [6.3, 2.2], [3.0, 4.3], [0.0, 4.5], [-2.8, 4.45], [-5.5, 4.5], [2.2, 5.6], [-0.9, 7.6], [-3.8, 8.6], [-1.2, 12.9], [-4.2, 18.2], [-0.2, 0.9], [-6.2, 0.4], [4.0, 1.8], [5.6, 1.85]])
    for (const sd of [-1, 1]){
      const g = skinGroup(x, z*sd, 1);
      add(cyl(0.05, 0.05, 0.025, 10), edgeM, 0, 0.004, 0, g).name = 'staticPort';
      add(box(0.16, 0.02, 0.08, 0.006), ventM, -0.14, 0.004, 0, g).name = 'topVent';
    }
  // extra underside drains
  for (const [x, z] of [[-6.0, 4.3], [-3.0, 6.3], [1.2, 9.0], [-2.0, 12.4], [-3.4, 15.8], [-4.6, 18.6], [6.2, 1.5], [3.9, 1.2], [-1.6, 5.0], [-6.8, 3.0]])
    for (const sd of [-1, 1]){ const g = skinGroup(x, z*sd, -1); add(cyl(0.03, 0.04, 0.07, 8), edgeM, 0, 0.025, 0, g).name = 'drain'; }
  // gear details: door linkages, axle nuts, harness, fork bolts
  for (const sd of [-1, 1]){
    const gx = -1.2, gz = sd*3.55;
    for (const zd of [2.7, 4.45]){
      const zz = sd*zd, y0 = surfY(gx + 0.6, zz, -1);
      const a = new THREE.Vector3(gx + 0.6, y0 - 0.01, zz + (zd < 3 ? sd*0.25 : -sd*0.25)), b = new THREE.Vector3(gx + 0.6, y0 - 0.45, zz);
      const dd = b.clone().sub(a); const r = add(cyl(0.02, 0.02, dd.length(), 6), steel, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2); r.quaternion.setFromUnitVectors(UP, dd.normalize()); r.name = 'doorLink';
    }
    for (const ws of [-1, 1]){ const n = add(cyl(0.06, 0.06, 0.05, 6), steel, gx, 0.6, gz + ws*0.65); n.rotation.x = Math.PI/2; n.name = 'axleNut'; }
    const top = surfY(gx, gz, -1);
    const hz = add(cyl(0.015, 0.015, top - 1.3, 6), dark, gx + 0.17, (top + 1.3)/2, gz); hz.name = 'harness';
    for (const bx of [-0.12, 0.12]) for (const bz of [-0.18, 0.18]){ const b = add(cyl(0.025, 0.025, 0.05, 6), steel, gx + bx, 0.72, gz + bz); b.name = 'forkBolt'; }
  }
  for (const ws of [-1, 1]){ const n = add(cyl(0.045, 0.045, 0.04, 6), steel, 5.6, 0.42, ws*0.43); n.rotation.x = Math.PI/2; n.name = 'axleNut'; }
  // ladder handrails
  for (const sz of [-0.22, 0.22]){
    const a = new THREE.Vector3(4.22, surfY(4.22, sz*1.45, -1) + 0.01, sz*1.45), b = new THREE.Vector3(4.5, 0.62, sz*1.08), d = b.clone().sub(a);
    const r = add(cyl(0.016, 0.016, d.length(), 6), yellow, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2); r.quaternion.setFromUnitVectors(UP, d.normalize()); r.name = 'handrail';
  }

  // exhaust deck sawtooth trailing edge, intake bleed slots, APU exhaust grille
  for (const sd of [-1, 1]){
    const a = [-7.55, 4.15], b = [-7.2, 2.15], nT = 8;
    for (let i = 0; i < nT; i++){
      const p0 = [a[0] + (b[0]-a[0])*i/nT, (a[1] + (b[1]-a[1])*i/nT)*sd], p1 = [a[0] + (b[0]-a[0])*(i+1)/nT, (a[1] + (b[1]-a[1])*(i+1)/nT)*sd];
      const ap = [(p0[0] + p1[0])/2 - 0.22, (p0[1] + p1[1])/2];
      quad([p0, ap, ap, p1], 1, 0.012, exhM, 2, 2, 'exhTooth');
    }
    for (let k = 0; k < 12; k++){
      const u = (k + 0.5)/12, x = 4.0 + (2.95 - 4.0)*u, z = 1.62 + (3.95 - 1.62)*u;
      quad([[x + 0.05, sd*(z - 0.07)],[x + 0.05, sd*(z + 0.07)],[x - 0.05, sd*(z + 0.07)],[x - 0.05, sd*(z - 0.07)]], 1, 0.014, ventM, 1, 1, 'bleedSlot');
    }
  }
  {
    const q = [[-3.0, 0.98],[-3.0, 1.43],[-3.6, 1.43],[-3.6, 0.98]];
    quad(q, 1, 0.01, ductM, 2, 2, 'apuGrille');
    for (let k = 1; k < 9; k++){ const x = -3.0 - 0.6*k/9; quad([[x + 0.015, 0.98],[x + 0.015, 1.43],[x - 0.015, 1.43],[x - 0.015, 0.98]], 1, 0.03, ventM, 1, 2, 'apuSlat'); }
  }
}});
