// Boeing F/A-18E Super Hornet — parked, wings spread, gear down, canopy closed.
// Units metres. +X nose, +Y up, +Z starboard. Length ~18.3, span ~13.6, height ~4.9.
registerVehicle({ id:'fa18e', name:'F/A-18E Super Hornet', nation:'United States', role:'Carrier-based multirole fighter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  const SM = {flatShading:false};
  const PI = Math.PI;

  // ---------- materials (US Navy tactical greys) ----------
  const skin   = paint(0x7f878d, SM);   // main upper grey
  const skinL  = paint(0x969da2, SM);   // lighter under / stores
  const skinD  = paint(0x6c7379, SM);   // darker panels
  const radomeM= paint(0x737a80, SM);
  const panelA = paint(0x838b91, SM);
  const panelB = paint(0x7a8288, SM);
  const lineM  = M(0x4f565b, SM);       // panel line / seam
  const glass  = M(0x29465a, {roughness:0.18, metalness:0.2, flatShading:false, transparent:true, opacity:0.62});
  const frameM = M(0x5d656b, SM);
  const darkM  = M(0x2a2d30, SM);
  const intakeM= M(0x1d2023, SM);
  const metal  = M(0x55585a, {roughness:0.55, metalness:0.35, flatShading:false});
  const burnt  = M(0x3e3a36, {roughness:0.6, metalness:0.3, flatShading:false});
  const tyreM  = M(0x1b1b1c, SM);
  const hubM   = M(0xb8bcbe, SM);
  const strutM = M(0xc9cccd, {roughness:0.5, metalness:0.2, flatShading:false});
  const chrome = M(0xdfe3e5, {roughness:0.25, metalness:0.6, flatShading:false});
  const whiteM = paint(0xd9dbd8, SM);
  const storeM = paint(0x9aa1a4, SM);
  const bombM  = paint(0x5f6650, SM);   // olive drab bomb body
  const yellow = M(0xc9a227, SM);
  const lampG  = M(0x3fbf6a, {emissive:0x0e4020, flatShading:false});
  const lampR  = M(0xcc3a2a, {emissive:0x40100a, flatShading:false});
  const lampW  = M(0xf2efe6, {emissive:0x302f2a, flatShading:false});
  const slime  = M(0x9fb36a, {emissive:0x141a08, flatShading:false});
  const team   = mats.team;

  // ---------- generic mesh builder with outward-facing winding ----------
  function MB(){
    const P = [], I = [];
    const g = k => V3(P[3*k], P[3*k+1], P[3*k+2]);
    const o = {
      v(p){ P.push(p.x, p.y, p.z); return P.length/3 - 1; },
      t(a,b,c,out){
        const A = g(a), B = g(b), C = g(c);
        const n = V3().subVectors(B,A).cross(V3().subVectors(C,A));
        if(n.lengthSq() < 1e-16) return;
        if(n.dot(out) < 0) I.push(a,c,b); else I.push(a,b,c);
      },
      q(a,b,c,d,out){ o.t(a,b,c,out); o.t(a,c,d,out); },
      geo(){
        const G = new THREE.BufferGeometry();
        G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        const uv = []; for(let k=0;k<P.length;k+=3){ uv.push(P[k] + P[k+2]*0.7, P[k+1] + P[k+2]*0.7); }
        G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        G.setIndex(I); G.computeVertexNormals(); return G;
      }
    };
    return o;
  }
  const cen = pts => pts.reduce((s,p) => s.add(p), V3(0,0,0)).multiplyScalar(1/pts.length);

  // loft through rings (arrays of Vector3, same length). closed = ring wraps around.
  function loftGeo(rings, {closed=true, capA=true, capB=true}={}){
    const mb = MB(), n = rings.length, m = rings[0].length;
    const ids = rings.map(r => r.map(p => mb.v(p)));
    const cs = rings.map(cen);
    for(let i=0;i<n-1;i++){
      const cc = V3().addVectors(cs[i], cs[i+1]).multiplyScalar(0.5);
      const jm = closed ? m : m-1;
      for(let j=0;j<jm;j++){
        const j2 = (j+1)%m;
        const qc = cen([rings[i][j], rings[i][j2], rings[i+1][j2], rings[i+1][j]]);
        mb.q(ids[i][j], ids[i][j2], ids[i+1][j2], ids[i+1][j], V3().subVectors(qc, cc));
      }
    }
    const cap = (i, nb) => {
      const r = rings[i], c = cs[i], ci = mb.v(c), out = V3().subVectors(c, cs[nb]);
      const rid = r.map(p => mb.v(p));
      for(let j=0;j<m;j++){ if(!closed && j===m-1) break; mb.t(ci, rid[j], rid[(j+1)%m], out); }
    };
    if(capA) cap(0, 1);
    if(capB) cap(n-1, n-2);
    return mb.geo();
  }
  const loft = (rings, mat, opt, parent) => add(loftGeo(rings, opt), mat, 0,0,0, parent);

  // thin curved panel that hugs a surface fn(u,v) -> {p, n}
  function patchGeo(fn, u0,u1,v0,v1, off=0.012, nu=4, nv=4){
    const mb = MB(), T = [], B = [], ctr = fn((u0+u1)/2, (v0+v1)/2).p;
    for(let i=0;i<=nu;i++){ T[i]=[]; B[i]=[];
      for(let j=0;j<=nv;j++){
        const s = fn(u0 + (u1-u0)*i/nu, v0 + (v1-v0)*j/nv);
        T[i][j] = { p: s.p.clone().addScaledVector(s.n, off), n: s.n };
        B[i][j] = { p: s.p.clone().addScaledVector(s.n, -0.015), n: s.n };
      }
    }
    const ti = T.map(r => r.map(e => mb.v(e.p))), bi = B.map(r => r.map(e => mb.v(e.p)));
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
      const nn = T[i][j].n;
      mb.q(ti[i][j], ti[i+1][j], ti[i+1][j+1], ti[i][j+1], nn);
      mb.q(bi[i][j], bi[i+1][j], bi[i+1][j+1], bi[i][j+1], nn.clone().negate());
    }
    // walls (own vertices -> crisp edges)
    const wall = (a, b) => { // a,b: arrays of {top, bot} along an edge
      for(let k=0;k<a.length-1;k++){
        const p1 = a[k], p2 = a[k+1], q1 = b[k], q2 = b[k+1];
        const i1 = mb.v(p1), i2 = mb.v(p2), i3 = mb.v(q2), i4 = mb.v(q1);
        const mid = cen([p1,p2,q1,q2]);
        mb.q(i1,i2,i3,i4, V3().subVectors(mid, ctr));
      }
    };
    const col = (i) => [T[i].map(e=>e.p), B[i].map(e=>e.p)];
    const row = (j) => [T.map(r=>r[j].p), B.map(r=>r[j].p)];
    wall(...col(0)); wall(...col(nu)); wall(...row(0)); wall(...row(nv));
    return mb.geo();
  }
  const patch = (fn, u0,u1,v0,v1, mat, off, nu, nv, parent) => add(patchGeo(fn,u0,u1,v0,v1,off,nu,nv), mat, 0,0,0, parent);

  // surface fn with numeric normal; P(u,v) -> Vector3 ; outward(p,u,v) -> vector the normal should agree with
  function surf(P, outward){
    return (u,v) => {
      const e = 1e-3, p = P(u,v);
      const du = V3().subVectors(P(u+e,v), P(u-e,v)), dv = V3().subVectors(P(u,v+e), P(u,v-e));
      const n = du.cross(dv).normalize();
      if(n.dot(outward(p,u,v)) < 0) n.negate();
      return {p, n};
    };
  }

  // cylinder between two points
  function rod(a, b, r, mat, seg=8, parent, r2){
    const d = V3().subVectors(b, a), L = d.length();
    const m = add(cyl(r2===undefined ? r : r2, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize());
    return m;
  }
  // box oriented along a->b
  function bar(a, b, w, h, mat, parent){
    const d = V3().subVectors(b, a), L = d.length();
    const m = add(box(L, h, w, Math.min(w,h)*0.2), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(V3(1,0,0), d.normalize());
    return m;
  }

  // superellipse section point
  const se = (t, w, yT, yB, cy, n, zc=0) => {
    const c = Math.cos(t), s = Math.sin(t), e = 2/n;
    const cz = Math.sign(c)*Math.pow(Math.abs(c), e), sy = Math.sign(s)*Math.pow(Math.abs(s), e);
    return [cy + (s >= 0 ? (yT-cy) : (cy-yB))*sy, zc + w*cz];
  };
  // interpolate a station table [[x, ...params]] at x
  function interp(tab, x){
    if(x >= tab[0][0]) return tab[0].slice(1);
    for(let i=0;i<tab.length-1;i++){
      const a = tab[i], b = tab[i+1];
      if(x <= a[0] && x >= b[0]){ const k = (a[0]-x)/(a[0]-b[0]); return a.slice(1).map((v,j) => v + (b[j+1]-v)*k); }
    }
    return tab[tab.length-1].slice(1);
  }
  // body-of-revolution-ish surface from a table: [x, w, yT, yB, cy, n, zc]
  function tube(tab, N=32){
    const P = (x, t) => { const q = interp(tab, x); const [y,z] = se(t, q[0], q[1], q[2], q[3], q[4], q[5]||0); return V3(x, y, z); };
    const S = surf(P, (p,x,t) => { const q = interp(tab, x); return V3(0, p.y - q[3], p.z - (q[5]||0)); });
    const rings = tab.map(r => { const a = []; for(let j=0;j<N;j++) a.push(P(r[0], j/N*2*PI)); return a; });
    return {P, S, rings};
  }

  // lifting surface: sections [{le:V3, te:V3, tc}], thickness along `up`
  const naca = f => 5*(0.2969*Math.sqrt(Math.max(f,0)) - 0.126*f - 0.3516*f*f + 0.2843*f*f*f - 0.1036*f*f*f*f);
  function wingSurf(secs, up, Kp=12){
    const pt = (sec, f, side) => {
      const c = sec.le.distanceTo(sec.te);
      return V3().lerpVectors(sec.le, sec.te, f).addScaledVector(up, side*naca(f)*c*sec.tc);
    };
    const P = (s, f, side) => {
      const i = Math.max(0, Math.min(secs.length-2, Math.floor(s))), a = s - i;
      return V3().lerpVectors(pt(secs[i], f, side), pt(secs[i+1], f, side), a);
    };
    const S = side => surf((f, s) => P(s, Math.min(1, Math.max(0, f)), side), () => up.clone().multiplyScalar(side));
    const rings = secs.map(sec => {
      const r = [];
      for(let k=0;k<=Kp;k++){ const f = (1+Math.cos(PI*k/Kp))/2; r.push(pt(sec, f, 1)); }
      for(let k=1;k<=Kp;k++){ const f = (1-Math.cos(PI*k/Kp))/2; r.push(pt(sec, f, -1)); }
      return r;
    });
    return {P, S, rings, top:S(1), bot:S(-1)};
  }

  const R = K.root;
  const SIDES = [1, -1];

  // =====================================================================
  // FUSELAGE
  // =====================================================================
  //            x      w     yT    yB    cy    n
  const BODY = [
    [ 9.20, 0.015, 1.965, 1.935, 1.95, 2.0],
    [ 8.95, 0.13, 2.05, 1.86, 1.95, 2.0],
    [ 8.50, 0.26, 2.16, 1.75, 1.96, 2.0],
    [ 7.90, 0.38, 2.29, 1.64, 1.97, 2.1],
    [ 7.30, 0.46, 2.40, 1.56, 1.98, 2.2],
    [ 6.60, 0.53, 2.50, 1.50, 2.00, 2.4],
    [ 5.70, 0.60, 2.58, 1.45, 2.02, 2.6],
    [ 4.60, 0.68, 2.64, 1.40, 2.04, 2.8],
    [ 3.20, 0.78, 2.67, 1.36, 2.05, 3.0],
    [ 1.50, 0.85, 2.67, 1.33, 2.05, 3.0],
    [ 0.00, 0.91, 2.65, 1.32, 2.05, 3.0],
    [-2.00, 1.00, 2.62, 1.34, 2.05, 3.0],
    [-4.00, 1.14, 2.58, 1.40, 2.05, 3.0],
    [-5.80, 1.14, 2.52, 1.50, 2.04, 3.0],
    [-7.30, 1.05, 2.44, 1.60, 2.02, 2.8],
    [-8.35, 0.96, 2.36, 1.68, 2.02, 2.6],
  ];
  const body = tube(BODY, 36);
  const rad = tube(BODY.slice(0, 5), 36);
  loft(rad.rings, radomeM);
  loft(body.rings.slice(4), skin);
  const BS = body.S;

  // canopy (glass) and dorsal spine
  const CAN = [
    [5.78, 0.04, 2.55, 2.25, 2.45, 2.2],
    [5.42, 0.28, 2.82, 2.25, 2.45, 2.2],
    [4.95, 0.40, 3.06, 2.25, 2.45, 2.2],
    [4.40, 0.46, 3.21, 2.25, 2.45, 2.3],
    [3.80, 0.47, 3.27, 2.25, 2.45, 2.3],
    [3.15, 0.45, 3.21, 2.25, 2.45, 2.3],
    [2.50, 0.40, 3.06, 2.25, 2.45, 2.4],
  ];
  const can = tube(CAN, 32);
  loft(can.rings, glass);
  const SPINE = [
    [2.55, 0.40, 3.06, 2.25, 2.45, 2.4],
    [1.60, 0.42, 2.93, 2.25, 2.45, 2.5],
    [0.20, 0.46, 2.84, 2.25, 2.45, 2.6],
    [-1.50, 0.50, 2.77, 2.25, 2.45, 2.6],
    [-3.20, 0.52, 2.70, 2.25, 2.45, 2.6],
    [-4.60, 0.30, 2.60, 2.25, 2.45, 2.6],
  ];
  const spine = tube(SPINE, 28);
  loft(spine.rings, skin);

  // ---------- intake ducts (caret intakes under the LEX) ----------
  const ducts = {};
  SIDES.forEach(sd => {
    const D = [
      // x     hw    yT    yB    cy    n    zc
      [ 2.95, 0.38, 2.30, 1.27, 1.78, 3.2, sd*1.20],
      [ 2.20, 0.40, 2.31, 1.27, 1.78, 3.2, sd*1.21],
      [ 0.80, 0.41, 2.31, 1.28, 1.78, 3.0, sd*1.20],
      [-1.00, 0.40, 2.30, 1.30, 1.79, 3.0, sd*1.16],
      [-3.00, 0.36, 2.26, 1.36, 1.80, 3.0, sd*1.06],
      [-5.00, 0.28, 2.20, 1.46, 1.82, 3.0, sd*0.92],
    ];
    const d = tube(D, 28);
    // rake the intake lip: top forward, outer edge swept back
    d.rings[0] = d.rings[0].map(p => V3(p.x + (p.y-1.78)*0.38 - Math.abs(p.z - sd*1.2)*0.25 * (sd*(p.z-sd*1.2) > 0 ? 1 : 0.2), p.y, p.z));
    loft(d.rings, skin);
    ducts[sd] = d;
    // dark intake face, slightly inset from the lip
    const face = d.rings[0].map(p => { const c = V3(p.x, 1.78, sd*1.2); return V3().lerpVectors(c, p, 0.84).add(V3(0.012,0,0)); });
    const fc = cen(face); const ff = [face.map(p => p.clone().add(V3(-0.02,0,0))), face];
    add(loftGeo(ff, {closed:true}), intakeM);
    // lip band around the opening
    add(loftGeo([d.rings[0].map(p=>p.clone().add(V3(0.015,0,0))), face.map(p=>p.clone().add(V3(0.006,0,0)))], {closed:true, capA:false, capB:false}), skinD);
    // boundary-layer splitter plate between duct and fuselage
    const sp = add(box(0.95, 0.9, 0.04, 0.01), skinD, 2.75, 1.80, sd*0.81);
    // fixed ramp face visible inside
    add(box(0.05, 0.85, 0.32, 0.01), darkM, 2.80, 1.78, sd*1.06);
  });

  // ---------- LEX ----------
  SIDES.forEach(sd => {
    const L = [[6.15,0.25],[5.75,0.58],[5.2,0.80],[4.5,1.0],[3.6,1.27],[2.7,1.52],[1.8,1.75],[1.0,1.95],[0.45,2.07],[-0.2,2.0],[-0.6,1.0],[-0.6,0.2]];
    const pl = K.plate(L.map(([x,z]) => [x, z*sd]), 2.26, 2.37, skin, R, 0.045);
  });

  // ---------- wings ----------
  const WY = 2.30;
  const wings = {};
  SIDES.forEach(sd => {
    const W = wingSurf([
      {le:V3( 0.85, WY, sd*0.80), te:V3(-3.55, WY, sd*0.80), tc:0.05},
      {le:V3( 0.40, WY, sd*2.05), te:V3(-3.45, WY, sd*2.05), tc:0.05},
      {le:V3(-0.48, WY, sd*4.25), te:V3(-3.30, WY, sd*4.25), tc:0.045},
      {le:V3(-1.38, WY, sd*6.50), te:V3(-3.18, WY, sd*6.50), tc:0.04},
    ], V3(0,1,0), 14);
    loft(W.rings, skin, {closed:false});
    wings[sd] = W;
  });

  // ---------- horizontal stabilators ----------
  const stabs = {};
  SIDES.forEach(sd => {
    const S = wingSurf([
      {le:V3(-5.60, 2.02, sd*0.95), te:V3(-8.30, 2.02, sd*0.95), tc:0.045},
      {le:V3(-7.70, 1.98, sd*3.45), te:V3(-8.90, 1.98, sd*3.45), tc:0.035},
    ], V3(0,1,0), 12);
    loft(S.rings, skin, {closed:false});
    stabs[sd] = S;
    // pivot fairing
    const pf = add(cyl(0.16, 0.16, 0.25, 14), skinD, -7.15, 2.0, sd*1.05); pf.rotation.x = PI/2;
  });

  // ---------- canted twin vertical tails ----------
  const fins = {};
  SIDES.forEach(sd => {
    const G = group(0, 2.42, sd*0.92);
    G.rotation.x = sd * 20 * PI/180;
    const F = wingSurf([
      {le:V3(-3.30, -0.25, 0), te:V3(-7.50, -0.25, 0), tc:0.05},
      {le:V3(-3.55, 0.05, 0), te:V3(-7.50, 0.05, 0), tc:0.05},
      {le:V3(-5.45, 2.56, 0), te:V3(-7.22, 2.56, 0), tc:0.04},
    ], V3(0,0,1), 12);
    loft(F.rings, skin, {closed:false}, G);
    fins[sd] = {G, F};
  });

  // ---------- engine nozzles ----------
  SIDES.forEach(sd => {
    const z = sd*0.56, y = 2.02;
    const shroud = add(cyl(0.47, 0.50, 0.5, 28), skinD, -8.45, y, z); shroud.rotation.z = PI/2;
    // convergent-divergent petals
    const N = 24;
    for(let i=0;i<N;i++){
      const a = i/N*2*PI;
      const g = group(-8.70, y, z); g.rotation.x = a;
      const p = add(box(0.62, 0.04, 0.13, 0.012), burnt, -0.08, 0.44, 0, g);
      if(i % 2 === 0){ const sf = add(box(0.16, 0.035, 0.09, 0.01), burnt, -0.36, 0.425, 0, g); sf.rotation.z = 0.14; }
      p.rotation.z = 0.10;
    }
    const inner = add(cyl(0.40, 0.40, 0.55, 24), darkM, -8.75, y, z); inner.rotation.z = PI/2;
    const flame = add(cyl(0.30, 0.30, 0.04, 18), metal, -9.00, y, z); flame.rotation.z = PI/2;
    const cone = add(cyl(0.02, 0.16, 0.3, 14), metal, -8.9, y, z); cone.rotation.z = PI/2;
  });

  // =====================================================================
  // LANDING GEAR
  // =====================================================================
  function wheel(x, r, z, wdt, parent){
    const pr = [];
    const N = 10;
    for(let i=0;i<=N;i++){ const a = -PI/2 + PI*i/N; pr.push(new THREE.Vector2(r - wdt*0.22 + Math.cos(a)*wdt*0.22, Math.sin(a)*wdt*0.5)); }
    pr.unshift(new THREE.Vector2(r*0.55, -wdt*0.48)); pr.push(new THREE.Vector2(r*0.55, wdt*0.48));
    const tg = new THREE.LatheGeometry(pr, 30);
    const t = add(tg, tyreM, x, r, z, parent); t.rotation.x = PI/2;
    const hub = add(cyl(r*0.58, r*0.58, wdt*0.92, 18), hubM, x, r, z, parent); hub.rotation.x = PI/2;
    const cap = add(cyl(r*0.2, r*0.24, wdt*1.04, 12), metal, x, r, z, parent); cap.rotation.x = PI/2;
    return t;
  }
  // nose gear (twin wheels, catapult launch bar)
  const NGX = 6.05;
  wheel(NGX, 0.28, 0.19, 0.17);
  wheel(NGX, 0.28, -0.19, 0.17);
  rod(V3(NGX, 0.28, -0.30), V3(NGX, 0.28, 0.30), 0.045, strutM, 10);
  rod(V3(NGX+0.05, 0.35, 0), V3(NGX-0.06, 1.05, 0), 0.085, strutM, 12);       // lower oleo (chrome piston)
  rod(V3(NGX-0.06, 0.95, 0), V3(NGX-0.12, 1.55, 0), 0.11, strutM, 12);      // upper cylinder
  rod(V3(NGX+0.05, 0.42, 0), V3(NGX-0.02, 0.80, 0), 0.06, chrome, 10);
  add(box(0.22, 0.14, 0.2, 0.03), strutM, NGX+0.03, 0.33, 0);                 // axle fork
  // launch bar (raised, towards the catapult shuttle)
  bar(V3(NGX+0.06, 0.42, 0), V3(NGX+0.95, 0.20, 0), 0.07, 0.06, strutM);
  add(box(0.10, 0.06, 0.14, 0.02), strutM, NGX+0.98, 0.19, 0);
  // drag brace to the bay
  rod(V3(NGX-0.05, 0.95, 0), V3(NGX-0.75, 1.47, 0), 0.04, strutM, 8);
  // nose gear doors
  SIDES.forEach(sd => {
    const d = add(box(1.10, 0.42, 0.025, 0.01), skinL, NGX-0.25, 1.27, sd*0.27);
    d.rotation.x = sd*0.08;
  });

  // main gear (trailing-arm, outward splayed)
  SIDES.forEach(sd => {
    const wz = sd*1.56;
    wheel(-1.95, 0.41, wz, 0.30);
    const top = V3(-1.35, 1.32, sd*1.20), knee = V3(-1.55, 0.62, sd*1.30), axle = V3(-1.95, 0.41, sd*1.33);
    rod(top, knee, 0.10, strutM, 12);
    rod(V3().lerpVectors(top, knee, 0.55), knee, 0.075, chrome, 10);
    bar(knee, axle, 0.12, 0.14, strutM);
    rod(V3(-1.95, 0.41, sd*1.30), V3(-1.95, 0.41, sd*1.45), 0.06, strutM, 10);
    // shock absorber from arm to strut
    rod(V3(-1.80, 0.50, sd*1.32), V3(-1.50, 0.95, sd*1.26), 0.045, strutM, 8);
    // drag brace forward to the duct
    rod(V3().lerpVectors(top, knee, 0.4), V3(-0.55, 1.30, sd*1.10), 0.045, strutM, 8);
    // side brace inward
    rod(V3().lerpVectors(top, knee, 0.5), V3(-1.30, 1.31, sd*0.85), 0.04, strutM, 8);
    // main gear door (hangs vertical from the duct)
    const d = add(box(1.30, 0.50, 0.025, 0.01), skinL, -1.05, 1.08, sd*1.02);
    d.rotation.x = -sd*0.05;
  });

  // =====================================================================
  // STAGE 2: canopy frames, cockpit, stores, systems
  // =====================================================================
  const CS = can.S, DS = sd => ducts[sd].S;
  // canopy frames: windscreen arch, aft arch and sill rails
  patch(CS, 4.90, 5.00, 0.10*PI, 0.90*PI, frameM, 0.018, 2, 10);
  patch(CS, 2.52, 2.66, 0.08*PI, 0.92*PI, frameM, 0.02, 2, 10);
  patch(CS, 5.70, 5.78, 0.12*PI, 0.88*PI, frameM, 0.015, 2, 8);
  SIDES.forEach(sd => {
    const t0 = sd > 0 ? 0.06*PI : 0.84*PI, t1 = sd > 0 ? 0.16*PI : 0.94*PI;
    patch(CS, 2.55, 5.72, t0, t1, frameM, 0.02, 10, 2);
  });
  // cockpit interior (seen through the tinted canopy)
  add(box(0.55, 0.12, 0.62, 0.03), darkM, 4.90, 2.66, 0);           // glare shield / coaming
  add(box(0.06, 0.20, 0.30, 0.01), glass, 5.05, 2.80, 0);           // HUD combiner
  add(box(0.30, 0.30, 0.50, 0.04), darkM, 3.50, 2.75, 0);           // ejection seat bucket
  add(box(0.22, 0.50, 0.46, 0.05), darkM, 3.30, 2.82, 0);           // seat back
  add(box(0.18, 0.18, 0.36, 0.04), M(0x3a3c3e, SM), 3.26, 3.05, 0); // headbox
  add(box(0.05, 0.10, 0.14, 0.01), yellow, 3.38, 3.04, 0);          // ejection handle
  add(box(0.30, 0.20, 0.10, 0.02), darkM, 4.25, 2.62, 0.32);        // side consoles
  add(box(0.30, 0.20, 0.10, 0.02), darkM, 4.25, 2.62, -0.32);
  add(box(0.10, 0.28, 0.06, 0.02), darkM, 4.00, 2.70, 0);           // stick

  // ---------- helpers for the wing ----------
  const WZ = [0.80, 2.05, 4.25, 6.50];
  function wingAt(sd, z){
    const az = Math.abs(z); let i = 0; while(i < 2 && az > WZ[i+1]) i++;
    const s = i + (az - WZ[i])/(WZ[i+1]-WZ[i]);
    return {s, P: wings[sd].P};
  }
  function wingLowerY(sd, x, z){
    const {s, P} = wingAt(sd, z);
    const le = P(s, 0, 1).x, te = P(s, 1, 1).x;
    const f = Math.min(1, Math.max(0, (le - x)/(le - te)));
    return P(s, f, -1).y;
  }
  // lathe solid along +X (profile [[r, x]] from nose to tail, x local)
  function latheX(prof, mat, x, y, z, parent, seg=16){
    const pts = prof.map(([r, px]) => new THREE.Vector2(Math.max(r, 0.0005), px)).reverse();
    const g = new THREE.LatheGeometry(pts, seg);
    const m = add(g, mat, x, y, z, parent); m.rotation.z = -PI/2; return m;
  }
  function finsX(parent, x, y, z, r, chord, span, th, mat, rot0=PI/4){
    for(let k=0;k<4;k++){
      const g = group(x, y, z, parent); g.rotation.x = rot0 + k*PI/2;
      add(box(chord, span, th, 0.004), mat, 0, r + span/2 - 0.01, 0, g);
    }
  }
  function ringBand(parent, x, y, z, r, w, mat){ const b = add(cyl(r, r, w, 16), mat, x, y, z, parent); b.rotation.z = PI/2; return b; }

  function aim9x(G, x, y, z){
    const L = 3.02, r = 0.064;
    latheX([[0, 0], [0.03, -0.05], [0.055, -0.13], [r, -0.22], [r, -L+0.02], [0.05, -L]], whiteM, x + L/2, y, z, G);
    add(new THREE.SphereGeometry(0.032, 10, 8), glass, x + L/2 - 0.01, y, z, G);
    ringBand(G, x + L/2 - 0.55, y, z, r*1.04, 0.05, yellow);
    ringBand(G, x - 0.2, y, z, r*1.04, 0.05, M(0x7a5a2e, SM));
    finsX(G, x + L/2 - 0.62, y, z, r, 0.12, 0.05, 0.012, whiteM);
    finsX(G, x - L/2 + 0.14, y, z, r, 0.20, 0.10, 0.014, whiteM);
  }
  function aim120(G, x, y, z){
    const L = 3.66, r = 0.089;
    latheX([[0, 0], [0.035, -0.06], [0.07, -0.18], [r, -0.32], [r, -L+0.02], [0.07, -L]], whiteM, x + L/2, y, z, G);
    ringBand(G, x + L/2 - 0.7, y, z, r*1.04, 0.05, yellow);
    ringBand(G, x - 0.3, y, z, r*1.04, 0.05, M(0x7a5a2e, SM));
    finsX(G, x + 0.15, y, z, r, 0.32, 0.13, 0.014, whiteM);
    finsX(G, x - L/2 + 0.16, y, z, r, 0.24, 0.15, 0.016, whiteM);
  }
  function jdam(G, x, y, z){
    const L = 3.03, r = 0.18;
    latheX([[0,0],[0.06,-0.03],[0.12,-0.14],[0.16,-0.32],[r,-0.55],[r,-1.95],[0.15,-2.35],[0.11,-2.62],[0.11,-L+0.03],[0.08,-L]], bombM, x + L/2, y, z, G);
    latheX([[0,0.02],[0.03,0],[0.03,-0.06]], metal, x + L/2 + 0.02, y, z, G, 8);           // fuze
    ringBand(G, x + L/2 - 0.35, y, z, 0.165, 0.05, yellow);
    ringBand(G, x + L/2 - 0.45, y, z, 0.172, 0.05, yellow);
    ringBand(G, x - L/2 + 0.55, y, z, 0.118, 0.5, storeM);                                // tail kit
    finsX(G, x - L/2 + 0.25, y, z, 0.11, 0.34, 0.24, 0.014, storeM);
    finsX(G, x + 0.35, y, z, r, 0.5, 0.05, 0.012, storeM);                                // strakes
    add(box(0.5, 0.06, 0.1, 0.02), storeM, x - 0.95, y + r*0.4, z, G);                      // strap
  }
  function tank(G, x, y, z){
    const L = 4.55, r = 0.34;
    const prof = []; for(let k=0;k<=8;k++){ const a = k/8; prof.push([r*Math.sqrt(Math.sin(a*PI/2)), -a*1.2]); }
    prof.push([r, -2.6]); for(let k=1;k<=8;k++){ const a = k/8; prof.push([r*(1-0.85*a*a), -2.6 - a*(L-2.6)]); }
    latheX(prof, storeM, x + L/2, y, z, G, 20);
    ringBand(G, x + L/2 - 1.2, y, z, r*1.01, 0.03, lineM);
    ringBand(G, x - L/2 + 1.95, y, z, r*1.01, 0.03, lineM);
    add(box(0.1, 0.06, 0.06, 0.01), metal, x - L/2 + 0.2, y - 0.05, z, G);                // vent
  }
  function atflir(G, x, y, z){
    const L = 1.85, r = 0.165;
    latheX([[0.13,0],[r,-0.1],[r,-L+0.25],[0.1,-L+0.02],[0.04,-L]], storeM, x + L/2 - 0.15, y, z, G);
    add(new THREE.SphereGeometry(0.16, 16, 12), skinD, x + L/2 - 0.12, y, z, G);
    add(box(0.06, 0.13, 0.14, 0.01), glass, x + L/2 + 0.02, y - 0.02, z, G);
    ringBand(G, x + L/2 - 0.3, y, z, r*1.03, 0.04, lineM);
  }
  // pylon: side profile hanging below local y=0 (top embedded in skin)
  function pylon(G, len, h, th, mat=skinL){
    const f = len/2;
    K.extrude([[f, 0.06],[f-0.06, -h*0.25],[f-0.22, -h*0.7],[f-0.5, -h],[-f+0.3, -h],[-f+0.05, -h*0.5],[-f, 0.06]], th, mat, 0, G, 0.03);
    add(box(len*0.42, 0.07, th*0.85, 0.015), darkM, 0, -h - 0.03, 0, G);                   // ejector rack
  }
  function swayBraces(G, x, y, w, rS){
    [x + 0.32, x - 0.32].forEach(px => SIDES.forEach(s => rod(V3(px, y, s*0.04), V3(px, y - 0.09, s*rS*0.55), 0.012, metal, 6, G)));
  }

  // ---------- wing stations ----------
  const st = [
    {z:2.45, f:0.32, len:2.7, kind:'tank'},
    {z:3.70, f:0.33, len:2.35, kind:'jdam'},
    {z:5.10, f:0.35, len:2.0, kind:'aim120'},
  ];
  SIDES.forEach(sd => {
    st.forEach(S => {
      const {s, P} = wingAt(sd, S.z);
      const le = P(s,0,1).x, te = P(s,1,1).x, x = le - S.f*(le-te);
      const y = wingLowerY(sd, x, S.z);
      const G = group(x, y, sd*S.z); G.rotation.y = -sd*0.05;
      if(S.kind === 'tank'){
        pylon(G, S.len, 0.40, 0.13);
        swayBraces(G, 0, -0.43, 0.13, 0.34);
        tank(G, -0.15, -0.43 - 0.36, 0);
      } else if(S.kind === 'jdam'){
        pylon(G, S.len, 0.38, 0.13);
        swayBraces(G, 0.1, -0.41, 0.13, 0.18);
        jdam(G, 0.1, -0.41 - 0.19, 0);
      } else {
        pylon(G, S.len, 0.30, 0.12);
        add(box(2.4, 0.09, 0.1, 0.02), darkM, -0.15, -0.37, 0, G);   // LAU-127 rail
        aim120(G, -0.15, -0.37 - 0.12, 0);
      }
    });
    // wingtip rail and AIM-9X
    const tipLE = -1.38, tipTE = -3.18;
    add(box(1.85, 0.11, 0.11, 0.025), skinD, (tipLE+tipTE)/2 + 0.02, WY - 0.01, sd*6.53);
    add(box(1.6, 0.05, 0.05, 0.01), darkM, (tipLE+tipTE)/2, WY - 0.08, sd*6.55);
    aim9x(R, (tipLE+tipTE)/2 - 0.05, WY - 0.15, sd*6.55);
  });
  // centreline tank
  {
    const G = group(-0.9, BODY[10][3] + 0.02, 0);
    pylon(G, 1.8, 0.16, 0.14);
    swayBraces(G, 0, -0.19, 0.14, 0.34);
    tank(G, -0.25, -0.19 - 0.36, 0);
  }
  // fuselage stations: ATFLIR (left), AIM-120 (right) on the intake shoulders
  {
    const G = group(1.0, 1.30, -1.30);
    add(box(1.1, 0.12, 0.12, 0.02), skinL, 0, -0.04, 0, G);
    add(box(0.9, 0.06, 0.1, 0.02), darkM, 0, -0.12, 0, G);
    atflir(G, 0.1, -0.15 - 0.165, 0);
    const H = group(0.7, 1.30, 1.36);
    add(box(1.4, 0.10, 0.10, 0.02), skinL, 0, -0.03, 0, H);
    add(box(2.0, 0.06, 0.08, 0.02), darkM, -0.1, -0.1, 0, H);
    aim120(H, -0.1, -0.13 - 0.09, 0);
  }

  // =====================================================================
  // STAGE 3: occupancy tests, panels, lines, markings, small systems
  // =====================================================================
  R.updateMatrixWorld(true);
  let seed = 4242; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  function inTube(tab, p, pad=0){
    if(p.x > tab[0][0] || p.x < tab[tab.length-1][0]) return false;
    const q = interp(tab, p.x), w = q[0], yT = q[1], yB = q[2], cy = q[3], n = q[4], zc = q[5]||0;
    const dz = Math.abs(p.z - zc)/w, dy = Math.abs(p.y - cy)/(p.y >= cy ? yT-cy : cy-yB);
    return Math.pow(dz, n) + Math.pow(dy, n) < 1 - pad;
  }
  const DUCTTAB = {};
  SIDES.forEach(sd => { DUCTTAB[sd] = [
      [ 2.95, 0.38, 2.30, 1.27, 1.78, 3.2, sd*1.20],[ 2.20, 0.40, 2.31, 1.27, 1.78, 3.2, sd*1.21],
      [ 0.80, 0.41, 2.31, 1.28, 1.78, 3.0, sd*1.20],[-1.00, 0.40, 2.30, 1.30, 1.79, 3.0, sd*1.16],
      [-3.00, 0.36, 2.26, 1.36, 1.80, 3.0, sd*1.06],[-5.00, 0.28, 2.20, 1.46, 1.82, 3.0, sd*0.92]]; });
  const LEXO = [[6.15,0.25],[5.75,0.58],[5.2,0.80],[4.5,1.0],[3.6,1.27],[2.7,1.52],[1.8,1.75],[1.0,1.95],[0.45,2.07],[-0.2,2.0],[-0.6,1.0],[-0.6,0.0],[6.15,0.0]];
  function inPoly(poly, x, z){ let c = false; for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const [xi,zi]=poly[i],[xj,zj]=poly[j]; if(((zi>z)!==(zj>z)) && (x < (xj-xi)*(z-zi)/(zj-zi)+xi)) c=!c; } return c; }
  function inLift(Wd, zs, p, y0){ // planar surface sections along |z|
    const az = Math.abs(p.z); if(az < zs[0] || az > zs[zs.length-1]) return false;
    let i = 0; while(i < zs.length-2 && az > zs[i+1]) i++;
    const s = i + (az - zs[i])/(zs[i+1]-zs[i]);
    const le = Wd.P(s,0,1).x, te = Wd.P(s,1,1).x, f = (le - p.x)/(le - te);
    if(f < 0 || f > 1) return false;
    return p.y < Wd.P(s,f,1).y && p.y > Wd.P(s,f,-1).y;
  }
  function inFin(sd, p){
    const {G, F} = fins[sd]; const l = G.worldToLocal(p.clone());
    if(l.y < -0.25 || l.y > 2.56) return false;
    const s = l.y < 0.05 ? (l.y+0.25)/0.30 : 1 + (l.y-0.05)/2.51;
    const le = F.P(s,0,1).x, te = F.P(s,1,1).x, f = (le - l.x)/(le - te);
    if(f < 0 || f > 1) return false;
    return Math.abs(l.z) < (F.P(s,f,1).z - F.P(s,f,-1).z)/2;
  }
  const TESTS = {
    body: p => inTube(BODY, p),
    canopy: p => inTube(CAN, p),
    spine: p => inTube(SPINE, p),
    ductR: p => inTube(DUCTTAB[1], p), ductL: p => inTube(DUCTTAB[-1], p),
    lex: p => p.y > 2.25 && p.y < 2.38 && inPoly(LEXO, p.x, Math.abs(p.z)),
    wingR: p => p.z > 0 && inLift(wings[1], WZ, p), wingL: p => p.z < 0 && inLift(wings[-1], WZ, p),
    stabR: p => p.z > 0 && inLift(stabs[1], [0.95, 3.45], p), stabL: p => p.z < 0 && inLift(stabs[-1], [0.95, 3.45], p),
    finR: p => inFin(1, p), finL: p => inFin(-1, p),
  };
  const hidden = (p, skip) => Object.keys(TESTS).some(k => !skip.includes(k) && TESTS[k](p));

  // panel mosaic on a surface fn(u,v); cells are tested so nothing ends up buried
  const TONES = [panelA, panelB, skin];
  function panels(fn, us, vs, skip, opt={}){
    const {fill=0.93, parent=R, tones=TONES, off=0.007, worldFn, merge=0.35} = opt;
    let n = 0;
    for(let i=0;i<us.length-1;i++) for(let j=0;j<vs.length-1;){
      const span = (rnd() < merge && j < vs.length-2) ? 2 : 1;
      const du = us[i+1]-us[i], dv = vs[j+span]-vs[j];
      const fu = fill + (rnd()-0.5)*0.05, fv = 1 - (1-fill)/span + (rnd()-0.5)*0.03;
      const u0 = us[i] + du*(1-fu)/2, u1 = us[i+1] - du*(1-fu)/2, v0 = vs[j] + dv*(1-fv)/2, v1 = vs[j+span] - dv*(1-fv)/2;
      j += span;
      const probe = [[u0,v0],[u1,v0],[u0,v1],[u1,v1],[(u0+u1)/2,(v0+v1)/2]].map(([u,v]) => {
        const q = fn(u,v); const w = q.p.clone().addScaledVector(q.n, 0.02); return worldFn ? worldFn(w) : w; });
      if(probe.some(p => hidden(p, skip))) continue;
      patch(fn, u0, u1, v0, v1, tones[Math.floor(rnd()*tones.length)], off, 3, 2 + span, parent);
      n++;
    }
    return n;
  }
  const range = (a, b, n) => { const r = []; for(let i=0;i<=n;i++) r.push(a + (b-a)*i/n); return r; };

  // fuselage panels (forward body, belly, aft body)
  panels(BS, range(7.25, 3.0, 9), range(0, 2*PI, 26), ["body"]);
  panels(BS, range(3.0, -4.6, 17), range(0, 2*PI, 40), ['body']);
  panels(BS, range(-4.6, -8.3, 9), range(0, 2*PI, 36), ['body']);
  panels(spine.S, range(2.45, -4.4, 16), range(0.12*PI, 0.88*PI, 6), ['spine']);
  SIDES.forEach(sd => panels(DS(sd), range(2.75, -4.6, 18), range(0, 2*PI, 28), [sd>0?'ductR':'ductL']));
  // wing panels laid out around the control surfaces
  SIDES.forEach(sd => {
    const W = wings[sd], wk = sd>0 ? 'wingR' : 'wingL';
    const fu = [0.015, 0.125, 0.14, 0.28, 0.42, 0.56, 0.74, 0.765, 0.88, 0.985];
    const sv = range(0, 2.98, 33);
    [W.top, W.bot].forEach(fn => panels(fn, fu, sv, [wk], {fill:0.95}));
  });
  // stabilators
  SIDES.forEach(sd => {
    const S = stabs[sd], k = sd>0 ? 'stabR' : 'stabL';
    [S.top, S.bot].forEach(fn => panels(fn, range(0.02, 0.98, 6), range(0, 1, 9), [k], {fill:0.9}));
  });
  // fins (in their canted frames)
  SIDES.forEach(sd => {
    const {G, F} = fins[sd], k = sd>0 ? 'finR' : 'finL';
    const wf = p => G.localToWorld(p.clone());
    [F.top, F.bot].forEach(fn => panels(fn, [0.02,0.14,0.28,0.42,0.56,0.69,0.71,0.85,0.98], range(1.02, 1.96, 12), [k], {fill:0.9, parent:G, worldFn:wf}));
  });

  // ---------- control-surface hinge lines and seams ----------
  const strip = (fn, u0,u1,v0,v1, parent, nu=2, nv=8) => patch(fn, u0,u1,v0,v1, lineM, 0.009, nu, nv, parent);
  SIDES.forEach(sd => {
    const W = wings[sd];
    [W.top, W.bot].forEach(fn => {
      strip(fn, 0.128, 0.137, 0.95, 1.985, R, 1, 10);    // inboard LE flap
      strip(fn, 0.128, 0.137, 2.015, 2.98, R, 1, 10);    // outboard LE flap
      strip(fn, 0.748, 0.758, 0.42, 1.985, R, 1, 12);    // TE flap hinge
      strip(fn, 0.748, 0.758, 2.015, 2.86, R, 1, 8);     // aileron hinge
      strip(fn, 0.0, 1.0, 1.993, 2.007, R, 12, 1);       // wing-fold line
      strip(fn, 0.75, 1.0, 2.855, 2.868, R, 4, 1);       // aileron outer edge
      strip(fn, 0.75, 1.0, 0.42, 0.433, R, 4, 1);        // flap inner edge
    });
    // wing-fold hinge fairing and leading-edge snag (dogtooth)
    patch(W.top, 0.2, 0.7, 1.985, 2.015, skinD, 0.03, 6, 1);
    const sn = W.P(2.02, 0, 1); add(box(0.16, 0.06, 0.12, 0.02), skinD, sn.x + 0.03, WY, sd*4.29);
    // flap / aileron actuator fairings under the wing
    [0.75, 1.35, 1.85, 2.3, 2.7].forEach(s => {
      const a = W.P(s, 0.62, -1), b = W.P(s, 0.97, -1);
      const m = rod(a.clone().add(V3(0,0.01,0)), b.clone().add(V3(0,0.03,0)), 0.05, skinL, 10, R, 0.02);
    });
    // static dischargers on the aileron trailing edge
    [2.3, 2.55, 2.8].forEach(s => { const a = W.P(s, 0.98, 1); rod(a, a.clone().add(V3(-0.16, 0, 0)), 0.008, darkM, 5); });
    // wingtip team band and formation light
    patch(W.top, 0.03, 0.97, 2.8, 2.92, team, 0.012, 6, 1);
    // nav light on the tip rail nose
    add(new THREE.SphereGeometry(0.045, 10, 8), sd > 0 ? lampG : lampR, -1.38 + 0.02 - 0.04, WY - 0.01, sd*6.53 + sd*0.02);
  });
  // stabilator dischargers and tip caps
  SIDES.forEach(sd => {
    const S = stabs[sd];
    [0.75, 0.92].forEach(s => { const a = S.P(s, 0.98, 1); rod(a, a.clone().add(V3(-0.14, 0, 0)), 0.008, darkM, 5); });
    patch(S.top, 0.0, 1.0, 0.985, 1.0, skinD, 0.012, 6, 1);
  });
  // fin rudder lines, team bands, lights, tip caps
  SIDES.forEach(sd => {
    const {G, F} = fins[sd];
    [F.top, F.bot].forEach(fn => {
      strip(fn, 0.695, 0.705, 1.08, 1.74, G, 1, 8);
      strip(fn, 0.70, 1.0, 1.735, 1.745, G, 4, 1);
      strip(fn, 0.70, 1.0, 1.075, 1.085, G, 4, 1);
      patch(fn, 0.035, 0.965, 1.50, 1.64, team, 0.014, 8, 2, G);   // team band, both faces of each fin
    });
    // outer-face formation light strip
    patch(sd > 0 ? F.top : F.bot, 0.35, 0.43, 1.70, 1.92, slime, 0.014, 1, 3, G);
    // fin-tip antenna cap and tail light
    const tl = F.P(2, 0, 1), tt = F.P(2, 1, 1);
    add(box(tt.x === tl.x ? 1 : (tl.x - tt.x)*0.9, 0.08, 0.10, 0.03), darkM, (tl.x + tt.x)/2, 2.58, 0, G);
    add(box(0.12, 0.06, 0.06, 0.02), lampW, tt.x + 0.02, 2.54, 0, G);
    [1.55, 1.85].forEach(s => { const a = F.P(s, 0.99, 1); rod(a, a.clone().add(V3(-0.15, 0, 0)), 0.008, darkM, 5, G); });
    // root fillet where the fin meets the fuselage
    add(box(2.8, 0.10, 0.22, 0.04), skin, -5.3, 0.0, 0, G);
  });

  // ---------- fuselage seams: frame rings split into visible segments ----------
  const ringLine = (S, x, tab, skip, segs=28) => {
    for(let k=0;k<segs;k++){
      const t0 = k/segs*2*PI, t1 = (k+0.92)/segs*2*PI;
      const q = S(x, (t0+t1)/2); if(hidden(q.p.clone().addScaledVector(q.n, 0.02), skip)) continue;
      patch(S, x - 0.012, x + 0.012, t0, t1, lineM, 0.01, 1, 2);
    }
  };
  [7.30, 6.70, 5.85, 3.05, 0.6, -2.4, -4.55, -6.25, -7.6].forEach(x => ringLine(BS, x, BODY, ['body']));
  SIDES.forEach(sd => [2.2, 0.6, -1.2, -3.0].forEach(x => ringLine(DS(sd), x, null, [sd>0?'ductR':'ductL'], 20)));
  // keel seam along the belly
  for(let x = 7.2; x > -8.0; x -= 0.6){ const q = BS(x-0.25, 1.5*PI); if(!hidden(q.p.clone().addScaledVector(q.n,0.02), ['body'])) patch(BS, x-0.55, x, 1.497*PI, 1.503*PI, lineM, 0.01, 3, 1); }

  // ---------- team-colour stripes along both fuselage sides ----------
  const segBand = (S, xa, xb, t0, t1, skip, segLen=0.62, gap=0.12) => {
    for(let x = xa; x - segLen > xb - 0.01; x -= segLen + gap){
      const q = S(x - segLen/2, (t0+t1)/2); if(hidden(q.p.clone().addScaledVector(q.n,0.02), skip)) continue;
      patch(S, x - segLen, x, t0, t1, team, 0.016, 4, 2);
    }
  };
  SIDES.forEach(sd => {
    const tb = t => sd > 0 ? t : PI - t;
    segBand(BS, 5.55, 3.05, Math.min(tb(-0.05), tb(0.11)), Math.max(tb(-0.05), tb(0.11)), ['body']);
    segBand(DS(sd), 2.45, -3.4, Math.min(tb(-0.12), tb(0.14)), Math.max(tb(-0.12), tb(0.14)), [sd>0?'ductR':'ductL']);
    segBand(BS, -4.6, -8.1, Math.min(tb(0.22), tb(0.36)), Math.max(tb(0.22), tb(0.36)), ['body']);
  });

  // ---------- nose: gun port, probes, antennas ----------
  patch(BS, 7.05, 7.35, 0.47*PI, 0.53*PI, darkM, 0.014, 2, 2);                  // M61 muzzle port
  for(let k=0;k<4;k++) patch(BS, 6.95 - k*0.1, 6.99 - k*0.1, 0.45*PI, 0.55*PI, darkM, 0.012, 1, 2); // gun gas vents
  SIDES.forEach(sd => {
    const q = BS(7.55, sd > 0 ? 0.08 : PI - 0.08);
    const base = q.p.clone().addScaledVector(q.n, 0.02);
    rod(q.p, base.clone().addScaledVector(q.n, 0.06).add(V3(0.08,0,0)), 0.022, metal, 8);           // pitot boom root
    rod(base.clone().addScaledVector(q.n, 0.06).add(V3(0.08,0,0)), base.clone().addScaledVector(q.n,0.06).add(V3(0.55,0,0)), 0.014, metal, 8);
    const a = BS(6.75, sd > 0 ? -0.35 : PI + 0.35);
    add(box(0.08, 0.03, 0.06, 0.01), darkM, a.p.x, a.p.y, a.p.z);                                  // AoA vane base
    add(box(0.12, 0.012, 0.03, 0.004), darkM, a.p.x + 0.03, a.p.y, a.p.z + sd*0.04);
    // modex plate (team colour) and ejection-seat warning triangle
    patch(BS, 6.35, 6.85, Math.min(sd>0?0.02:PI-0.18, sd>0?0.18:PI-0.02), Math.max(sd>0?0.02:PI-0.18, sd>0?0.18:PI-0.02), team, 0.014, 4, 2);
    patch(BS, 5.05, 5.2, Math.min(sd>0?0.22:PI-0.30, sd>0?0.30:PI-0.22), Math.max(sd>0?0.22:PI-0.30, sd>0?0.30:PI-0.22), M(0xb83a2a, SM), 0.014, 1, 1);
    // intake warning chevron
    const dq = DS(sd)(2.55, sd > 0 ? 0.05 : PI - 0.05);
    patch(DS(sd), 2.42, 2.68, Math.min(sd>0?0.0:PI-0.25, sd>0?0.25:PI), Math.max(sd>0?0.0:PI-0.25, sd>0?0.25:PI), M(0xb83a2a, SM), 0.016, 2, 2);
  });
  // "bird slicer" IFF antennas ahead of the windscreen
  for(let k=0;k<4;k++){ const q = BS(6.55 + k*0.13, 0.5*PI); add(box(0.08, 0.10, 0.012, 0.004), darkM, q.p.x, q.p.y + 0.04, q.p.z); }
  // retracted refuelling probe fairing (right side, ahead of the canopy)
  {
    const q = BS(5.55, 0.40);
    latheX([[0,0],[0.06,-0.08],[0.09,-0.3],[0.09,-1.2],[0.05,-1.45]], skin, q.p.x + 0.55, q.p.y - 0.03, q.p.z - 0.04, R, 14);
    add(new THREE.SphereGeometry(0.05, 10, 8), metal, q.p.x + 0.56, q.p.y - 0.03, q.p.z - 0.04);
  }
  // blade antennas (spine and belly)
  const blade = (x, t, h, S=BS, rake=0.4) => {
    const q = S(x, t); const g = group(q.p.x, q.p.y, q.p.z); g.quaternion.setFromUnitVectors(V3(0,1,0), q.n);
    add(box(0.22, 0.03, 0.07, 0.01), skinD, 0, 0, 0, g);
    const b = add(box(0.16, h, 0.025, 0.006), darkM, -0.04, h/2, 0, g); b.rotation.z = rake;
  };
  blade(1.2, 0.5*PI, 0.22, spine.S); blade(-1.6, 0.5*PI, 0.18, spine.S);
  blade(4.6, 1.5*PI, 0.24); blade(2.2, 1.5*PI, 0.18); blade(-2.4, 1.5*PI, 0.2); blade(-4.2, 1.5*PI, 0.16);
  // anti-collision beacons
  { const q = spine.S(-0.4, 0.5*PI); add(cyl(0.05,0.07,0.04,12), skinD, q.p.x, q.p.y + 0.01, q.p.z); add(new THREE.SphereGeometry(0.05,10,6,0,2*PI,0,PI/2), lampR, q.p.x, q.p.y + 0.03, q.p.z); }
  { const q = BS(-3.4, 1.5*PI); add(cyl(0.07,0.05,0.04,12), skinD, q.p.x, q.p.y - 0.01, q.p.z); const s2 = add(new THREE.SphereGeometry(0.05,10,6,0,2*PI,0,PI/2), lampR, q.p.x, q.p.y - 0.03, q.p.z); s2.rotation.x = PI; }
  // formation strip lights on fuselage sides
  SIDES.forEach(sd => {
    patch(BS, 4.4, 4.75, Math.min(sd>0?0.13:PI-0.17, sd>0?0.17:PI-0.13), Math.max(sd>0?0.13:PI-0.17, sd>0?0.17:PI-0.13), slime, 0.016, 2, 1);
    patch(BS, -6.0, -6.4, Math.min(sd>0?0.42:PI-0.46, sd>0?0.46:PI-0.42), Math.max(sd>0?0.42:PI-0.46, sd>0?0.46:PI-0.42), slime, 0.016, 2, 1);
  });

  // ---------- LEX top: spoilers and walkway outlines ----------
  SIDES.forEach(sd => {
    const flat = (u, v) => ({p: V3(u, 2.37, sd*v), n: V3(0,1,0)});
    patch(flat, 1.2, 2.4, 1.1, 1.45, skinD, 0.008, 2, 2);
    patch(flat, 2.5, 3.3, 0.95, 1.22, skinD, 0.008, 2, 2);
    patch(flat, 3.4, 4.6, 0.85, 0.88, darkM, 0.006, 3, 1);
    patch(flat, 3.4, 4.6, 0.62, 0.65, darkM, 0.006, 3, 1);
    patch(flat, 0.4, 1.0, 1.55, 1.85, panelA, 0.008, 2, 2);
    patch(flat, 3.6, 4.3, 0.98, 1.12, panelB, 0.008, 2, 2);
  });

  // ---------- engine bay vents, arrestor hook, nozzle actuators ----------
  SIDES.forEach(sd => {
    for(let k=0;k<6;k++){
      const x = -5.0 - k*0.13;
      patch(BS, x - 0.05, x, Math.min(sd>0?-0.42:PI+0.30, sd>0?-0.30:PI+0.42), Math.max(sd>0?-0.42:PI+0.30, sd>0?-0.30:PI+0.42), darkM, 0.014, 1, 2);
    }
    for(let k=0;k<5;k++){
      const x = -6.6 - k*0.13;
      patch(BS, x - 0.05, x, Math.min(sd>0?0.62:PI-0.74, sd>0?0.74:PI-0.62), Math.max(sd>0?0.62:PI-0.74, sd>0?0.74:PI-0.62), darkM, 0.014, 1, 2);
    }
    // nozzle actuator fairings
    for(let k=0;k<6;k++){
      const a = k/6*2*PI + PI/6, cz = sd*0.56;
      const p0 = V3(-8.25, 2.02 + Math.sin(a)*0.48, cz + Math.cos(a)*0.48), p1 = V3(-8.62, 2.02 + Math.sin(a)*0.47, cz + Math.cos(a)*0.47);
      if(p0.y < 2.0 && Math.abs(p0.z) < 0.15) continue;
      rod(p0, p1, 0.035, metal, 6);
    }
  });
  // arrestor hook (stowed, between the nozzles)
  rod(V3(-6.6, 1.64, 0), V3(-8.45, 1.68, 0), 0.06, M(0x3b3b3b, SM), 8);
  add(box(0.28, 0.12, 0.12, 0.03), yellow, -8.55, 1.67, 0);
  add(box(0.18, 0.08, 0.16, 0.03), M(0x222222, SM), -8.66, 1.63, 0);
  rod(V3(-6.7, 1.66, 0), V3(-7.4, 1.6, 0), 0.04, metal, 6);

  // ---------- landing-gear details ----------
  // nose gear: torque links, steering collar, lights, holdback
  bar(V3(NGX+0.05, 0.50, 0.1), V3(NGX+0.16, 0.66, 0.1), 0.03, 0.05, strutM);
  bar(V3(NGX+0.16, 0.66, 0.1), V3(NGX+0.02, 0.84, 0.1), 0.03, 0.05, strutM);
  add(cyl(0.13, 0.13, 0.08, 14), strutM, NGX-0.07, 1.10, 0);
  add(box(0.08, 0.08, 0.16, 0.02), strutM, NGX+0.02, 1.02, 0);
  add(cyl(0.05, 0.05, 0.06, 10), lampW, NGX+0.07, 1.02, 0.07).rotation.z = PI/2;
  add(cyl(0.05, 0.05, 0.06, 10), lampW, NGX+0.07, 1.02, -0.07).rotation.z = PI/2;
  bar(V3(NGX-0.08, 0.45, 0), V3(NGX-0.55, 0.30, 0), 0.05, 0.05, strutM);         // holdback fitting
  // wheel wells
  patch(BS, NGX-0.85, NGX+0.4, 1.42*PI, 1.58*PI, darkM, 0.004, 4, 4);
  SIDES.forEach(sd => patch(DS(sd), -0.45, -1.7, 1.38*PI, 1.62*PI, darkM, 0.004, 4, 4));
  // main gear: torque links, brake lines, axle caps, tyre grooves, hub bolts
  SIDES.forEach(sd => {
    bar(V3(-1.55, 0.78, sd*1.36), V3(-1.70, 0.92, sd*1.36), 0.03, 0.05, strutM);
    rod(V3(-1.36, 1.28, sd*1.24), V3(-1.88, 0.48, sd*1.38), 0.012, darkM, 5);
    add(cyl(0.16, 0.16, 0.06, 14), metal, -1.95, 0.41, sd*1.40).rotation.x = PI/2;
    [-0.07, 0.07].forEach(o => { const t = add(new THREE.TorusGeometry(0.405, 0.012, 6, 30), darkM, -1.95, 0.41, sd*1.56 + o); });
    for(let k=0;k<8;k++){ const a = k/8*2*PI; add(cyl(0.018,0.018,0.04,6), metal, -1.95 + Math.cos(a)*0.15, 0.41 + Math.sin(a)*0.15, sd*1.56 + sd*0.145).rotation.x = PI/2; }
  });
  [0.19, -0.19].forEach(z => {
    add(new THREE.TorusGeometry(0.278, 0.009, 6, 24), darkM, NGX, 0.28, z);
    for(let k=0;k<6;k++){ const a = k/6*2*PI; add(cyl(0.012,0.012,0.03,6), metal, NGX + Math.cos(a)*0.09, 0.28 + Math.sin(a)*0.09, z + Math.sign(z)*0.08).rotation.x = PI/2; }
  });

  // ---------- integral boarding ladder (left side, from under the LEX) ----------
  {
    const top = V3(4.05, 2.25, -1.08), bot = V3(4.35, 0.25, -1.25);
    SIDES.forEach(o => rod(top.clone().add(V3(o*0.17,0,0)), bot.clone().add(V3(o*0.17,0,0)), 0.02, darkM, 6));
    for(let k=1;k<=6;k++){ const p = V3().lerpVectors(top, bot, k/7); rod(p.clone().add(V3(-0.17,0,0)), p.clone().add(V3(0.17,0,0)), 0.016, metal, 6); }
    rod(V3().lerpVectors(top, bot, 0.15), V3(3.95, 1.95, -0.85), 0.015, darkM, 6);
  }

  // LEX top / underside panel mosaic (flat planes)
  SIDES.forEach(sd => {
    const topF = (u, v) => ({p: V3(u, 2.37, sd*v), n: V3(0,1,0)});
    const botF = (u, v) => ({p: V3(u, 2.26, sd*v), n: V3(0,-1,0)});
    const lexIn = (x, z) => inPoly(LEXO, x, z) && inPoly(LEXO, x, z);
    [[topF, 2.37], [botF, 2.26]].forEach(([fn, y]) => {
      const xs = range(5.4, 0.2, 9), zs = range(0.6, 2.0, 4);
      for(let i=0;i<xs.length-1;i++) for(let j=0;j<zs.length-1;j++){
        const x0 = xs[i+1] + 0.04, x1 = xs[i] - 0.04, z0 = zs[j] + 0.03, z1 = zs[j+1] - 0.03;
        const ok = [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].every(([x,z]) => inPoly(LEXO, x, z + 0.04) && inPoly(LEXO, x - 0.04, z + 0.06));
        if(!ok) continue;
        const pc = V3((x0+x1)/2, y + (y > 2.3 ? 0.02 : -0.02), sd*(z0+z1)/2);
        if(fn === topF ? (TESTS.canopy(pc) || TESTS.body(pc) || TESTS.spine(pc)) : (TESTS.body(pc) || TESTS.ductR(pc) || TESTS.ductL(pc))) continue;
        patch(fn, x0, x1, z0, z1, TONES[Math.floor(rnd()*3)], 0.006, 2, 2);
      }
    });
    // radar-blocker vanes seen inside the intake
    for(let k=0;k<5;k++){
      const y = 1.42 + k*0.18;
      add(box(0.04, 0.022, 0.5, 0.006), M(0x3a3e41, SM), 2.95 + (y-1.78)*0.452 + 0.035, y, sd*1.2);
    }
  });
}});
