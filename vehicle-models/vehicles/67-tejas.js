// HAL Tejas Mk1A — light tailless compound-delta multirole fighter (India).
// Built from scratch: lofted fuselage, D-shaped side intakes with splitter plates, compound delta wing,
// tall single fin, F404 nozzle, starboard refuelling probe, tricycle gear, stores on pylons.
// Axes: +X nose, +Y up, +Z starboard. Stations "s" are metres aft of the pitot tip (X = 6.6 - s).
registerVehicle({ id:'tejas', name:'HAL Tejas Mk1A', nation:'India', role:'Light tailless-delta multirole fighter', build(K){
  const {THREE, add, box, cyl, extrude, paint, M, mats} = K;
  const V3 = THREE.Vector3;
  const X = s => 6.6 - s;
  const PI = Math.PI;
  const DS = THREE.DoubleSide;

  // ---------- materials (IAF light air-superiority grey) ----------
  const sm = {flatShading:false};
  const grey   = paint(0xa9aeb1, sm);
  const greyD  = paint(0x969b9f, sm);
  const greyL  = paint(0xb7bbbe, sm);
  const radomeM= paint(0x8f9497, sm);
  const line   = M(0x7c8185, sm);
  const lineD  = M(0x5f6468, sm);
  const team   = mats.team;
  const dark   = M(0x1e2022, Object.assign({side:DS}, sm));
  const ductM  = M(0x9a9fa2, Object.assign({side:DS}, sm));
  const metal  = M(0x606467, {roughness:0.5, metalness:0.3, flatShading:false});
  const chrome = M(0xc9ccce, {roughness:0.3, metalness:0.5, flatShading:false});
  const burnt  = M(0x5d564e, {roughness:0.6, metalness:0.35, flatShading:false});
  const burntD = M(0x3e3a35, {roughness:0.7, flatShading:false});
  const soot   = M(0x221f1c, Object.assign({side:DS}, sm));
  const glass  = M(0x24506a, {roughness:0.18, flatShading:false});
  const frameM = M(0x8a8f92, sm);
  const tyreM  = M(0x1a1a1a, sm);
  const tread  = M(0x0e0e0e, sm);
  const hubM   = M(0xb9bcbe, sm);
  const gearW  = M(0xd2d4d4, sm);
  const lamp   = mats.lamp;
  const redL   = M(0xd2262a, {roughness:0.4});
  const grnL   = M(0x1fae4b, {roughness:0.4});
  const formL  = M(0xd9e8b0, {roughness:0.4});
  const missW  = paint(0xd9dad6, sm);
  const tankM  = paint(0x9ea3a6, sm);
  const podM   = paint(0x8c9194, sm);
  const black  = M(0x161616, sm);
  const yell   = M(0xc9a227, sm);

  // ---------- generic geometry tools ----------
  function interp(st, s){
    const n = st.length;
    if(s <= st[0][0]) return st[0].slice(1);
    if(s >= st[n-1][0]) return st[n-1].slice(1);
    let i = 0; while(i < n-2 && s > st[i+1][0]) i++;
    const p0 = st[Math.max(0,i-1)], p1 = st[i], p2 = st[i+1], p3 = st[Math.min(n-1,i+2)];
    const t = (s-p1[0])/(p2[0]-p1[0]), t2 = t*t, t3 = t2*t;
    return p1.slice(1).map((_,k) => { const a=p0[k+1], b=p1[k+1], c=p2[k+1], d=p3[k+1];
      return 0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3); });
  }
  // rings: array of closed loops of [x,y,z]; builds a smooth skin with optional end caps
  function loft(rings, mat, cap0=true, cap1=true, parent){
    const R = rings.length, n = rings[0].length, pos = [], uv = [], idx = [];
    const pushV = p => { pos.push(p[0],p[1],p[2]); uv.push(p[0]*0.6+p[2]*0.31, p[1]*0.6+p[2]*0.27); };
    rings.forEach(r => r.forEach(pushV));
    for(let i=0;i<R-1;i++) for(let k=0;k<n;k++){
      const a=i*n+k, b=i*n+(k+1)%n, c=(i+1)*n+(k+1)%n, d=(i+1)*n+k; idx.push(a,b,c, a,c,d);
    }
    const capF = (ri, rev) => { const r = rings[ri], base = pos.length/3; let cx=0,cy=0,cz=0;
      r.forEach(p => { cx+=p[0]; cy+=p[1]; cz+=p[2]; pushV(p); }); pushV([cx/n,cy/n,cz/n]);
      const c = base+n; for(let k=0;k<n;k++){ const a=base+k, b=base+(k+1)%n; rev ? idx.push(c,b,a) : idx.push(c,a,b); } };
    if(cap0) capF(0, true); if(cap1) capF(R-1, false);
    // orient outward using signed volume about the centroid
    let gx=0,gy=0,gz=0; const nv = pos.length/3; for(let i=0;i<nv;i++){ gx+=pos[i*3]; gy+=pos[i*3+1]; gz+=pos[i*3+2]; } gx/=nv; gy/=nv; gz/=nv;
    let vol = 0;
    for(let t=0;t<idx.length;t+=3){
      const A=idx[t]*3, B=idx[t+1]*3, C=idx[t+2]*3;
      const ax=pos[A]-gx, ay=pos[A+1]-gy, az=pos[A+2]-gz, bx=pos[B]-gx, by=pos[B+1]-gy, bz=pos[B+2]-gz, cx=pos[C]-gx, cy=pos[C+1]-gy, cz=pos[C+2]-gz;
      vol += ax*(by*cz-bz*cy) - ay*(bx*cz-bz*cx) + az*(bx*cy-by*cx);
    }
    if(vol < 0) for(let t=0;t<idx.length;t+=3){ const k=idx[t+1]; idx[t+1]=idx[t+2]; idx[t+2]=k; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return add(g, mat, 0, 0, 0, parent);
  }
  function surfN(P, u, v, inside, e=0.004){
    const pu = P(u+e,v).sub(P(u-e,v)), pv = P(u,v+e).sub(P(u,v-e));
    const n = new V3().crossVectors(pu,pv).normalize(), p = P(u,v);
    if(n.dot(p.clone().sub(inside(u,v))) < 0) n.negate();
    return n;
  }
  // thin skin patch hugging a parametric surface (panel lines, stripes, access panels)
  function patch(P, inside, u0,u1, v0,v1, nu, nv, th, mat){
    const rings = [];
    for(let i=0;i<=nu;i++){
      const u = u0+(u1-u0)*i/nu, top = [], bot = [];
      for(let j=0;j<=nv;j++){
        const v = v0+(v1-v0)*j/nv, p = P(u,v), n = surfN(P,u,v,inside);
        top.push([p.x+n.x*th, p.y+n.y*th, p.z+n.z*th]); bot.push([p.x-n.x*0.006, p.y-n.y*0.006, p.z-n.z*0.006]);
      }
      rings.push(top.concat(bot.reverse()));
    }
    return loft(rings, mat);
  }
  const _m4 = new THREE.Matrix4();
  // place a mesh at p with local Y along n and local X along t
  function orient(mesh, n, t){
    const Y = n.clone().normalize(), Xv = t.clone().sub(Y.clone().multiplyScalar(t.dot(Y))).normalize();
    const Z = new V3().crossVectors(Xv, Y); _m4.makeBasis(Xv, Y, Z); mesh.quaternion.setFromRotationMatrix(_m4); return mesh;
  }
  function onSurf(geo, mat, P, inside, u, v, lift=0, tdir){
    const p = P(u,v), n = surfN(P,u,v,inside);
    const t = tdir || P(u+0.01,v).sub(P(u-0.01,v));
    const m = add(geo, mat, p.x+n.x*lift, p.y+n.y*lift, p.z+n.z*lift); return orient(m, n, t);
  }
  // cylinder between two points
  function rod(a, b, r, mat, seg=10, r2){
    const d = new V3().subVectors(b,a), L = d.length();
    const m = add(cyl(r2===undefined?r:r2, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize()); return m;
  }
  const v3 = (s,y,z) => new V3(X(s), y, z);
  const alongX = m => { m.rotation.z = PI/2; return m; };
  const alongZ = m => { m.rotation.x = PI/2; return m; };

  // ================= FUSELAGE =================
  // [s, centreY, halfWidth, topHeight, bottomHeight, squareness]
  const FUS = [
    [0.35, 1.78, 0.012, 0.012, 0.012, 2.0],
    [0.75, 1.785,0.19, 0.19, 0.19, 2.0],
    [1.3,  1.795,0.33, 0.33, 0.33, 2.0],
    [1.9,  1.81, 0.43, 0.44, 0.43, 2.05],
    [2.45, 1.83, 0.5,  0.51, 0.5,  2.1],
    [3.1,  1.85, 0.55, 0.56, 0.57, 2.2],
    [3.9,  1.86, 0.58, 0.59, 0.62, 2.3],
    [4.7,  1.89, 0.6,  0.62, 0.64, 2.35],
    [5.5,  1.92, 0.62, 0.62, 0.67, 2.4],
    [6.6,  1.95, 0.64, 0.6,  0.71, 2.45],
    [8.0,  1.95, 0.64, 0.58, 0.72, 2.45],
    [9.5,  1.93, 0.62, 0.55, 0.69, 2.4],
    [10.8, 1.9,  0.58, 0.5,  0.63, 2.3],
    [11.9, 1.86, 0.5,  0.45, 0.53, 2.2],
    [12.72,1.84, 0.445,0.43, 0.445,2.1],
  ];
  const fusPar = s => { const p = interp(FUS, s); for(let k=1;k<4;k++) p[k] = Math.max(0.004, p[k]); return p; };
  const fusP = (s, th) => { const [cy,w,ht,hb,e] = fusPar(s), c = Math.cos(th), sn = Math.sin(th);
    return new V3(X(s), cy + (sn>=0?ht:hb)*Math.sign(sn)*Math.pow(Math.abs(sn),2/e), w*Math.sign(c)*Math.pow(Math.abs(c),2/e)); };
  const fusIn = (s) => new V3(X(s), fusPar(s)[0], 0);
  const fusTop = s => { const [cy,,ht] = fusPar(s); return cy+ht; };
  const fusBot = s => { const [cy,,,hb] = fusPar(s); return cy-hb; };
  const NF = 36;
  function fusRings(s0, s1, step){
    const rings = [], n = Math.max(2, Math.round((s1-s0)/step));
    for(let i=0;i<=n;i++){ const s = s0+(s1-s0)*i/n, r = [];
      for(let k=0;k<NF;k++) r.push(fusP(s, k/NF*2*PI).toArray()); rings.push(r); }
    return rings;
  }
  loft(fusRings(0.35, 2.45, 0.12), radomeM, false, false);
  loft(fusRings(2.45, 12.72, 0.2), grey, false, true);
  // radome joint ring
  patch(fusP, fusIn, 2.43, 2.47, 0, 2*PI, 1, 36, 0.008, lineD);

  // dorsal spine behind the canopy
  const SPN = [[4.9,2.47,0.28],[5.6,2.75,0.34],[6.6,2.71,0.33],[8.5,2.65,0.3],[10.5,2.57,0.27],[12.0,2.47,0.23],[12.62,2.4,0.19]];
  const spP = (s, th) => { const [top,w] = interp(SPN, s), cy = fusTop(s)-0.16, c = Math.cos(th), sn = Math.sin(th);
    return new V3(X(s), cy + (sn>=0?(top-cy):0.16)*Math.sign(sn)*Math.pow(Math.abs(sn),2/2.2), w*Math.sign(c)*Math.pow(Math.abs(c),2/2.2)); };
  const spIn = s => new V3(X(s), fusTop(s)-0.16, 0);
  { const rings = []; for(let i=0;i<=30;i++){ const s = 4.9+(12.62-4.9)*i/30, r = []; for(let k=0;k<28;k++) r.push(spP(s,k/28*2*PI).toArray()); rings.push(r); } loft(rings, grey); }

  // ---------- canopy ----------
  // [s, halfWidth, sillY, topY]
  const CAN = [[2.9,0.06,2.33,2.38],[3.25,0.34,2.25,2.63],[3.65,0.44,2.22,2.83],[4.25,0.47,2.22,2.95],[4.95,0.45,2.25,2.93],[5.55,0.37,2.32,2.82],[5.95,0.24,2.42,2.73]];
  const canP = (s, u) => { // u in [0,1] across the arch from left sill to right sill
    const [w, sy, ty] = interp(CAN, s), a = PI*(1-u);
    return new V3(X(s), sy + (ty-sy)*Math.pow(Math.sin(a), 0.8), w*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)), 0.85)); };
  const canIn = s => { const [, sy] = interp(CAN, s); return new V3(X(s), sy, 0); };
  { const rings = []; for(let i=0;i<=24;i++){ const s = 2.9+(5.95-2.9)*i/24, r = [];
      for(let k=0;k<=20;k++) r.push(canP(s, k/20).toArray());
      const [w, sy] = interp(CAN, s); r.push([X(s), sy-0.18, w*0.6], [X(s), sy-0.18, -w*0.6]); rings.push(r); }
    loft(rings, glass); }
  // canopy frames: windscreen arch, canopy bow and the heavy rear frame
  function arch(s, wdt, th, mat){ patch((u,v) => canP(u, v), (u) => canIn(u), s-wdt/2, s+wdt/2, 0.0, 1.0, 1, 20, th, mat); }
  arch(3.62, 0.07, 0.025, frameM);
  arch(5.62, 0.12, 0.03, frameM);
  arch(4.12, 0.035, 0.012, frameM);
  // sill rails both sides
  [0.015, 0.985].forEach(u => patch((a,b) => canP(a, b), (a) => canIn(a), 3.2, 5.9, u-0.015, u+0.015, 14, 1, 0.02, frameM));
  // windscreen side frames (front quarter)
  [0.2, 0.8].forEach(u => patch((a,b) => canP(a, b), (a) => canIn(a), 3.05, 3.62, u-0.012, u+0.012, 6, 1, 0.018, frameM));
  // rear-view mirrors on the windscreen arch, canopy lock handle
  [-1,1].forEach(sd => { const p = canP(3.66, sd>0?0.12:0.88); const m = add(box(0.05,0.04,0.09,0.01), frameM, p.x, p.y+0.03, p.z*0.95); });
  add(box(0.12,0.03,0.04,0.01), black, X(5.2), 2.33, 0.47);

  // ================= INTAKES =================
  // D-shaped side intakes with raked lips and splitter plates
  const DUCT = [[4.95,0.80,1.38,0.255,0.25,0.37],[5.6,0.80,1.38,0.255,0.25,0.37],[6.6,0.77,1.4,0.245,0.23,0.35],[7.6,0.71,1.44,0.22,0.2,0.32],[8.6,0.64,1.5,0.18,0.18,0.28],[9.3,0.58,1.55,0.15,0.15,0.24]];
  const ductP = (sd, s, th) => { const [zc,yc,wo,wi,hh] = interp(DUCT, s), c = Math.cos(th), sn = Math.sin(th);
    const y = yc + hh*Math.sign(sn)*Math.pow(Math.abs(sn), 2/2.6);
    const z = c >= 0 ? zc + wo*Math.pow(c, 2/2.3) : zc - wi*Math.pow(-c, 2/9);
    return new V3(X(s - (y-1.38)*0.32), y, sd*z); };
  const ductIn = (sd, s) => { const [zc,yc] = interp(DUCT, s); return new V3(X(s), yc, sd*zc); };
  [-1,1].forEach(sd => {
    const rings = []; for(let i=0;i<=18;i++){ const s = 4.95+(9.3-4.95)*i/18, r = []; for(let k=0;k<30;k++) r.push(ductP(sd, s, k/30*2*PI).toArray()); rings.push(r); }
    loft(rings, grey, false, true);
    // lip face and dark throat
    const outer = [], inner = [], deep = [];
    for(let k=0;k<30;k++){ const p = ductP(sd, 4.95, k/30*2*PI), c = ductIn(sd, 4.95);
      outer.push(p.toArray());
      inner.push([p.x - 0.05, c.y + (p.y-c.y)*0.86, c.z + (p.z-c.z)*0.86]);
      deep.push([p.x - 0.5, c.y + (p.y-c.y)*0.8, c.z + (p.z-c.z)*0.8]); }
    loft([outer, inner], ductM, false, false);
    loft([inner, deep], ductM, false, false);
    const dc = ductIn(sd, 4.95); { const r = deep.map(q => q.slice()); loft([r, r.map(q => [q[0]-0.02, dc.y+(q[1]-dc.y)*0.3, dc.z+(q[2]-dc.z)*0.3])], dark, false, true); }
    // splitter plate standing off the fuselage, held by diverter ramps
    const spl = add(box(1.2, 0.86, 0.028, 0.012), greyL, X(5.45), 1.38, sd*0.525);
    spl.position.x += 0.0;
    for(let i=0;i<3;i++){ const sy = 1.08 + i*0.28; add(box(0.9, 0.035, 0.12, 0.01), greyD, X(5.7), sy, sd*0.47); }
    // boundary-layer bleed slots on the splitter
    for(let r=0;r<3;r++) for(let c=0;c<4;c++) add(box(0.12, 0.035, 0.01, 0.004), dark, X(5.35+c*0.16), 1.2+r*0.17, sd*0.541);
    // lip edge highlight
    patch((u,v) => ductP(sd, u, v), (u) => ductIn(sd, u), 4.955, 5.0, -PI/2, PI/2, 1, 14, 0.008, greyL);
  });

  // ================= WING =================
  const WY = 1.79;
  const LE = zz => zz <= 0.75 ? 5.2 - (0.75-zz)*1.6 : zz <= 2.2 ? 5.2 + (zz-0.75)/0.52 : 7.99 + (zz-2.2)/0.84;
  const TE = zz => 12.04 - 0.035*zz;
  const chord = zz => TE(zz) - LE(zz);
  const naca = f => 5*(0.2969*Math.sqrt(Math.max(f,0)) - 0.126*f - 0.3516*f*f + 0.2843*f*f*f - 0.1036*f*f*f*f);
  const wTh = zz => chord(zz)*0.034;
  const wingP = (sd, up) => (f, zz) => { const s = LE(zz) + f*chord(zz); return new V3(X(s), WY + (up?1:-1)*(wTh(zz)*naca(f)+0.002), sd*zz); };
  const wingIn = sd => (f, zz) => new V3(X(LE(zz)+f*chord(zz)), WY, sd*zz);
  // same surface addressed by distance from trailing edge
  const wingA = (sd, up) => (a, zz) => wingP(sd, up)(1 - a/chord(zz), zz);
  const wingAIn = sd => (a, zz) => wingIn(sd)(1 - a/chord(zz), zz);
  const FR = [0,0.006,0.025,0.06,0.12,0.2,0.3,0.42,0.55,0.68,0.8,0.9,0.96,1];
  [-1,1].forEach(sd => {
    const rings = [];
    [0.25,0.75,1.2,1.7,2.2,2.7,3.2,3.7,4.1].forEach(zz => {
      const r = [];
      for(let i=FR.length-1;i>=0;i--) r.push(wingP(sd,true)(FR[i], zz).toArray());
      for(let i=1;i<FR.length-1;i++) r.push(wingP(sd,false)(FR[i], zz).toArray());
      rings.push(r);
    });
    loft(rings, grey);
    const U = wingP(sd,true), L = wingP(sd,false), I = wingIn(sd), UA = wingA(sd,true), LA = wingA(sd,false), IA = wingAIn(sd);
    // elevons (inboard and outboard) upper/lower skins, hinge lines and split
    [[0.8,2.15,0.62],[2.25,3.95,0.5]].forEach(([z0,z1,a]) => {
      patch(UA, IA, 0.03, a-0.03, z0, z1, 2, 8, 0.004, greyD);
      patch(LA, IA, 0.03, a-0.03, z0, z1, 2, 8, 0.004, greyD);
      patch(UA, IA, a-0.025, a+0.005, z0, z1, 1, 8, 0.006, lineD);
      patch(LA, IA, a-0.025, a+0.005, z0, z1, 1, 8, 0.006, lineD);
    });
    // leading-edge slats on the outer wing (three sections)
    [[1.25,2.15],[2.25,3.15],[3.22,4.02]].forEach(([z0,z1]) => {
      patch(U, I, 0.012, 0.035, z0, z1, 1, 4, 0.005, lineD);
      patch(L, I, 0.012, 0.035, z0, z1, 1, 4, 0.005, lineD);
      [z0, z1].forEach(z => patch(U, I, 0.0, 0.035, z-0.012, z+0.012, 2, 1, 0.005, lineD));
    });
    // upper and lower panel lines: spars and ribs, broken into panels
    [0.18, 0.36, 0.55, 0.72].forEach(f => {
      for(let z=0.85; z<3.9; z+=0.62) { patch(U, I, f-0.004, f+0.004, z, Math.min(z+0.56, 3.95), 1, 3, 0.004, line); patch(L, I, f-0.004, f+0.004, z, Math.min(z+0.56, 3.95), 1, 3, 0.004, line); }
    });
    [1.05, 1.6, 2.2, 2.85, 3.45].forEach(z => {
      for(const [f0,f1] of [[0.05,0.17],[0.19,0.35],[0.37,0.54],[0.56,0.71],[0.73,0.86]]) {
        patch(U, I, f0, f1, z-0.006, z+0.006, 2, 1, 0.004, line); patch(L, I, f0, f1, z-0.006, z+0.006, 2, 1, 0.004, line);
      }
    });
    // access panels and fuel filler caps on the upper wing
    [[0.3,1.2],[0.45,1.9],[0.28,2.6],[0.6,1.3],[0.62,2.5],[0.42,3.3]].forEach(([f,z]) => patch(U, I, f-0.035, f+0.035, z-0.14, z+0.14, 1, 2, 0.008, greyL));
    [[0.5,1.55],[0.33,2.35]].forEach(([f,z]) => onSurf(cyl(0.06,0.06,0.02,12), metal, U, I, f, z, 0.005));
    // walkway / no-step lines near the root
    [[0.25,0.95],[0.6,0.95]].forEach(([f,z]) => patch(U, I, f-0.08, f+0.08, z-0.01, z+0.01, 2, 1, 0.005, black));
    // elevon actuator fairings under the wing and hinge fairings
    [[1.1,0.62],[1.95,0.62],[2.6,0.5],[3.5,0.5]].forEach(([z,a]) => {
      const p = LA(a+0.1, z), g = new THREE.SphereGeometry(0.1, 12, 8);
      const m = add(g, greyD, p.x, p.y-0.035, p.z); m.scale.set(4.2, 0.55, 0.65);
      for(let k=0;k<2;k++) add(box(0.14,0.025,0.06,0.008), lineD, p.x+0.25-k*0.5, p.y-0.06, p.z);
    });
    // static dischargers on the trailing edge and tip
    [1.4, 2.0, 2.9, 3.6, 3.95].forEach(z => { const p = UA(0.0, z); const m = add(cyl(0.008,0.012,0.18,6), black, p.x-0.06, WY, p.z); m.rotation.z = PI/2; });
    [0.35, 0.7].forEach(f => { const p = U(f, 4.1); const m = add(cyl(0.008,0.012,0.16,6), black, p.x-0.03, WY, p.z+sd*0.05); m.rotation.z = PI/2; m.rotation.y = 0.2*sd; });
    // wingtip cap, navigation light (port red / starboard green) and formation light
    { const rings = []; [4.1, 4.135].forEach((zz,j) => { const r = []; for(let i=FR.length-1;i>=0;i--){ const p = wingP(sd,true)(FR[i], 4.1); r.push([p.x - (j? 0.03:0), WY + (p.y-WY)*(j?0.6:1), sd*zz]); } for(let i=1;i<FR.length-1;i++){ const p = wingP(sd,false)(FR[i], 4.1); r.push([p.x - (j?0.03:0), WY + (p.y-WY)*(j?0.6:1), sd*zz]); } rings.push(r); }); loft(rings, greyD); }
    const nl = U(0.1, 4.1); add(box(0.16,0.04,0.05,0.012), sd>0?grnL:redL, nl.x-0.05, WY, sd*4.14);
    const fl = U(0.5, 3.8); patch(U, I, 0.46, 0.56, 3.75, 3.85, 1, 1, 0.006, formL);
    // team-colour wingtip bands (upper and lower)
    patch(U, I, 0.04, 0.96, 3.88, 4.04, 6, 1, 0.006, team);
    patch(L, I, 0.04, 0.96, 3.88, 4.04, 6, 1, 0.006, team);
    // wing-root fillet strip
    patch(U, I, 0.1, 0.9, 0.7, 0.76, 6, 1, 0.006, line);
  });

  // ================= FIN =================
  const FLE = y => 8.7 + (y-2.4)*1.256, FTE = y => 12.62 - (y-2.4)*0.18;
  const finP = sd => (f, y) => { const s = FLE(y) + f*(FTE(y)-FLE(y)); return new V3(X(s), y, sd*((FTE(y)-FLE(y))*0.05*naca(f)+0.002)); };
  const finIn = (f, y) => new V3(X(FLE(y)+f*(FTE(y)-FLE(y))), y, 0);
  const finA = sd => (a, y) => finP(sd)(1 - a/(FTE(y)-FLE(y)), y);
  const finAIn = (a, y) => finIn(1 - a/(FTE(y)-FLE(y)), y);
  { const rings = []; [2.4, 2.7, 3.2, 3.7, 4.0, 4.3].forEach(y => { const r = [];
      for(let i=FR.length-1;i>=0;i--) r.push(finP(1)(FR[i], y).toArray());
      for(let i=1;i<FR.length-1;i++) r.push(finP(-1)(FR[i], y).toArray()); rings.push(r); });
    loft(rings, grey); }
  // dielectric fin-tip cap
  { const rings = []; [4.3, 4.4].forEach((y,j) => { const r = [], sc = j ? 0.82 : 1;
      for(let i=FR.length-1;i>=0;i--){ const p = finP(1)(FR[i], 4.3); r.push([X(FLE(4.3)+0.04*j + FR[i]*(FTE(4.3)-FLE(4.3))*sc), y, p.z*(j?0.6:1)]); }
      for(let i=1;i<FR.length-1;i++){ const p = finP(-1)(FR[i], 4.3); r.push([X(FLE(4.3)+0.04*j + FR[i]*(FTE(4.3)-FLE(4.3))*sc), y, p.z*(j?0.6:1)]); } rings.push(r); });
    loft(rings, radomeM); }
  [-1,1].forEach(sd => {
    const F = finP(sd), FA = finA(sd);
    // rudder skin, hinge line and top gap
    patch(FA, finAIn, 0.03, 0.42, 2.72, 3.92, 2, 6, 0.004, greyD);
    patch(FA, finAIn, 0.42, 0.45, 2.72, 3.95, 1, 6, 0.006, lineD);
    patch(FA, finAIn, 0.0, 0.45, 3.93, 3.96, 2, 1, 0.006, lineD);
    // team-colour band across each side of the fin
    patch(F, finIn, 0.03, 0.97, 3.3, 3.55, 8, 1, 0.006, team);
    patch(F, finIn, 0.05, 0.95, 3.6, 3.66, 8, 1, 0.006, team);
    // panel lines
    [0.2, 0.5].forEach(f => patch(F, finIn, f-0.005, f+0.005, 2.7, 4.25, 1, 4, 0.004, line));
    [2.95, 4.1].forEach(y => patch(F, finIn, 0.04, 0.6, y-0.006, y+0.006, 4, 1, 0.004, line));
    // formation light strip and RWR window
    patch(F, finIn, 0.55, 0.75, 3.12, 3.16, 2, 1, 0.006, formL);
    patch(F, finIn, 0.05, 0.14, 4.16, 4.26, 1, 1, 0.007, radomeM);
  });
  // rudder hinge fairings, static dischargers on the fin, RWR fairing at the fin tip trailing edge
  [2.9, 3.4, 3.85].forEach(y => { const p = finA(1)(0.43, y); add(box(0.12,0.05,0.08,0.015), greyD, p.x, y, 0); });
  [3.0, 3.6, 4.15].forEach(y => { const p = finA(1)(0, y); const m = add(cyl(0.008,0.012,0.17,6), black, p.x-0.06, y, 0); m.rotation.z = PI/2; });
  { const p = finA(1)(0.25, 4.25); const m = add(cyl(0.06,0.07,0.55,12), radomeM, p.x-0.1, 4.25, 0); m.rotation.z = PI/2;
    add(new THREE.SphereGeometry(0.06,10,8), radomeM, p.x-0.375, 4.25, 0); }
  { const p = finP(1)(0.0, 4.2); const m = add(cyl(0.035,0.05,0.22,10), radomeM, p.x+0.06, 4.2, 0); m.rotation.z = PI/2; }
  // fin-root heat-exchanger ram-air scoop
  { const s = 8.95, y = 2.66; add(box(0.5,0.16,0.2,0.04), grey, X(s), y, 0); add(box(0.04,0.11,0.15,0.01), dark, X(s)+0.25, y+0.01, 0); }
  // brake-parachute housing at the fin base above the nozzle
  { const g = cyl(0.15,0.16,0.75,16); const m = add(g, grey, X(12.5), 2.43, 0); m.rotation.z = PI/2;
    const c = add(cyl(0.12,0.15,0.08,16), greyD, X(12.91), 2.43, 0); c.rotation.z = PI/2;
    add(box(0.03,0.2,0.03,0.008), lineD, X(12.86), 2.43, 0); }

  // ================= NOZZLE (F404-IN20) =================
  { const cy = 1.84, sN = 12.66;
    const shroud = add(cyl(0.44,0.45,0.14,32), burntD, X(sN), cy, 0); shroud.rotation.z = PI/2;
    add(new THREE.TorusGeometry(0.44, 0.02, 6, 32), metal, X(12.62), cy, 0).rotation.y = PI/2;
    const nP = 16, L = 0.56, r0 = 0.43, r1 = 0.355, ang = Math.atan((r0-r1)/L);
    for(let i=0;i<nP;i++){
      const a = (i+0.5)/nP*2*PI, rm = (r0+r1)/2, sc = 2*PI*rm/nP;
      const g = new THREE.Group(); g.position.set(X(sN+0.07+L/2), cy, 0); g.rotation.x = a; K.root.add(g);
      const pet = add(box(L, 0.016, sc*0.96, 0.005), burnt, 0, rm, 0, g); pet.rotation.z = -ang;
      const rib = add(box(L*0.9, 0.02, 0.025, 0.006), burntD, 0, rm+0.012, sc*0.48, g); rib.rotation.z = -ang;
    }
    const inner = add(cyl(0.335,0.4,0.6,24,1,true), soot, X(sN+0.32), cy, 0); inner.rotation.z = PI/2;
    const back = add(new THREE.CircleGeometry(0.4, 24), soot, X(sN+0.05), cy, 0); back.rotation.y = PI/2;
    const cone = add(cyl(0.02,0.18,0.3,16), burntD, X(sN+0.2), cy, 0); cone.rotation.z = -PI/2;
    // actuator fairings around the shroud
    for(let i=0;i<6;i++){ const a = i/6*2*PI+0.3; add(box(0.3,0.06,0.07,0.015), burntD, X(12.6), cy+Math.sin(a)*0.45, Math.cos(a)*0.45).rotation.x = a; }
  }
  // tail cone transition band
  patch(fusP, fusIn, 12.4, 12.7, 0, 2*PI, 2, 36, 0.005, burntD);

  // ================= COCKPIT SURROUNDINGS / NOSE =================
  // pitot boom, AOA vanes, temperature probe
  { const m = add(cyl(0.012,0.03,0.42,8), metal, X(0.17), 1.78, 0); m.rotation.z = PI/2;
    add(cyl(0.035,0.035,0.06,10), metal, X(0.36), 1.78, 0).rotation.z = PI/2; }
  [-1,1].forEach(sd => { const p = fusP(1.6, sd>0?0.15:PI-0.15); add(box(0.12,0.012,0.07,0.004), black, p.x, p.y, p.z+sd*0.03);
    const q = fusP(2.1, sd>0?-0.4:PI+0.4); add(cyl(0.012,0.02,0.1,6), metal, q.x, q.y, q.z+sd*0.04).rotation.x = PI/2*sd; });
  // IRST/missile approach warner bumps on the nose
  [[2.7, PI/2+0.0],[3.0,-PI/2]].forEach(([s,th]) => onSurf(new THREE.SphereGeometry(0.07,10,6,0,2*PI,0,PI/2), radomeM, fusP, fusIn, s, th, -0.01));
  // refuelling probe on the starboard side (fixed)
  { const base = 4.3;
    const fair = []; for(let i=0;i<=8;i++){ const s = base - 0.9 + i*0.16, r = [], k = Math.sin(i/8*PI)*0.85+0.15;
      for(let j=0;j<12;j++){ const a = j/12*2*PI; r.push([X(s), 2.13 + Math.sin(a)*0.08*k, 0.52 + Math.cos(a)*0.08*k]); } fair.push(r); }
    loft(fair, grey);
    const a = v3(4.6, 2.13, 0.52), b = v3(1.55, 2.22, 0.6);
    rod(a, b, 0.045, grey, 12);
    rod(v3(1.55,2.22,0.6), v3(1.35,2.225,0.605), 0.035, metal, 12);
    const tip = add(cyl(0.055,0.03,0.08,12), metal, X(1.3), 2.225, 0.605); tip.rotation.z = -PI/2;
    for(let i=0;i<4;i++){ const s = 2.0+i*0.6; const t = add(cyl(0.05,0.05,0.025,12), lineD, X(s), 2.13+0.09*(4.6-s)/3.05, 0.52+0.08*(4.6-s)/3.05); t.rotation.z = PI/2; }
    add(box(0.1,0.05,0.05,0.01), lamp, X(3.6), 2.2, 0.6);
  }
  // nose panel lines (circumferential and longitudinal)
  [3.0, 3.55, 4.6, 5.6, 6.6, 7.6, 8.6, 9.6, 10.6, 11.6].forEach(s => {
    const segs = 10;
    for(let k=0;k<segs;k++){ const t0 = -PI/2 + k/segs*2*PI + 0.06, t1 = -PI/2 + (k+1)/segs*2*PI - 0.06;
      // skip the top under the canopy and the spine region
      const mid = (t0+t1)/2; if(Math.sin(mid) > 0.55 && s < 12) continue;
      patch(fusP, fusIn, s-0.008, s+0.008, t0, t1, 1, 3, 0.005, line);
    }
  });
  [-0.95, -0.55, -0.15, 0.25, PI+0.95, PI+0.55, PI+0.15, PI-0.25, -PI/2].forEach(th => {
    for(let s=2.6; s<12.2; s+=0.95) { if(th===-PI/2 && s>3.2 && s<4.9) continue; patch(fusP, fusIn, s, s+0.85, th-0.008, th+0.008, 3, 1, 0.005, line); }
  });
  // access panels on the fuselage sides and belly (slightly raised, lighter)
  [[3.3,0.6],[3.3,PI-0.6],[4.3,-0.2],[4.3,PI+0.2],[6.0,0.68],[6.0,PI-0.68],[7.2,0.68],[7.2,PI-0.68],[9.2,0.68],[9.2,PI-0.68],[10.6,-0.35],[10.6,PI+0.35],[11.5,-0.3],[11.5,PI+0.3],[9.8,-PI/2],[11.0,-PI/2],[3.6,-PI/2-0.4],[3.6,-PI/2+0.4]].forEach(([s,th]) =>
    patch(fusP, fusIn, s-0.2, s+0.2, th-0.09, th+0.09, 2, 2, 0.008, greyL));
  // fasteners round the access panels
  [[6.0,0.68],[6.0,PI-0.68],[9.2,0.68],[9.2,PI-0.68]].forEach(([s,th]) => {
    for(let i=0;i<6;i++){ onSurf(cyl(0.012,0.012,0.008,6), lineD, fusP, fusIn, s-0.18+i*0.072, th+0.11, 0.004); onSurf(cyl(0.012,0.012,0.008,6), lineD, fusP, fusIn, s-0.18+i*0.072, th-0.11, 0.004); }
  });
  // cooling louvres / vents on the rear fuselage
  [[10.0,0.65],[10.0,PI-0.65],[8.3,0.7],[8.3,PI-0.7]].forEach(([s,th]) => {
    patch(fusP, fusIn, s-0.2, s+0.2, th-0.1, th+0.1, 2, 2, 0.006, lineD);
    for(let i=0;i<5;i++) patch(fusP, fusIn, s-0.17+i*0.085, s-0.14+i*0.085, th-0.085, th+0.085, 1, 2, 0.016, grey);
  });
  // NACA flush inlets
  [[7.0,-0.05],[7.0,PI+0.05],[11.2,0.55]].forEach(([s,th]) => { const m = onSurf(box(0.28,0.03,0.1,0.01), dark, fusP, fusIn, s, th, -0.005); });
  // airbrakes (upper rear fuselage either side of the fin)
  [-1,1].forEach(sd => {
    const th = sd>0 ? 0.95 : PI-0.95;
    patch(fusP, fusIn, 11.15, 12.15, th-0.22, th+0.22, 4, 4, 0.01, greyD);
    patch(fusP, fusIn, 11.13, 11.17, th-0.24, th+0.24, 1, 4, 0.014, lineD);
    patch(fusP, fusIn, 11.13, 12.17, th+0.22, th+0.25, 4, 1, 0.014, lineD);
    for(let i=0;i<2;i++) onSurf(box(0.16,0.04,0.05,0.01), lineD, fusP, fusIn, 12.1, th-0.12+i*0.24, 0.01);
  });
  // anti-collision beacons, upper and lower
  onSurf(new THREE.SphereGeometry(0.06,10,6,0,2*PI,0,PI/2), redL, spP, spIn, 7.2, PI/2, -0.01);
  onSurf(new THREE.SphereGeometry(0.06,10,6,0,2*PI,0,PI/2), redL, fusP, fusIn, 9.9, -PI/2, -0.01);
  // blade antennas on the spine and belly, each with a base plate
  [[6.3,0.5,0.28],[8.1,0.4,0.22],[10.8,0.35,0.2]].forEach(([s,len,h]) => {
    const yb = spP(s, PI/2).y;
    add(box(len+0.1, 0.03, 0.12, 0.01), greyD, X(s), yb, 0);
    extrude([[X(s)+len/2,yb],[X(s)-len/2,yb],[X(s)-len/2+0.06,yb+h],[X(s)+len/2-0.18,yb+h]], 0.03, greyD, 0, K.root, 0.006);
  });
  [[5.3,0.36,0.2],[7.0,0.3,0.18],[10.5,0.3,0.17],[11.6,0.24,0.14]].forEach(([s,len,h]) => {
    const yb = fusBot(s);
    add(box(len+0.1, 0.03, 0.12, 0.01), greyD, X(s), yb, 0);
    extrude([[X(s)+len/2,yb],[X(s)-len/2,yb],[X(s)-len/2+0.06,yb-h],[X(s)+len/2-0.15,yb-h]], 0.03, greyD, 0, K.root, 0.006);
  });
  // GPS/datalink domes on the spine
  [[9.3,0.06],[11.0,0.05]].forEach(([s,r]) => { const m = onSurf(new THREE.SphereGeometry(r*2,12,6,0,2*PI,0,PI/2), radomeM, spP, spIn, s, PI/2, -0.01); m.scale.set(1.5,0.4,1); });
  // fuel vents / drains under the belly
  for(let i=0;i<4;i++) { const s = 8.5 + i*0.9; add(cyl(0.015,0.02,0.12,6), metal, X(s), fusBot(s)-0.03, 0.18); }
  // countermeasure (chaff/flare) dispensers under the rear fuselage
  [-1,1].forEach(sd => {
    const th = -PI/2 + sd*0.62;
    const d = onSurf(box(0.6, 0.06, 0.26, 0.015), greyD, fusP, fusIn, 11.6, th, 0.0);
    for(let r=0;r<2;r++) for(let c=0;c<7;c++) onSurf(cyl(0.022,0.022,0.012,8), black, fusP, fusIn, 11.37 + c*0.075, th + (r?0.07:-0.07)*sd*0+(r?0.07:-0.07), 0.035);
  });
  // gun: GSh-23 fairing and muzzle under the starboard intake
  { const p = ductP(1, 6.4, -PI/2-0.3);
    const fa = add(box(1.4, 0.16, 0.2, 0.06), grey, p.x, p.y-0.04, 0.6);
    for(let i=0;i<2;i++){ const b = add(cyl(0.025,0.025,0.25,8), black, p.x+0.75, p.y-0.04, 0.56+i*0.08); b.rotation.z = PI/2; }
    add(box(0.32,0.12,0.02,0.005), metal, p.x+0.45, p.y-0.04, 0.705);
    for(let i=0;i<4;i++) add(box(0.04,0.08,0.012,0.004), dark, p.x+0.35+i*0.07, p.y-0.04, 0.712);
  }

  // ---------- extra skin detail ----------
  // more circumferential frame lines (belly and lower sides)
  [4.1, 5.1, 7.1, 8.1, 9.1, 10.1, 11.1, 12.1].forEach(s => {
    for(let k=0;k<8;k++){ const t0 = PI*1.05 + k/8*PI*0.9 + 0.05, t1 = PI*1.05 + (k+1)/8*PI*0.9 - 0.05;
      patch(fusP, fusIn, s-0.007, s+0.007, t0, t1, 1, 2, 0.005, line); }
  });
  // spine frame lines and longitudinal seams
  for(let s=6.0; s<12.4; s+=0.55) patch(spP, spIn, s-0.007, s+0.007, PI/2-0.5, PI/2+0.5, 1, 4, 0.005, line);
  [PI/2-0.75, PI/2+0.75].forEach(th => { for(let s=5.8; s<12.3; s+=0.8) patch(spP, spIn, s, s+0.7, th-0.012, th+0.012, 2, 1, 0.005, line); });
  // engine-bay access doors on the belly with fastener rows
  [[9.4,10.6],[10.8,12.0]].forEach(([s0,s1]) => [-1,1].forEach(sd => {
    const th = -PI/2 + sd*0.32;
    patch(fusP, fusIn, s0, s1, th-0.2, th+0.2, 3, 3, 0.007, greyD);
    for(let i=0;i<5;i++) onSurf(cyl(0.012,0.012,0.008,6), lineD, fusP, fusIn, s0+0.1+i*(s1-s0-0.2)/4, th+sd*0.22, 0.006);
  }));
  // fastener rows along the front and rear spars on the upper wing
  [-1,1].forEach(sd => { const U = wingP(sd,true), I = wingIn(sd);
    [0.18, 0.72].forEach(f => { for(let z=0.95; z<3.95; z+=0.24) onSurf(cyl(0.011,0.011,0.008,6), lineD, U, I, f+0.012, z, 0.004); });
  });
  // auxiliary (suck-in) doors on the outer intake walls
  [-1,1].forEach(sd => [5.85, 6.25, 6.65].forEach(s => {
    const D = (u,v) => ductP(sd, u, v), DI = (u) => ductIn(sd, u);
    patch(D, DI, s-0.15, s+0.15, -0.25, 0.25, 2, 2, 0.008, greyD);
    patch(D, DI, s+0.15, s+0.17, -0.27, 0.27, 1, 2, 0.011, lineD);
  }));
  // tail position light and fuel-dump outlet
  add(box(0.08,0.04,0.06,0.01), lamp, X(12.96), 2.43, 0.0).position.y = 2.6;
  add(cyl(0.025,0.03,0.12,8), metal, X(12.95), 2.3, 0.12).rotation.z = PI/2;
  // missile approach warning sensors either side of the nose and under the tail
  [[3.2,0.25],[3.2,PI-0.25],[12.0,-PI/2+0.25],[12.0,-PI/2-0.25]].forEach(([s,th]) => {
    onSurf(cyl(0.065,0.075,0.04,12), greyD, fusP, fusIn, s, th, 0.0);
    onSurf(cyl(0.05,0.05,0.012,12), glass, fusP, fusIn, s, th, 0.024);
  });
  // ground equipment: wheel chocks, boarding ladder, remove-before-flight tags
  [[8.75, 0.28, 1.13, 0.17],[8.75, 0.28, -1.13, 0.17],[3.99, 0.22, 0, 0.15]].forEach(([s,r,z,w]) => {
    [-1,1].forEach(k => { const c = add(box(0.16,0.12,w+0.12,0.02), yell, X(s)+k*(r*0.62+0.07)+0.0, 0.06, z); c.position.x = X(s) + (s<5?0.06:0) + k*(Math.sqrt(r*r-(r-0.12)*(r-0.12))+0.07); });
    add(box(r*2+0.3, 0.025, 0.03, 0.008), black, X(s)+(s<5?0.06:0), 0.06, z+(w/2+0.08)*(z<0?-1:1)*(z===0?1:1));
  });
  { // ladder hooked over the port cockpit sill
    const xs = X(4.35), zt = -0.47, yt = 2.24, zb = -1.05;
    [-0.2, 0.2].forEach(dx => rod(new V3(xs+dx, 0.0, zb), new V3(xs+dx, yt, zt-0.02), 0.025, yell, 8));
    for(let i=1;i<8;i++){ const t = i/8; const r = add(box(0.42,0.03,0.05,0.01), black, xs, yt*t, zb + (zt-0.02-zb)*t); }
    [-0.2, 0.2].forEach(dx => { add(box(0.06,0.1,0.12,0.01), black, xs+dx, yt+0.02, zt+0.03); add(box(0.08,0.03,0.1,0.01), black, xs+dx, 0.015, zb); });
  }
  // red pitot cover with streamer
  { const c = add(cyl(0.035,0.035,0.16,8), redL, X(0.12), 1.78, 0); c.rotation.z = PI/2;
    add(box(0.03,0.36,0.006,0.002), redL, X(0.1), 1.6, 0.0); }

  // ================= TEAM-COLOUR FUSELAGE STRIPES =================
  // segmented band along both sides, following the fuselage curve from nose to tail
  [-1,1].forEach(sd => {
    for(let s=1.9; s<11.9; s+=0.72){
      const s1 = Math.min(s+0.6, 11.95);
      const th0 = sd>0 ? 0.16 : PI-0.46, th1 = sd>0 ? 0.46 : PI-0.16;
      patch(fusP, fusIn, s, s1, th0, th1, 3, 3, 0.008, team);
    }
  });
  // small team-colour number plate on the nose sides
  [-1,1].forEach(sd => patch(fusP, fusIn, 1.6, 1.95, sd>0?-0.34:PI+0.12, sd>0?-0.12:PI+0.34, 2, 2, 0.008, team));

  // ================= LANDING GEAR =================
  function wheel(cx, cy, cz, r, w, sd, bolts){
    const t = add(cyl(r, r, w, 28), tyreM, cx, cy, cz); t.rotation.x = PI/2;
    [-1,1].forEach(k => add(new THREE.TorusGeometry(r-0.012, 0.022, 6, 28), tyreM, cx, cy, cz + k*(w/2-0.01)));
    // tread grooves (circumferential) and tread blocks
    [-0.3, 0.3].forEach(f => add(new THREE.TorusGeometry(r+0.001, 0.006, 4, 32), tread, cx, cy, cz + f*w));
    for(let i=0;i<20;i++){ const a = i/20*2*PI; const b = add(box(0.012, 0.01, w*0.82, 0.003), tread, cx + Math.cos(a)*(r-0.002), cy + Math.sin(a)*(r-0.002), cz); b.rotation.z = a; }
    const hub = add(cyl(r*0.55, r*0.55, w+0.02, 18), hubM, cx, cy, cz); hub.rotation.x = PI/2;
    const cap = add(cyl(r*0.2, r*0.24, 0.04, 12), metal, cx, cy, cz + sd*(w/2+0.02)); cap.rotation.x = PI/2;
    for(let i=0;i<5;i++){ const a = i/5*2*PI+0.3; const sp = add(box(r*0.34,0.03,0.02,0.006), metal, cx+Math.cos(a)*r*0.37, cy+Math.sin(a)*r*0.37, cz + sd*(w/2+0.012)); sp.rotation.z = a; }
    for(let i=0;i<bolts;i++){ const a = i/bolts*2*PI; const b = add(cyl(0.012,0.012,0.03,6), metal, cx+Math.cos(a)*r*0.38, cy+Math.sin(a)*r*0.38, cz + sd*(w/2+0.015)); b.rotation.x = PI/2; }
  }
  // ---- main gear (s = 8.75) ----
  [-1,1].forEach(sd => {
    const s = 8.75, r = 0.28, wz = 1.13, lz = 0.97, xa = X(s);
    wheel(xa, r, sd*wz, r, 0.17, sd, 8);
    // brake disc pack on the inboard side
    const br = add(cyl(0.13,0.13,0.05,14), metal, xa, r, sd*(wz-0.11)); br.rotation.x = PI/2;
    // axle
    const ax = add(cyl(0.045,0.045,0.26,10), metal, xa, r, sd*(lz+0.11)); ax.rotation.x = PI/2;
    // oleo leg: cylinder + chrome piston + axle yoke
    const top = 1.66;
    add(cyl(0.075,0.075,top-0.82,12), gearW, xa, (top+0.82)/2, sd*lz);
    add(cyl(0.052,0.052,0.5,12), chrome, xa, 0.6, sd*lz);
    add(box(0.18,0.12,0.14,0.03), gearW, xa, r+0.02, sd*lz);
    add(cyl(0.09,0.09,0.05,12), gearW, xa, 0.84, sd*lz);
    // mount trunnion block in the wing root
    add(box(0.42,0.16,0.3,0.04), gearW, xa, top, sd*(lz-0.02));
    // torque links
    const tl1 = add(box(0.03,0.22,0.06,0.01), metal, xa+0.1, 0.72, sd*lz); tl1.rotation.z = 0.5;
    const tl2 = add(box(0.03,0.22,0.06,0.01), metal, xa+0.1, 0.5, sd*lz); tl2.rotation.z = -0.5;
    add(cyl(0.02,0.02,0.08,6), metal, xa+0.155, 0.61, sd*lz).rotation.x = PI/2;
    // drag brace and retraction jack to the airframe
    rod(v3(s, 1.15, sd*lz), v3(s-0.65, 1.6, sd*(lz-0.05)), 0.035, gearW, 8);
    rod(v3(s, 1.3, sd*lz), v3(s+0.55, 1.62, sd*(lz-0.08)), 0.03, metal, 8);
    rod(v3(s, 1.32, sd*lz), v3(s+0.3, 1.62, sd*(lz-0.08)), 0.04, gearW, 8, 0.04);
    add(box(0.12,0.08,0.12,0.02), gearW, X(s-0.65), 1.62, sd*(lz-0.05));
    add(box(0.12,0.08,0.12,0.02), gearW, X(s+0.55), 1.63, sd*(lz-0.08));
    // brake line along the leg
    rod(v3(s-0.07, 1.6, sd*(lz-0.07)), v3(s-0.07, 0.38, sd*(lz-0.07)), 0.01, black, 5);
    // leg door on the outboard side of the oleo, with brackets
    const dr = add(box(0.62, 0.86, 0.025, 0.01), grey, xa, 1.1, sd*(lz+0.12));
    [0.85, 1.35].forEach(y => add(box(0.06,0.05,0.12,0.01), gearW, xa, y, sd*(lz+0.065)));
    add(box(0.58,0.02,0.01,0.004), lineD, xa, 0.7, sd*(lz+0.135));
    // inner wheel-well door hanging beside the fuselage belly
    const fb = fusBot(8.8);
    const idr = add(box(1.05, 0.48, 0.022, 0.008), grey, X(8.8), fb-0.18, sd*0.34);
    for(let i=0;i<3;i++) add(box(0.08,0.06,0.06,0.01), metal, X(8.4+i*0.38), fb+0.04, sd*0.34);
    rod(v3(8.8, fb, sd*0.2), v3(8.8, fb-0.3, sd*0.33), 0.015, metal, 6);
  });
  // ---- nose gear (s = 4.05) ----
  { const s = 4.05, xa = X(s), r = 0.22, fb = fusBot(s);
    add(box(0.36,0.12,0.24,0.03), gearW, xa, fb+0.02, 0);
    add(cyl(0.07,0.07,fb-0.68,12), gearW, xa, (fb+0.68)/2, 0);
    add(cyl(0.048,0.048,0.38,12), chrome, xa+0.02, 0.56, 0);
    add(cyl(0.085,0.085,0.05,12), gearW, xa, 0.7, 0);
    // fork / yoke
    add(box(0.16,0.07,0.28,0.02), gearW, xa+0.04, 0.42, 0);
    [-1,1].forEach(k => add(box(0.08,0.22,0.03,0.01), gearW, xa+0.06, r+0.08, k*0.12));
    const ax = add(cyl(0.035,0.035,0.28,10), metal, xa+0.06, r, 0); ax.rotation.x = PI/2;
    wheel(xa+0.06, r, 0, r, 0.15, 1, 6);
    // torque link, steering actuator, taxi/landing lights
    const t1 = add(box(0.03,0.16,0.05,0.008), metal, xa-0.08, 0.62, 0); t1.rotation.z = -0.5;
    const t2 = add(box(0.03,0.16,0.05,0.008), metal, xa-0.08, 0.47, 0); t2.rotation.z = 0.5;
    add(box(0.14,0.1,0.18,0.02), gearW, xa, fb-0.25, 0);
    rod(v3(s, fb-0.25, 0.1), v3(s-0.2, fb-0.05, 0.12), 0.025, metal, 6);
    add(box(0.1,0.1,0.32,0.02), gearW, xa+0.06, 0.9, 0);
    [-1,1].forEach(k => { const l = add(cyl(0.05,0.045,0.06,12), lamp, xa+0.12, 0.9, k*0.1); l.rotation.z = PI/2; add(cyl(0.056,0.056,0.02,12), metal, xa+0.09, 0.9, k*0.1).rotation.z = PI/2; });
    // drag brace forward to the airframe
    rod(v3(s, 0.95, 0), v3(s-0.6, fb, 0), 0.03, gearW, 8);
    add(box(0.1,0.06,0.1,0.02), gearW, X(s-0.6), fb+0.01, 0);
    // nose-gear bay doors
    [-1,1].forEach(k => {
      add(box(1.1, 0.42, 0.02, 0.008), grey, X(s-0.1), fb-0.2, k*0.2);
      for(let i=0;i<3;i++) add(box(0.06,0.05,0.05,0.01), metal, X(s-0.5+i*0.4), fb+0.03, k*0.2);
    });
    add(box(0.3,0.2,0.02,0.006), grey, X(s+0.62), fb-0.08, 0.1).rotation.y = 0.15;
  }

  // ================= PYLONS AND STORES =================
  function pylon(sC, zz, len, h, yb, mat=grey){
    // side profile, extruded across z; top buried in the wing
    const x0 = X(sC-len/2), x1 = X(sC+len/2), yt = WY;
    const pts = [[x0-0.35, yt],[x1, yt],[x1+0.28, yb],[x0-0.08, yb],[x0, yb+h*0.45]];
    const p = extrude(pts, 0.1, mat, zz, K.root, 0.02);
    // sway braces and lugs down to the store
    [-1,1].forEach(k => { [x0-0.35, x1+0.45].forEach(xx => { const b = add(box(0.05,0.1,0.04,0.01), metal, xx, yb-0.02, zz+k*0.065); b.rotation.x = k*0.45; }); });
    add(box(len*0.7,0.012,0.104,0.004), lineD, (x0+x1)/2, yb+h*0.5, zz);
    for(let i=0;i<3;i++) add(box(0.1,0.05,0.104,0.01), lineD, x0-0.45-i*(len-0.9)/2, yb+h*0.72, zz);
    return p;
  }
  function tank(sC, zz, len, r, yc){
    const pts = []; const n = 16;
    for(let i=0;i<=n;i++){ const t = i/n, y = -len/2 + t*len;
      let rr; if(t < 0.22) rr = r*Math.sqrt(1 - Math.pow((0.22-t)/0.22, 2)*0.85); else if(t > 0.6) rr = r*Math.sqrt(Math.max(0, 1 - Math.pow((t-0.6)/0.4, 2))); else rr = r;
      pts.push(new THREE.Vector2(Math.max(rr, 0.01), y)); }
    // profile runs tail (-) to nose (+); after rotation nose points +X
    const g = new THREE.LatheGeometry(pts, 20);
    const m = add(g, tankM, X(sC), yc, zz); m.rotation.z = -PI/2;
    // bands, filler cap, tail fins
    [-0.18, 0.12].forEach(f => { const b = add(cyl(r+0.006, r+0.006, 0.035, 20), lineD, X(sC)+f*len, yc, zz); b.rotation.z = PI/2; });
    add(cyl(0.04,0.04,0.02,10), metal, X(sC)+0.05*len, yc+r, zz);
    [PI+0.8, PI-0.8, PI].forEach(a => { const g = new THREE.Group(); g.position.set(X(sC)-len*0.38, yc, zz); g.rotation.x = a; K.root.add(g);
      add(box(0.38, 0.2, 0.015, 0.005), tankM, 0, r*0.45+0.08, 0, g); });
    add(box(0.7,0.04,0.12,0.01), metal, X(sC), yc+r+0.01, zz);
    [-1,1].forEach(k => add(box(len*0.35,0.012,0.012,0.004), lineD, X(sC)-0.1, yc, zz + k*(r+0.003)));
    add(cyl(0.015,0.02,0.1,6), metal, X(sC)-len*0.45, yc - r*0.3, zz).rotation.z = PI/2;
    return m;
  }
  function missile(sNose, zz, len, r, yc, kind){
    const xN = X(sNose), xc = xN - len/2;
    const body = add(cyl(r, r, len-0.3, 16), missW, xc - 0.15, yc, zz); body.rotation.z = PI/2;
    const nose = add(cyl(0.01, r, 0.3, 16), kind==='ir' ? missW : greyL, xN-0.15, yc, zz); nose.rotation.z = -PI/2;
    if(kind==='ir'){ add(new THREE.SphereGeometry(r*0.75, 12, 8), glass, xN-0.27, yc, zz); nose.scale.set(1,0.8,1); nose.position.x = xN - 0.27 - 0.12; }
    // body bands (warhead, motor)
    [0.3, 0.48].forEach(f => { const b = add(cyl(r+0.004, r+0.004, 0.04, 16), kind==='ir'?yell:lineD, xN - f*len, yc, zz); b.rotation.z = PI/2; });
    const tail = add(cyl(r*0.85, r, 0.05, 16), black, xN-len+0.02, yc, zz); tail.rotation.z = PI/2;
    // fins: rear control fins in X layout, forward canards / mid-body strakes
    for(let i=0;i<4;i++){ const a = PI/4 + i*PI/2;
      const g = new THREE.Group(); g.position.set(0, yc, zz); g.rotation.x = a; K.root.add(g);
      if(kind==='ir'){
        add(box(0.26, 0.24, 0.012, 0.004), missW, xN-len+0.22, r+0.1, 0, g);
        add(box(0.12, 0.13, 0.01, 0.003), missW, xN-0.42, r+0.06, 0, g);
        add(box(0.08, 0.08, 0.008, 0.003), missW, xN-0.28, r+0.035, 0, g);
      } else {
        add(box(0.3, 0.16, 0.012, 0.004), missW, xN-len+0.2, r+0.07, 0, g);
        add(box(0.9, 0.06, 0.01, 0.003), missW, xN-len*0.45, r+0.025, 0, g);
      }
    }
    // raceway conduit along the body, antenna windows, arming band
    const rw = add(box(len*0.5, 0.025, 0.03, 0.008), missW, xc+0.2, yc+r*0.7, zz + r*0.72*(zz<0?-1:1));
    [0.62, 0.66].forEach(f => add(box(0.05, 0.03, 0.03, 0.008), black, xN - f*len, yc - r*0.85, zz));
    if(kind==='ir'){ const cov = add(cyl(r*0.82, r*0.82, 0.08, 12), redL, xN-0.22, yc, zz); cov.rotation.z = PI/2; add(box(0.03,0.3,0.006,0.002), redL, xN-0.22, yc-0.2, zz); }
    // launch rail and hangers
    const rail = add(box(len*0.62, 0.08, 0.1, 0.015), grey, xc+0.1, yc+r+0.04, zz);
    [0.3, 0.6].forEach(f => add(box(0.06, 0.04, 0.05, 0.01), metal, xN - f*len, yc+r+0.005, zz));
    add(box(0.15, 0.05, 0.03, 0.008), black, xc+0.5, yc+r+0.01, zz+0.04);
    return rail;
  }
  [-1,1].forEach(sd => {
    // inboard: 1200 L drop tanks
    { const zz = sd*1.78, yl = wingP(sd,false)(0.5, 1.78).y, yb = yl - 0.3;
      pylon(8.6, zz, 2.4, yb < 0 ? 0 : yl - yb + 0.0, yb);
      tank(8.6, zz, 4.0, 0.32, yb - 0.32); }
    // middle: Astra BVR missiles on rails
    { const zz = sd*2.62, yl = wingP(sd,false)(0.45, 2.62).y, yb = yl - 0.22;
      pylon(9.9, zz, 1.9, yl - yb, yb);
      missile(7.95, zz, 3.6, 0.09, yb - 0.08 - 0.09, 'bvr'); }
    // outboard: close-combat IR missiles
    { const zz = sd*3.42, yl = wingP(sd,false)(0.45, 3.42).y, yb = yl - 0.17;
      pylon(10.6, zz, 1.4, yl - yb, yb);
      missile(9.25, zz, 2.9, 0.085, yb - 0.08 - 0.085, 'ir'); }
  });
  // centreline 725 L tank
  { const yb = fusBot(7.6) - 0.2;
    const pts = [[X(6.7), fusBot(6.7)+0.12],[X(8.5), fusBot(8.5)+0.12],[X(8.6), yb],[X(6.5), yb]];
    extrude(pts, 0.12, grey, 0, K.root, 0.02);
    [-1,1].forEach(k => [X(6.8), X(8.3)].forEach(xx => { const b = add(box(0.05,0.12,0.04,0.01), metal, xx, yb-0.03, k*0.08); b.rotation.x = k*0.5; }));
    tank(7.5, 0, 3.2, 0.28, yb - 0.28); }
  // targeting pod on the port intake station
  { const p = ductP(-1, 6.2, -PI/2), yb = p.y - 0.13;
    add(box(1.2, 0.2, 0.1, 0.02), grey, p.x, p.y - 0.06, -0.8);
    [-1,1].forEach(k => add(box(0.05,0.1,0.04,0.01), metal, p.x + k*0.4, yb-0.02, -0.8+k*0.06));
    const rP = 0.2, yc = yb - rP;
    const b = add(cyl(rP, rP, 1.7, 18), podM, p.x - 0.1, yc, -0.8); b.rotation.z = PI/2;
    const ring = add(cyl(rP+0.01, rP+0.01, 0.1, 18), lineD, p.x + 0.7, yc, -0.8); ring.rotation.z = PI/2;
    const head = add(cyl(rP*0.95, rP, 0.25, 18), podM, p.x + 0.85, yc, -0.8); head.rotation.z = PI/2;
    add(new THREE.SphereGeometry(rP*0.9, 16, 10), podM, p.x + 0.98, yc, -0.8);
    add(box(0.14, 0.2, 0.2, 0.03), glass, p.x + 1.12, yc - 0.03, -0.8);
    const tc = add(cyl(0.08, rP, 0.3, 18), podM, p.x - 1.1, yc, -0.8); tc.rotation.z = PI/2;
    [-1,1].forEach(k => add(box(0.4, 0.02, 0.02, 0.005), lineD, p.x - 0.2, yc, -0.8 + k*(rP+0.005)));
  }
}});
