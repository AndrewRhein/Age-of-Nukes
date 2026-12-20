// Rockwell B-1B Lancer — supersonic swing-wing heavy bomber (USAF). Parked, wings spread forward (15°).
// Units metres. +X nose, +Y up, +Z starboard.
registerVehicle({ id:'b1b', name:'Rockwell B-1B Lancer', nation:'United States', role:'Supersonic swing-wing heavy bomber', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const V3 = THREE.Vector3;
  const SM = {flatShading:false};
  // ---------------- materials (USAF Gunship Grey scheme) ----------------
  const skin   = paint(0x4c5156, SM);
  const skinD  = paint(0x484d52, SM);
  const skinL  = paint(0x52575c, SM);
  const radome = paint(0x3e4246, SM);
  const seam   = M(0x34383c, SM);
  const metal  = M(0x6a6e72, {roughness:0.55, metalness:0.3, flatShading:false});
  const burnt  = M(0x3a332c, {roughness:0.6, metalness:0.3, flatShading:false});
  const duct   = M(0x161819);
  const strut  = M(0xb9bcbf, {roughness:0.5, flatShading:false});      // gear legs (light grey)
  const chrome = M(0xd6d9dc, {roughness:0.25, metalness:0.6, flatShading:false});
  const tyre   = M(0x1b1b1c, SM);
  const hubM   = M(0x8d9196, SM);
  const glass  = M(0x18303e, {roughness:0.2, metalness:0.2, flatShading:false});
  const lampW  = M(0xf4f1e8, {emissive:new THREE.Color(0x333330)});
  const navR   = M(0xc0261c, {emissive:new THREE.Color(0x3a0806)});
  const navG   = M(0x1f9a3c, {emissive:new THREE.Color(0x05300f)});
  const yellow = M(0xd7b22a);
  const redM   = M(0xa52a1e);
  const team   = mats.team;

  const SR = group();            // starboard half (mirrored to port at the end)

  // ---------------- geometry helpers ----------------
  function fixWinding(g){
    const p = g.attributes.position, ix = g.index; let vol = 0;
    const a = new V3(), b = new V3(), c = new V3();
    for(let i=0;i<ix.count;i+=3){
      a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i+1)); c.fromBufferAttribute(p, ix.getX(i+2));
      vol += a.dot(b.clone().cross(c));
    }
    if(vol < 0){ for(let i=0;i<ix.count;i+=3){ const t = ix.getX(i+1); ix.setX(i+1, ix.getX(i+2)); ix.setX(i+2, t); } }
    g.computeVertexNormals();
    return g;
  }
  // rings: array of arrays of [x,y,z] (same length), closed loops; caps at both ends
  function skinRings(rings, capA=true, capB=true){
    const R = rings[0].length, pos = [], uv = [], idx = [];
    rings.forEach((r,i) => r.forEach((p,j) => { pos.push(...p); uv.push(p[0]*0.35 + p[2]*0.2, p[1]*0.35 + j/R); }));
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<R;j++){
      const a = i*R+j, b = i*R+(j+1)%R, c = (i+1)*R+(j+1)%R, d = (i+1)*R+j;
      idx.push(a,b,c, a,c,d);
    }
    const cap = (r, base, flip) => {
      const cx = r.reduce((s,p)=>s+p[0],0)/R, cy = r.reduce((s,p)=>s+p[1],0)/R, cz = r.reduce((s,p)=>s+p[2],0)/R;
      const ci = pos.length/3; pos.push(cx,cy,cz); uv.push(0,0);
      const st = pos.length/3; r.forEach(p => { pos.push(...p); uv.push(p[0]*0.35, p[2]*0.35); });
      for(let j=0;j<R;j++){ const a = st+j, b = st+(j+1)%R; flip ? idx.push(ci,b,a) : idx.push(ci,a,b); }
    };
    if(capA) cap(rings[0], 0, false);
    if(capB) cap(rings[rings.length-1], 0, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return fixWinding(g);
  }
  // Catmull-Rom interpolation of section keys [x, ...params] (keys sorted by descending x)
  function interp(keys){
    return x => {
      let i = 0; while(i < keys.length-2 && x < keys[i+1][0]) i++;
      const k1 = keys[i], k2 = keys[i+1], k0 = keys[Math.max(0,i-1)], k3 = keys[Math.min(keys.length-1,i+2)];
      const t = Math.max(0, Math.min(1, (k1[0]-x)/(k1[0]-k2[0])));
      const out = [];
      for(let p=1;p<k1.length;p++){
        const p0=k0[p], p1=k1[p], p2=k2[p], p3=k3[p];
        out.push(0.5*((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t*t + (-p0+3*p1-3*p2+p3)*t*t*t));
      }
      return {cy:out[0], hw:out[1], ht:out[2], hb:out[3], n:out[4]};
    };
  }
  // superellipse section point. th: 0 = +Z side, PI/2 = top, PI = -Z side, 3PI/2 = bottom
  function seP(F, x, th, cz=0){
    const P = F(x), c = Math.cos(th), s = Math.sin(th), e = 2/P.n;
    return new V3(x, P.cy + (s>=0?P.ht:P.hb)*Math.sign(s)*Math.pow(Math.abs(s), e), cz + P.hw*Math.sign(c)*Math.pow(Math.abs(c), e));
  }
  function loft(F, x0, x1, nx, segs, mat, cz=0, parent=root){
    const rings = [];
    for(let i=0;i<=nx;i++){
      const x = x0 + (x1-x0)*i/nx, r = [];
      for(let j=0;j<segs;j++) r.push(seP(F, x, j/segs*Math.PI*2, cz).toArray());
      rings.push(r);
    }
    return add(skinRings(rings), mat, 0, 0, 0, parent);
  }
  const root = K.root;
  // place a mesh flush on a superellipse loft surface (local X along the body, local Y = outward normal)
  const _m4 = new THREE.Matrix4();
  function frame(F, x, th, cz=0){
    const d = 0.03;
    const p = seP(F, x, th, cz);
    const tx = seP(F, x+d, th, cz).sub(seP(F, x-d, th, cz));
    const tt = seP(F, x, th+d, cz).sub(seP(F, x, th-d, cz));
    const n = new V3().crossVectors(tx, tt).normalize();
    const X = tx.clone().sub(n.clone().multiplyScalar(tx.dot(n))).normalize();
    const Z = new V3().crossVectors(X, n);
    return {p, n, X, Z};
  }
  function onS(geo, mat, F, x, th, off=0, spin=0, parent=root, cz=0){
    const f = frame(F, x, th, cz);
    const m = add(geo, mat, 0, 0, 0, parent);
    m.quaternion.setFromRotationMatrix(_m4.makeBasis(f.X, f.n, f.Z));
    if(spin) m.rotateY(spin);
    m.position.copy(f.p).addScaledVector(f.n, off);
    return m;
  }
  // NACA-style symmetric airfoil loft. secs: [{x,y,z,c,t}] leading-edge point, chord, thickness.
  // axis 'z': span along Z, thickness along Y (wings). axis 'y': span along Y, thickness along Z (fins).
  const yt = u => 5*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
  function foilGeo(secs, o={}){
    const u0 = o.u0 ?? 0, u1 = o.u1 ?? 1, N = o.N || 12, ax = o.axis || 'z';
    const us = []; for(let i=0;i<=N;i++){ const a = i/N; us.push(u0 + (u1-u0)*(u0===0 ? (1-Math.cos(Math.PI*a/2)) : a)); }
    const pt = (s, u, h) => ax === 'z' ? [s.x - s.c*u, s.y + h, s.z] : [s.x - s.c*u, s.y, s.z + h];
    const rings = secs.map(s => {
      const r = [];
      if(o.shell){ // a thin skin on one side only (stripes, panels)
        const sd = o.shell, e = o.e ?? 0.025;
        us.forEach(u => r.push(pt(s, u, sd*(s.t*yt(u) + e))));
        us.slice().reverse().forEach(u => r.push(pt(s, u, sd*(s.t*yt(u) - 0.01))));
      } else {
        us.forEach(u => r.push(pt(s, u, s.t*yt(u) + (o.e||0))));
        us.slice().reverse().forEach(u => r.push(pt(s, u, -s.t*yt(u) - (o.e||0))));
      }
      return r;
    });
    return skinRings(rings);
  }
  const foil = (secs, mat, o={}, parent=root) => add(foilGeo(secs, o), mat, 0, 0, 0, parent);
  // linear interpolation between two foil sections
  const lerpSec = (a, b, t) => ({x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t, z:a.z+(b.z-a.z)*t, c:a.c+(b.c-a.c)*t, t:a.t+(b.t-a.t)*t});
  // surface point on a foil section (u chord fraction, side +1 upper / -1 lower)
  const foilPt = (s, u, sd, ax='z') => ax==='z' ? new V3(s.x - s.c*u, s.y + sd*s.t*yt(u), s.z) : new V3(s.x - s.c*u, s.y, s.z + sd*s.t*yt(u));
  // rod between two points
  function rod(a, b, r, mat, parent=root, seg=8){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
    return m;
  }
  // tyre: lathe profile around Z axis
  function tyreGeo(r, w){
    const pts = [], n = 10;
    for(let i=0;i<=n;i++){ const a = -Math.PI/2 + Math.PI*i/n; pts.push(new THREE.Vector2(r - w*0.32 + Math.cos(a)*w*0.32, Math.sin(a)*w/2)); }
    pts.unshift(new THREE.Vector2(r*0.55, -w/2)); pts.push(new THREE.Vector2(r*0.55, w/2));
    const g = new THREE.LatheGeometry(pts, 28); g.rotateX(Math.PI/2); return g;
  }

  // =====================================================================
  // FUSELAGE  (nose x=+22.25 … tail x≈-21.8)
  // =====================================================================
  //            x      cy    hw    ht    hb    n
  const FK = [[22.25, 3.22, 0.04, 0.04, 0.04, 2.0],
              [21.7,  3.25, 0.30, 0.30, 0.28, 2.0],
              [20.6,  3.32, 0.66, 0.66, 0.60, 2.0],
              [19.1,  3.42, 1.04, 1.04, 0.96, 2.1],
              [17.6,  3.52, 1.36, 1.38, 1.24, 2.2],
              [16.0,  3.62, 1.62, 1.62, 1.44, 2.3],
              [14.0,  3.70, 1.82, 1.68, 1.57, 2.5],
              [11.0,  3.74, 1.95, 1.64, 1.67, 2.7],
              [ 6.0,  3.76, 2.00, 1.60, 1.71, 2.8],
              [ 0.0,  3.78, 2.00, 1.60, 1.71, 2.8],
              [-5.0,  3.82, 1.95, 1.58, 1.67, 2.7],
              [-9.0,  3.88, 1.82, 1.53, 1.55, 2.6],
              [-13.0, 4.00, 1.55, 1.40, 1.33, 2.4],
              [-16.5, 4.20, 1.18, 1.16, 1.02, 2.2],
              [-19.5, 4.45, 0.76, 0.80, 0.60, 2.1],
              [-21.2, 4.55, 0.42, 0.46, 0.34, 2.0],
              [-21.8, 4.58, 0.24, 0.27, 0.20, 2.0]];
  const FF = interp(FK);
  loft(FF, 21.0, -21.8, 96, 40, skin);
  // nose radome (slightly darker)
  loft(FF, 22.25, 20.95, 12, 40, radome);
  // tail-cone ECM radome
  const tc = add(cyl(0.16, 0.24, 0.6, 16), radome, -22.05, 4.58, 0); tc.rotation.z = Math.PI/2;

  // =====================================================================
  // WING GLOVE (fixed, blended) — starboard, mirrored
  // =====================================================================
  const G = [ {x:10.9, y:3.92, z:0.0, c:22.1, t:1.90},
              {x:10.5, y:3.93, z:1.9, c:21.5, t:1.50},
              {x: 8.7, y:3.96, z:3.0, c:19.1, t:1.05},
              {x: 6.3, y:4.00, z:4.5, c:15.8, t:0.80},
              {x: 3.2, y:4.05, z:6.45, c:7.2, t:0.50} ];
  foil(G, skin, {N:16}, SR);
  // glove outer end fairing (wing pivot seal)
  foil([{x:3.25,y:4.05,z:6.35,c:7.3,t:0.56},{x:3.15,y:4.05,z:6.6,c:7.1,t:0.52}], skinD, {N:12}, SR);

  // =====================================================================
  // OUTER WING (swing wing, 15° sweep), slats / flaps / spoilers
  // =====================================================================
  const WR = {x:3.0, y:4.05, z:6.2, c:6.6, t:0.48}, WT = {x:-0.94, y:4.12, z:20.9, c:1.96, t:0.15};
  foil([WR, WT], skin, {u0:0.13, u1:0.72, N:12}, SR);
  // slats: 4 segments
  const zAt = z => (z - WR.z)/(WT.z - WR.z);
  const slatCuts = [6.75, 10.2, 13.8, 17.4, 20.85];
  for(let i=0;i<4;i++){
    const a = lerpSec(WR, WT, zAt(slatCuts[i]+0.03)), b = lerpSec(WR, WT, zAt(slatCuts[i+1]-0.03));
    foil([a, b], skinL, {u0:0, u1:0.135, N:8}, SR);
  }
  // flaps: 5 segments (inboard of tip), outboard tip aileron-less (spoilers do roll)
  const flapCuts = [6.75, 9.7, 12.6, 15.5, 18.3, 20.85];
  for(let i=0;i<5;i++){
    const a = lerpSec(WR, WT, zAt(flapCuts[i]+0.03)), b = lerpSec(WR, WT, zAt(flapCuts[i+1]-0.03));
    foil([a, b], skinD, {u0:0.715, u1:1.0, N:8}, SR);
  }
  // wing tip cap
  foil([lerpSec(WR, WT, 0.995), {...WT, z:20.95}], skinD, {N:10}, SR);

  // =====================================================================
  // ENGINE NACELLES (two engines side by side under each glove)
  // =====================================================================
  const NZ = 3.9;
  //            x      cy    hw    ht    hb    n
  const NK = [[4.05,  2.55, 1.50, 1.28, 1.02, 5],
              [3.0,   2.52, 1.58, 1.32, 1.08, 5],
              [-1.0,  2.50, 1.64, 1.36, 1.10, 5],
              [-5.0,  2.50, 1.64, 1.46, 1.08, 5],
              [-7.5,  2.50, 1.60, 1.46, 1.02, 4.5],
              [-9.0,  2.48, 1.54, 1.40, 0.96, 4]];
  const NF = interp(NK);
  loft(NF, 4.05, -9.0, 30, 36, skin, NZ, SR);
  // intake faces: two rectangular openings with a central splitter
  const intk = group(4.06, 2.45, NZ, SR);
  add(box(0.10, 1.70, 2.86, 0.03), skinD, 0, 0.02, 0, intk);                 // lip frame
  [-0.73, 0.73].forEach(z => add(box(0.12, 1.42, 1.28, 0.02), duct, 0.02, 0.0, z, intk));
  add(box(0.5, 1.6, 0.12, 0.02), skinL, 0.15, 0.02, 0, intk);                 // splitter between engines
  // inboard boundary-layer splitter plate standing off the fuselage
  add(box(4.2, 1.5, 0.08, 0.02), skinD, 2.0, 2.55, 2.31, SR);

  // exhaust nozzles (F101-GE-102), 2 per nacelle
  [-0.78, 0.78].forEach(dz => {
    const nz = group(-9.0, 2.42, NZ+dz, SR);
    const shroud = add(cyl(0.72, 0.74, 0.5, 20), skinD, -0.2, 0, 0, nz); shroud.rotation.z = Math.PI/2;
    const noz = add(new THREE.CylinderGeometry(0.60, 0.70, 1.1, 20, 1, true), Object.assign(burnt.clone(),{side:THREE.DoubleSide}), -0.95, 0, 0, nz); noz.rotation.z = Math.PI/2;
    const inner = add(cyl(0.55, 0.55, 0.12, 18), M(0x1a1714), -0.85, 0, 0, nz); inner.rotation.z = Math.PI/2;
    const cone = add(cyl(0.05, 0.30, 0.5, 12), metal, -0.95, 0, 0, nz); cone.rotation.z = -Math.PI/2;
  });

  // =====================================================================
  // TAIL: fin + dorsal fillet + low-set all-moving tailplane
  // =====================================================================
  const FR = {x:-11.6, y:4.9, z:0, c:9.0, t:0.70}, FT = {x:-18.6, y:10.2, z:0, c:2.65, t:0.20};
  foil([FR, FT], skin, {axis:'y', u0:0, u1:0.78, N:12});
  // rudder in three segments
  const ry = [5.4, 7.0, 8.6, 10.15];
  const fAt = y => (y - FR.y)/(FT.y - FR.y);
  for(let i=0;i<3;i++){
    const a = lerpSec(FR, FT, fAt(ry[i]+0.03)), b = lerpSec(FR, FT, fAt(ry[i+1]-0.03));
    foil([a, b], skinD, {axis:'y', u0:0.775, u1:1.0, N:8});
  }
  foil([lerpSec(FR, FT, 0.99), {...FT, y:10.26}], skinD, {axis:'y', N:10});        // fin cap
  // dorsal fillet running forward along the spine
  foil([{x:-7.0, y:5.25, z:0, c:6.0, t:0.40},{x:-11.0, y:5.95, z:0, c:2.8, t:0.36}], skin, {axis:'y', N:10});
  // tailplane pivot fairing on the fin
  const TPY = 6.05;
  const pf = add(new THREE.SphereGeometry(1, 20, 12), skin, -17.3, TPY, 0); pf.scale.set(2.3, 0.4, 0.46);
  // tailplane (all-moving), starboard
  const TR = {x:-14.9, y:TPY, z:0.2, c:5.1, t:0.40}, TT = {x:-20.1, y:TPY+0.05, z:6.85, c:1.75, t:0.12};
  foil([TR, TT], skin, {N:12}, SR);
  foil([lerpSec(TR, TT, 0.99), {...TT, z:6.9}], skinD, {N:8}, SR);

  // =====================================================================
  // LANDING GEAR
  // =====================================================================
  const tread = 0.02;
  function wheel(x, y, z, r, w, parent, dir=1){
    const g = group(x, y, z, parent);
    add(tyreGeo(r - tread, w), tyre, 0, 0, 0, g);
    const hb = add(cyl(r*0.52, r*0.52, w*0.84, 18), hubM, 0, 0, 0, g); hb.rotation.x = Math.PI/2;
    const hc = add(cyl(r*0.22, r*0.26, 0.08, 12), metal, 0, 0, dir*w*0.44, g); hc.rotation.x = Math.PI/2;
    const nt = Math.round(r*58);
    for(let k=0;k<nt;k++){
      const a = -Math.PI/2 + k/nt*Math.PI*2;
      const tb = add(box(0.06, r*0.13, w*0.74, 0.012), tyre, Math.cos(a)*(r-0.03), Math.sin(a)*(r-0.03), 0, g); tb.rotation.z = a;
    }
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2; const bt = add(cyl(0.022, 0.022, 0.05, 6), metal, Math.cos(a)*r*0.38, Math.sin(a)*r*0.38, dir*w*0.43, g); bt.rotation.x = Math.PI/2; }
    const sw = add(new THREE.TorusGeometry(r*0.62, 0.018, 4, 24), seam, 0, 0, dir*w*0.43, g);
    return g;
  }
  // ---- nose gear (twin wheels) ----
  const NGX = 13.0, NR = 0.445;
  const ng = group(NGX, 0, 0);
  [-0.28, 0.28].forEach(z => wheel(0, NR, z, NR, 0.29, ng, Math.sign(z)));
  const nAx = add(cyl(0.07, 0.07, 0.86, 10), chrome, 0, NR, 0, ng); nAx.rotation.x = Math.PI/2;
  add(box(0.3, 0.34, 0.26, 0.04), strut, 0.05, NR+0.18, 0, ng);                    // axle yoke
  add(cyl(0.085, 0.085, 0.75, 12), chrome, 0.08, NR+0.6, 0, ng);                   // oleo piston
  add(cyl(0.15, 0.15, 1.0, 12), strut, 0.08, NR+1.4, 0, ng);                       // oleo cylinder
  rod([NGX+0.08-NGX, NR+1.7, 0], [-1.3, 2.18, 0], 0.07, strut, ng);                // drag brace
  add(box(0.5, 0.4, 0.5, 0.05), strut, 0.08, 2.05, 0, ng);                        // trunnion block

  // ---- main gear (two 4-wheel bogies) ----
  const MGX = -4.5, MGZ = 2.15, MR = 0.585;
  const mg = group(MGX, 0, MGZ, SR);
  [[-0.66,-0.36],[-0.66,0.36],[0.66,-0.36],[0.66,0.36]].forEach(([x,z]) => wheel(x, MR, z, MR, 0.40, mg, Math.sign(z)));
  [-0.66, 0.66].forEach(x => { const a = add(cyl(0.09, 0.09, 1.12, 10), chrome, x, MR, 0, mg); a.rotation.x = Math.PI/2; });
  add(box(1.75, 0.22, 0.26, 0.05), strut, 0, MR+0.06, 0, mg);                     // bogie beam
  add(cyl(0.13, 0.13, 0.85, 12), chrome, 0, MR+0.55, 0, mg);                       // piston
  add(cyl(0.22, 0.22, 1.2, 14), strut, 0, MR+1.45, 0, mg);                         // oleo cylinder
  rod([0, MR+1.6, 0], [1.6, 2.65, -0.25], 0.09, strut, mg);                        // drag brace
  rod([0, MR+1.5, 0], [-1.3, 2.6, -0.2], 0.08, strut, mg);                         // side/aft brace
  // wheel well block between fuselage and nacelle (main gear attaches here)
  add(box(4.4, 0.9, 1.3, 0.05), skinD, MGX, 2.55, 1.85, SR);


  // =====================================================================
  // DETAIL HELPERS
  // =====================================================================
  const D2R = Math.PI/180;
  // place on a foil surface between sections A and B: s span fraction, u chord fraction, sd +1 upper/-1 lower
  function onFoil(geo, mat, A, B, s, u, sd, off=0, parent=root, ax='z', spin=0){
    const d = 0.004;
    const P = (ss, uu) => foilPt(lerpSec(A, B, ss), uu, sd, ax);
    const p = P(s, u);
    const tu = P(s, Math.min(1, u+d)).sub(P(s, Math.max(0.001, u-d)));      // chordwise (towards TE)
    const ts = P(Math.min(1, s+d), u).sub(P(Math.max(0, s-d), u));          // spanwise
    let n = new V3().crossVectors(tu, ts).normalize();
    const out = ax === 'z' ? new V3(0, sd, 0) : new V3(0, 0, sd);
    if(n.dot(out) < 0) n.negate();
    const X = tu.clone().negate().sub(n.clone().multiplyScalar(-tu.dot(n))).normalize();   // local X points forward
    const Z = new V3().crossVectors(X, n);
    const m = add(geo, mat, 0, 0, 0, parent);
    m.quaternion.setFromRotationMatrix(_m4.makeBasis(X, n, Z));
    if(spin) m.rotateY(spin);
    m.position.copy(p).addScaledVector(n, off);
    return m;
  }
  // does a fuselage surface point sit under the glove / fin / gear well (i.e. would be buried)?
  function fuseFree(x, th){
    const p = seP(FF, x, th);
    if(x < 10.9 && x > -11.9 && p.z > 0.9 && p.y < 4.95 && p.y > 2.9) return false;
    if(x < -6.6 && Math.abs(th - Math.PI/2) < 0.22) return false;
    if(x < -1.8 && x > -7.2 && p.z > 1.0 && p.y < 3.3) return false;
    return true;
  }
  const thin = (w, d, h=0.022) => box(w, h, d, 0.008);
  const stripeTh = x => (x > 11 ? 26 : x < -12 ? 32 : 40)*D2R;

  // =====================================================================
  // COCKPIT: windscreens + frames, crew escape hatches, refuelling receptacle
  // =====================================================================
  // starboard windscreen panels (front + side), mirrored with SR
  [[16.7, 73*D2R, 1.4, 0.72], [16.15, 46*D2R, 1.2, 0.62]].forEach(([x, th, L, W]) => {
    onS(thin(L, W, 0.05), glass, FF, x, th, 0.01, 0, SR);
    onS(thin(L+0.1, 0.07, 0.07), seam, FF, x, th + (W/2+0.02)/1.55, 0.015, 0, SR);  // upper frame
    onS(thin(L+0.1, 0.07, 0.07), seam, FF, x, th - (W/2+0.02)/1.55, 0.015, 0, SR);  // lower frame
    onS(thin(0.07, W+0.1, 0.07), seam, FF, x + L/2, th, 0.015, 0, SR);              // front post
    onS(thin(0.07, W+0.1, 0.07), seam, FF, x - L/2, th, 0.015, 0, SR);              // rear post
  });
  onS(thin(1.45, 0.12, 0.08), seam, FF, 16.7, 90*D2R, 0.015);                      // centre post
  // crew escape hatches (4) with small overhead windows
  [[15.0, 74], [13.6, 74]].forEach(([x, thd]) => {
    onS(thin(0.95, 0.95, 0.03), skinL, FF, x, thd*D2R, 0.005, 0, SR);
    onS(thin(0.99, 0.05, 0.04), seam, FF, x, thd*D2R + 0.30, 0.01, 0, SR);
    onS(thin(0.99, 0.05, 0.04), seam, FF, x, thd*D2R - 0.30, 0.01, 0, SR);
    onS(thin(0.3, 0.22, 0.045), glass, FF, x + 0.2, thd*D2R, 0.012, 0, SR);
    onS(thin(0.12, 0.06, 0.05), yellow, FF, x - 0.36, thd*D2R + 0.18, 0.015, 0, SR);    // rescue handle marking
  });
  // air-refuelling receptacle (UARRSI) ahead of the windscreen, with guide stripes
  onS(thin(0.9, 0.5, 0.04), duct, FF, 19.0, 90*D2R, 0.0);
  onS(thin(1.0, 0.06, 0.045), seam, FF, 19.0, 90*D2R + 0.24, 0.005);
  onS(thin(1.0, 0.06, 0.045), seam, FF, 19.0, 90*D2R - 0.24, 0.005);
  for(let i=0;i<3;i++) onS(thin(0.3, 0.06, 0.03), lampW, FF, 20.3 - i*0.42, 90*D2R, 0.0);
  // nose radome joint ring (segmented)
  for(let k=0;k<20;k++) onS(thin(0.05, 0.22, 0.03), seam, FF, 20.98, k/20*Math.PI*2, 0.0);
  // pitot probes + AoA vanes on the nose sides, with remove-before-flight streamers
  [[20.2, 12], [19.6, -18]].forEach(([x, thd]) => {
    const f = frame(FF, x, thd*D2R);
    const base = onS(cyl(0.06, 0.07, 0.08, 8), skinD, FF, x, thd*D2R, 0.02, 0, SR);
    const tip = f.p.clone().addScaledVector(f.n, 0.04);
    rod(tip.toArray(), tip.clone().add(new V3(0.45, 0, 0)).addScaledVector(f.n, 0.12).toArray(), 0.025, chrome, SR, 6);
    const cov = add(box(0.18, 0.06, 0.06, 0.01), redM, tip.x + 0.42, tip.y + f.n.y*0.12, tip.z + f.n.z*0.12, SR);
    add(box(0.03, 0.5, 0.06, 0.005), redM, tip.x + 0.48, tip.y + f.n.y*0.12 - 0.27, tip.z + f.n.z*0.12 + 0.02, SR);
  });
  [17.9].forEach(x => { onS(cyl(0.05, 0.05, 0.06, 8), skinD, FF, x, 5*D2R, 0.02, 0, SR); onS(box(0.16, 0.12, 0.02, 0.005), metal, FF, x - 0.06, 5*D2R, 0.08, 0, SR); });

  // =====================================================================
  // FUSELAGE PANELLING: frame seams, longerons, access panels
  // =====================================================================
  // circumferential panel seams every ~1.25 m, segmented around the visible upper half
  for(let x = 19.6; x > -21.0; x -= 1.5){
    const P = FF(x);
    const r = (P.hw + P.ht)/2;
    const seg = Math.max(0.18, Math.min(0.5, r*0.24));
    const nseg = Math.round((Math.PI*r)/seg);
    for(let k=1;k<nseg;k++){
      const th = -0.35 + (Math.PI + 0.7)*k/nseg;
      if(th > Math.PI/2) continue;                 // starboard half; port is mirrored
      if(!fuseFree(x, th)) continue;
      if(Math.abs(th - stripeTh(x)) < 0.2) continue;
      if(x > 15.4 && x < 17.5 && th > 0.6) continue; // keep off the windscreens
      onS(thin(0.045, seg*0.92, 0.025), seam, FF, x, th, 0.0, 0, SR);
    }
    // lower half forward of the glove
    if(x > 10.8){
      for(let k=1;k<7;k++){ const th = -k*0.24; onS(thin(0.045, seg*0.92, 0.025), seam, FF, x, th, 0.0, 0, SR); }
    }
  }
  // longitudinal seams
  [[0.95, 18.5, -18.5], [1.32, 14.8, -6.4], [0.62, 18.5, -18.5]].forEach(([th, xa, xb]) => {
    for(let x = xa; x > xb; x -= 0.95){
      if(!fuseFree(x, th)) continue;
      if(Math.abs(th - stripeTh(x)) < 0.2) continue;
      if(x > 15.4 && x < 17.5) continue;
      onS(thin(0.88, 0.04, 0.025), seam, FF, x, th, 0.0, 0, SR);
    }
  });
  // spine centreline seam
  for(let x = 14.2; x > -6.4; x -= 0.95) onS(thin(0.88, 0.04, 0.025), seam, FF, x, Math.PI/2, 0.0);
  // access panels (raised, two tones)
  const panelSpots = [];
  for(let x = 18.2; x > -19.5; x -= 2.3) for(const thd of [17, 62, 80]) panelSpots.push([x + (thd===62?1.1:0), thd*D2R]);
  for(let x = 15.6; x > 11.2; x -= 2.2) for(const thd of [-22]) panelSpots.push([x, thd*D2R]);
  panelSpots.forEach(([x, th], i) => {
    if(!fuseFree(x, th) || !fuseFree(x+0.4, th) || !fuseFree(x-0.4, th)) return;
    if(Math.abs(th - stripeTh(x)) < 0.3) return;
    if(x > 15.0 && x < 17.7 && th > 0.6) return;
    if(x > 12.9 && x < 15.6 && th > 1.0) return;
    const w = 0.55 + (i%3)*0.18, d = 0.35 + (i%4)*0.08;
    onS(thin(w, d, 0.03), i%2 ? skinD : skinL, FF, x, th, 0.004, 0, SR);
    // corner fasteners
    if(i%2 === 0) [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b]) => onS(cyl(0.025, 0.025, 0.035, 6), seam, FF, x + a*(w/2-0.06), th + b*(d/2-0.06)/((FF(x).hw+FF(x).ht)/2), 0.02, 0, SR));
  });
  // formation strip lights (slime lights) on the fuselage sides and fin
  [[14.3, 12], [-15.6, 14]].forEach(([x, thd]) => onS(thin(1.0, 0.09, 0.035), M(0x9fd48c, {emissive:new THREE.Color(0x1c3518)}), FF, x, thd*D2R, 0.008, 0.25, SR));

  // =====================================================================
  // TEAM COLOUR: segmented band along both fuselage sides + band on each side of the fin
  // =====================================================================
  for(let x = 13.4; x > -17.6; x -= 1.55){
    const th = stripeTh(x);
    onS(thin(1.25, 0.42, 0.03), team, FF, x, th, 0.012, 0, SR);
  }
  [1, -1].forEach(sd => foil([lerpSec(FR, FT, 0.48), lerpSec(FR, FT, 0.58)], team, {axis:'y', shell:sd, u0:0.04, u1:0.95, N:10, e:0.02}));
  // wing-tip team bands (upper surface)
  foil([lerpSec(WR, WT, 0.88), lerpSec(WR, WT, 0.93)], team, {shell:1, u0:0.14, u1:0.7, N:8, e:0.02}, SR);

  // =====================================================================
  // GLOVE + WING DETAIL
  // =====================================================================
  // wing pivot cover and overwing seal fairing
  onFoil(cyl(0.55, 0.6, 0.06, 18), skinL, G[3], G[4], 0.78, 0.42, 1, 0.01, SR);
  onFoil(cyl(0.3, 0.3, 0.08, 12), seam, G[3], G[4], 0.78, 0.42, 1, 0.04, SR);
  // glove upper surface seams and panels
  for(let s=0.1; s<0.95; s+=0.2) for(const u of [0.3, 0.55, 0.8]) onFoil(thin(0.05, 0.9, 0.02), seam, G[1], G[3], s, u, 1, 0.0, SR);
  for(let s=0.15; s<0.95; s+=0.25) for(let u=0.2; u<0.85; u+=0.3) onFoil(thin(0.7, 0.45, 0.025), (Math.round(s*10+u*10))%2 ? skinD : skinL, G[1], G[3], s, u, 1, 0.004, SR);
  for(let s=0.2; s<0.9; s+=0.3) for(let u=0.2; u<0.8; u+=0.25) onFoil(thin(0.6, 0.05, 0.02), seam, G[3], G[4], s, u, 1, 0.0, SR);
  // glove underside panels
  for(let s=0.1; s<0.95; s+=0.22) for(let u=0.08; u<0.3; u+=0.1) onFoil(thin(0.6, 0.45, 0.025), skinD, G[2], G[4], s, u, -1, 0.004, SR);
  // fuel vent and ECM (ALQ-161) blister on the glove leading edge
  onFoil(box(0.8, 0.22, 0.35, 0.08), skinD, G[2], G[3], 0.5, 0.03, -1, 0.02, SR);
  onFoil(box(0.3, 0.12, 0.2, 0.04), duct, G[2], G[3], 0.5, 0.03, -1, 0.09, SR);
  // outer wing: spoilers (4) on the upper surface
  for(let i=0;i<4;i++){
    const a = lerpSec(WR, WT, zAt(7.0 + i*2.9)), b = lerpSec(WR, WT, zAt(9.7 + i*2.9));
    foil([a, b], skinL, {shell:1, u0:0.56, u1:0.705, N:6, e:0.018}, SR);
  }
  // spanwise + chordwise panel seams on the outer wing
  for(let s=0.04; s<0.98; s+=0.06){
    [0.25, 0.4, 0.52].forEach(u => onFoil(thin(0.035, 0.85, 0.02), seam, WR, WT, s, u, 1, 0.0, SR));
    [0.3, 0.5].forEach(u => onFoil(thin(0.035, 0.85, 0.02), seam, WR, WT, s, u, -1, 0.0, SR));
  }
  for(let s=0.08; s<0.95; s+=0.12) [0.18, 0.31, 0.45].forEach(u => onFoil(thin(0.55, 0.035, 0.02), seam, WR, WT, s, u, 1, 0.0, SR));
  // access panels on the outer wing top
  for(let s=0.1; s<0.9; s+=0.13) onFoil(thin(0.55, 0.38, 0.025), skinD, WR, WT, s, 0.36, 1, 0.004, SR);
  // flap track fairings under the trailing edge (5) and slat tracks (4)
  for(let i=0;i<5;i++){
    const s = zAt(flapCuts[i] + (flapCuts[i+1]-flapCuts[i])*0.5);
    const sec = lerpSec(WR, WT, s), te = foilPt(sec, 0.6, -1);
    const len = sec.c*0.62;
    const tf = add(new THREE.SphereGeometry(1, 12, 8), skin, te.x - len*0.3, te.y - 0.08, te.z, SR);
    tf.scale.set(len*0.55, 0.16, 0.14);
    add(box(0.35, 0.1, 0.06, 0.01), seam, te.x - len*0.72, te.y - 0.03, te.z, SR);
  }
  for(let i=0;i<4;i++){
    const s = zAt(slatCuts[i] + 0.4), sec = lerpSec(WR, WT, s), p = foilPt(sec, 0.12, -1);
    add(box(0.5, 0.07, 0.07, 0.01), metal, p.x + 0.05, p.y - 0.02, p.z, SR);
  }
  // static dischargers along the flap trailing edges and tip
  for(let i=0;i<9;i++){
    const s = 0.06 + i*0.115, sec = lerpSec(WR, WT, Math.min(0.99, s)), p = foilPt(sec, 0.995, 1);
    rod([p.x + 0.02, p.y, p.z], [p.x - 0.28, p.y, p.z], 0.012, seam, SR, 4);
    add(cyl(0.02, 0.02, 0.04, 6), seam, p.x - 0.28, p.y, p.z, SR).rotation.z = Math.PI/2;
  }
  // wing-tip navigation light (starboard green, port re-coloured after mirroring)
  { const p = foilPt(WT, 0.12, 1); const L = add(box(0.3, 0.08, 0.1, 0.02), navG, p.x - 0.05, WT.y + 0.01, 20.97, SR); L.name = 'navlight';
    add(box(0.2, 0.06, 0.08, 0.01), lampW, WT.x - WT.c*0.85, WT.y, 20.95, SR); }

  // =====================================================================
  // NACELLE DETAIL
  // =====================================================================
  // radar-blocker vanes inside each intake
  [-0.73, 0.73].forEach(z => { for(let k=0;k<4;k++) add(box(0.06, 1.3, 0.05, 0.01), M(0x2a2d30), 4.0, 2.45, NZ + z - 0.45 + k*0.3, SR); });
  // intake lip edges
  [[0, 0.86], [0, -0.86]].forEach(([dx, dy]) => add(box(0.18, 0.08, 2.9, 0.02), skinL, 4.08, 2.47 + dy, NZ, SR));
  [-1.43, 1.43].forEach(z => add(box(0.18, 1.72, 0.08, 0.02), skinL, 4.08, 2.47, NZ + z, SR));
  // circumferential seams and engine access doors on nacelle sides/bottom
  for(let x = 3.0; x > -8.8; x -= 1.4) for(let k=0;k<14;k++){
    const th = -Math.PI*0.95 + k*(Math.PI*1.25/13);
    const P = seP(NF, x, th, NZ); if(P.y > 3.4) continue;
    onS(thin(0.045, 0.42, 0.025), seam, NF, x, th, 0.0, 0, SR, NZ);
  }
  for(let x = 2.3; x > -8.0; x -= 1.4){
    [-0.25, -0.7, -1.3, -1.8, -2.4].forEach((th, i) => onS(thin(1.0, 0.5, 0.03), (i+Math.round(x))%2 ? skinD : skinL, NF, x, th, 0.004, 0, SR, NZ));
    // hinge/latch strips
    onS(thin(1.1, 0.05, 0.04), seam, NF, x, -Math.PI/2, 0.01, 0, SR, NZ);
  }
  // cooling scoops and drains along the nacelle
  [[1.0, -0.4], [-2.6, -0.3], [-5.8, -0.45], [-3.5, -2.7], [0.2, -2.6]].forEach(([x, th]) => {
    onS(box(0.5, 0.14, 0.24, 0.04), skinD, NF, x, th, 0.05, 0, SR, NZ);
    onS(box(0.05, 0.09, 0.18, 0.01), duct, NF, x + 0.26, th, 0.07, 0, SR, NZ);
  });
  [[-1.5, -1.57], [-6.5, -1.57], [-7.9, -1.4]].forEach(([x, th]) => onS(cyl(0.03, 0.04, 0.2, 6), metal, NF, x, th, 0.08, 0, SR, NZ));
  // nozzle petals (convergent-divergent), 16 per nozzle
  [-0.78, 0.78].forEach(dz => {
    const cx = -9.95, cy = 2.42, cz = NZ + dz;
    for(let k=0;k<16;k++){
      const a = k/16*Math.PI*2;
      const pe = add(box(1.05, 0.04, 0.24, 0.01), k%2 ? burnt : metal, cx, cy + Math.sin(a)*0.665, cz + Math.cos(a)*0.665, SR);
      pe.rotation.set(Math.PI/2 - a, 0, 0); pe.rotateZ(0.045);
    }
    const ring = add(new THREE.TorusGeometry(0.72, 0.05, 6, 24), seam, -9.35, cy, cz, SR); ring.rotation.y = Math.PI/2;
    // actuators around the nozzle
    for(let k=0;k<6;k++){ const a = k/6*Math.PI*2 + 0.26; const ac = add(cyl(0.035, 0.035, 0.5, 6), chrome, -9.6, cy + Math.sin(a)*0.74, cz + Math.cos(a)*0.74, SR); ac.rotation.z = Math.PI/2; }
  });

  // =====================================================================
  // LANDING GEAR DETAIL: links, actuators, lights, doors, wells
  // =====================================================================
  // nose gear: torque links, steering collar, taxi/landing lights, doors, well
  add(box(0.28, 0.05, 0.06, 0.01), strut, 0.2, NR+0.42, 0.0, ng).rotation.z = 0.7;
  add(box(0.28, 0.05, 0.06, 0.01), strut, 0.2, NR+0.68, 0.0, ng).rotation.z = -0.7;
  add(cyl(0.18, 0.18, 0.12, 12), strut, 0.08, NR+0.95, 0, ng);                    // steering collar
  rod([0.08, NR+0.95, 0.15], [0.35, NR+1.45, 0.2], 0.035, chrome, ng);              // steering actuator
  add(box(0.12, 0.12, 0.62, 0.02), strut, 0.24, NR+1.15, 0, ng);                    // light bar
  [-0.22, 0, 0.22].forEach(z => { add(cyl(0.07, 0.08, 0.1, 10), metal, 0.33, NR+1.15, z, ng).rotation.z = Math.PI/2;
                                   add(cyl(0.06, 0.06, 0.02, 10), lampW, 0.39, NR+1.15, z, ng).rotation.z = Math.PI/2; });
  [-1, 1].forEach(sd => {
    add(box(1.9, 0.7, 0.04, 0.01), skin, 0.2, 1.78, sd*0.52, ng);                   // side doors (open)
    rod([-0.4, 1.6, sd*0.5], [-0.4, 2.12, sd*0.2], 0.025, strut, ng);
  });
  onS(thin(2.3, 0.9, 0.03), duct, FF, NGX+0.15, 1.5*Math.PI, 0.0);                    // nose well opening
  // main gear: torque links, bogie pitch damper, brake lines, doors, well
  add(box(0.36, 0.06, 0.08, 0.01), strut, 0.22, MR+0.55, 0, mg).rotation.z = 0.75;
  add(box(0.36, 0.06, 0.08, 0.01), strut, 0.22, MR+0.86, 0, mg).rotation.z = -0.75;
  rod([0, MR+1.0, 0.0], [0.75, MR+0.12, 0.0], 0.04, chrome, mg);                    // pitch damper
  rod([0.05, MR+2.0, 0.2], [0.6, MR+0.18, 0.2], 0.016, M(0x222222), mg, 5);         // brake lines
  rod([0.05, MR+2.0, -0.2], [-0.6, MR+0.18, -0.2], 0.016, M(0x222222), mg, 5);
  [[-0.66], [0.66]].forEach(([x]) => [-1,1].forEach(z => add(cyl(0.2, 0.2, 0.06, 10), metal, x, MR, z*0.17, mg).rotation.x = Math.PI/2)); // brakes
  add(box(3.4, 1.0, 0.05, 0.01), skin, 0, 1.72, -0.72, mg);                        // inboard gear door (open)
  add(box(3.0, 0.08, 0.06, 0.01), seam, 0, 1.25, -0.72, mg);
  add(box(1.2, 0.85, 0.05, 0.01), skin, 0.3, 1.85, 0.3, mg);                        // strut door
  onS(thin(4.0, 0.9, 0.03), duct, FF, MGX, -62*D2R, 0.0, 0, SR);                    // well opening
  // wheel chocks + tow line (yellow)
  [[NGX, 0, 0.0], [MGX, MGZ, 0.66]].forEach(([x0, z0, dx]) => {
    const r = dx ? MR : NR;
    [-1, 1].forEach(fb => {
      const cx = x0 + fb*(dx + r*0.72 + 0.05);
      const ch = add(box(0.3, 0.26, dx ? 1.25 : 0.95, 0.03), yellow, cx, 0.13, z0, dx ? SR : root);
      ch.rotation.z = fb * 0.35;
    });
    const tl = add(box(2*(dx + r*0.72 + 0.05), 0.04, 0.04, 0.005), M(0x222222), x0, 0.03, z0 + (dx ? 0.55 : 0.4), dx ? SR : root);
  });
  // crew entry hatch + boarding ladder behind the nose gear
  { const hx = 11.2, hy = seP(FF, hx, 1.5*Math.PI).y;
    onS(thin(1.0, 0.75, 0.03), duct, FF, hx, 1.5*Math.PI, 0.0);
    const hd = add(box(0.95, 0.05, 0.7, 0.01), skin, hx - 0.68, hy - 0.42, 0); hd.rotation.z = 1.15;   // hatch door hanging open
    [-0.27, 0.27].forEach(z => rod([hx + 0.2, hy + 0.2, z], [hx - 0.75, 0.04, z], 0.04, metal));
    for(let i=1;i<8;i++){ const t = i/8; add(box(0.07, 0.05, 0.54, 0.01), metal, hx + 0.2 - 0.95*t, hy + 0.2 - (hy + 0.16)*t, 0); }
    [-0.27, 0.27].forEach(z => add(box(0.24, 0.05, 0.12, 0.01), tyre, hx - 0.77, 0.025, z));
  }

  // =====================================================================
  // BELLY: weapon-bay doors (3 bays), deflectors, external hardpoints, Sniper pod
  // =====================================================================
  [[7.1, 4.8], [1.9, 4.8], [-9.6, 4.2]].forEach(([x, L]) => {
    onS(thin(L, 0.85, 0.03), skinD, FF, x, 1.5*Math.PI + 0.3, 0.004, 0, SR);
    onS(thin(L+0.06, 0.05, 0.04), seam, FF, x, 1.5*Math.PI + 0.02, 0.008, 0, SR);
    onS(thin(L+0.06, 0.05, 0.04), seam, FF, x, 1.5*Math.PI + 0.58, 0.008, 0, SR);
    onS(thin(0.05, 0.85, 0.04), seam, FF, x + L/2, 1.5*Math.PI + 0.3, 0.008, 0, SR);
    onS(thin(0.05, 0.85, 0.04), seam, FF, x - L/2, 1.5*Math.PI + 0.3, 0.008, 0, SR);
    [-0.33, 0, 0.33].forEach(f => onS(box(0.4, 0.08, 0.12, 0.02), skin, FF, x + f*L, 1.5*Math.PI + 0.5, 0.03, 0, SR)); // hinge fairings
    onS(box(0.35, 0.1, 1.0, 0.03), skinL, FF, x + L/2 + 0.3, 1.5*Math.PI + 0.25, 0.03, 0, SR);                         // spoiler/deflector
  });
  // external hardpoint attach fairings (3 per side along the lower chine)
  [9.6, 0.8, -12.6].forEach(x => {
    onS(box(1.1, 0.14, 0.32, 0.04), skinD, FF, x, -62*D2R, 0.05, 0, SR);
    [-0.35, 0.35].forEach(dx => onS(cyl(0.05, 0.05, 0.06, 8), seam, FF, x + dx, -62*D2R, 0.13, 0, SR));
  });
  // Sniper ATP targeting pod on the forward starboard hardpoint
  { const f = frame(FF, 9.6, -62*D2R);
    const py = f.p.y - 0.42, pz = f.p.z + 0.05;
    add(box(0.9, 0.42, 0.2, 0.04), skinD, 9.6, f.p.y - 0.17, pz);                                // pylon
    const pod = add(cyl(0.17, 0.17, 2.0, 16), M(0x5a5f63, SM), 9.5, py - 0.08, pz); pod.rotation.z = Math.PI/2;
    const pn = add(new THREE.SphereGeometry(0.17, 14, 10), glass, 10.5, py - 0.08, pz);
    const pt = add(cyl(0.17, 0.1, 0.35, 16), M(0x5a5f63, SM), 8.33, py - 0.08, pz); pt.rotation.z = Math.PI/2;
    [9.9, 9.1].forEach(x => { const rr = add(cyl(0.18, 0.18, 0.04, 16), seam, x, py - 0.08, pz); rr.rotation.z = Math.PI/2; });
    add(box(0.22, 0.05, 0.06, 0.01), seam, 8.6, py + 0.09, pz);
  }

  // =====================================================================
  // ANTENNAS, BEACONS, LIGHTS
  // =====================================================================
  const blade = (h, c) => { const sh = new THREE.Shape([new THREE.Vector2(0,0), new THREE.Vector2(c,0), new THREE.Vector2(c*0.55,h), new THREE.Vector2(c*0.25,h)].map(v => new THREE.Vector2(-v.x + c/2, v.y)));
    const g = new THREE.ExtrudeGeometry(sh, {depth:0.04, bevelEnabled:false}); g.translate(0, 0, -0.02); return g; };
  [[12.6, 0.42, 0.5], [9.2, 0.3, 0.4], [4.2, 0.55, 0.6], [-0.8, 0.3, 0.4], [-4.6, 0.4, 0.5]].forEach(([x, h, c]) => {
    const p = seP(FF, x, Math.PI/2);
    add(box(c+0.12, 0.04, 0.16, 0.01), skinD, x, p.y + 0.005, 0);
    add(blade(h, c), M(0x3a3f43, SM), x, p.y + 0.02, 0);
  });
  [[17.0, 0.3, 0.45], [15.4, 0.4, 0.5], [-14.6, 0.35, 0.5], [-16.8, 0.3, 0.4]].forEach(([x, h, c]) => {
    const p = seP(FF, x, 1.5*Math.PI);
    add(box(c+0.12, 0.04, 0.16, 0.01), skinD, x, p.y - 0.005, 0);
    const b = add(blade(h, c), M(0x3a3f43, SM), x, p.y - 0.02, 0); b.rotation.x = Math.PI;
  });
  // GPS / SATCOM domes on the spine
  [[11.2, 0.28], [7.6, 0.4], [1.4, 0.22]].forEach(([x, r]) => { const p = seP(FF, x, Math.PI/2); const d = add(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI*2, 0, Math.PI/2), M(0x55595d, SM), x, p.y - 0.02, 0); d.scale.y = 0.35; });
  // red anti-collision beacons (top + bottom)
  { const p = seP(FF, 5.6, Math.PI/2); add(cyl(0.12, 0.14, 0.12, 12), navR, 5.6, p.y + 0.04, 0); }
  { const p = seP(FF, -1.0, 1.5*Math.PI); add(cyl(0.14, 0.12, 0.12, 12), navR, -1.0, p.y - 0.04, 0); }
  // tail light and tail-cone ECM radome bands
  add(cyl(0.08, 0.08, 0.1, 10), lampW, -22.38, 4.58, 0).rotation.z = Math.PI/2;
  [-21.85, -22.2].forEach(x => { const r = add(cyl(x < -22 ? 0.19 : 0.245, x < -22 ? 0.19 : 0.245, 0.04, 16), seam, x, 4.58, 0); r.rotation.z = Math.PI/2; });
  // ALQ-161 aft antenna blisters on the tail sides
  [-18.2, -19.6].forEach(x => onS(box(0.7, 0.18, 0.35, 0.07), skinD, FF, x, 30*D2R, 0.04, 0, SR));

  // =====================================================================
  // TAIL DETAIL: seams, rudder hinges, dischargers, fin-tip fairing
  // =====================================================================
  for(const sd of [1, -1]){
    for(let s=0.15; s<0.95; s+=0.17) if(s < 0.43 || s > 0.62) [0.25, 0.5].forEach(u => onFoil(thin(0.04, 0.6, 0.02), seam, FR, FT, s, u, sd, 0.0, root, 'y'));
    [0.2, 0.45, 0.72].forEach(s => onFoil(thin(1.2, 0.04, 0.02), seam, FR, FT, s, 0.45, sd, 0.0, root, 'y'));
    for(let i=0;i<3;i++) onFoil(box(0.4, 0.07, 0.1, 0.02), skin, FR, FT, fAt(ry[i] + 0.8), 0.76, sd, 0.03, root, 'y');
  }
  // fin-tip antenna fairing + rudder/fin dischargers
  { const tp = new V3(FT.x - FT.c*0.6, FT.y + 0.04, 0); const tf = add(cyl(0.12, 0.12, FT.c*1.1, 12), skinD, tp.x, tp.y, 0); tf.rotation.z = Math.PI/2; }
  for(let i=0;i<4;i++){ const sec = lerpSec(FR, FT, 0.2 + i*0.22), p = foilPt(sec, 0.995, 0, 'y');
    rod([p.x + 0.02, p.y, 0], [p.x - 0.28, p.y + 0.06, 0], 0.012, seam, root, 4); }
  // tailplane: seams, dischargers, pivot cap (starboard)
  for(let s=0.12; s<0.95; s+=0.13) [0.3, 0.6].forEach(u => { onFoil(thin(0.04, 0.6, 0.02), seam, TR, TT, s, u, 1, 0.0, SR); onFoil(thin(0.04, 0.6, 0.02), seam, TR, TT, s, u, -1, 0.0, SR); });
  for(let i=0;i<4;i++){ const sec = lerpSec(TR, TT, 0.25 + i*0.22), p = foilPt(sec, 0.995, 0);
    rod([p.x + 0.02, p.y, p.z], [p.x - 0.28, p.y, p.z], 0.012, seam, SR, 4); }
  { const p = foilPt(TT, 0.3, 1); add(box(0.25, 0.06, 0.08, 0.01), lampW, p.x, TT.y, 6.92, SR); }

  // =====================================================================
  // MORE NACELLE / INTAKE / NOZZLE DETAIL
  // =====================================================================
  [-0.78, 0.78].forEach(dz => {
    const cy = 2.42, cz = NZ + dz;
    for(let k=0;k<16;k++){ const a = (k+0.5)/16*Math.PI*2;
      const ip = add(box(0.8, 0.03, 0.2, 0.01), M(0x2b2621), -9.95, cy + Math.sin(a)*0.56, cz + Math.cos(a)*0.56, SR);
      ip.rotation.set(Math.PI/2 - a, 0, 0); ip.rotateZ(0.08); }
    const fh = add(new THREE.TorusGeometry(0.35, 0.03, 5, 18), M(0x2b2621), -9.6, cy, cz, SR); fh.rotation.y = Math.PI/2;   // flameholder ring
    for(let k=0;k<6;k++){ const a = k/6*Math.PI*2; rod([-9.6, cy + Math.sin(a)*0.35, cz + Math.cos(a)*0.35], [-9.6, cy + Math.sin(a)*0.06, cz + Math.cos(a)*0.06], 0.02, M(0x2b2621), SR, 4); }
  });
  // intake duct ribs visible inside
  [-0.73, 0.73].forEach(z => [1.95, 3.0].forEach(y => add(box(0.08, 0.05, 1.2, 0.01), M(0x2a2d30), 4.0, y, NZ + z, SR)));

  // =====================================================================
  // EXTRA FINE DETAIL
  // =====================================================================
  // nacelle louvre panels (outboard side + bottom), each a frame with slats
  [[0.8, -0.32], [-3.2, -0.32], [-6.4, -0.35], [-1.2, -1.95], [-4.8, -1.95]].forEach(([x, th]) => {
    onS(thin(1.1, 0.5, 0.03), duct, NF, x, th, 0.004, 0, SR, NZ);
    for(let k=0;k<7;k++) onS(box(0.06, 0.05, 0.48, 0.01), skinL, NF, x - 0.48 + k*0.16, th, 0.03, 0.25, SR, NZ);
  });
  // flap actuator arms + extra slat tracks on the wing underside
  for(let i=0;i<5;i++) [0.25, 0.75].forEach(f => {
    const s = zAt(flapCuts[i] + (flapCuts[i+1]-flapCuts[i])*f), sec = lerpSec(WR, WT, s);
    const a = foilPt(sec, 0.66, -1), b = foilPt(sec, 0.82, -1);
    rod([a.x, a.y + 0.02, a.z], [b.x, b.y - 0.06, b.z], 0.035, metal, SR, 6);
  });
  for(let i=0;i<4;i++){ const s = zAt(slatCuts[i] + (slatCuts[i+1]-slatCuts[i])*0.8), sec = lerpSec(WR, WT, s), p = foilPt(sec, 0.11, -1);
    add(box(0.5, 0.07, 0.07, 0.01), metal, p.x + 0.05, p.y - 0.02, p.z, SR); }
  // lower outer-wing access panels
  for(let s=0.12; s<0.9; s+=0.13) onFoil(thin(0.6, 0.4, 0.025), skinD, WR, WT, s, 0.42, -1, 0.004, SR);
  // fuel vent mast near the wing tip + fastener rows along the front and rear spars
  { const p = foilPt(lerpSec(WR, WT, 0.9), 0.6, -1); rod([p.x, p.y + 0.02, p.z], [p.x - 0.25, p.y - 0.22, p.z], 0.03, metal, SR, 6); }
  for(let s=0.03; s<0.98; s+=0.035) if(s < 0.86 || s > 0.95) [0.15, 0.69].forEach(u => onFoil(cyl(0.03, 0.03, 0.03, 6), seam, WR, WT, s, u, 1, 0.006, SR));
  // fastener rows along the glove spars
  for(let s=0.05; s<0.97; s+=0.04) [0.12, 0.9].forEach(u => onFoil(cyl(0.03, 0.03, 0.03, 6), seam, G[1], G[3], s, u, 1, 0.006, SR));
  for(let s=0.06; s<0.97; s+=0.08) onFoil(cyl(0.03, 0.03, 0.03, 6), seam, G[3], G[4], s, 0.15, 1, 0.006, SR);
  // fuselage drains, vents, static ports (lower sides)
  [[18.2,-30],[17.4,-40],[15.8,-22],[14.6,-45],[13.2,-30],[12.0,-48],[18.8,5],[17.2,12],[-13.0,-20],[-14.2,-35],[-15.8,-25],[-17.2,-40],[-18.6,-15],[-12.6,60],[-16.0,55],[-19.0,50]].forEach(([x, thd], i) => {
    if(i%3 === 0) onS(cyl(0.025, 0.035, 0.16, 6), metal, FF, x, thd*D2R, 0.08, 0, SR);
    else onS(cyl(0.06, 0.06, 0.03, 10), i%3 === 1 ? seam : skinL, FF, x, thd*D2R, 0.01, 0, SR);
  });
  // belly seams between and ahead of the nacelles
  for(let x = 10.2; x > -13.5; x -= 0.95){
    if(x < -1.6 && x > -7.3) continue;
    [1.5*Math.PI + 0.75].forEach(th => onS(thin(0.88, 0.04, 0.025), seam, FF, x, th, 0.0, 0, SR));
  }
  for(let x = 10.0; x > -13.0; x -= 1.5){ if(x < -1.6 && x > -7.3) continue; onS(thin(0.04, 0.5, 0.025), seam, FF, x, 1.5*Math.PI + 0.95, 0.0, 0, SR); }
  // small belly blade antennas / nubs forward
  [[18.3, 0.0], [16.2, 0.4], [-13.6, 0.4]].forEach(([x, z]) => { const p = seP(FF, x, 1.5*Math.PI); add(cyl(0.04, 0.06, 0.22, 6), M(0x3a3f43), x, p.y - 0.1, z, SR); });
  // fastener rows on the fin (both sides) and tailplanes
  for(const sd of [1, -1]) for(let s=0.04; s<0.97; s+=0.04) if(s < 0.45 || s > 0.61) [0.12, 0.7].forEach(u => onFoil(cyl(0.03, 0.03, 0.03, 6), seam, FR, FT, s, u, sd, 0.006, root, 'y'));
  for(let s=0.05; s<0.96; s+=0.05) [0.15, 0.7].forEach(u => onFoil(cyl(0.028, 0.028, 0.03, 6), seam, TR, TT, s, u, 1, 0.006, SR));
  // segmented outer shroud fairings around each nozzle
  [-0.78, 0.78].forEach(dz => { for(let k=0;k<12;k++){ const a = k/12*Math.PI*2;
    const sh = add(box(0.45, 0.05, 0.3, 0.01), skinD, -9.3, 2.42 + Math.sin(a)*0.75, NZ + dz + Math.cos(a)*0.75, SR); sh.rotation.set(Math.PI/2 - a, 0, 0); } });
  // mirror the starboard half to port
  const PT = SR.clone(); PT.scale.z = -1; root.add(PT);
  PT.traverse(o => { if(o.name === 'navlight') o.material = navR; });
}});
