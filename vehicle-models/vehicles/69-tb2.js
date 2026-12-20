// Baykar Bayraktar TB2 — armed tactical drone (Turkey). Parked on fixed tricycle gear.
// Axes: +X nose, +Y up, +Z starboard. Units metres. Length 6.5, span 12.0, height 2.2.
registerVehicle({ id:'tb2', name:'Bayraktar TB2', nation:'Turkey', role:'Armed tactical drone', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const team = mats.team;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const PI = Math.PI;
  const DS = {flatShading:false, side:THREE.DoubleSide};
  // ---------- materials: light grey Turkish UAV scheme ----------
  const grey   = paint(0xb4b9bc, DS);
  const greyP  = paint(0xa6acb0, DS);   // access panels
  const greyL  = paint(0xc3c7c9, DS);   // composite caps / fairings
  const seam   = M(0x7c8286, DS);
  const fast   = M(0x8d9397, {flatShading:false});
  const dark   = M(0x2c2f31, DS);
  const black  = M(0x18191a, DS);
  const steel  = mats.steel;
  const metal  = M(0x8e9295, {roughness:0.45, metalness:0.5, flatShading:false});
  const rubber = M(0x1c1c1c, {flatShading:false, side:THREE.DoubleSide});
  const glass  = M(0x1f4f6a, {roughness:0.25, flatShading:false});
  const lens   = M(0x0d2030, {roughness:0.15, metalness:0.3, flatShading:false});
  const redL   = M(0xd2342b, {roughness:0.4, flatShading:false});
  const grnL   = M(0x2fbf55, {roughness:0.4, flatShading:false});
  const whiteL = M(0xf4f1e8, {roughness:0.4, flatShading:false});
  const olive  = paint(0x6b6f55, DS);   // munition body
  const yel    = M(0xc9a634, {flatShading:false});

  // ---------- generic helpers ----------
  // lathe around the X axis: prof = [[r, x], ...]. phi 0 = +Z side, PI/2 = underside, 3PI/2 = top.
  function lathX(prof, seg=32, ps=0, pl=PI*2){
    const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(p[0], 0.0001), p[1])), seg, ps, pl);
    g.rotateZ(-PI/2);
    return g;
  }
  // orient a mesh so local +Y = n and local +X ~ f
  function orient(m, n, f=V(1,0,0)){
    n = n.clone().normalize();
    let fx = f.clone().addScaledVector(n, -f.dot(n));
    if(fx.lengthSq() < 1e-6) fx = V(0,0,1).addScaledVector(n, -n.z);
    fx.normalize();
    const z = new THREE.Vector3().crossVectors(fx, n);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fx, n, z));
    return m;
  }
  // a part whose local Y axis runs from point a to point b (cylinders, struts, legs)
  function strut(geo, mat, a, b){
    const m = add(geo, mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V(0,1,0), b.clone().sub(a).normalize());
    return m;
  }
  // loft between stations {p, c, cd, n}; loopFn() returns [[u,v],...] (u along chord, v along n, chord units)
  function loft(stations, loop, mat){
    const N = loop.length, S = stations.length;
    const pts = stations.map(s => loop.map(([u,v]) => s.p.clone().addScaledVector(s.cd, u*s.c).addScaledVector(s.n, v*s.c)));
    const cen = pts.map(L => L.reduce((a,b) => a.add(b), V(0,0,0)).multiplyScalar(1/N));
    const pos = [], idx = [];
    pts.forEach(L => L.forEach(p => pos.push(p.x,p.y,p.z)));
    const P = i => V(pos[i*3], pos[i*3+1], pos[i*3+2]);
    const tri = (a,b,c,ref) => {
      const A=P(a), B=P(b), C=P(c);
      const nn = new THREE.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A));
      if(nn.dot(ref) < 0) idx.push(a,c,b); else idx.push(a,b,c);
    };
    for(let s=0;s<S-1;s++) for(let k=0;k<N;k++){
      const k2=(k+1)%N, a=s*N+k, b=s*N+k2, c=(s+1)*N+k2, d=(s+1)*N+k;
      const mid = P(a).add(P(b)).add(P(c)).add(P(d)).multiplyScalar(0.25);
      const ref = mid.sub(cen[s].clone().add(cen[s+1]).multiplyScalar(0.5));
      tri(a,b,c,ref); tri(a,c,d,ref);
    }
    const span = cen[S-1].clone().sub(cen[0]);
    [[0,-1],[S-1,1]].forEach(([s,sg]) => {
      const base = pos.length/3;
      pos.push(cen[s].x, cen[s].y, cen[s].z);
      pts[s].forEach(p => pos.push(p.x,p.y,p.z));
      for(let k=0;k<N;k++) tri(base, base+1+k, base+1+(k+1)%N, span.clone().multiplyScalar(sg));
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const uv = new Float32Array(pos.length/3*2);
    for(let i=0;i<pos.length/3;i++){ uv[i*2] = pos[i*3] + pos[i*3+2]*0.7; uv[i*2+1] = pos[i*3+1] + pos[i*3+2]*0.7; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return add(g, mat);
  }
  // NACA-style section: thickness tk, camber cm; loop of a chord slice u0..u1 (scaled thickness sc)
  const yt = (u,tk) => 5*tk*(0.2969*Math.sqrt(Math.max(u,0)) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
  const yc = (u,cm) => cm*4*u*(1-u);
  function foil(u0=0, u1=1, tk=0.12, cm=0, sc=1, n=12){
    const us = []; for(let i=0;i<=n;i++) us.push(u0 + (u1-u0)*(1-Math.cos(PI*i/n))/2);
    const L = [];
    for(let i=n;i>=0;i--) L.push([us[i], yc(us[i],cm) + yt(us[i],tk)*sc]);
    for(let i=0;i<=n;i++){
      if(i===0 && u0===0) continue;
      if(i===n && u1===1) continue;
      L.push([us[i], yc(us[i],cm) - yt(us[i],tk)*sc]);
    }
    return L;
  }
  // one side only (sg=+1 upper, -1 lower), closed along the camber line: skin bands / markings
  function sideFoil(u0, u1, tk, cm, sc, sg, n=8){
    const L = [];
    for(let i=0;i<=n;i++){ const u = u0 + (u1-u0)*i/n; L.push([u, yc(u,cm) + sg*yt(u,tk)*sc]); }
    for(let i=n;i>=0;i-=n/2){ const u = u0 + (u1-u0)*i/n; L.push([u, yc(u,cm) + sg*yt(u,tk)*0.3]); }
    return L;
  }

  // ======================================================================
  // FUSELAGE
  // ======================================================================
  const YC = 1.06, ZS = 0.9, RM = 0.33, XN = 3.25, XT = -1.25;
  function R(x){
    if(x >= XN) return 0;
    if(x > 2.15){ const t = (x-2.15)/(XN-2.15); return RM*Math.sqrt(Math.max(0, 1-t*t)); }
    if(x >= -0.25) return RM;
    if(x >= XT){ const t = (-0.25-x)/1.0, s = t*t*(3-2*t); return RM - 0.14*s; }
    return 0.19;
  }
  const dR = x => (R(x+0.01) - R(x-0.01))/0.02;
  function fusProf(x0, x1, off=0){
    const a = [];
    const n = 60;
    for(let i=0;i<=n;i++){
      const x = x0 + (x1-x0)*i/n;
      if(x > 2.15) continue;
      a.push([R(x)+off, x]);
    }
    if(x1 > 2.15){
      for(let i=0;i<=20;i++){
        const th = (PI/2)*i/20, x = 2.15 + (XN-2.15)*Math.sin(th);
        if(x < x0 || x > x1) continue;
        a.push([RM*Math.cos(th)+off, x]);
      }
    }
    return a;
  }
  const fusSurf = (x, phi, off=0) => V(x, YC - (R(x)+off)*Math.sin(phi), ZS*(R(x)+off)*Math.cos(phi));
  const fusNorm = (x, phi) => V(-dR(x)*0.8, -Math.sin(phi), Math.cos(phi)/ZS).normalize();
  // put geometry on the fuselage skin: local Y = outward normal, local X along the fuselage
  function onFus(geo, mat, x, phi, h=0){
    const p = fusSurf(x, phi, h);
    const m = add(geo, mat, p.x, p.y, p.z);
    return orient(m, fusNorm(x, phi));
  }
  {
    const prof = [[0.0001, XT], ...fusProf(XT, XN)];
    const g = lathX(prof, 44); g.scale(1,1,ZS);
    add(g, grey, 0, YC, 0).name = 'fuselage';
  }
  // composite nose cap, slightly lighter
  {
    const g = lathX(fusProf(2.92, XN, 0.004), 40); g.scale(1,1,ZS);
    add(g, greyL, 0, YC, 0).name = 'nose cap';
  }
  // dorsal satcom / antenna fairing (the raised spine behind the nose)
  {
    const g = new THREE.SphereGeometry(1, 32, 16); g.scale(0.95, 0.13, 0.24);
    add(g, greyL, 1.62, YC+RM-0.015, 0).name = 'dorsal fairing';
    const g2 = new THREE.SphereGeometry(1, 24, 10); g2.scale(0.30, 0.04, 0.12);
    add(g2, greyP, 1.55, YC+RM+0.095, 0).name = 'satcom radome cap';
  }
  // panel seam rings around the fuselage
  [2.92, 2.45, 1.0, 0.45, -0.35, -0.85].forEach(x => {
    const g = lathX([[R(x-0.012)+0.002, x-0.012],[R(x)+0.006, x],[R(x+0.012)+0.002, x+0.012]], 40); g.scale(1,1,ZS);
    add(g, seam, 0, YC, 0);
  });
  // wing-root fillet fairing on top of the fuselage
  {
    const g = new THREE.SphereGeometry(1, 32, 14); g.scale(0.58, 0.09, 0.24);
    add(g, grey, -0.08, 1.39, 0).name = 'wing root fairing';
  }
  // ======================================================================
  // WING (high, straight, tapered outer panels, slight dihedral)
  // ======================================================================
  const WTK = 0.13, WCM = 0.02;
  function wingAt(z){
    const a = Math.abs(z);
    if(a <= 1.25) return {le:0.30, c:0.82, y:1.47};
    const t = Math.min(1, (a-1.25)/4.75);
    return {le:0.30-0.07*t, c:0.82-0.36*t, y:1.47+0.13*t};
  }
  const wst = (z, du=0, cs=1) => { const w = wingAt(z); return {p:V(w.le - du*w.c, w.y, z), c:w.c*cs, cd:V(-1,0,0), n:V(0,1,0)}; };
  const wingTop = (z,u) => { const w = wingAt(z); return V(w.le - u*w.c, w.y + (yc(u,WCM)+yt(u,WTK))*w.c, z); };
  const wingBot = (z,u) => { const w = wingAt(z); return V(w.le - u*w.c, w.y + (yc(u,WCM)-yt(u,WTK))*w.c, z); };
  const UF = 0.74; // front of control surfaces
  // main wing box (centre + outer panels)
  loft([wst(-1.25), wst(1.25)], foil(0, UF, WTK, WCM), grey).name = 'wing centre';
  [-1, 1].forEach(s => {
    loft([wst(1.25*s), wst(3.3*s), wst(5.94*s)], foil(0, UF, WTK, WCM), grey).name = 'wing outer';
    // rounded wingtip cap
    const tip = wingAt(5.94);
    const caps = [0, 0.03, 0.055].map((d,i) => ({p:V(tip.le - [0,0.02,0.07][i]*tip.c, tip.y + [0,0,0.004][i], (5.94+d)*s), c:tip.c*[1,0.93,0.72][i], cd:V(-1,0,0), n:V(0,1,0)}));
    const capLoop = (sc) => foil(0, 1, WTK*sc, WCM, 1, 12);
    // three-station tip using different thickness: emulate with scaled n
    caps[1].n = V(0,0.8,0); caps[2].n = V(0,0.45,0);
    loft(caps, capLoop(1), greyL).name = 'wingtip';
    // leading-edge erosion strip
    loft([wst(1.27*s), wst(5.92*s)], foil(0, 0.06, WTK, WCM, 1.06, 6), greyL);
    // control surfaces: inboard flap, outboard flap, two aileron sections
    [[0.32,1.08],[1.28,3.28],[3.32,4.6],[4.63,5.9]].forEach(([a,b], i) => {
      const za = a*s, zb = b*s;
      loft([wst(za, 0.012), wst(zb, 0.012)].map((st,j) => { const w = wingAt(j?zb:za); st.p = V(w.le, w.y, j?zb:za); return st; }),
        foil(UF+0.012, 1, WTK, WCM, 1, 6), i<2 ? greyP : greyL).name = i<2 ? 'flap' : 'aileron';
      // hinge fairings under the surface
      const nh = i===0 ? 2 : 3;
      for(let h=0;h<nh;h++){
        const z = (a + (b-a)*(h+0.5)/nh)*s;
        const pb = wingBot(z, 0.78);
        const hf = add(box(0.2, 0.045, 0.035, 0.012), grey, pb.x+0.02, pb.y-0.012, z);
        hf.rotation.z = -0.08;
      }
      // static dischargers on aileron trailing edges
      if(i>=2) [0.25, 0.75].forEach(f => {
        const z = (a + (b-a)*f)*s, pt = wingTop(z, 0.985);
        const d = add(cyl(0.006, 0.006, 0.12, 5), dark, pt.x-0.05, pt.y-0.012, z); d.rotation.z = PI/2;
      });
    });
    // control horn / actuator fairings on the lower surface
    [0.7, 2.3, 4.0, 5.2].forEach(a => {
      const z = a*s, pb = wingBot(z, 0.66);
      add(box(0.16, 0.05, 0.05, 0.015), greyP, pb.x, pb.y-0.015, z);
      const arm = add(box(0.11, 0.012, 0.012, 0.003), metal, pb.x-0.1, pb.y-0.02, z); arm.rotation.z = 0.15;
    });
    // tip static dischargers
    [0.55, 0.75, 0.95].forEach(u => {
      const w = wingAt(5.98), x = w.le - u*w.c;
      const d = add(cyl(0.005, 0.005, 0.13, 5), dark, x, w.y+0.005, (6.0+0.045)*s); d.rotation.x = PI/2;
    });
    // nav light on the tip
    const nl = add(new THREE.SphereGeometry(0.025, 10, 6), s>0 ? grnL : redL, tip.le - 0.06, tip.y+0.004, 6.0*s);
    nl.scale.set(1.6, 1, 1);
    add(box(0.07, 0.025, 0.03, 0.008), dark, tip.le - 0.12, tip.y+0.004, 5.995*s);
  });
  // ======================================================================
  // TAIL BOOMS + INVERTED-V TAIL
  // ======================================================================
  const BZ = 1.15, BY = 1.38, BR = 0.07, BX0 = 0.78, BX1 = -3.16;
  const boomR = x => {
    if(x > 0.45){ const t = (x-0.45)/(BX0-0.45); return 0.092*Math.sqrt(Math.max(0, 1-t*t)); }
    if(x > -0.35) return 0.092;
    if(x > -0.95){ const t = (-0.35-x)/0.6, s = t*t*(3-2*t); return 0.092 - (0.092-BR)*s; }
    if(x > -2.95) return BR;
    const t = (-2.95-x)/(-2.95-BX1); return BR*(1-0.25*t*t);
  };
  const boomProf = (x0, x1, off=0, n=50) => {
    const a = []; for(let i=0;i<=n;i++){ const th = i/n; const x = x0 + (x1-x0)*th; a.push([boomR(x)+off, x]); } return a;
  };
  const boomPt = (s, x, phi, off=0) => V(x, BY - (boomR(x)+off)*Math.sin(phi), s*BZ + (boomR(x)+off)*Math.cos(phi));
  function onBoom(geo, mat, s, x, phi, h=0){
    const p = boomPt(s, x, phi, h); const m = add(geo, mat, p.x, p.y, p.z);
    return orient(m, V(0, -Math.sin(phi), Math.cos(phi)));
  }
  // tail geometry
  const TA = V(0, 2.11, 0);                 // apex (leading-edge height at centre)
  const tailSt = (s, f, du=0, cs=1) => {     // f = 0 at boom, 1 at apex
    const y = BY + 0.03 + (TA.y - BY - 0.03)*f, z = s*BZ*(1-f);
    const le = -2.6 - 0.16*f, c = 0.56 - 0.1*f;
    const d = V(0, TA.y - BY, -s*BZ).normalize();
    const n = V(0, BZ, s*(TA.y - BY)).normalize();   // outward-upper normal
    return {p:V(le - du*c, y, z), c:c*cs, cd:V(-1,0,0), n, d};
  };
  const TTK = 0.11, UT = 0.7;
  [-1, 1].forEach(s => {
    // boom tube with forward nacelle and rounded tail end
    const g = lathX([[0.0001, BX1], ...boomProf(BX1, BX0)], 20);
    add(g, grey, 0, BY, s*BZ).name = 'tail boom';
    // boom-to-wing pylon fairing
    loft([{p:V(0.33, 1.36, s*BZ - 0.045), c:0.92, cd:V(-1,0,0), n:V(0,0,1)}, {p:V(0.33, 1.36, s*BZ + 0.045), c:0.92, cd:V(-1,0,0), n:V(0,0,1)}].map(st => { st.n = V(0,1,0); return st; }),
      foil(0, 1, 0.16, 0, 1, 10), grey).name = 'boom pylon';
    // seam rings on boom
    [0.38, -0.5, -1.0, -1.6, -2.2, -2.75].forEach(x => {
      const r = boomR(x);
      add(lathX([[r+0.001, x-0.01],[r+0.005, x],[r+0.001, x+0.01]], 20), seam, 0, BY, s*BZ);
      // fastener ring
      for(let k=0;k<6;k++){ if(k===4) continue; onBoom(cyl(0.008,0.008,0.012,6), fast, s, x+0.025, k*PI/3 + PI/6, -0.001); }
    });
    // fixed tail surface + ruddervator
    loft([tailSt(s, -0.02), tailSt(s, 0.5), tailSt(s, 1.0)], foil(0, UT, TTK, 0), grey).name = 'tail surface';
    [[0.06, 0.48],[0.52, 0.96]].forEach(([f0, f1], i) => {
      const a = tailSt(s, f0), b = tailSt(s, f1);
      loft([a, b], foil(UT+0.015, 1, TTK, 0, 1, 6), i ? greyL : greyP).name = 'ruddervator';
      // hinge fairings (on the underside face)
      [0.3, 0.75].forEach(q => {
        const st = tailSt(s, f0 + (f1-f0)*q);
        const p = st.p.clone().addScaledVector(st.cd, UT*st.c).addScaledVector(st.n, -yt(UT, TTK)*st.c - 0.01);
        orient(add(box(0.16, 0.03, 0.03, 0.01), grey, p.x, p.y, p.z), st.n.clone().negate());
      });
      // static discharger on trailing edge
      const st = tailSt(s, (f0+f1)/2);
      const p = st.p.clone().addScaledVector(st.cd, st.c*0.99);
      const d = add(cyl(0.005, 0.005, 0.11, 5), dark, p.x - 0.045, p.y, p.z); d.rotation.z = PI/2;
    });
    // leading-edge strip on tail
    loft([tailSt(s, 0.0), tailSt(s, 0.98)], foil(0, 0.06, TTK, 0, 1.08, 6), greyL);
    // actuator fairing on the tail surface (outer face)
    {
      const st = tailSt(s, 0.25);
      const p = st.p.clone().addScaledVector(st.cd, 0.58*st.c).addScaledVector(st.n, yt(0.58, TTK)*st.c);
      orient(add(box(0.18, 0.04, 0.05, 0.015), greyP, p.x, p.y, p.z), st.n, V(1,0,0));
    }
    // boom/tail junction fairing
    {
      const g2 = new THREE.SphereGeometry(1, 16, 10); g2.scale(0.34, 0.085, 0.085);
      add(g2, grey, -2.86, BY+0.02, s*BZ);
    }
  });
  // apex fairing where the two surfaces meet + tail light
  {
    const st = tailSt(1, 1);
    const g = new THREE.SphereGeometry(1, 16, 10); g.scale(st.c*0.55, 0.05, 0.045);
    add(g, greyL, st.p.x - st.c*0.42, TA.y + 0.005, 0).name = 'tail apex fairing';
    add(new THREE.SphereGeometry(0.022, 10, 6), whiteL, st.p.x - st.c*0.95, TA.y + 0.01, 0);
    add(box(0.06, 0.02, 0.03, 0.006), dark, st.p.x - st.c*0.88, TA.y + 0.01, 0);
  }

  // ======================================================================
  // LANDING GEAR (fixed tricycle)
  // ======================================================================
  function wheel(x, y, z, Rw, tube, wid, nTread){
    const g = group(x, y, z);
    const t = new THREE.TorusGeometry(Rw - tube, tube, 10, 28);
    add(t, rubber, 0, 0, 0, g).name = 'tyre';
    const hub = add(cyl(Rw - tube*1.25, Rw - tube*1.25, wid*0.92, 18), metal, 0, 0, 0, g); hub.rotation.x = PI/2;
    [-1, 1].forEach(sd => {
      const cap = add(cyl(Rw*0.32, Rw*0.38, 0.02, 12), greyL, 0, 0, sd*wid*0.47, g); cap.rotation.x = PI/2;
      for(let k=0;k<5;k++){ const a = k*PI*2/5; const b = add(cyl(0.008,0.008,0.016,6), dark, Math.cos(a)*Rw*0.42, Math.sin(a)*Rw*0.42, sd*wid*0.46, g); b.rotation.x = PI/2; }
    });
    for(let k=0;k<nTread;k++){
      const a = k*PI*2/nTread;
      const tb = add(box(0.028, 0.012, tube*1.5, 0.004), rubber, Math.cos(a)*(Rw-0.004), Math.sin(a)*(Rw-0.004), 0, g);
      tb.rotation.z = a + PI/2;
    }
    return g;
  }
  // --- nose gear ---
  {
    const NX = 2.52, NR = 0.15;
    const yb = YC - R(NX)*1.0;
    add(box(0.16, 0.06, 0.16, 0.02), greyP, NX, yb+0.01, 0).name = 'nose gear mount';
    add(cyl(0.04, 0.04, yb - 0.44, 14), metal, NX, (yb + 0.44)/2, 0);
    add(cyl(0.05, 0.05, 0.05, 14), steel, NX, 0.47, 0);                // gland nut
    add(cyl(0.028, 0.028, 0.16, 12), M(0xc9ccce, {roughness:0.2, metalness:0.7, flatShading:false}), NX, 0.39, 0); // chrome slider
    add(box(0.12, 0.045, 0.17, 0.012), steel, NX+0.02, 0.33, 0);        // fork crown
    [-1,1].forEach(sd => add(box(0.05, 0.2, 0.025, 0.008), steel, NX+0.03, 0.235, sd*0.07));
    const ax = add(cyl(0.015, 0.015, 0.17, 8), metal, NX+0.03, NR, 0); ax.rotation.x = PI/2;
    // torque links
    const t1 = add(box(0.07, 0.015, 0.03, 0.004), steel, NX+0.065, 0.49, 0); t1.rotation.z = -0.6;
    const t2 = add(box(0.07, 0.015, 0.03, 0.004), steel, NX+0.065, 0.375, 0); t2.rotation.z = 0.6;
    add(cyl(0.012,0.012,0.04,8), metal, NX+0.09, 0.432, 0).rotation.x = PI/2;
    wheel(NX+0.03, NR, 0, NR, 0.048, 0.1, 28);
    // taxi light on the strut
    add(box(0.05, 0.05, 0.06, 0.01), dark, NX+0.05, 0.6, 0);
    add(cyl(0.02, 0.02, 0.012, 10), whiteL, NX+0.078, 0.6, 0).rotation.z = PI/2;
  }
  // --- main gear: composite bow legs from a belly fitting ---
  {
    const MX = -0.08, MR = 0.17, MZ = 0.96;
    const yb = YC - RM;
    add(box(0.26, 0.07, 0.34, 0.02), greyP, MX, yb + 0.012, 0).name = 'main gear fitting';
    [-1,1].forEach(s => {
      const a = V(MX, yb - 0.005, s*0.13), b = V(MX, MR + 0.06, s*(MZ - 0.1));
      const L = a.distanceTo(b);
      strut(box(0.13, L, 0.04, 0.012), metal, a, b).name = 'main leg';
      // leg fairing strip
      strut(box(0.135, L*0.6, 0.02, 0.006), dark, a.clone().lerp(b, 0.25).add(V(0,0,0)), a.clone().lerp(b, 0.85));
      add(box(0.12, 0.08, 0.06, 0.012), steel, MX, MR + 0.03, s*(MZ - 0.085)); // axle fitting
      const ax = add(cyl(0.02, 0.02, 0.12, 8), metal, MX, MR, s*(MZ - 0.04)); ax.rotation.x = PI/2;
      const disc = add(cyl(0.085, 0.085, 0.012, 16), steel, MX, MR, s*(MZ - 0.058)); disc.rotation.x = PI/2;
      add(box(0.06, 0.05, 0.035, 0.01), redL, MX + 0.065, MR + 0.03, s*(MZ - 0.062)); // brake caliper
      wheel(MX, MR, s*MZ, MR, 0.052, 0.1, 32);
    });
  }

  // ======================================================================
  // REAR ENGINE + PUSHER PROPELLER
  // ======================================================================
  {
    const PX = XT - 0.02;
    add(cyl(0.19, 0.19, 0.03, 24), dark, PX, YC, 0).rotation.z = PI/2;     // prop flange / backplate
    add(lathX([[0.16, PX-0.015],[0.155, PX-0.06],[0.135, PX-0.12],[0.1, PX-0.18],[0.055, PX-0.23],[0.0001, PX-0.27]], 24), greyL, 0, YC, 0).name = 'spinner';
    for(let k=0;k<6;k++){ const a = k*PI/3; const b = add(cyl(0.01,0.01,0.012,6), metal, PX-0.02, YC + Math.cos(a)*0.17, Math.sin(a)*0.17); b.rotation.z = PI/2; }
    const phi0 = 0.35; // parked blade angle from vertical
    [0, PI].forEach(o => {
      const ph = phi0 + o;
      const rd = V(0, Math.cos(ph), Math.sin(ph));
      const tg = V(0, -Math.sin(ph), Math.cos(ph));
      const hub = V(PX - 0.09, YC, 0);
      const sts = [0.11, 0.25, 0.45, 0.65, 0.82].map((r, i) => {
        const beta = [0.95, 0.75, 0.5, 0.35, 0.28][i];
        const c = [0.07, 0.115, 0.11, 0.09, 0.05][i];
        const cd = tg.clone().multiplyScalar(Math.cos(beta)).add(V(Math.sin(beta), 0, 0)).normalize();
        const n = new THREE.Vector3().crossVectors(rd, cd).normalize();
        return {p:hub.clone().addScaledVector(rd, r).addScaledVector(cd, -c*0.4), c, cd, n};
      });
      loft(sts, foil(0, 1, 0.14, 0.03, 1, 8), black).name = 'prop blade';
      // root cuff
      const cuff = strut(cyl(0.032, 0.04, 0.07, 12), dark, hub.clone().addScaledVector(rd, 0.12), hub.clone().addScaledVector(rd, 0.19));
      cuff.name = 'blade cuff';
      // yellow tip warning band
      loft([sts[4], {...sts[4], p:sts[4].p.clone().addScaledVector(rd, -0.04)}], foil(0, 1, 0.14, 0.03, 1.12, 8), yel);
    });
  }

  // ======================================================================
  // FORWARD SENSOR BALL (EO/IR turret under the nose)
  // ======================================================================
  {
    const SX = 1.78, yb = YC - RM;
    add(cyl(0.095, 0.11, 0.07, 18), greyP, SX, yb - 0.02, 0).name = 'turret mount';
    add(cyl(0.13, 0.13, 0.03, 20), dark, SX, yb - 0.065, 0);
    [-1,1].forEach(s => add(box(0.09, 0.19, 0.03, 0.01), dark, SX, yb - 0.165, s*0.165));
    const BCY = yb - 0.25;
    add(new THREE.SphereGeometry(0.155, 24, 16), M(0x9aa0a4, {flatShading:false, roughness:0.6}), SX, BCY, 0).name = 'sensor ball';
    [-1,1].forEach(s => { const p = add(cyl(0.05, 0.05, 0.03, 14), steel, SX, BCY, s*0.152); p.rotation.x = PI/2; });
    const T = group(SX, BCY, 0); T.rotation.z = -0.3;
    const face = add(cyl(0.11, 0.11, 0.04, 20), dark, 0.135, 0, 0, T); face.rotation.z = PI/2;
    [[0.05, 0.03, 0.045],[-0.035, 0.045, 0.032],[-0.035, -0.045, 0.028],[0.0, -0.005, 0.016]].forEach(([yy, zz, r]) => {
      const l = add(cyl(r, r, 0.02, 14), lens, 0.158, yy, zz, T); l.rotation.z = PI/2;
      const rim = add(new THREE.TorusGeometry(r, 0.005, 6, 16), steel, 0.163, yy, zz, T); rim.rotation.y = PI/2;
    });
  }

  // ======================================================================
  // DETAIL PASS (antennas, lights, hatches, intakes, munitions, markings)
  // ======================================================================
  detail();
  function detail(){
    // ---- MAM-L munitions on four underwing hardpoints ----
    [-2.55, -1.85, 1.85, 2.55].forEach(z => {
      const w = wingAt(z);
      const px = w.le - 0.36*w.c;
      const wb = wingBot(z, 0.36).y;
      const pst = [{p:V(px + 0.25, wb + 0.025, z), c:0.5, cd:V(-1,0,0), n:V(0,0,1)}, {p:V(px + 0.22, wb - 0.11, z), c:0.44, cd:V(-1,0,0), n:V(0,0,1)}];
      loft(pst, foil(0, 1, 0.1, 0, 1, 10), grey).name = 'pylon';
      loft(pst.map(q => ({...q, p:q.p.clone().add(V(0.004,0,0))})), foil(0, 0.07, 0.1, 0, 1.1, 5), greyL);   // pylon leading edge
      const yr = wb - 0.11;                       // rack face
      add(box(0.34, 0.03, 0.06, 0.008), steel, px, yr - 0.01, z);                             // ejector rack
      const MY = yr - 0.025 - 0.08;               // missile axis
      [-1,1].forEach(f => {
        add(box(0.025, 0.035, 0.025, 0.004), metal, px + f*0.1, yr - 0.035, z);               // suspension lugs
        [-1,1].forEach(sd => { const sb = add(box(0.02, 0.06, 0.015, 0.004), steel, px + f*0.15, yr - 0.03, z + sd*0.045); sb.rotation.x = sd*0.5; }); // sway braces
      });
      const mx0 = px - 0.5, mx1 = px + 0.5;
      add(lathX([[0.0001, mx0],[0.055, mx0],[0.075, mx0+0.05],[0.08, mx0+0.12],[0.08, mx1-0.22],[0.074, mx1-0.13],[0.058, mx1-0.06],[0.04, mx1-0.02]], 18), olive, 0, MY, z).name = 'MAM-L';
      const dome = add(new THREE.SphereGeometry(0.041, 14, 8, 0, PI*2, 0, PI/2), lens, mx1 - 0.02, MY, z); dome.rotation.z = -PI/2;
      [mx1 - 0.25, mx0 + 0.3].forEach(x => add(lathX([[0.081, x-0.012],[0.083, x],[0.081, x+0.012]], 18), yel, 0, MY, z));
      [mx0 + 0.42].forEach(x => add(lathX([[0.081, x-0.02],[0.084, x],[0.081, x+0.02]], 18), dark, 0, MY, z));
      for(let k=0;k<4;k++){
        const a = PI/4 + k*PI/2, cy = Math.cos(a), cz = Math.sin(a);
        const fin = add(box(0.13, 0.1, 0.008, 0.003), olive, mx0 + 0.09, MY + cy*0.12, z + cz*0.12); fin.rotation.x = -a + PI/2; fin.rotation.order = 'XYZ';
        orient(fin, V(0, cy, cz), V(1,0,0));
        const sk = add(box(0.3, 0.035, 0.006, 0.002), olive, mx0 + 0.45, MY + cy*0.092, z + cz*0.092); orient(sk, V(0, cy, cz), V(1,0,0));
        const cn = add(box(0.05, 0.04, 0.006, 0.002), olive, mx1 - 0.17, MY + cy*0.095, z + cz*0.095); orient(cn, V(0, cy, cz), V(1,0,0));
      }
    });

    // ---- fuselage access panels with fasteners and latches ----
    const fg = cyl(0.009, 0.009, 0.012, 6);
    [1, -1].forEach(sd => {
      // phi on this side: +Z side uses phi, -Z side mirrors to PI - phi
      const ph = a => sd > 0 ? a : PI - a;
      [[2.25, 0.22], [1.55, 0.3], [0.85, 0.3], [-0.55, 0.26]].forEach(([x, L], i) => {
        [-0.78, 0.72].forEach(a => {
          if(i === 3 && a > 0) return;
          const w = 0.15;
          onFus(box(L, 0.014, w, 0.004), greyP, x, ph(a), 0.002).name = 'access panel';
          [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([u,v]) => onFus(fg, fast, x + u*(L/2-0.025), ph(a + v*(w/2-0.02)/R(x)), 0.006));
          onFus(box(0.04, 0.012, 0.022, 0.004), dark, x + L/2 - 0.05, ph(a), 0.009);
        });
      });
      // engine-bay hatch (rear, low) and fuel filler
      onFus(box(0.2, 0.014, 0.12, 0.004), greyP, -0.72, ph(0.85), 0.001);
      onFus(cyl(0.03, 0.03, 0.012, 12), dark, -0.3, ph(-1.05), 0.004);
      // longitudinal fastener rows (upper and lower longerons)
      for(let x = 2.75; x > -0.95; x -= 0.13){
        if(!(x < 2.5 && x > 0.75)) onFus(fg, fast, x, ph(-1.12), 0.004);
        if(!(x < 2.0 && x > 1.55) && !(x < 0.06 && x > -0.22)) onFus(fg, fast, x, ph(1.18), 0.004);
      }
      // static ports
      [2.7, 2.6].forEach(x => onFus(cyl(0.014, 0.014, 0.01, 10), dark, x, ph(0.0), 0.003));
      // NACA cooling intake on the engine bay
      onFus(box(0.18, 0.012, 0.07, 0.003), black, -0.72, ph(-0.72), 0.0);
      onFus(box(0.03, 0.02, 0.09, 0.006), grey, -0.63, ph(-0.72), 0.004);
      // cowl louvres
      for(let k=0;k<7;k++) onFus(box(0.018, 0.016, 0.09, 0.004), dark, -0.92 - k*0.035, ph(-0.35), 0.003);
      // exhaust stack out of the lower cowl
      const ex = fusSurf(-1.0, ph(0.95), -0.01);
      const ep = add(cyl(0.026, 0.026, 0.14, 12), steel, ex.x - 0.04, ex.y - 0.03, ex.z + sd*0.04);
      ep.rotation.x = sd*0.9;
      add(cyl(0.03, 0.03, 0.02, 12), black, ex.x - 0.04, ex.y - 0.075, ex.z + sd*0.093).rotation.x = sd*0.9;
      // nose sideslip / AoA vane
      const vb = onFus(cyl(0.018, 0.022, 0.015, 10), dark, 2.85, ph(0.15), 0.004);
      onFus(box(0.06, 0.006, 0.02, 0.002), black, 2.83, ph(0.15), 0.02);
    });
    // seam-ring fasteners
    [2.45, 1.0, 0.45, -0.35, -0.85].forEach(x => {
      for(let k=0;k<16;k++){
        const a = k*PI/8 + PI/16;
        if(Math.abs(a - 3*PI/2) < 0.5 && x < 0.6 && x > -0.75) continue;   // under the wing root
        onFus(fg, fast, x + 0.025, a, 0.004);
      }
    });
    // pitot probe on the nose
    {
      const p0 = fusSurf(3.12, PI/2, -0.01);
      add(cyl(0.022, 0.03, 0.06, 10), dark, p0.x, p0.y - 0.02, 0);
      const pt = add(cyl(0.008, 0.008, 0.16, 8), metal, p0.x + 0.08, p0.y - 0.045, 0); pt.rotation.z = PI/2;
      add(cyl(0.013, 0.008, 0.04, 8), metal, p0.x + 0.03, p0.y - 0.045, 0).rotation.z = PI/2;
      const tp = add(cyl(0.004, 0.008, 0.02, 8), dark, p0.x + 0.17, p0.y - 0.045, 0); tp.rotation.z = -PI/2;
      // landing light window on the chin
      onFus(cyl(0.035, 0.035, 0.012, 14), whiteL, 2.85, PI/2, 0.002);
      onFus(new THREE.TorusGeometry(0.035, 0.006, 6, 16).rotateX(PI/2), dark, 2.85, PI/2, 0.005);
    }
    // dorsal antennas, GPS pucks, strobe
    const blade = (x, phi, h, ln, mat=greyL) => {
      onFus(box(ln*1.2, 0.02, 0.05, 0.006), dark, x, phi, 0.006);
      const b = onFus(box(ln, h, 0.014, 0.005), mat, x - ln*0.15, phi, 0.012 + h/2);
      b.rotateZ(0.18);
    };
    blade(0.68, 3*PI/2, 0.12, 0.1);
    blade(-0.9, 3*PI/2, 0.16, 0.12);
    blade(1.25, PI/2, 0.11, 0.1);
    blade(0.55, PI/2, 0.13, 0.11);
    blade(-0.95, PI/2, 0.1, 0.09, dark);
    [[1.95, 0.08],[1.95, -0.08]].forEach(([x, z]) => {
      add(cyl(0.045, 0.05, 0.02, 14), dark, x, YC + RM + 0.105, z);
      add(cyl(0.035, 0.045, 0.012, 14), whiteL, x, YC + RM + 0.12, z);
    });
    add(cyl(0.022, 0.03, 0.02, 10), dark, -0.78, YC + R(-0.78) + 0.006, 0);
    add(new THREE.SphereGeometry(0.02, 10, 6), redL, -0.78, YC + R(-0.78) + 0.022, 0);
    // belly strobe + datalink whips
    onFus(cyl(0.03, 0.03, 0.02, 10), dark, 0.95, PI/2, 0.006);
    onFus(new THREE.SphereGeometry(0.022, 10, 6), redL, 0.95, PI/2, 0.02);
    [1.1, PI - 1.1].forEach(a => {
      const x = 0.32;
      onFus(cyl(0.02, 0.026, 0.03, 10), dark, x, a, 0.01);
      onFus(cyl(0.006, 0.006, 0.26, 6), black, x, a, 0.15);
      onFus(new THREE.SphereGeometry(0.011, 8, 6), black, x, a, 0.28);
    });
    // radiator scoop under the engine bay
    {
      const x0 = -0.55, yb = YC - R(x0);
      add(box(0.34, 0.07, 0.2, 0.025), grey, x0, yb - 0.02, 0).name = 'radiator scoop';
      add(box(0.02, 0.05, 0.17, 0.006), black, x0 + 0.17, yb - 0.025, 0);
      for(let k=0;k<6;k++) add(box(0.025, 0.045, 0.006, 0.002), dark, x0 + 0.17, yb - 0.025, -0.07 + k*0.028);
      add(box(0.06, 0.04, 0.16, 0.01), dark, x0 - 0.17, yb - 0.02, 0);
    }
    // lifting / tie-down points
    [[0.9, 1],[0.9, -1]].forEach(([x, sd]) => onFus(new THREE.TorusGeometry(0.02, 0.006, 6, 12), steel, x, sd > 0 ? 0.95 : PI - 0.95, 0.012));

    // ---- wing surface detail ----
    [-1, 1].forEach(s => {
      for(let z = 0.45; z < 5.8; z += 0.28){
        if(Math.abs(z - BZ) < 0.12) continue;
        [0.2, 0.62].forEach(u => { const p = wingTop(z*s, u); add(cyl(0.009,0.009,0.01,6), fast, p.x, p.y - 0.002, z*s); });
      }
      [[1.8, 0.4],[3.0, 0.4],[4.3, 0.38],[0.7, 0.4]].forEach(([z, u]) => {
        const p = wingTop(z*s, u);
        add(box(0.16, 0.012, 0.22, 0.004), greyP, p.x, p.y - 0.002, z*s).name = 'wing panel';
        [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b]) => { const q = wingTop(z*s + b*0.09, u + a*0.07/wingAt(z).c); add(cyl(0.008,0.008,0.01,6), fast, q.x, q.y + 0.003, z*s + b*0.09); });
      });
      for(let z = 0.5; z < 5.7; z += 0.4){
        if(Math.abs(z - BZ) < 0.15 || Math.abs(z-1.85) < 0.1 || Math.abs(z-2.55) < 0.1) continue;
        const q = wingBot(z*s, 0.22); add(cyl(0.009,0.009,0.01,6), fast, q.x, q.y + 0.002, z*s);
      }
      const fc = wingTop(2.4*s, 0.3);
      add(cyl(0.03, 0.03, 0.012, 12), dark, fc.x, fc.y + 0.002, 2.4*s);
      add(cyl(0.022, 0.022, 0.012, 12), steel, fc.x, fc.y + 0.008, 2.4*s);
      // underwing tie-down ring
      const tb = wingBot(3.6*s, 0.3);
      add(cyl(0.018, 0.018, 0.02, 8), steel, tb.x, tb.y - 0.005, 3.6*s);
      add(new THREE.TorusGeometry(0.018, 0.005, 6, 10), steel, tb.x, tb.y - 0.03, 3.6*s);
      // boom attachment bolts on the wing above the nacelle
      [0.15, 0.35, 0.55].forEach(u => { const p = wingTop(BZ*s, u); [-0.05, 0.05].forEach(dz => add(cyl(0.012,0.012,0.012,6), dark, p.x, p.y, BZ*s + dz)); });
      // boom underside blade antenna + tail cap light
      const bp = V(-1.9, BY - BR, s*BZ);
      add(box(0.12, 0.02, 0.04, 0.006), dark, bp.x, bp.y + 0.002, bp.z);
      add(box(0.1, 0.1, 0.012, 0.004), greyL, bp.x - 0.01, bp.y - 0.05, bp.z).rotation.z = -0.2;
      add(new THREE.SphereGeometry(0.02, 10, 6), whiteL, BX1 + 0.005, BY, s*BZ);
      // tail-surface spar fasteners (outer face)
      for(let f = 0.08; f < 0.95; f += 0.09){
        const st = tailSt(s, f);
        [0.25, 0.55].forEach(u => {
          const p = st.p.clone().addScaledVector(st.cd, u*st.c).addScaledVector(st.n, yt(u, TTK)*st.c + 0.001);
          orient(add(cyl(0.008, 0.008, 0.01, 6), fast, p.x, p.y, p.z), st.n);
        });
      }
    });

    // ---- team-colour markings ----
    // fuselage: segmented band along both sides
    [0, PI].forEach(phc => {
      for(let i=0;i<6;i++){
        const x1 = 2.0 - i*0.38, x0 = x1 - 0.3;
        const g = lathX([[RM-0.004, x0],[RM+0.01, x0],[RM+0.01, x1],[RM-0.004, x1],[RM-0.004, x0]], 10, phc - 0.3, 0.6); g.scale(1,1,ZS);
        add(g, team, 0, YC, 0).name = 'team band';
      }
    });
    // booms: segmented band on outer and inner faces
    [-1,1].forEach(s => [0, PI].forEach(phc => {
      for(let i=0;i<4;i++){
        const x1 = -1.05 - i*0.42, x0 = x1 - 0.32;
        add(lathX([[BR-0.003, x0],[BR+0.008, x0],[BR+0.008, x1],[BR-0.003, x1],[BR-0.003, x0]], 8, phc - 0.55, 1.1), team, 0, BY, s*BZ).name = 'team band';
      }
    }));
    // tail: a band on each side of each tail surface
    [-1,1].forEach(s => [1,-1].forEach(sg => {
      loft([tailSt(s, 0.36), tailSt(s, 0.58)], sideFoil(0.03, UT-0.02, TTK, 0, 1.18, sg), team).name = 'team band';
    }));
    // wingtip team bands (upper surface)
    [-1,1].forEach(s => loft([wst(5.35*s), wst(5.75*s)], sideFoil(0.02, UF-0.02, WTK, WCM, 1.12, 1), team).name = 'team band');
  }
}});
