registerVehicle({ id:'h6k', name:'Xian H-6K', nation:'China', role:'Long-range strategic bomber and missile carrier', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const PI = Math.PI, V = (x,y,z) => new THREE.Vector3(x,y,z);
  const SM = {flatShading:false}, DS = {flatShading:false, side:THREE.DoubleSide};

  // ---------------- materials (PLAAF light bomber grey) ----------------
  const skin   = paint(0x878c90, SM);              // base skin, reads as panel-line colour between panels
  const panA   = paint(0xa0a5a9, DS), panB = paint(0x9a9fa3, DS), panC = paint(0xa5a9ac, DS);
  const PANS   = [panA, panB, panC, panB, panA, panC];
  const ctrl   = paint(0x92979b, DS);              // control surfaces
  const pylM   = paint(0x9ca1a5);
  const radomeM= paint(0x8c9295, SM);
  const dielec = paint(0xbdbbb2, SM);
  const lineM  = M(0x51565a, DS);                  // hinge lines, frames, seams
  const frameM = M(0x4d5256, DS);
  const glass  = M(0x1f4f6a, {roughness:0.25, flatShading:false, side:THREE.DoubleSide});
  const steel  = M(0x6d7175, {roughness:0.55, flatShading:false});
  const steelD = M(0x45494c, {roughness:0.6, flatShading:false, side:THREE.DoubleSide});
  const chrome = M(0xc2c6ca, {roughness:0.28, metalness:0.4, flatShading:false});
  const duct   = M(0x2a2c2e, {flatShading:false, side:THREE.DoubleSide});
  const fanM   = M(0x55595d, {roughness:0.5, flatShading:false});
  const rubber = M(0x1c1c1c, {flatShading:false});
  const hubM   = M(0x8e9397, {flatShading:false});
  const walkM  = M(0x63676a, DS);
  const redL   = M(0xc0261a, SM), grnL = M(0x22a640, SM), whtL = M(0xf4f1e8, SM), yel = M(0xd9b12c, SM);
  const misM   = paint(0xb4b7b5, SM), misN = paint(0x8c9294, SM), misD = M(0x3a3d40, SM);
  const chockM = M(0xd4b12a);
  const skinDSF = paint(0x9ca1a5, DS);
  const dotM = M(0x6f7478, SM), dotGeo = new THREE.SphereGeometry(0.03, 6, 4);
  const team   = mats.team;

  // ---------------- math helpers ----------------
  const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
  const smooth = t => { t = clamp(t); return t*t*(3-2*t); };
  const lerp = (a,b,t) => a + (b-a)*t;
  const range = (a,b,n) => Array.from({length:n+1}, (_,i) => a + (b-a)*i/n);
  function interp(keys){
    const n = keys.length, m = keys.map((k,i) => { const a = keys[Math.max(0,i-1)], b = keys[Math.min(n-1,i+1)]; return (b[1]-a[1])/(b[0]-a[0]); });
    return x => {
      if(x <= keys[0][0]) return keys[0][1];
      if(x >= keys[n-1][0]) return keys[n-1][1];
      let i = 0; while(x > keys[i+1][0]) i++;
      const [x0,y0] = keys[i], [x1,y1] = keys[i+1], h = x1-x0, t = (x-x0)/h, t2 = t*t, t3 = t2*t;
      return (2*t3-3*t2+1)*y0 + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*y1 + (t3-t2)*h*m[i+1];
    };
  }
  // grid surface from a parametric function F(p,q) -> Vector3, oriented outward using hint
  function gridGeo(F, P, Q, hint){
    const nq = Q.length, pos = [], uv = [], idx = [], pts = [];
    P.forEach((p,i) => Q.forEach((q,j) => { const v = F(p,q); pts.push(v); pos.push(v.x,v.y,v.z); uv.push(i/(P.length-1)*3, j/(nq-1)*3); }));
    let s = 0; const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for(let i=0;i<P.length-1;i++) for(let j=0;j<nq-1;j++){
      const a = pts[i*nq+j], b = pts[(i+1)*nq+j], c = pts[i*nq+j+1];
      e1.subVectors(b,a); e2.subVectors(c,a); e1.cross(e2);
      if(hint) s += e1.dot(hint(a.clone(), P[i], Q[j]));
    }
    const flip = s < 0;
    for(let i=0;i<P.length-1;i++) for(let j=0;j<nq-1;j++){
      const k00 = i*nq+j, k10 = k00+nq, k01 = k00+1, k11 = k10+1;
      if(!flip) idx.push(k00,k10,k01, k10,k11,k01); else idx.push(k00,k01,k10, k10,k01,k11);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const surf = (F,P,Q,hint,mat,parent) => add(gridGeo(F,P,Q,hint), mat, 0,0,0, parent);
  function nrm(F,p,q,hint){
    const e = 1e-3, du = F(p+e,q).sub(F(p-e,q)), dv = F(p,q+e).sub(F(p,q-e)), n = du.cross(dv);
    const h = hint(F(p,q), p, q);
    if(n.lengthSq() < 1e-14) return h.normalize();
    n.normalize(); if(n.dot(h) < 0) n.negate(); return n;
  }
  // thin skin patch lying on a surface, lifted by `off` along the normal
  function patch(F, p0,p1, q0,q1, np,nq, off, hint, mat, parent){
    const Fo = (p,q) => F(p,q).add(nrm(F,p,q,hint).multiplyScalar(off));
    return surf(Fo, range(p0,p1,np), range(q0,q1,nq), hint, mat, parent);
  }
  // NACA 00xx half thickness (closed trailing edge)
  const yt = (u,t) => 5*t*(0.2969*Math.sqrt(Math.max(0,u)) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
  const af = q => q < 0.5 ? [0.5*(1+Math.cos(PI*q*2)), 1] : [0.5*(1-Math.cos(PI*(q-0.5)*2)), -1];
  function table(rows){ // rows [key, ...vals], linear in key
    return k => {
      if(k <= rows[0][0]) return rows[0].slice(1);
      for(let i=0;i<rows.length-1;i++) if(k <= rows[i+1][0]){ const t = (k-rows[i][0])/(rows[i+1][0]-rows[i][0]); return rows[i].slice(1).map((v,j) => lerp(v, rows[i+1][j+1], t)); }
      return rows[rows.length-1].slice(1);
    };
  }
  // tube along points
  function tube(pts, r, mat, parent, seg=6){
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
    return add(new THREE.TubeGeometry(c, Math.max(2, pts.length*3), r, seg, false), mat, 0,0,0, parent);
  }
  // cylinder between two points
  function rod(a, b, r, mat, parent, seg=10){
    const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
    return m;
  }

  // =====================================================================
  // FUSELAGE  (x: nose +17.4 .. tail -17.4)
  // =====================================================================
  const rF = interp([[-17.4,0.0],[-17.32,0.2],[-17.0,0.32],[-16.2,0.47],[-14.5,0.74],[-12,1.03],[-9,1.27],[-6.5,1.35],[0,1.35],[6,1.35],[12.5,1.35],[13.8,1.3],[14.8,1.18],[15.7,1.0],[16.5,0.72],[17.05,0.42],[17.32,0.17],[17.4,0.0]]);
  const topLine = x => 4.35 - 0.12*smooth((-x-6)/11.4);
  const cF = x => x < -6.5 ? topLine(x) - rF(x) : (x > 12 ? 3.0 - 0.28*smooth((x-12)/5.4) : 3.0);
  const fus = (x,a) => V(x, cF(x) + rF(x)*Math.cos(a), rF(x)*Math.sin(a));
  const fusH = (p,x,a) => V(0, Math.cos(a), Math.sin(a));
  const fusX = [].concat(range(-17.4,-15.4,10), range(-15.2,15.0,151), range(15.2,17.4,11));
  surf(fus, fusX, range(0, 2*PI, 44), fusH, skin);
  const fusTop = x => cF(x) + rF(x), fusBot = x => cF(x) - rF(x);
  // radome (nose cone) skin
  patch(fus, 15.25, 17.39, 0, 2*PI, 14, 40, 0.012, fusH, radomeM);
  patch(fus, 15.18, 15.25, 0, 2*PI, 1, 40, 0.016, fusH, lineM);   // radome joint ring

  // cockpit hump
  const bump = interp([[9.0,0],[10.6,0.17],[12.0,0.4],[13.4,0.47],[14.0,0.43],[14.6,0.27],[15.1,0.08],[15.4,0]]);
  const hump = (x,a) => V(x, cF(x) + (rF(x) + bump(x) - 0.04)*Math.cos(a), rF(x)*0.93*Math.sin(a));
  surf(hump, range(9.0, 15.4, 40), range(-PI/2, PI/2, 30), fusH, skin);
  patch(hump, 9.3, 15.2, -1.25, 1.25, 30, 20, 0.006, fusH, panA);
  // windscreen and cockpit glazing
  patch(hump, 13.78, 14.98, -0.98, 0.98, 10, 16, 0.014, fusH, glass);
  [-1,1].forEach(s => {
    patch(hump, 12.35, 13.7, s>0?0.92:-1.27, s>0?1.27:-0.92, 8, 6, 0.014, fusH, glass);          // side windows
    patch(hump, 12.75, 13.6, s>0?0.12:-0.42, s>0?0.42:-0.12, 4, 4, 0.014, fusH, glass);           // roof eyebrow
  });
  // canopy frames (bars over the glass)
  [-0.98,-0.5,0,0.5,0.98].forEach(a => patch(hump, 13.74, 15.02, a-0.03, a+0.03, 10, 1, 0.024, fusH, frameM));
  patch(hump, 14.94, 15.04, -1.0, 1.0, 1, 16, 0.024, fusH, frameM);
  patch(hump, 13.72, 13.82, -1.3, 1.3, 1, 20, 0.024, fusH, frameM);
  [-1,1].forEach(s => {
    [12.32, 12.98, 13.66].forEach(x => patch(hump, x-0.04, x+0.04, s>0?0.9:-1.29, s>0?1.29:-0.9, 1, 4, 0.024, fusH, frameM));
    [0.92,1.27].forEach(a => patch(hump, 12.3, 13.72, s*a-0.025, s*a+0.025, 6, 1, 0.024, fusH, frameM));
    [0.12,0.42].forEach(a => patch(hump, 12.72, 13.63, s*a-0.025, s*a+0.025, 4, 1, 0.024, fusH, frameM));
    [12.75, 13.6].forEach(x => patch(hump, x-0.03, x+0.03, s>0?0.1:-0.44, s>0?0.44:-0.1, 1, 3, 0.024, fusH, frameM));
    // wipers
    const wx = 15.0, wa = s*0.25, wp = hump(wx, wa); const w = add(box(0.5,0.025,0.03,0.005), frameM, wp.x-0.18, wp.y+0.02, wp.z); w.rotation.z = 0.55;
  });

  // fuselage skin panels (lighter panels; darker base shows as panel lines)
  const nacZ = 2.12, nacY = 2.92;
  const rN = interp([[-5.0,0.58],[-4.0,0.7],[-2.5,0.84],[0,0.9],[4.5,0.9],[6.2,0.86],[7.0,0.8]]);
  const inNac = p => p.x > -5.3 && p.x < 7.2 && Math.hypot(p.y-nacY, Math.abs(p.z)-nacZ) < rN(p.x) + 0.12;
  const fxs = range(-16.3, 9.1, 24);
  const na = 16; let pc = 0;
  for(let i=0;i<fxs.length-1;i++) for(let k=0;k<na;k++){
    const x0 = fxs[i]+0.035, x1 = fxs[i+1]-0.035, a0 = (k+0.5)/na*2*PI + 0.02, a1 = (k+1.5)/na*2*PI - 0.02;
    const mid = fus((x0+x1)/2, (a0+a1)/2), c0 = fus(x0,a0), c1 = fus(x1,a1), c2 = fus(x0,a1), c3 = fus(x1,a0);
    if([mid,c0,c1,c2,c3].some(inNac)) continue;
    if(bump((x0+x1)/2) > 0.01 || bump(x1) > 0.01) { if(Math.cos((a0+a1)/2) > 0.2) continue; }
    patch(fus, x0, x1, a0, a1, 3, 3, 0.008, fusH, PANS[(i*5+k*3+pc++)%PANS.length]);
  }
  // forward fuselage panels (between hump and radome) on the lower half
  for(let k=0;k<6;k++){ const a0 = PI*0.5 + k*PI/6 + 0.02, a1 = PI*0.5 + (k+1)*PI/6 - 0.02; patch(fus, 9.14, 12.4, a0, a1, 4, 3, 0.008, fusH, PANS[k%3]); patch(fus, 12.46, 15.1, a0, a1, 4, 3, 0.008, fusH, PANS[(k+1)%3]); }
  // frame/rivet lines (fine raised bands) along the fuselage
  [-15.35,-12.6,-9.8,-7.0,-4.2,-1.4,1.4,4.2,8.4].forEach(x => {
    patch(fus, x-0.02, x+0.02, -0.75, 0.75, 1, 10, 0.012, fusH, lineM);
    patch(fus, x-0.02, x+0.02, PI-0.8, PI+0.8, 1, 10, 0.012, fusH, lineM);
  });
  // former bomb-bay doors on the belly (now sealed), with hinge lines
  patch(fus, -4.6, 3.6, PI-0.34, PI-0.01, 12, 4, 0.014, fusH, panB);
  patch(fus, -4.6, 3.6, PI+0.01, PI+0.34, 12, 4, 0.014, fusH, panB);
  [PI-0.36, PI, PI+0.36].forEach(a => patch(fus, -4.65, 3.65, a-0.012, a+0.012, 12, 1, 0.02, fusH, lineM));
  [-4.62, 3.62].forEach(x => patch(fus, x-0.02, x+0.02, PI-0.36, PI+0.36, 1, 6, 0.02, fusH, lineM));

  // TEAM: segmented band along both fuselage sides (upper flank), following the taper
  const stripeX = [[9.9,8.5],[8.2,6.8],[6.5,5.1],[4.8,3.4],[3.1,1.7],[1.4,0.0],[-0.3,-1.7],[-2.0,-3.4],[-3.7,-5.1],[-5.4,-6.8],[-7.1,-8.5],[-8.8,-10.2],[-10.5,-11.9]];
  [-1,1].forEach(s => stripeX.forEach(([xa,xb]) => patch(fus, xb, xa, s>0?0.68:-0.96, s>0?0.96:-0.68, 6, 4, 0.02, fusH, team)));

  // crew side windows / portholes
  [-1,1].forEach(s => {
    [11.4, 10.6, 9.8].forEach((x,i) => { const a = s*(1.3+0.0*i), p = fus(x,a), n = V(0,Math.cos(a),Math.sin(a));
      const w = add(cyl(0.13,0.13,0.05,16), glass, p.x, p.y + n.y*0.02, p.z + n.z*0.02); w.quaternion.setFromUnitVectors(V(0,1,0), n);
      const f = add(new THREE.TorusGeometry(0.14,0.025,6,16), frameM, p.x, p.y + n.y*0.035, p.z + n.z*0.035); f.quaternion.setFromUnitVectors(V(0,0,1), n); });
    // rear crew (former gunner) blister windows on the tail sides, faired over
    const p = fus(-12.6, s*1.45), n = V(0, Math.cos(s*1.45), Math.sin(s*1.45));
    const bl = add(new THREE.SphereGeometry(0.32,16,10,0,2*PI,0,PI/2), dielec, p.x, p.y, p.z); bl.quaternion.setFromUnitVectors(V(0,1,0), n); bl.scale.set(1.5,0.55,1);
    // emergency hatch outlines on the upper fuselage
    patch(fus, 7.2, 7.9, s*0.25, s*0.55, 2, 2, 0.016, fusH, lineM);
    patch(fus, 7.24, 7.86, s*0.27, s*0.53, 2, 2, 0.02, fusH, panC);
  });

  // =====================================================================
  // ENGINE NACELLES (D-30KP-2 turbofans in the wing roots)
  // =====================================================================
  [-1,1].forEach(s => {
    const zc = s*nacZ;
    const nac = (x,a) => V(x, nacY + rN(x)*Math.cos(a), zc + rN(x)*Math.sin(a));
    surf(nac, range(-5.0, 7.0, 48), range(0, 2*PI, 36), fusH, skin);
    // nacelle panels
    const nx = range(-4.6, 6.4, 11);
    for(let i=0;i<nx.length-1;i++) for(let k=0;k<12;k++){
      const a0 = k/12*2*PI + 0.03, a1 = (k+1)/12*2*PI - 0.03, x0 = nx[i]+0.035, x1 = nx[i+1]-0.035;
      const mz = zc + rN(x0)*Math.sin((a0+a1)/2);
      if(Math.abs(mz) < 1.3) continue; // inboard side buried in the fuselage
      patch(nac, x0, x1, a0, a1, 3, 3, 0.008, fusH, PANS[(i+k)%PANS.length]);
    }
    // intake lip, duct, fan
    const lip = add(new THREE.TorusGeometry(0.76, 0.075, 10, 36), steel, 7.0, nacY, zc); lip.rotation.y = PI/2;
    const d = add(new THREE.CylinderGeometry(0.75, 0.72, 1.5, 32, 1, true), duct, 6.3, nacY, zc); d.rotation.z = PI/2;
    add(cyl(0.72,0.72,0.05,32), duct, 5.58, nacY, zc).rotation.z = PI/2;
    const sp = add(new THREE.ConeGeometry(0.22, 0.42, 16), chrome, 5.82, nacY, zc); sp.rotation.z = -PI/2;
    for(let k=0;k<22;k++){ const g = group(5.7, nacY, zc); g.rotation.x = k/22*2*PI; const b = add(box(0.03,0.48,0.15,0.005), fanM, 0, 0.47, 0, g); b.rotation.y = 0.55; }
    // intake anti-ice band and auxiliary blow-in doors
    patch(nac, 6.45, 6.75, 0, 2*PI, 2, 36, 0.012, fusH, steel);
    [-0.35, 0.35].forEach(dx => [s*1.2, s*1.9, PI].forEach(a => patch(nac, 4.6+dx-0.18, 4.6+dx+0.18, a-0.12, a+0.12, 1, 2, 0.015, fusH, lineM)));
    // exhaust: nozzle, petals, cone
    const nz = add(new THREE.CylinderGeometry(0.55, 0.6, 0.8, 32, 1, true), steelD, -5.35, nacY, zc); nz.rotation.z = PI/2;
    const rim = add(new THREE.TorusGeometry(0.555, 0.03, 6, 32), steel, -5.75, nacY, zc); rim.rotation.y = PI/2;
    add(cyl(0.58,0.58,0.05,32), duct, -5.05, nacY, zc).rotation.z = PI/2;
    const cone = add(new THREE.ConeGeometry(0.3, 0.9, 16), steel, -5.45, nacY, zc); cone.rotation.z = PI/2;
    for(let k=0;k<16;k++){ const g = group(-5.35, nacY, zc); g.rotation.x = k/16*2*PI; const pt = add(box(0.72,0.02,0.16,0.005), steel, 0, 0.585, 0, g); pt.rotation.z = -0.06; }
    // nacelle-to-fuselage fillet (upper) and lower strake
    surf((x,t) => V(x, nacY + 0.55 + 0.25*Math.sin(t*PI)*smooth((6.8-x)/2)*smooth((x+4.5)/1.5), s*lerp(1.0, 1.55, t)), range(-4.5, 6.8, 20), range(0,1,6), (p) => V(0,1,0), skin);
  });

  // =====================================================================
  // WINGS (35° swept, anhedral, mid set)
  // =====================================================================
  const wingSec = table([[1.0, 4.4,8.6,0.15,2.86],[3.0, 3.0,7.0,0.145,2.80],[5.0, 1.5,5.95,0.135,2.70],[16.34,-6.96,2.36,0.10,2.12],[16.44,-7.11,2.06,0.05,2.11],[16.5,-7.26,1.66,0.012,2.11]]);
  const ztip = 16.34;
  function wingF(sg){ return (z,q) => { const [xle,c,t,y] = wingSec(z), [u,up] = af(q); return V(xle - u*c, y + up*yt(u,t)*c, sg*z); }; }
  function wingS(sg, up){ return (z,u) => { const [xle,c,t,y] = wingSec(z); return V(xle - u*c, y + up*yt(u,t)*c, sg*z); }; }
  const wingHint = sg => (p,z) => { const [xle,c,t,y] = wingSec(z); return p.sub(V(xle-0.5*c, y, sg*z)); };
  const upH = () => V(0,1,0), loH = () => V(0,-1,0);
  const podZ = 4.9;
  [-1,1].forEach(sg => {
    surf(wingF(sg), [].concat(range(1.0, ztip, 44), [16.4, 16.44, 16.5]), range(0,1,50), wingHint(sg), skin);
    const U = wingS(sg, 1), L = wingS(sg, -1);
    // skin panels (upper and lower), leaving the pod and nacelle areas
    const zs = range(3.1, 16.2, 19);
    const us = [0.025, 0.16, 0.42, 0.66, 0.735];
    for(let i=0;i<zs.length-1;i++) for(let j=0;j<us.length-1;j++){
      const z0 = zs[i]+0.035, z1 = zs[i+1]-0.035;
      if(z1 > podZ-0.7 && z0 < podZ+0.7) continue;
      const u0 = us[j]+0.006, u1 = us[j+1]-0.006;
      patch(U, z0, z1, u0, u1, 3, 3, 0.008, upH, PANS[(i+j)%PANS.length]);
      patch(L, z0, z1, u0, u1, 3, 3, 0.008, loH, PANS[(i+j+1)%PANS.length]);
    }
    // leading-edge strip (de-icing) along the span
    patch(wingF(sg), 3.0, 16.3, 0.47, 0.53, 30, 3, 0.008, wingHint(sg), steel);
    // flaps (inner, outer) and aileron with trim tab
    const surfs = [[3.05, 4.2],[5.6, 10.0],[10.08, 16.1]];
    surfs.forEach(([z0,z1], k) => {
      patch(U, z0, z1, 0.745, 0.985, 6, 3, 0.012, upH, ctrl);
      patch(L, z0, z1, 0.745, 0.985, 6, 3, 0.012, loH, ctrl);
      patch(U, z0, z1, 0.738, 0.746, 6, 1, 0.016, upH, lineM);
      [z0, z1].forEach(z => patch(U, z-0.02, z+0.02, 0.74, 0.99, 1, 2, 0.016, upH, lineM));
    });
    patch(U, 12.0, 13.4, 0.9, 0.985, 3, 1, 0.018, upH, lineM);  // aileron trim tab
    // pod fairing blend over the flap gap
    patch(U, podZ-0.7, podZ+0.7, 0.025, 0.735, 3, 6, 0.008, upH, panB);
    patch(L, podZ-0.7, podZ+0.7, 0.025, 0.4, 3, 4, 0.008, loH, panB);
    // walkway strip near the root
    patch(U, 3.2, 4.15, 0.2, 0.23, 2, 1, 0.016, upH, walkM);
    patch(U, 3.2, 4.15, 0.6, 0.63, 2, 1, 0.016, upH, walkM);
    // wing fences (upper surface)
    [6.1, 11.0].forEach(zf => {
      surf((u,h) => U(zf, u).add(V(0, h, 0)), range(0.0, 0.92, 14), [0, 0.2*(1)], null, skinDSF);
    });
    // flap track / hinge fairings under the wing
    [3.65, 6.4, 8.2, 10.6, 12.6, 14.6].forEach(zh => {
      const [xle,c,t,y] = wingSec(zh), u = 0.72, p = L(zh, u);
      const f = add(new THREE.LatheGeometry([[0.0,-0.9],[0.07,-0.75],[0.11,-0.3],[0.11,0.3],[0.07,0.7],[0.0,0.9]].map(a => new THREE.Vector2(a[0],a[1])), 10), skin, p.x - 0.05, p.y - 0.04, sg*zh);
      f.rotation.z = PI/2; f.scale.set(1, 1, 0.8);
    });
    // static dischargers on aileron trailing edge and tip
    [13.4, 14.4, 15.4, 16.1].forEach(zd => { const p = U(zd, 1.0); rod([p.x+0.06, p.y, p.z], [p.x-0.28, p.y, p.z], 0.012, lineM); });
    { const p = U(16.47, 0.75); rod([p.x, p.y, p.z], [p.x-0.4, p.y, p.z], 0.014, lineM); }
    // navigation light on the wing tip (red port, green starboard)
    { const p = U(16.44, 0.05); const lt = add(new THREE.SphereGeometry(0.09, 10, 8), sg>0 ? grnL : redL, p.x - 0.03, p.y - 0.02, sg*16.41); lt.scale.set(1.6,0.8,0.8); }
    // TEAM: wing tip band
    patch(U, 14.6, 15.3, 0.02, 0.73, 3, 6, 0.014, upH, team);
    patch(L, 14.6, 15.3, 0.02, 0.73, 3, 6, 0.014, loH, team);
  });

  // =====================================================================
  // MAIN GEAR PODS + FOUR-WHEEL BOGIES
  // =====================================================================
  const kP = interp([[-8.3,0.0],[-7.6,0.3],[-6,0.64],[-4,0.9],[-2,1.0],[0,0.96],[1.2,0.74],[1.9,0.32],[2.05,0.0]]);
  const podCy = x => 2.5 + 0.12*smooth((-x-3)/5);
  [-1,1].forEach(s => {
    const zc = s*podZ;
    const pod = (x,a) => V(x, podCy(x) + 0.8*kP(x)*Math.cos(a), zc + 0.6*kP(x)*Math.sin(a));
    surf(pod, range(-8.3, 2.05, 50), range(0, 2*PI, 28), (p,x,a) => V(0, Math.cos(a), Math.sin(a)), skin);
    [[-7.9,-6.6],[-6.55,-5.3],[-5.25,-4.0],[-3.95,-2.7],[-2.65,-1.4],[-1.35,-0.1],[-0.05,1.1],[1.15,1.95]].forEach(([x0,x1],i) => [[0.15,0.85],[0.9,1.6],[1.65,2.35],[3.93,4.63],[4.68,5.38],[5.43,6.13]].forEach(([a0,a1],k) =>
      patch(pod, x0, x1, a0, a1, 4, 3, 0.008, (p,x,a) => V(0, Math.cos(a), Math.sin(a)), PANS[(i+k)%PANS.length])));
    patch(pod, -8.28, -7.9, 0, 2*PI, 2, 20, 0.01, (p,x,a) => V(0, Math.cos(a), Math.sin(a)), dielec); // tail cap
    // bay doors (open, hanging along the pod belly)
    [-1,1].forEach(side => {
      const dz = zc + side*0.5;
      const dr = add(box(3.6, 0.95, 0.035, 0.01), skin, -2.4, 1.62, dz);
      dr.rotation.x = side*0.08;
      add(box(3.5, 0.06, 0.05, 0.01), lineM, -2.4, 1.18, dz + side*0.035);
      [-3.6, -1.2].forEach(hx => add(box(0.12, 0.25, 0.08, 0.01), steel, hx, 2.0, dz));
    });
    // gear leg
    const lx = -2.3;
    add(cyl(0.16,0.16,0.75,14), skin, lx, 1.62, zc);           // upper strut casing (into the pod)
    add(cyl(0.12,0.12,0.7,14), chrome, lx, 1.0, zc);            // oleo piston
    add(cyl(0.18,0.18,0.08,14), steel, lx, 1.3, zc);            // gland nut
    add(box(0.34,0.22,0.3,0.03), steel, lx, 0.72, zc);          // bogie pivot block
    // torque links
    const t1 = add(box(0.06,0.34,0.08,0.01), steel, lx+0.2, 1.14, zc); t1.rotation.z = 0.35;
    const t2 = add(box(0.06,0.34,0.08,0.01), steel, lx+0.2, 0.86, zc); t2.rotation.z = -0.35;
    // drag strut and retraction jack up into the pod
    rod([lx, 1.35, zc], [lx+1.3, 1.95, zc], 0.06, steel);
    rod([lx-0.05, 1.5, zc], [lx-1.4, 2.0, zc], 0.05, chrome);
    rod([lx-1.4, 2.0, zc], [lx-1.8, 2.12, zc], 0.07, steel);
    // bogie beam and axles
    add(box(1.75, 0.2, 0.22, 0.03), steel, lx, 0.56, zc);
    [-0.72, 0.72].forEach(dx => {
      add(cyl(0.07,0.07,1.12,12), steel, lx+dx, 0.555, zc).rotation.x = PI/2;
      // brake lines
      rod([lx, 0.66, zc + 0.1], [lx+dx*0.8, 0.6, zc+0.1], 0.015, lineM);
      [-0.42, 0.42].forEach(dz => wheel(lx+dx, zc+dz, 0.555, 0.32, dz > 0 ? 1 : -1));
      // chocks fore and aft of the bogie
    });
    [-1, 1].forEach(dr => [-0.42, 0.42].forEach(dz => chock(lx + dr*0.72, zc + dz, dr, 0.555)));
    // landing light under the pod nose
    { const p = pod(1.2, PI); add(cyl(0.12,0.12,0.06,14), whtL, p.x, p.y + 0.02, p.z).rotation.z = 0.3; }
  });

  // wheel builder: tyre (lathe), tread grooves, hub, cap, bolts
  function wheel(x, z, R, W, side){
    const g = group(x, R, z);
    const prof = [[0.6,-0.47],[0.82,-0.5],[0.93,-0.45],[0.99,-0.3],[1.0,0],[0.99,0.3],[0.93,0.45],[0.82,0.5],[0.6,0.47]].map(([r,y]) => new THREE.Vector2(r*R, y*W));
    const ty = add(new THREE.LatheGeometry(prof, 28), rubber, 0,0,0, g); ty.rotation.x = PI/2;
    [-0.22, 0, 0.22].forEach(o => { const gr = add(new THREE.TorusGeometry(R*0.998, 0.012, 4, 32), M(0x0e0e0e, SM), 0,0, o*W, g); });
    const hb = add(cyl(R*0.62, R*0.62, W*0.92, 20), hubM, 0,0,0, g); hb.rotation.x = PI/2;
    const cp = add(cyl(R*0.3, R*0.34, W*0.96 + 0.04, 16), steel, 0,0,0, g); cp.rotation.x = PI/2;
    for(let k=0;k<8;k++){ const a = k/8*2*PI; const b = add(cyl(0.025,0.025,W*0.96+0.06,6), steel, Math.cos(a)*R*0.45, Math.sin(a)*R*0.45, 0, g); b.rotation.x = PI/2; }
    return g;
  }
  function chock(xw, z, dir, R){
    const h = 0.24, dxh = Math.sqrt(R*R - (R-h)*(R-h)), a = dxh - 0.12 - 0.008;
    const pts = [[a,0],[a+0.34,0],[a+0.34,h],[a+0.12,h]].map(([u,y]) => new THREE.Vector2(dir*u, y));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {depth:0.28, bevelEnabled:false}); g.translate(0,0,-0.14);
    return add(g, chockM, xw, 0, z);
  }

  // =====================================================================
  // NOSE GEAR (twin wheels)
  // =====================================================================
  {
    const nx = 8.7, Rn = 0.45;
    add(cyl(0.14,0.14,0.8,14), skin, nx, 1.45, 0);
    add(cyl(0.1,0.1,0.75,14), chrome, nx, 0.85, 0);
    add(cyl(0.15,0.15,0.07,14), steel, nx, 1.08, 0);
    add(box(0.26,0.2,0.32,0.03), steel, nx, Rn+0.05, 0);
    add(cyl(0.06,0.06,0.86,12), steel, nx, Rn, 0).rotation.x = PI/2;
    const ta = add(box(0.05,0.3,0.07,0.01), steel, nx-0.17, 0.95, 0); ta.rotation.z = -0.35;
    const tb = add(box(0.05,0.3,0.07,0.01), steel, nx-0.17, 0.7, 0); tb.rotation.z = 0.35;
    rod([nx, 1.2, 0], [nx+1.2, 1.78, 0], 0.055, steel);
    rod([nx, 1.4, 0.08], [nx-0.9, 1.75, 0.08], 0.04, chrome);
    [-0.28, 0.28].forEach(z => wheel(nx, z, Rn, 0.25, Math.sign(z)));
    // taxi lights on the leg
    add(box(0.12,0.1,0.34,0.02), steel, nx+0.14, 1.3, 0);
    [-0.1, 0.1].forEach(z => add(cyl(0.05,0.05,0.04,12), whtL, nx+0.21, 1.3, z).rotation.z = PI/2);
    // bay doors
    [-1,1].forEach(s => { add(box(2.4, 0.8, 0.035, 0.01), skin, nx+0.2, 1.38, s*0.46); add(box(2.3,0.05,0.05,0.01), lineM, nx+0.2, 1.0, s*0.49); });
    [-1,1].forEach(dr => [-0.28,0.28].forEach(z => chock(nx, z, dr, Rn)));
  }

  // crew entry hatch with ladder (behind the nose gear)
  {
    const hx = 6.9, hy = fusBot(hx);
    patch(fus, hx-0.45, hx+0.45, PI-0.32, PI+0.32, 3, 4, 0.016, fusH, duct);
    const door = add(box(0.9, 0.04, 0.6, 0.01), skin, hx-0.45, hy-0.42, 0); door.rotation.z = PI/2 - 0.2; door.position.x = hx - 0.5; door.position.y = hy - 0.42;
    rod([hx-0.48, hy-0.02, 0], [hx-0.48, hy-0.05, 0.3], 0.03, steel);
    const lad = group(0,0,0);
    [-0.22, 0.22].forEach(z => rod([hx+0.05, hy+0.05, z], [hx+0.75, 0.02, z], 0.03, steel, lad));
    for(let k=1;k<=6;k++){ const t = k/7; rod([lerp(hx+0.05, hx+0.75, t), lerp(hy+0.05, 0.02, t), -0.22], [lerp(hx+0.05, hx+0.75, t), lerp(hy+0.05, 0.02, t), 0.22], 0.022, steel, lad); }
    [-0.22,0.22].forEach(z => add(box(0.16,0.04,0.12,0.01), rubber, hx+0.76, 0.02, z));
  }

  // =====================================================================
  // TAIL: fin, rudder, tailplanes, faired tail cone
  // =====================================================================
  const finSec = table([[3.9,-8.9,6.7,0.12],[4.35,-9.4,6.2,0.115],[10.22,-14.82,2.38,0.09],[10.3,-14.95,2.1,0.05],[10.36,-15.1,1.75,0.012]]);
  const finF = (y,q) => { const [xle,c,t] = finSec(y), [u,sd] = af(q); return V(xle - u*c, y, sd*yt(u,t)*c); };
  const finS = sd => (y,u) => { const [xle,c,t] = finSec(y); return V(xle - u*c, y, sd*yt(u,t)*c); };
  const finH = (p,y) => { const [xle,c] = finSec(y); return p.sub(V(xle-0.5*c, y, 0)); };
  surf(finF, [].concat(range(3.9, 10.22, 30), [10.3, 10.36]), range(0,1,44), finH, skin);
  [-1,1].forEach(sd => {
    const Fs = finS(sd), h = () => V(0,0,sd);
    const ys = range(4.5, 10.0, 8);
    for(let i=0;i<ys.length-1;i++) [[0.03,0.24],[0.25,0.46],[0.47,0.68]].forEach(([u0,u1],j) => patch(Fs, ys[i]+0.03, ys[i+1]-0.03, u0+0.005, u1-0.005, 3, 3, 0.008, h, PANS[(i+j)%PANS.length]));
    patch(Fs, 4.75, 10.0, 0.7, 0.985, 8, 3, 0.012, h, ctrl);                      // rudder
    patch(Fs, 4.75, 10.0, 0.69, 0.705, 8, 1, 0.016, h, lineM);                   // rudder hinge line
    patch(Fs, 5.2, 6.4, 0.9, 0.985, 2, 1, 0.018, h, lineM);                      // rudder trim tab
    [4.75, 7.4, 10.0].forEach(y => patch(Fs, y-0.02, y+0.02, 0.69, 0.99, 1, 2, 0.016, h, lineM));
  });
  patch(finF, 4.5, 10.1, 0.47, 0.53, 20, 3, 0.008, finH, steel);              // fin leading-edge strip
  // TEAM: band on each side of the fin
  patch(finF, 7.95, 8.75, 0, 1, 3, 44, 0.022, finH, team);
  // fin cap (dielectric antenna fairing) and rudder dischargers
  { const [xle,c] = finSec(10.3); const cap = add(new THREE.SphereGeometry(0.18, 12, 8), dielec, xle - c*0.45, 10.3, 0); cap.scale.set(5.6, 0.35, 0.55); }
  [6.0, 7.6, 9.2].forEach(y => { const p = finS(1)(y, 1.0); rod([p.x+0.06, y, 0], [p.x-0.3, y, 0], 0.012, lineM); });
  // dorsal fillet
  {
    const fil = (x,q) => { const t = clamp((-5.0 - x)/(-10.28 + 5.0)); const top = lerp(fusTop(-5.0)-0.02, 5.3, Math.pow(t,1.6)); const w = 0.32*(0.3+0.7*t);
      const y = lerp(fusTop(x)-0.25, top, Math.abs(Math.cos(q*PI))); return V(x, (q===0||q===1)? fusTop(x)-0.25 : lerp(fusTop(x)-0.25, top, Math.sin(q*PI)), w*Math.cos(q*PI)); };
    surf(fil, range(-10.3, -5.0, 16), range(0,1,12), (p,x,q) => V(0, Math.sin(q*PI)+0.1, Math.cos(q*PI)), skin);
  }
  // horizontal tailplanes
  const stY = cF(-13.4) + 0.05;
  const stabSec = table([[0.2,-11.8,3.5,0.1,stY],[5.85,-15.7,1.5,0.085,stY+0.3],[5.92,-15.82,1.25,0.04,stY+0.3],[5.97,-15.95,0.95,0.01,stY+0.3]]);
  [-1,1].forEach(sg => {
    const F = (z,q) => { const [xle,c,t,y] = stabSec(z), [u,up] = af(q); return V(xle - u*c, y + up*yt(u,t)*c, sg*z); };
    const H = (p,z) => { const [xle,c,t,y] = stabSec(z); return p.sub(V(xle-0.5*c, y, sg*z)); };
    surf(F, [].concat(range(0.2, 5.85, 22), [5.92, 5.97]), range(0,1,40), H, skin);
    [1,-1].forEach(up => {
      const S = (z,u) => { const [xle,c,t,y] = stabSec(z); return V(xle - u*c, y + up*yt(u,t)*c, sg*z); }, h = () => V(0,up,0);
      [[0.75,1.6],[1.65,2.5],[2.55,3.4],[3.45,4.3],[4.35,5.1],[5.15,5.75]].forEach(([z0,z1],i) => [[0.03,0.24],[0.25,0.45],[0.46,0.66]].forEach(([u0,u1],j) => patch(S, z0, z1, u0, u1, 3, 3, 0.008, h, PANS[(i+j)%PANS.length])));
      patch(S, 0.75, 5.7, 0.69, 0.985, 8, 3, 0.012, h, ctrl);   // elevator
      patch(S, 0.75, 5.7, 0.68, 0.695, 8, 1, 0.016, h, lineM);
      patch(S, 1.2, 2.4, 0.9, 0.985, 2, 1, 0.018, h, lineM);    // trim tab
    });
    [4.4, 5.2, 5.8].forEach(z => { const [xle,c,t,y] = stabSec(z); rod([xle-c+0.06, y, sg*z], [xle-c-0.28, y, sg*z], 0.011, lineM); });
    patch(F, 0.8, 5.8, 0.47, 0.53, 12, 3, 0.008, H, steel);
  });
  // faired tail cone (replaces the old tail turret) with ECM / warning antennas
  { const tc = add(new THREE.ConeGeometry(0.2, 0.42, 16), dielec, -17.18, cF(-17.2), 0); tc.rotation.z = PI/2; }
  [-1,1].forEach(s => { const p = fus(-16.3, s*PI/2); const f = add(new THREE.SphereGeometry(0.2, 12, 8), dielec, p.x, p.y, p.z); f.scale.set(2.4, 0.9, 0.55); });
  { const p = fus(-15.6, PI); const f = add(new THREE.SphereGeometry(0.22, 12, 8), dielec, p.x, p.y, p.z); f.scale.set(2.6, 0.6, 0.9); }
  // tail bumper skid
  { const x = -11.2, y = fusBot(x); add(box(0.5,0.18,0.3,0.03), steel, x, y - 0.06, 0); }

  // =====================================================================
  // NOSE SENSORS, ANTENNAS, PROBES
  // =====================================================================
  // chin electro-optical turret
  { const x = 14.2, y = fusBot(x); add(cyl(0.3,0.34,0.22,16), skin, x, y - 0.06, 0); const ball = add(new THREE.SphereGeometry(0.27, 16, 12), steelD, x, y - 0.27, 0);
    const win = add(cyl(0.12,0.12,0.06,14), glass, x + 0.25, y - 0.3, 0); win.rotation.z = PI/2; }
  // pitot tubes
  [-1,1].forEach(s => { const p = fus(15.9, s*1.25); add(box(0.18,0.08,0.06,0.01), steel, p.x, p.y, p.z); rod([p.x, p.y, p.z + s*0.02], [p.x + 0.65, p.y, p.z + s*0.07], 0.018, chrome); });
  // AoA vanes and static ports
  [-1,1].forEach(s => { const p = fus(14.6, s*1.6); const v = add(box(0.16,0.03,0.08,0.005), steel, p.x, p.y, p.z + s*0.03); v.rotation.x = s*0.2; add(cyl(0.06,0.06,0.02,10), lineM, p.x - 1.2, p.y + 0.05, p.z - s*0.005).rotation.x = PI/2; });
  // dorsal SATCOM dome behind the cockpit
  { const x = 7.6, y = fusTop(x); add(cyl(0.55,0.62,0.08,24), skin, x, y + 0.0, 0); const d = add(new THREE.SphereGeometry(0.55, 20, 10, 0, 2*PI, 0, PI/2), dielec, x, y + 0.03, 0); d.scale.set(1.3,0.6,1); }
  // blade antennas (top and belly) on bases
  function blade(x, a, h, sweep){
    const p = fus(x, a), n = V(0, Math.cos(a), Math.sin(a));
    const g = group(p.x, p.y, p.z); g.quaternion.setFromUnitVectors(V(0,1,0), n);
    add(box(0.34, 0.05, 0.14, 0.015), skin, 0, 0.0, 0, g);
    const s = new THREE.Shape([[0.14,0],[-0.14,0],[-0.14-sweep, h],[-0.02-sweep, h]].map(v => new THREE.Vector2(v[0], v[1])));
    const e = new THREE.ExtrudeGeometry(s, {depth:0.03, bevelEnabled:false}); e.translate(0, 0, -0.015);
    add(e, lineM, 0, 0.0, 0, g);
  }
  [[5.6,0,0.45,0.2],[3.9,0.3,0.32,0.12],[1.2,-0.3,0.32,0.12],[-1.8,0,0.55,0.25],[-4.6,0.2,0.3,0.12],[-7.6,0,0.42,0.2]].forEach(b => blade(...b));
  [[11.6,PI,0.38,0.15],[9.9,PI+0.4,0.28,0.1],[5.5,PI,0.42,0.2],[-5.6,PI-0.3,0.3,0.12],[-7.2,PI,0.5,0.22],[-9.4,PI+0.3,0.3,0.1],[-13.6,PI,0.3,0.12]].forEach(b => blade(...b));
  // anti-collision beacons
  [[3.0,0],[ -0.2, PI]].forEach(([x,a]) => { const p = fus(x,a); add(cyl(0.1,0.12,0.06,12), skin, p.x, p.y + Math.cos(a)*0.02, 0); add(new THREE.SphereGeometry(0.09, 10, 8, 0, 2*PI, 0, PI/2), redL, p.x, p.y + Math.cos(a)*0.04, 0).rotation.x = a > 1 ? PI : 0; });
  // fuel / ground-service access panels on the lower fuselage
  [[-6.8,PI*0.72],[-6.8,-PI*0.72],[8.2,PI*0.75],[8.2,-PI*0.75],[-10.2,PI*0.7],[-10.2,-PI*0.7]].forEach(([x,a]) => { patch(fus, x-0.3, x+0.3, a-0.15, a+0.15, 2, 2, 0.016, fusH, lineM); patch(fus, x-0.27, x+0.27, a-0.13, a+0.13, 2, 2, 0.02, fusH, panC); });

  // =====================================================================
  // UNDERWING PYLONS + CJ-10 / CJ-20 CRUISE MISSILES (six)
  // =====================================================================
  const misProf = [[0.0,-3.1],[0.15,-3.08],[0.2,-3.0],[0.26,-2.75],[0.27,-2.4],[0.27,2.0],[0.255,2.35],[0.215,2.65],[0.15,2.9],[0.07,3.05],[0.0,3.1]].map(a => new THREE.Vector2(a[0],a[1]));
  const misGeo = new THREE.LatheGeometry(misProf, 24); misGeo.rotateZ(-PI/2);
  function missile(x, y, z, sg){
    add(misGeo, misM, x, y, z);
    // nose cap and seeker band
    const nc = add(new THREE.ConeGeometry(0.155, 0.36, 16), misN, x + 2.93, y, z); nc.rotation.z = -PI/2;
    const band = add(new THREE.CylinderGeometry(0.273, 0.273, 0.08, 24, 1, true), misD, x + 1.6, y, z); band.rotation.z = PI/2;
    const band2 = add(new THREE.CylinderGeometry(0.273, 0.273, 0.06, 24, 1, true), misD, x - 1.2, y, z); band2.rotation.z = PI/2;
    // exhaust
    add(cyl(0.12,0.12,0.06,14), misD, x - 3.1, y, z).rotation.z = PI/2;
    // X tail fins
    for(let k=0;k<4;k++){
      const g = group(x - 2.65, y, z); g.rotation.x = PI/4 + k*PI/2;
      const s = new THREE.Shape([[0.3,0],[-0.4,0],[-0.45,0.36],[-0.12,0.36]].map(v => new THREE.Vector2(v[0], v[1])));
      const e = new THREE.ExtrudeGeometry(s, {depth:0.025, bevelEnabled:false}); e.translate(0, 0.2, -0.0125);
      add(e, misM, 0,0,0, g);
    }
    // stowed main wing (folded flat under the body) and its slot cover
    add(box(1.5, 0.03, 0.12, 0.008), misD, x + 0.2, y - 0.27, z);
    add(box(1.4, 0.04, 0.5, 0.01), misM, x + 0.2, y - 0.295, z);
    // ventral air intake fairing (stowed)
    const it = add(box(0.75, 0.1, 0.22, 0.03), misM, x - 1.9, y - 0.27, z);
    add(box(0.04, 0.07, 0.18, 0.01), misD, x - 1.53, y - 0.27, z);
    // umbilical connector fairing, seeker window, seam lines, data antenna
    add(box(0.5, 0.08, 0.14, 0.03), misM, x + 1.1, y + 0.27, z);
    const sw = add(cyl(0.07,0.07,0.04,12), M(0x2b4f63, SM), x + 2.62, y - 0.17, z); sw.rotation.x = 0.0;
    [-2.2, 0.4].forEach(dx => { const sm = add(new THREE.CylinderGeometry(0.274, 0.274, 0.02, 24, 1, true), misD, x + dx, y, z); sm.rotation.z = PI/2; });
    add(box(0.12, 0.1, 0.03, 0.01), misD, x + 2.1, y - 0.3, z);
    // lugs
    [-0.6, 0.9].forEach(dx => add(box(0.12, 0.06, 0.08, 0.01), steel, x + dx, y + 0.28, z));
  }
  [6.9, 9.6, 12.3].forEach((zp, i) => [-1,1].forEach(sg => {
    const [xle,c,t,y] = wingSec(zp);
    const xm = xle - 0.42*c, ybot = y - yt(0.42,t)*c - 0.46;
    const pc = 2.6;
    const pts = [[xm + pc*0.55, y], [xm + pc*0.48, ybot + 0.12], [xm + pc*0.3, ybot], [xm - pc*0.45, ybot], [xm - pc*0.5, ybot + 0.1], [xm - pc*0.45, y]];
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, {depth:0.16, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.02, bevelSegments:1}); g.translate(0,0,-0.08);
    add(g, pylM, 0, 0, sg*zp);
    // pylon panel line and sway-brace beam
    add(box(pc*0.8, 0.02, 0.2, 0.005), lineM, xm, ybot + 0.18, sg*zp);
    add(box(2.0, 0.1, 0.26, 0.02), steel, xm + 0.1, ybot - 0.03, sg*zp);
    const my = ybot - 0.08 - 0.27 + 0.01;
    // sway braces down to the missile shoulders
    [-0.8, 0.95].forEach(dx => [-1,1].forEach(side => rod([xm + dx, ybot - 0.05, sg*zp + side*0.1], [xm + dx, my + 0.2, sg*zp + side*0.2], 0.022, steel)));
    missile(xm + 0.55, my, sg*zp, sg);
  }));

  // =====================================================================
  // FASTENER ROWS along the main spar lines and panel seams
  // =====================================================================
  function dots(F, p0,p1, q0,q1, n, hint, skip){
    for(let i=0;i<=n;i++){
      const t = i/n, p = lerp(p0,p1,t), q = lerp(q0,q1,t), pt = F(p,q);
      if(skip && skip(pt)) continue;
      const nn = nrm(F,p,q,hint);
      add(dotGeo, dotM, pt.x + nn.x*0.006, pt.y + nn.y*0.006, pt.z + nn.z*0.006);
    }
  }
  [-1,1].forEach(sg => [1,-1].forEach(up => {
    const S = wingS(sg, up), h = () => V(0,up,0);
    [0.16, 0.42, 0.66].forEach(u => dots(S, 3.2, 16.1, u, u, 40, h, p => Math.abs(Math.abs(p.z) - podZ) < 0.75));
  }));
  const hump2 = x => bump(x) > 0.005;
  [0.45, -0.45, 2.35, -2.35].forEach(a => dots(fus, -14.0, 9.0, a, a, 46, fusH, p => inNac(p) || hump2(p.x)));
  [-12.6,-9.8,-7.0,-4.2,-1.4,1.4,4.2,8.4].forEach(x => dots(fus, x, x, -0.7, 0.7, 11, fusH, p => hump2(p.x)));
  [-1,1].forEach(sd => [0.245, 0.465].forEach(u => dots(finS(sd), 4.5, 10.0, u, u, 18, () => V(0,0,sd))));
  [-1,1].forEach(sg => [1,-1].forEach(up => {
    const S = (z,u) => { const [xle,c,t,y] = stabSec(z); return V(xle - u*c, y + up*yt(u,t)*c, sg*z); };
    [0.245, 0.455].forEach(u => dots(S, 0.8, 5.7, u, u, 14, () => V(0,up,0)));
  }));
  [-1,1].forEach(s => {
    const zc = s*nacZ, nac = (x,a) => V(x, nacY + rN(x)*Math.cos(a), zc + rN(x)*Math.sin(a));
    [s*0.55, s*1.6].forEach(a => dots(nac, -4.3, 6.2, a, a, 22, fusH));
    const zp = s*podZ, pod = (x,a) => V(x, podCy(x) + 0.8*kP(x)*Math.cos(a), zp + 0.6*kP(x)*Math.sin(a));
    [0.87, -0.87].forEach(a => dots(pod, -6.5, 1.0, a, a, 18, (p,x,a2) => V(0, Math.cos(a2), Math.sin(a2))));
  });

  // aileron and elevator hinge brackets (under surface)
  [-1,1].forEach(sg => {
    const L = wingS(sg, -1);
    [11.0, 13.0, 15.0].forEach(z => { const p = L(z, 0.75); add(box(0.4, 0.12, 0.06, 0.015), skin, p.x - 0.05, p.y - 0.04, p.z); });
    [1.6, 3.2, 4.8].forEach(z => { const [xle,c,t,y] = stabSec(z), u = 0.7, p = V(xle - u*c, y - yt(u,t)*c, sg*z); add(box(0.3, 0.09, 0.05, 0.012), skin, p.x - 0.03, p.y - 0.03, p.z); });
    // fuel vent pipe under the wing tip
    const v = L(15.9, 0.6); rod([v.x, v.y + 0.02, v.z], [v.x - 0.35, v.y - 0.1, v.z], 0.03, steel);
  });
  // formation light strips (fuselage flanks and fin)
  [-1,1].forEach(s => {
    patch(fus, 10.6, 11.2, s*1.08, s*1.13, 2, 1, 0.022, fusH, M(0xc9e6b0, DS));
    patch(fus, -6.2, -5.6, s*1.12, s*1.17, 2, 1, 0.022, fusH, M(0xc9e6b0, DS));
    patch(finS(s), 6.6, 7.2, 0.35, 0.38, 2, 1, 0.014, () => V(0,0,s), M(0xc9e6b0, DS));
  });

  // =====================================================================
  // FINAL DETAIL PASS
  // =====================================================================
  [-1,1].forEach(s => {
    const zc = s*nacZ;
    // turbine exit stator vanes inside the nozzle
    for(let k=0;k<12;k++){ const g = group(-5.15, nacY, zc); g.rotation.x = k/12*2*PI + 0.13; add(box(0.3, 0.3, 0.025, 0.005), steel, 0, 0.43, 0, g); }
    // intake struts in front of the fan
    for(let k=0;k<8;k++){ const g = group(6.05, nacY, zc); g.rotation.x = k/8*2*PI; add(box(0.12, 0.5, 0.035, 0.008), fanM, 0, 0.47, 0, g); }
    // cowling latches along the lower nacelle
    const nac = (x,a) => V(x, nacY + rN(x)*Math.cos(a), zc + rN(x)*Math.sin(a));
    [-3.2,-1.2,0.8,2.8,4.4].forEach(x => [s*2.4, s*3.4].forEach(a => patch(nac, x-0.12, x+0.12, a-0.05, a+0.05, 1, 1, 0.016, fusH, lineM)));
    // main gear hydraulic / brake lines down the leg
    tube([[-2.15, 1.95, s*podZ + s*0.14], [-2.17, 1.3, s*podZ + s*0.14], [-2.2, 0.85, s*podZ + s*0.15], [-2.3, 0.7, s*podZ + s*0.16]], 0.018, lineM);
    // brake housings on the inner face of each main wheel
    [-0.72, 0.72].forEach(dx => [-0.42, 0.42].forEach(dz => {
      const b = add(cyl(0.2, 0.2, 0.1, 14), steelD, -2.3 + dx, 0.555, s*podZ + dz - Math.sign(dz)*0.17); b.rotation.x = PI/2;
    }));
    // radar warning receiver blisters on the nose and tail
    [[14.4, s*1.35],[-16.8, s*1.1]].forEach(([x,a]) => { const p = fus(x,a); const b = add(new THREE.SphereGeometry(0.1, 10, 8), dielec, p.x, p.y, p.z); b.scale.set(1.8, 0.8, 0.8); });
    // static ports and ice detector
    { const p = fus(13.1, s*1.75); add(cyl(0.05,0.05,0.03,10), lineM, p.x, p.y, p.z).rotation.x = PI/2; }
    { const p = fus(12.2, s*1.05); rod([p.x, p.y, p.z], [p.x + 0.12, p.y + 0.05, p.z + s*0.12], 0.02, steel); }
  });
  // pylon front fairings and aft vents
  [6.9, 9.6, 12.3].forEach(zp => [-1,1].forEach(sg => {
    const [xle,c,t,y] = wingSec(zp), xm = xle - 0.42*c, ybot = y - yt(0.42,t)*c - 0.46;
    add(box(0.18, 0.08, 0.2, 0.02), lineM, xm + 1.25, ybot + 0.14, sg*zp);
    add(box(0.2, 0.06, 0.12, 0.015), duct, xm - 1.12, ybot + 0.1, sg*zp);
  }));
  // lightning diverter strips on the radome
  for(let k=0;k<6;k++){ const a = k/6*2*PI + PI/6; patch(fus, 15.3, 17.1, a-0.02, a+0.02, 8, 1, 0.02, fusH, M(0x6a6f72, DS)); }
  // crew door handle and fuselage steps
  { const p = fus(6.2, PI*0.85); add(box(0.2, 0.04, 0.05, 0.01), steel, p.x, p.y - 0.02, p.z + 0.02); }
  [5.8, 5.5].forEach(x => { const p = fus(x, PI*0.8); add(box(0.18, 0.05, 0.12, 0.01), steel, p.x, p.y - 0.02, p.z); });
  // outside-air temperature probe and nose gear bay vent
  { const p = fus(11.0, PI); rod([p.x, p.y, 0], [p.x + 0.12, p.y - 0.14, 0], 0.02, steel); }
}});
