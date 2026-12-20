// Eurofighter Typhoon — canard-delta multirole fighter, parked, gear down.
// Units metres. +X nose, +Y up, +Z starboard. Stations s are measured aft from the nose tip.
registerVehicle({ id:'eurofighter-typhoon', name:'Eurofighter Typhoon', nation:'UK · Germany · Italy · Spain', role:'Canard-delta multirole fighter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const LEN = 15.96, X = s => LEN/2 - s;
  const SM = {flatShading:false};
  const PI = Math.PI;

  // ---------- materials ----------
  const grey    = paint(0x8e959b, SM);          // light air-superiority grey
  const greyF   = paint(0x8e959b);
  const radomeM = paint(0x80878d, SM);
  const panelM  = paint(0x868d93, SM);          // access panels (slightly darker)
  const lineM   = M(0x5f656a, {roughness:0.8});  // panel lines
  const darkG   = M(0x3a3e42);
  const black   = M(0x1a1c1e);
  const intakeD = M(0x202326, {side:THREE.DoubleSide, flatShading:false});
  const metal   = M(0x5f6062, {roughness:0.45, metalness:0.45, flatShading:false});
  const burnt   = M(0x45423f, {roughness:0.6, metalness:0.3, flatShading:false});
  const hot     = M(0x2b2724, {roughness:0.7, flatShading:false});
  const glass   = M(0x22445a, {roughness:0.12, metalness:0.25, transparent:true, opacity:0.62, flatShading:false});
  const frameM  = paint(0x737a80, SM);
  const gearM   = paint(0xc3c7ca, SM);
  const chrome  = M(0xd4d8db, {roughness:0.25, metalness:0.7, flatShading:false});
  const hubM    = M(0xb0b4b7, {roughness:0.5, flatShading:false});
  const tyre    = M(0x1c1c1c, {flatShading:false});
  const tread   = M(0x151515);
  const whiteM  = paint(0xe6e7e3, SM);
  const meteorM = paint(0xd4d7d6, SM);
  const olive   = paint(0x5c6248, SM);
  const yellow  = M(0xd9b021);
  const redL    = M(0xd8261c, {emissive:new THREE.Color(0x5a0a06)});
  const greenL  = M(0x22c44a, {emissive:new THREE.Color(0x0a4a1a)});
  const formL   = M(0xb9f2a6, {emissive:new THREE.Color(0x2c4a22)});
  const lamp    = mats.lamp;
  const team    = mats.team;
  const seatM   = M(0x2e3134);

  // ---------- generic loft ----------
  function loftGeo(rings, {closed=true, capStart=false, capEnd=false}={}){
    const nR = rings.length, nP = rings[0].length, pos = [], uv = [], idx = [];
    rings.forEach((r,i) => r.forEach((p,j) => { pos.push(p.x,p.y,p.z); uv.push(j/nP*2, i/(nR-1)*6); }));
    const segs = closed ? nP : nP-1;
    for(let i=0;i<nR-1;i++) for(let j=0;j<segs;j++){
      const a=i*nP+j, b=i*nP+(j+1)%nP, c=(i+1)*nP+(j+1)%nP, d=(i+1)*nP+j; idx.push(a,b,c, a,c,d);
    }
    // orientation: test a mid quad against its ring centroid
    const P = k => V(pos[k*3],pos[k*3+1],pos[k*3+2]);
    const mi = Math.floor((nR-1)/2), mj = Math.floor(segs/4);
    const cen = rings[mi].reduce((a,p)=>a.add(p), V(0,0,0)).multiplyScalar(1/nP);
    const ta = mi*nP+mj, tb = mi*nP+(mj+1)%nP, tc = (mi+1)*nP+(mj+1)%nP;
    const nrm = new THREE.Vector3().crossVectors(P(tb).sub(P(ta)), P(tc).sub(P(ta)));
    const mid = P(ta).add(P(tb)).add(P(tc)).multiplyScalar(1/3).sub(cen);
    if(nrm.dot(mid) < 0) for(let k=0;k<idx.length;k+=3){ const t=idx[k+1]; idx[k+1]=idx[k+2]; idx[k+2]=t; }
    const cap = (ri, away) => {
      const r = rings[ri], c = r.reduce((a,p)=>a.add(p), V(0,0,0)).multiplyScalar(1/nP);
      const base = pos.length/3;
      r.forEach(p => { pos.push(p.x,p.y,p.z); uv.push(0,0); }); pos.push(c.x,c.y,c.z); uv.push(0,0);
      const ci = base + nP, out = c.clone().sub(away);
      for(let j=0;j<nP;j++){
        const a = base+j, b = base+(j+1)%nP;
        const n = new THREE.Vector3().crossVectors(P(a).sub(P(ci)), P(b).sub(P(ci)));
        if(n.dot(out) >= 0) idx.push(ci,a,b); else idx.push(ci,b,a);
      }
    };
    const centroid = r => r.reduce((a,p)=>a.add(p), V(0,0,0)).multiplyScalar(1/r.length);
    if(capStart) cap(0, centroid(rings[1]));
    if(capEnd) cap(nR-1, centroid(rings[nR-2]));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const loft = (rings, mat, o, parent) => add(loftGeo(rings, o), mat, 0,0,0, parent);

  // place a box with local X along `along`, local Y along `up`
  const _m = new THREE.Matrix4();
  function orientBox(geo, mat, c, along, up, parent){
    const xa = along.clone().normalize();
    const ya = up.clone().sub(xa.clone().multiplyScalar(up.dot(xa))).normalize();
    const za = new THREE.Vector3().crossVectors(xa, ya);
    const m = add(geo, mat, c.x, c.y, c.z, parent);
    m.setRotationFromMatrix(_m.makeBasis(xa, ya, za));
    return m;
  }
  // thin strip lying on a surface between p1 and p2 with surface normal n
  function strip(p1, p2, n, wid, thk, mat, lift=0.004){
    const d = p2.clone().sub(p1), L = d.length() + wid*0.3;
    const c = p1.clone().add(p2).multiplyScalar(0.5).addScaledVector(n, lift);
    return orientBox(new THREE.BoxGeometry(L, thk, wid), mat, c, d, n);
  }
  // cylinder between two points
  function rod(p1, p2, r1, r2, mat, seg=10, parent){
    const d = p2.clone().sub(p1), L = d.length();
    const m = add(cyl(r2, r1, L, seg), mat, (p1.x+p2.x)/2, (p1.y+p2.y)/2, (p1.z+p2.z)/2, parent);
    m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
    return m;
  }
  // lathe solid of revolution along X: prof = [[r, x], ...] (x local, +x forward)
  function latheX(prof, mat, cx, cy, cz, seg=20, parent){
    const g = new THREE.LatheGeometry(prof.map(([r,x]) => new THREE.Vector2(Math.max(r,0.0005), x)), seg);
    g.rotateZ(-PI/2);
    return add(g, mat, cx, cy, cz, parent);
  }

  // ---------- fuselage definition ----------
  // [s, yc, halfWidth, topHalfHeight, bottomHalfHeight, topExp, bottomExp]
  const FK = [
    [0.00, 1.86, 0.012,0.012,0.012, 2.0,2.0],
    [0.35, 1.87, 0.19, 0.19, 0.18, 2.0,2.0],
    [0.90, 1.89, 0.345, 0.345, 0.32, 2.0,2.0],
    [1.60, 1.92, 0.45, 0.44, 0.41, 2.1,2.1],
    [2.30, 1.96, 0.54, 0.51, 0.47, 2.2,2.3],
    [3.00, 2.00, 0.60, 0.53, 0.50, 2.4,2.6],
    [3.80, 2.02, 0.65, 0.50, 0.50, 2.6,2.8],
    [4.60, 2.03, 0.71, 0.52, 0.51, 2.6,3.0],
    [5.50, 2.05, 0.80, 0.62, 0.56, 2.5,3.2],
    [6.50, 2.05, 0.92, 0.66, 0.68, 2.5,3.6],
    [8.00, 2.02, 1.00, 0.68, 0.90, 2.5,4.0],
    [10.0, 1.97, 1.04, 0.68, 0.92, 2.5,4.2],
    [12.0, 1.90, 1.04, 0.66, 0.86, 2.6,4.0],
    [13.5, 1.82, 1.02, 0.60, 0.70, 2.6,3.4],
    [14.9, 1.66, 1.00, 0.50, 0.52, 2.6,2.8],
  ];
  function crInterp(keys, s){
    const n = keys.length;
    if(s <= keys[0][0]) return keys[0].slice(1);
    if(s >= keys[n-1][0]) return keys[n-1].slice(1);
    let i = 0; while(keys[i+1][0] < s) i++;
    const k0 = keys[Math.max(0,i-1)], k1 = keys[i], k2 = keys[i+1], k3 = keys[Math.min(n-1,i+2)];
    const t = (s-k1[0])/(k2[0]-k1[0]), t2=t*t, t3=t2*t;
    const out = [];
    for(let c=1;c<k1.length;c++){
      const p0=k0[c], p1=k1[c], p2=k2[c], p3=k3[c];
      // monotone-ish Catmull-Rom (tangents scaled by spacing)
      const m1 = (p2-p0)/(k2[0]-k0[0] || 1)*(k2[0]-k1[0]);
      const m2 = (p3-p1)/(k3[0]-k1[0] || 1)*(k2[0]-k1[0]);
      out.push((2*t3-3*t2+1)*p1 + (t3-2*t2+t)*m1 + (-2*t3+3*t2)*p2 + (t3-t2)*m2);
    }
    return out;
  }
  const fusSec = s => { const [yc,w,ht,hb,nt,nb] = crInterp(FK, s); return {yc,w,ht,hb,nt,nb}; };
  const sp = (v,e) => Math.sign(v)*Math.pow(Math.abs(v), e);
  function fusPt(s, th){
    const f = fusSec(s), c = Math.cos(th), sn = Math.sin(th), n = sn >= 0 ? f.nt : f.nb;
    return V(X(s), f.yc + (sn>=0?f.ht:f.hb)*sp(sn, 2/n), f.w*sp(c, 2/n));
  }
  function fusN(s, th){
    const e = 0.01, a = fusPt(s, th+e).sub(fusPt(s, th-e)), b = fusPt(s+e, th).sub(fusPt(s-e, th));
    const n = new THREE.Vector3().crossVectors(a, b).normalize();
    const f = fusSec(s), p = fusPt(s, th); if(n.dot(V(0, p.y-f.yc, p.z)) < 0) n.negate();
    return n;
  }
  const fusTopAt = (s, z) => { const f = fusSec(s), r = Math.min(1, Math.abs(z)/f.w); return f.yc + f.ht*Math.pow(Math.max(0, 1-Math.pow(r, f.nt)), 1/f.nt); };
  const fusBotAt = (s, z) => { const f = fusSec(s), r = Math.min(1, Math.abs(z)/f.w); return f.yc - f.hb*Math.pow(Math.max(0, 1-Math.pow(r, f.nb)), 1/f.nb); };
  const NA = 48;
  const ringTh = j => j/NA*2*PI;

  // fuselage body: radome + main body
  const fusRings = (s0, s1, step) => { const r = []; for(let s=s0; s<=s1+1e-6; s+=step) r.push(Array.from({length:NA}, (_,j) => fusPt(Math.min(s,s1), ringTh(j)))); return r; };
  const radome = loft(fusRings(0.0, 2.3, 0.1), radomeM); radome.name = 'radome';
  const fus = loft(fusRings(2.3, 14.9, 0.1), grey, {capEnd:true}); fus.name = 'fuselage';

  // ---------- chin intake ----------
  // [s, yTop, yBot, halfWidth]
  const IK = [[4.15,1.41,0.83,0.79],[4.6,1.47,0.825,0.80],[5.2,1.55,0.82,0.81],[6.0,1.45,0.85,0.85],[7.0,1.47,0.89,0.87],[8.5,1.49,0.96,0.88],[10.2,1.52,1.08,0.84]];
  function intakeSec(s, inset=0){ const [yt,yb,w] = crInterp(IK, s); return {yt:yt-inset, yb:yb+inset, w:w-inset}; }
  function intakePt(s, th, inset=0, slant=0){
    const f = intakeSec(s, inset), yc = (f.yt+f.yb)/2, h = (f.yt-f.yb)/2, c = Math.cos(th), sn = Math.sin(th);
    const n = sn >= 0 ? 6 : 2.3;
    const y = yc + h*sp(sn, 2/n);
    // the variable lower lip sticks out forward: front ring slants with depth
    const dx = slant * Math.max(0, -sp(sn, 2/n));
    return V(X(s)+dx, y, f.w*sp(c, 2/n));
  }
  const intakeBotAt = (s, z) => { const f = intakeSec(s); if(Math.abs(z) >= f.w) return 9; const r = Math.abs(z)/f.w; return (f.yt+f.yb)/2 - (f.yt-f.yb)/2*Math.pow(1-Math.pow(r,2.3), 1/2.3); };
  const bellyY = (s, z) => Math.min(fusBotAt(s, z), s > 4.2 && s < 10 ? intakeBotAt(s, z) : 9);
  {
    const rings = [], inner = [];
    for(let s=4.15; s<=10.2+1e-6; s+=0.15) rings.push(Array.from({length:NA}, (_,j) => intakePt(s, ringTh(j), 0, s<4.16?0.22:0)));
    const ins = loft(rings, grey); ins.name = 'intake';
    for(let s=4.15; s<=6.2+1e-6; s+=0.15) inner.push(Array.from({length:NA}, (_,j) => intakePt(s+0.02, ringTh(j), 0.05, s<4.16?0.22:0)));
    loft(inner, intakeD, {capEnd:true});
    // lip joining outer and inner rings
    loft([rings[0], inner[0]], grey);
    // compressor face deep inside
    const ef = intakeSec(6.1, 0.05);
    add(cyl(0.34,0.34,0.03,24), darkG, X(6.12), (ef.yt+ef.yb)/2, 0).rotation.z = PI/2;
    add(cyl(0.09,0.12,0.12,14), metal, X(6.07), (ef.yt+ef.yb)/2, 0).rotation.z = PI/2;
    for(let k=0;k<14;k++){ const b = add(box(0.02,0.30,0.07,0), metal, X(6.1), (ef.yt+ef.yb)/2, 0); b.rotation.x = k/14*PI*2; b.translateY(0.2); b.rotation.y = 0.5; }
    // boundary-layer splitter plate + diverter between intake top and fuselage
    const sT = intakeSec(4.15).yt;
    for(const zz of [-0.55, 0, 0.55]) add(box(0.9, fusBotAt(4.6,zz)-sT+0.06, 0.04, 0.01), grey, X(4.6), (fusBotAt(4.6,zz)+sT)/2, zz);
    // lower-lip hinge line
    for(let k=0;k<8;k++){
      const t0 = -PI/2 - 1.1 + k*2.2/8, t1 = t0 + 2.2/8;
      const p1 = intakePt(4.45, t0), p2 = intakePt(4.45, t1); strip(p1, p2, V(0,-1,0), 0.025, 0.012, lineM);
    }
  }

  // ---------- airfoil surfaces (wing, canard, fin) ----------
  const yt = (u, t) => 5*t*(0.2969*Math.sqrt(u) - 0.1260*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
  const NU = 16, US = Array.from({length:NU}, (_,i) => (1-Math.cos(i/(NU-1)*PI))/2);
  function foilRing(le, te, t, td){
    const r = [];
    for(let i=NU-1;i>=0;i--){ const u=US[i]; r.push(le.clone().lerp(te,u).addScaledVector(td, yt(u,t))); }
    for(let i=1;i<NU-1;i++){ const u=US[i]; r.push(le.clone().lerp(te,u).addScaledVector(td, -yt(u,t))); }
    return r;
  }
  // a surface = list of sections {le, te, t}, thickness direction td
  function foilSurf(secs, td, mat, parent){
    return loft(secs.map(q => foilRing(q.le, q.te, q.t, td)), mat, {capStart:true, capEnd:true}, parent);
  }
  // point + normal on a surface: a in [0, secs.length-1], u chord fraction, side ±1
  function foilPt(secs, td, a, u, side){
    const i = Math.min(secs.length-2, Math.floor(a)), f = a - i, A = secs[i], B = secs[i+1];
    const le = A.le.clone().lerp(B.le, f), te = A.te.clone().lerp(B.te, f), t = A.t + (B.t-A.t)*f;
    return le.lerp(te, u).addScaledVector(td, side*yt(Math.min(1,Math.max(0,u)), t));
  }
  function foilN(secs, td, a, u, side){
    const e = 0.004, amax = secs.length-1;
    const p = (aa,uu) => foilPt(secs, td, Math.min(amax,Math.max(0,aa)), Math.min(1,Math.max(0.001,uu)), side);
    const d1 = p(a, u+e).sub(p(a, u-e)), d2 = p(a+e, u).sub(p(a-e, u));
    const n = new THREE.Vector3().crossVectors(d1, d2).normalize();
    if(n.dot(td)*side < 0) n.negate();
    return n;
  }
  function foilLine(secs, td, a0, u0, a1, u1, side, nseg, wid, mat){
    for(let k=0;k<nseg;k++){
      const f0 = k/nseg, f1 = (k+1)/nseg;
      const aa = a0+(a1-a0)*(f0+f1)/2, uu = u0+(u1-u0)*(f0+f1)/2;
      strip(foilPt(secs,td,a0+(a1-a0)*f0,u0+(u1-u0)*f0,side), foilPt(secs,td,a0+(a1-a0)*f1,u0+(u1-u0)*f1,side), foilN(secs,td,aa,uu,side), wid, 0.01, mat, 0.003);
    }
  }

  // wing planform (starboard; port mirrored): stations s and spans z
  const WY = 1.62;
  const wingSecs = sg => [
    {le:V(X(6.0), WY, sg*0.80), te:V(X(13.95), WY, sg*0.80), t:0.34},
    {le:V(X(7.75), WY, sg*2.0), te:V(X(13.776), WY, sg*2.0), t:0.25},
    {le:V(X(11.75), WY, sg*5.15), te:V(X(13.3), WY, sg*5.15), t:0.065},
  ];
  const UP = V(0,1,0);
  const WING = {};
  for(const sg of [1,-1]){
    const secs = wingSecs(sg); WING[sg] = secs;
    foilSurf(secs, UP, grey).name = 'wing';
  }
  // span z -> section parameter a
  const wingA = z => { z = Math.abs(z); return z <= 2.0 ? (z-0.8)/1.2 : 1 + (z-2.0)/3.15; };
  const wingLE = z => { const a = wingA(z), s = WING[1]; const i = Math.min(1, Math.floor(a)); return s[i].le.x + (s[i+1].le.x - s[i].le.x)*(a-i); };
  const wingTE = z => { const a = wingA(z), s = WING[1]; const i = Math.min(1, Math.floor(a)); return s[i].te.x + (s[i+1].te.x - s[i].te.x)*(a-i); };
  const wingU = (x, z) => (wingLE(z) - x)/(wingLE(z) - wingTE(z));
  const wingPt = (x, z, side) => foilPt(WING[Math.sign(z)||1], UP, wingA(z), wingU(x,z), side);

  // canards
  const CAN = {};
  for(const sg of [1,-1]){
    const secs = [
      {le:V(X(3.55), 1.97, sg*0.55), te:V(X(5.05), 1.97, sg*0.55), t:0.10},
      {le:V(X(5.62), 1.97, sg*2.18), te:V(X(6.18), 1.97, sg*2.18), t:0.035},
    ];
    CAN[sg] = secs; foilSurf(secs, UP, grey).name = 'canard';
  }

  // fin
  const FINSEC = [
    {le:V(X(10.9), 2.56, 0), te:V(X(15.25), 2.04, 0), t:0.30},
    {le:V(X(13.85), 5.17, 0), te:V(X(14.95), 5.17, 0), t:0.08},
  ];
  const ZD = V(0,0,1);
  foilSurf(FINSEC, ZD, grey).name = 'fin';

  // ---------- canopy ----------
  const CK = [[2.85,0.36,0.02],[3.15,0.48,0.27],[3.6,0.55,0.46],[4.2,0.57,0.54],[4.9,0.555,0.50],[5.45,0.48,0.34],[5.95,0.30,0.05]];
  const NC = 24;
  function canPt(s, j, grow=0){
    const [wc, hc] = crInterp(CK, s), ph = j/(NC-1)*PI, c = Math.cos(ph), sn = Math.sin(ph);
    const z = (wc+grow)*sp(c, 2/2.6), yb = fusTopAt(s, z) - 0.03;
    return V(X(s), yb + (hc+grow)*sp(sn, 2/2.6), z);
  }
  const canRings = (s0, s1, step, grow=0) => { const r=[]; for(let s=s0; s<=s1+1e-6; s+=step) r.push(Array.from({length:NC}, (_,j) => canPt(Math.min(s,s1), j, grow))); return r; };
  loft(canRings(2.85, 3.62, 0.07), glass, {closed:false}).name = 'windscreen';
  loft(canRings(3.62, 5.42, 0.09), glass, {closed:false}).name = 'canopy';
  loft(canRings(5.42, 5.95, 0.08), grey, {closed:false}).name = 'canopy-aft';
  // frames: windscreen arch, canopy aft arch, sills
  const arch = (s, r=0.03, mat=frameM) => {
    const pts = Array.from({length:NC}, (_,j) => canPt(s, j, 0.012));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 6, false), mat);
  };
  arch(3.62, 0.035); arch(5.42, 0.03);
  for(const j of [0, NC-1]){
    const pts = []; for(let s=2.9; s<=5.9; s+=0.25) pts.push(canPt(s, j, 0.01));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.025, 6, false), frameM);
  }

  // ---------- engines / nozzles ----------
  const NZ = [0.47, -0.47], NY = 1.62;
  for(const z of NZ){
    latheX([[0.43,0.0],[0.47,0.1],[0.46,0.45],[0.445,0.55]], metal, X(15.3), NY, z, 28);
    for(let k=0;k<16;k++){
      const a = k/16*2*PI, g = group(X(15.3)+0.04, NY, z);
      g.rotation.x = a;
      const p = add(box(0.72, 0.03, 0.17, 0.008), burnt, -0.34, 0.42, 0, g);
      p.rotation.z = 0.09;
    }
    latheX([[0.30,0.0],[0.37,0.4],[0.39,0.75]], hot, X(15.3)-0.62, NY, z, 20);
    add(cyl(0.36,0.36,0.03,20), black, X(15.3)-0.15, NY, z).rotation.z = PI/2;
    latheX([[0.001,0.0],[0.10,0.05],[0.12,0.25],[0.06,0.4]], darkG, X(15.3)-0.45, NY, z, 14);
  }

  // ---------- landing gear ----------
  function wheel(x, y, z, r, w, nTread){
    const t = add(new THREE.TorusGeometry(r-w*0.32, w*0.42, 10, 28), tyre, x, y, z);
    add(cyl(r*0.62, r*0.62, w*0.92, 20), hubM, x, y, z).rotation.x = PI/2;
    add(cyl(r*0.22, r*0.22, w*1.04, 12), chrome, x, y, z).rotation.x = PI/2;
    for(let k=0;k<nTread;k++){
      const a = k/nTread*2*PI;
      const b = add(box(0.05, 0.03, w*0.8, 0), tread, x + Math.cos(a)*(r-0.012), y + Math.sin(a)*(r-0.012), z);
      b.rotation.z = a;
    }
    return t;
  }
  // nose gear (forward-retracting, under the intake)
  {
    const s = 5.7, x = X(s), r = 0.30, top = intakeBotAt(5.7, 0) + 0.04;
    wheel(x, r, 0, r, 0.20, 30);
    rod(V(x+0.05, 0.62, 0), V(x+0.05, top, 0), 0.075, 0.08, gearM);
    rod(V(x+0.05, 0.32, 0), V(x+0.05, 0.68, 0), 0.055, 0.055, chrome);
    add(box(0.12, 0.10, 0.30, 0.02), gearM, x+0.04, r+0.02, 0);         // axle yoke
    for(const zz of [-0.12, 0.12]) add(box(0.08, 0.26, 0.04, 0.01), gearM, x+0.04, r+0.12, zz);
    rod(V(x+0.13, 0.48, 0), V(x+0.18, 0.62, 0), 0.025, 0.025, gearM);   // torque link
    rod(V(x+0.18, 0.62, 0), V(x+0.1, 0.76, 0), 0.025, 0.025, gearM);
    rod(V(x+0.05, 0.85, 0), V(x+0.6, top-0.02, 0), 0.035, 0.035, gearM); // drag brace
    add(box(0.14, 0.09, 0.12, 0.02), lamp, x+0.13, 0.86, 0);          // taxi lamp
    add(box(0.06, 0.06, 0.2, 0.01), gearM, x+0.07, 0.86, 0);
    // bay doors hanging open
    for(const zz of [-0.24, 0.24]) add(box(1.3, 0.42, 0.025, 0.01), grey, X(5.55), top - 0.2, zz);
    add(box(1.4, 0.02, 0.44, 0), darkG, X(5.55), top + 0.005, 0);
  }
  // main gear
  for(const sg of [1,-1]){
    const s = 10.65, x = X(s), z = sg*1.66, r = 0.39, w = 0.25;
    const wy = wingPt(x, z, -1).y;
    wheel(x, r, z, r, w, 34);
    const legZ = z - sg*0.2;
    rod(V(x, 0.72, legZ), V(x+0.1, WY, legZ - sg*0.05), 0.09, 0.10, gearM);
    rod(V(x, r, legZ), V(x, 0.78, legZ), 0.07, 0.07, chrome);
    add(box(0.22, 0.18, 0.16, 0.03), gearM, x, r, z - sg*0.17);        // axle housing
    rod(V(x+0.06, 0.5, legZ), V(x+0.16, 0.66, legZ), 0.03, 0.03, gearM);
    rod(V(x+0.16, 0.66, legZ), V(x+0.04, 0.82, legZ), 0.03, 0.03, gearM);
    rod(V(x-0.05, 1.0, legZ), V(x-0.95, wy+0.03, legZ - sg*0.35), 0.045, 0.045, gearM); // drag brace
    rod(V(x+0.03, 1.15, legZ), V(x+0.03, wy+0.02, legZ - sg*0.75), 0.04, 0.04, gearM);  // side brace
    add(box(0.12, 0.10, 0.1, 0.02), metal, x+0.13, r+0.05, z - sg*0.17);  // brake unit
    // leg door on the outer side of the strut
    const ld = add(box(0.9, 0.8, 0.025, 0.01), grey, x+0.05, 1.08, legZ + sg*0.13);
    rod(V(x+0.05, 1.0, legZ+sg*0.13), V(x+0.05, 1.0, legZ), 0.02, 0.02, gearM);
    // bay recess in wing root and inner bay door hanging down
    plateRecess(x-0.05, z - sg*0.55, 1.5, 0.8, sg);
    const db = bellyY(s-0.1, sg*1.0);
    add(box(1.35, 0.55, 0.025, 0.01), grey, X(s-0.1), db - 0.25, sg*1.0);
  }
  // ======================= STAGE 2: stores, pods, cockpit, systems =======================
  // ---------- wingtip ESM/ECM pods ----------
  for(const sg of [1,-1]){
    const z = sg*5.30, xr = X(14.05);
    latheX([[0.09,0],[0.15,0.18],[0.155,0.6],[0.155,2.3]], grey, xr, WY, z, 20);
    latheX([[0.155,0],[0.13,0.4],[0.07,0.72],[0.008,0.86]], radomeM, xr+2.3, WY, z, 20);
    add(cyl(0.158,0.158,0.22,20), team, xr+1.55, WY, z).rotation.z = PI/2;     // wingtip team band
    add(cyl(0.157,0.157,0.03,20), lineM, xr+2.3, WY, z).rotation.z = PI/2;     // radome joint
    add(box(0.12,0.05,0.04,0.01), sg>0?greenL:redL, xr+2.1, WY, z+sg*0.15);    // nav light
    add(box(0.5,0.02,0.035,0), formL, xr+1.0, WY+0.02, z+sg*0.152);            // formation strip
    for(const dy of [1,-1]){                                                  // blade antennas
      const b = add(box(0.18,0.16,0.02,0.005), darkG, xr+0.6, WY+dy*0.2, z); b.rotation.z = dy*0.25;
      add(box(0.24,0.02,0.05,0.005), darkG, xr+0.62, WY+dy*0.15, z);
    }
    if(sg>0){ latheX([[0.05,0],[0.06,0.05],[0.06,0.3]], darkG, xr-0.22, WY, z, 12); add(cyl(0.035,0.035,0.02,10), black, xr-0.225, WY, z).rotation.z = PI/2; }
    else add(cyl(0.06,0.06,0.03,12), darkG, xr+0.01, WY, z).rotation.z = PI/2;
    // static dischargers off the pod tail
    for(const a of [0.6, -0.6]) rod(V(xr+0.05, WY+Math.sin(a)*0.1, z+Math.cos(a)*0.0), V(xr-0.18, WY+Math.sin(a)*0.13, z), 0.006, 0.004, darkG, 5);
  }

  // ---------- store builders (local +X forward, axis on X) ----------
  const fin4 = (g, x, r, len, h, mat, rot=PI/4) => { for(let k=0;k<4;k++){ const f = group(x,0,0,g); f.rotation.x = rot + k*PI/2; add(box(len, h, 0.012, 0.004), mat, 0, r + h/2 - 0.01, 0, f); } };
  function meteor(g){
    latheX([[0.06,0],[0.089,0.06],[0.089,3.0],[0.078,3.25],[0.045,3.5],[0.005,3.65]], meteorM, -1.825, 0, 0, 18, g);
    add(cyl(0.0905,0.0905,0.03,18), lineM, 1.0, 0, 0, g).rotation.z = PI/2;
    add(cyl(0.0905,0.0905,0.03,18), lineM, -0.2, 0, 0, g).rotation.z = PI/2;
    for(const sz of [1,-1]){
      const d = group(-0.45, 0, 0, g); d.rotation.x = sz*2.35;
      add(box(0.8, 0.06, 0.08, 0.015), meteorM, 0, 0.1, 0, d);
      add(box(0.02, 0.045, 0.06, 0), black, 0.4, 0.1, 0, d);
    }
    fin4(g, -1.62, 0.085, 0.26, 0.11, meteorM);
    add(cyl(0.05,0.05,0.02,12), black, -1.83, 0, 0, g).rotation.z = PI/2;
  }
  function asraam(g){
    latheX([[0.06,0],[0.083,0.05],[0.083,2.7]], whiteM, -1.45, 0, 0, 18, g);
    add(new THREE.SphereGeometry(0.081, 16, 10, 0, PI*2, 0, PI/2), glass, 1.25, 0, 0, g).rotation.z = -PI/2;
    add(cyl(0.0845,0.0845,0.04,18), yellow, 0.9, 0, 0, g).rotation.z = PI/2;
    fin4(g, -1.3, 0.08, 0.22, 0.1, whiteM);
    add(cyl(0.05,0.05,0.02,12), black, -1.455, 0, 0, g).rotation.z = PI/2;
  }
  function paveway(g){
    latheX([[0.06,0],[0.135,0.45],[0.135,2.15],[0.115,2.45],[0.085,2.7],[0.085,2.95],[0.055,3.08],[0.006,3.12]], olive, -1.56, 0, 0, 18, g);
    add(cyl(0.137,0.137,0.06,18), yellow, 0.45, 0, 0, g).rotation.z = PI/2;
    add(cyl(0.087,0.087,0.03,14), darkG, 1.2, 0, 0, g).rotation.z = PI/2;
    fin4(g, 1.1, 0.08, 0.16, 0.09, olive);
    fin4(g, -1.3, 0.1, 0.42, 0.17, olive);
    add(new THREE.SphereGeometry(0.05, 12, 8, 0, PI*2, 0, PI/2), glass, 1.56, 0, 0, g).rotation.z = -PI/2;
  }
  function tank(g){
    latheX([[0.01,0],[0.12,0.25],[0.27,0.9],[0.31,1.55],[0.31,2.35],[0.27,3.0],[0.14,3.6],[0.01,3.85]], grey, -1.9, 0, 0, 22, g);
    for(const x of [-0.4, 0.5]) add(cyl(0.312,0.312,0.025,22), lineM, x, 0, 0, g).rotation.z = PI/2;
    add(cyl(0.05,0.05,0.03,10), darkG, 0.1, 0.305, 0.12, g);
  }
  // pylon side profile extruded across Z
  function pylon(xc, z, yTop, len, h, depth=0.09){
    const pts = [[xc+len*0.5, yTop+0.1],[xc+len*0.5, yTop-h*0.5],[xc+len*0.36, yTop-h],[xc-len*0.42, yTop-h],[xc-len*0.5, yTop-h*0.55],[xc-len*0.5, yTop+0.1]];
    const m = K.extrude(pts, depth, grey, z, undefined, 0.025); m.material = greyF;
    strip(V(xc+len*0.45, yTop-0.02, z+depth/2), V(xc-len*0.45, yTop-0.02, z+depth/2), V(0,0,1), 0.015, 0.008, lineM, 0.002);
    strip(V(xc+len*0.45, yTop-0.02, z-depth/2), V(xc-len*0.45, yTop-0.02, z-depth/2), V(0,0,-1), 0.015, 0.008, lineM, 0.002);
    return yTop - h;
  }
  const wingLowTop = (xc, len, z) => Math.max(wingPt(xc+len*0.5, z, -1).y, wingPt(xc-len*0.5, z, -1).y) + 0.02;
  function rail(xc, y, len, z){ add(box(len, 0.06, 0.07, 0.015), darkG, xc, y-0.025, z); add(box(len*0.9, 0.025, 0.11, 0.008), darkG, xc, y-0.06, z); return y - 0.07; }
  for(const sg of [1,-1]){
    // inner: Paveway IV on an ejector rack
    { const z = sg*2.35, xc = X(10.25), len = 1.5, yb = pylon(xc, z, wingLowTop(xc,len,z), len, 0.26);
      add(box(0.95, 0.07, 0.1, 0.02), darkG, xc-0.05, yb-0.03, z);
      const ya = yb - 0.07 - 0.135;
      for(const dx of [-0.35, 0.25]) for(const dz of [-1,1]) rod(V(xc+dx, yb-0.05, z+dz*0.04), V(xc+dx, ya+0.12, z+dz*0.09), 0.012, 0.012, darkG, 6);
      const g = group(xc-0.1, ya, z); g.rotation.x = PI/4; paveway(g); }
    // mid: Meteor on a rail launcher
    { const z = sg*3.3, xc = X(11.1), len = 1.4, yb = pylon(xc, z, wingLowTop(xc,len,z), len, 0.24);
      const yr = rail(xc, yb, 1.5, z); const g = group(xc+0.05, yr - 0.085, z); meteor(g); }
    // outer: ASRAAM on a rail launcher
    { const z = sg*4.25, xc = X(11.9), len = 1.25, yb = pylon(xc, z, wingLowTop(xc,len,z), len, 0.22);
      const yr = rail(xc, yb, 1.4, z); const g = group(xc+0.1, yr - 0.08, z); asraam(g); }
  }
  // centreline 1000-litre tank
  { const xc = X(11.7), len = 1.6, yTop = Math.max(bellyY(11.0,0), bellyY(12.4,0)) + 0.02;
    const yb = pylon(xc, 0, yTop, len, 0.2, 0.11);
    add(box(1.0, 0.06, 0.12, 0.02), darkG, xc, yb-0.02, 0);
    const g = group(xc, yb - 0.05 - 0.31, 0); tank(g);
    for(const dx of [-0.35, 0.35]) for(const dz of [-1,1]) rod(V(xc+dx, yb-0.04, dz*0.05), V(xc+dx, yb-0.09, dz*0.14), 0.012, 0.012, darkG, 6); }
  // four Meteors semi-recessed under the fuselage (two on the intake trunk, two aft)
  for(const [sc, zz] of [[8.35, 0.6],[8.35,-0.6],[12.15,0.62],[12.15,-0.62]]){
    const s0 = sc-1.7, s1 = sc+1.7;
    const y0 = bellyY(s0, zz) - 0.035, y1 = bellyY(s1, zz) - 0.035, yc = Math.min(bellyY(sc,zz)-0.035, (y0+y1)/2);
    const ya = Math.min(y0, y1, yc);
    const pitch = Math.atan2(y0 - y1, (s1 - s0));  // nose end vs tail end
    const g = group(X(sc), (y0+y1)/2, zz); g.rotation.z = pitch; meteor(g);
    // recess shadow strips either side
    for(const d of [-1,1]){
      const p0 = V(X(s0)+0.1, bellyY(s0+0.1, zz+d*0.11)+0.003, zz+d*0.11), p1 = V(X(s1)-0.1, bellyY(s1-0.1, zz+d*0.11)+0.003, zz+d*0.11);
      strip(p0, p1, V(0,-1,0), 0.04, 0.012, black, 0);
    }
    // ejector lugs
    for(const ds of [-0.6, 0.6]){ const y = bellyY(sc+ds, zz); add(box(0.12, 0.08, 0.05, 0.01), darkG, X(sc+ds), y - 0.02, zz); }
  }

  // ---------- cockpit interior ----------
  {
    const sx = X(4.55), yb = fusTopAt(4.55, 0);
    add(box(0.42, 0.62, 0.5, 0.05), seatM, sx-0.05, yb+0.02, 0);               // seat back
    add(box(0.28, 0.2, 0.36, 0.04), seatM, sx-0.08, yb+0.36, 0);               // headbox
    add(box(0.05, 0.12, 0.12, 0.01), yellow, sx+0.08, yb+0.37, 0);             // firing handle
    add(box(0.4, 0.12, 0.45, 0.03), seatM, sx+0.15, yb-0.2, 0);               // seat pan
    const cx = X(3.55), cy = fusTopAt(3.55, 0);
    add(box(0.35, 0.14, 0.8, 0.04), darkG, cx, cy+0.03, 0);                   // coaming
    add(box(0.05, 0.22, 0.24, 0.01), darkG, cx+0.08, cy+0.18, 0);             // HUD frame
    add(box(0.012, 0.18, 0.2, 0), glass, cx+0.03, cy+0.24, 0).rotation.z = 0.35; // HUD combiner
    for(const dz of [-0.3, 0, 0.3]){ const p = canPt(3.62, Math.round(NC/2 + dz*12), 0.0); add(box(0.04, 0.05, 0.12, 0.01), darkG, p.x-0.07, p.y-0.06, p.z); }
  }

  // ---------- spine, airbrake, fin details ----------
  {
    // airbrake panel on the spine behind the canopy
    const s0 = 6.05, s1 = 7.55, t0 = PI/2 - 0.5, t1 = PI/2 + 0.5;
    for(const th of [t0, t1]) for(let k=0;k<4;k++){ const a = s0+(s1-s0)*k/4, b = s0+(s1-s0)*(k+1)/4; strip(fusPt(a,th), fusPt(b,th), fusN((a+b)/2,th), 0.025, 0.012, lineM); }
    for(const s of [s0, s1]) for(let k=0;k<5;k++){ const a = t0+(t1-t0)*k/5, b = t0+(t1-t0)*(k+1)/5; strip(fusPt(s,a), fusPt(s,b), fusN(s,(a+b)/2), 0.025, 0.012, lineM); }
    rod(fusPt(7.45, PI/2).add(V(0,-0.05,0)), fusPt(7.2, PI/2).add(V(0,0.03,0)), 0.035, 0.035, darkG, 8);
    // brake-chute housing at the fin root
    latheX([[0.12,0],[0.17,0.12],[0.17,1.0],[0.14,1.35],[0.06,1.5]], grey, X(15.62), 2.1, 0, 18);
    add(cyl(0.13,0.13,0.03,16), darkG, X(15.62)+0.005, 2.1, 0).rotation.z = PI/2;
    // fin-tip antenna fairing
    latheX([[0.03,0],[0.085,0.15],[0.09,0.7],[0.07,1.05],[0.02,1.3]], radomeM, X(15.05), 5.165, 0, 14);
    // heat-exchanger intakes at the fin base
    for(const sg of [1,-1]){
      const p = fusPt(11.3, PI/2 - sg*0.42), n = fusN(11.3, PI/2 - sg*0.42);
      const m = orientBox(box(0.7, 0.14, 0.18, 0.03), grey, p.clone().addScaledVector(n, 0.04), V(1,0,0), n);
      const f = orientBox(new THREE.BoxGeometry(0.02, 0.1, 0.13), black, p.clone().addScaledVector(n, 0.05).add(V(0.355,0,0)), V(1,0,0), n);
    }
    // dorsal blade antennas + anti-collision beacon
    for(const s of [8.6, 13.0]){ const p = fusPt(s, PI/2); add(box(0.32, 0.03, 0.06, 0.01), darkG, p.x, p.y, 0); const b = add(box(0.24, 0.2, 0.025, 0.006), darkG, p.x-0.02, p.y+0.1, 0); b.rotation.z = 0.3; }
    { const p = fusPt(9.8, PI/2); add(cyl(0.06,0.07,0.06,12), redL, p.x, p.y+0.02, 0); }
  }

  // ---------- nose sensors, probe, gun ----------
  {
    // IRST (PIRATE) ball, port side ahead of the windscreen
    const p = fusPt(2.55, PI/2 + 0.55), n = fusN(2.55, PI/2+0.55);
    orientBox(box(0.42, 0.12, 0.22, 0.04), grey, p.clone().addScaledVector(n, 0.03), V(1,0,0), n);
    add(new THREE.SphereGeometry(0.095, 14, 10), glass, p.x+0.08, p.y+n.y*0.09, p.z+n.z*0.09);
    // retractable refuelling probe fairing, starboard side
    const q0 = fusPt(2.35, 0.5), q1 = fusPt(3.85, 0.5), qn = fusN(3.1, 0.5);
    const pf = rod(q0.clone().addScaledVector(qn, 0.04), q1.clone().addScaledVector(qn, 0.04), 0.075, 0.085, grey, 12);
    rod(q0.clone().addScaledVector(qn, 0.04), q0.clone().addScaledVector(qn, 0.04).add(V(0.12,0,0)), 0.03, 0.06, darkG, 10);
    strip(q0.clone().addScaledVector(qn, 0.11), q1.clone().addScaledVector(qn, 0.11), qn, 0.02, 0.01, lineM, 0);
    // pitot probes and angle-of-attack vanes
    for(const sg of [1,-1]){
      const b = fusPt(1.35, sg*0.15), bn = fusN(1.35, sg*0.15);
      add(box(0.1, 0.05, 0.05, 0.01), darkG, b.x, b.y, b.z - sg*0.01);
      rod(V(b.x, b.y, b.z+sg*0.01), V(b.x+0.45, b.y+0.02, b.z+sg*0.05), 0.012, 0.008, chrome, 6);
      for(const th of [0.55, -0.45]){
        const a = fusPt(1.9, sg>0?th:PI-th), an = fusN(1.9, sg>0?th:PI-th);
        add(cyl(0.025,0.025,0.02,8), darkG, a.x, a.y, a.z);
        const v = orientBox(new THREE.BoxGeometry(0.1, 0.06, 0.008), darkG, a.clone().addScaledVector(an, 0.035), V(1,0,0), an);
      }
    }
    // Mauser BK-27 gun port in the starboard wing root
    const gp = wingPt(X(6.45), 1.0, 1);
    rod(V(gp.x-0.5, WY+0.02, 0.97), V(gp.x+0.15, WY+0.02, 0.97), 0.07, 0.075, grey, 12);
    add(cyl(0.035,0.035,0.04,10), black, gp.x+0.165, WY+0.02, 0.97).rotation.z = PI/2;
    // canopy external release (yellow) and boarding steps, port side
    const r = fusPt(3.9, PI-0.25), rn = fusN(3.9, PI-0.25);
    orientBox(new THREE.BoxGeometry(0.12, 0.012, 0.09), yellow, r.clone().addScaledVector(rn, 0.004), V(1,0,0), rn);
    for(const s of [3.8, 4.25]){ const st = fusPt(s, PI+0.75), sn = fusN(s, PI+0.75); orientBox(new THREE.BoxGeometry(0.16, 0.012, 0.1), black, st.clone().addScaledVector(sn, 0.004), V(1,0,0), sn); }
  }
  // ======================= STAGE 3: panel lines, control surfaces, markings =======================
  const LW = 0.022;
  const inCanopy = (s, th) => s > 2.75 && s < 6.0 && Math.abs(Math.atan2(Math.sin(th - PI/2), Math.cos(th - PI/2))) < 1.08;
  const inIntake = (s, th) => s > 4.1 && s < 10.3 && Math.abs(Math.atan2(Math.sin(th + PI/2), Math.cos(th + PI/2))) < 1.35;
  const skipF = (s, th) => inCanopy(s, th) || inIntake(s, th);
  function fusSeg(s0, t0, s1, t1, wid=LW, mat=lineM, lift=0.004){
    if(skipF((s0+s1)/2, (t0+t1)/2)) return;
    strip(fusPt(s0,t0), fusPt(s1,t1), fusN((s0+s1)/2, (t0+t1)/2), wid, 0.01, mat, lift);
  }
  function fusLong(th, s0, s1, seg=0.42){ const n = Math.max(1, Math.round((s1-s0)/seg)); for(let k=0;k<n;k++) fusSeg(s0+(s1-s0)*k/n, th, s0+(s1-s0)*(k+1)/n, th); }
  function fusRing(s, t0, t1, n){ for(let k=0;k<n;k++) fusSeg(s, t0+(t1-t0)*k/n, s, t0+(t1-t0)*(k+1)/n); }
  // frames
  fusRing(2.3, -PI/2, 3*PI/2, 32);            // radome joint
  for(const s of [3.05, 5.95, 6.7, 7.45, 8.2, 8.95, 9.7, 10.45, 11.2, 11.95, 12.7, 13.45, 14.2, 14.75]) fusRing(s, -PI/2, 3*PI/2, 28);
  fusRing(1.2, -0.4, 0.4, 3); fusRing(1.2, PI-0.4, PI+0.4, 3);   // small nose hatch frames
  // longerons
  for(const th of [0.3, 0.78, 1.18, -0.45, -0.9]){
    for(const t of [th, PI - th]) fusLong(t, 2.3, 14.75);
  }
  fusLong(PI/2, 6.0, 14.2);                   // spine centreline
  // intake trunk panel lines
  const intakeN = (s, th) => { const e = 0.01, a = intakePt(s, th+e).sub(intakePt(s, th-e)), b = intakePt(s+e, th).sub(intakePt(s-e, th)); const n = new THREE.Vector3().crossVectors(a,b).normalize(); const p = intakePt(s,th), f = intakeSec(s); if(n.dot(V(0, p.y-(f.yt+f.yb)/2, p.z)) < 0) n.negate(); return n; };
  for(const th of [0.15, -0.55, PI-0.15, PI+0.55]) for(let s=4.6; s<9.3; s+=0.45) strip(intakePt(s,th), intakePt(s+0.45,th), intakeN(s+0.22,th), LW, 0.01, lineM, 0.004);
  for(const s of [4.75, 5.8, 6.9, 8.0, 9.1]) for(let k=0;k<12;k++){ const t0 = -PI/2 - 1.45 + k*2.9/12, t1 = t0 + 2.9/12; strip(intakePt(s,t0), intakePt(s,t1), intakeN(s,(t0+t1)/2), LW, 0.01, lineM, 0.004); }

  // wings: slats, flaperons, ribs and spars (top and bottom)
  const aZ = z => wingA(z);
  for(const sg of [1,-1]){
    const W = WING[sg];
    for(const side of [1,-1]){
      const L = (z0,u0,z1,u1) => { const n = Math.max(1, Math.round(Math.hypot((z1-z0), (u1-u0)*4)/0.42)); foilLine(W, UP, aZ(z0), u0, aZ(z1), u1, side, n, LW, lineM); };
      if(side > 0){ L(2.55,0.09,5.05,0.09); L(2.55,0,2.55,0.09); L(3.8,0,3.8,0.09); }   // leading-edge slats
      L(1.1,0.80,5.05,0.80);                          // flaperon hinge line
      for(const z of [1.1, 3.1, 5.05]) L(z,0.80,z,1.0); // flaperon ends / split
      L(1.0,0.30,5.0,0.30); L(1.0,0.55,4.9,0.55);     // spars
      for(const z of [1.6, 2.2, 2.9, 3.6, 4.3]) L(z, side>0&&z>2.5?0.09:0.02, z, 0.80);   // ribs
    }
    // flaperon actuator fairings under the wing, with static dischargers on the trailing edge
    for(const z of [1.9, 3.3, 4.55]){
      const zz = sg*z, te = wingTE(z), le = wingLE(z), c = le - te;
      const xa = te + c*0.32, yy = wingPt(xa, zz, -1).y;
      latheX([[0.02,0],[0.055,0.08],[0.06,0.4],[0.04,c*0.32+0.05],[0.005,c*0.32+0.25]], grey, te-0.1, yy-0.035, zz, 12);
      rod(V(te+0.02, WY, zz+sg*0.25), V(te-0.16, WY, zz+sg*0.25), 0.007, 0.004, darkG, 5);
    }
    // canard panel lines + pivot fairing
    const C = CAN[sg];
    for(const side of [1,-1]){ foilLine(C, UP, 0, 0.12, 1, 0.12, side, 4, 0.018, lineM); foilLine(C, UP, 0.5, 0.12, 0.5, 0.95, side, 3, 0.018, lineM); foilLine(C, UP, 0.05, 0.75, 0.95, 0.75, side, 4, 0.018, lineM); }
    latheX([[0.03,0],[0.075,0.1],[0.08,0.5],[0.05,0.75]], grey, X(4.95), 1.97, sg*0.62, 12);
    rod(V(X(5.9)+0.0, 1.97, sg*2.1), V(X(6.3), 1.97, sg*2.1), 0.006, 0.004, darkG, 5);
  }

  // fin: rudder, panels, formation light, static dischargers
  for(const side of [1,-1]){
    const FL = (a0,u0,a1,u1,n) => foilLine(FINSEC, ZD, a0,u0,a1,u1, side, n, LW, lineM);
    FL(0.06,0.76,0.82,0.76,7); FL(0.82,0.76,0.82,1.0,1); FL(0.06,0.76,0.06,1.0,1);   // rudder
    FL(0.03,0.08,0.95,0.08,7);                                                      // LE panel
    for(const a of [0.28, 0.5, 0.72]) FL(a,0.08,a,0.76,5);
    FL(0.08,0.42,0.9,0.42,6);
    // formation light strip
    const fp0 = foilPt(FINSEC, ZD, 0.66, 0.16, side), fp1 = foilPt(FINSEC, ZD, 0.86, 0.16, side);
    strip(fp0, fp1, foilN(FINSEC, ZD, 0.76, 0.16, side), 0.035, 0.012, formL, 0.004);
  }
  for(const a of [0.45, 0.7]){ const p = foilPt(FINSEC, ZD, a, 1.0, 1); rod(V(p.x+0.02, p.y, 0), V(p.x-0.16, p.y, 0), 0.007, 0.004, darkG, 5); }
  { const p = foilPt(FINSEC, ZD, 0.12, 0.85, 1); rod(V(p.x+0.25, p.y-0.1, 0), V(p.x-0.3, p.y-0.1, 0), 0.05, 0.05, grey, 10); }   // rudder actuator fairing

  // ---------- team-colour markings ----------
  // segmented band along both fuselage sides, following the curve
  for(const th of [0.33, PI-0.33]){
    for(let s=6.55; s<13.9; s+=0.62){
      const n = 3; for(let k=0;k<n;k++){ const a = s + 0.5*k/n, b = s + 0.5*(k+1)/n; strip(fusPt(a,th), fusPt(b,th), fusN((a+b)/2,th), 0.2, 0.012, team, 0.007); }
    }
    // short lead-in segments on the forward fuselage below the cockpit
    for(let s=4.95; s<6.0; s+=0.5) strip(fusPt(s, th>1?PI-0.05:0.05), fusPt(s+0.38, th>1?PI-0.05:0.05), fusN(s+0.19, th>1?PI-0.05:0.05), 0.14, 0.012, team, 0.007);
  }
  // band on each side of the fin
  for(const side of [1,-1]){ foilLine(FINSEC, ZD, 0.56, 0.1, 0.56, 0.97, side, 11, 0.3, team); foilLine(FINSEC, ZD, 0.56, 0.035, 0.56, 0.1, side, 2, 0.3, team); }

  // ---------- access panels, vents ----------
  const AP = [[2.75,0.15],[3.4,-0.25],[6.9,0.66],[7.6,-0.3],[8.8,0.66],[9.55,-0.32],[10.3,0.95],[11.0,0.66],[11.6,-0.33],[12.4,0.95],[13.1,0.66],[13.8,-0.3],[14.45,0.62],[10.8,-0.62],[12.95,-0.62],[7.95,1.05],[9.2,1.05]];
  for(const [s, th] of AP) for(const t of [th, PI-th]){
    if(skipF(s, t)) continue;
    const p = fusPt(s, t), n = fusN(s, t);
    orientBox(new THREE.BoxGeometry(0.34, 0.012, 0.22), panelM, p.clone().addScaledVector(n, 0.003), V(1,0,0), n);
    for(const dx of [-0.15, 0.15]) for(const dz of [-0.09, 0.09]){ }
  }
  // louvred vents on the rear fuselage sides
  for(const t of [0.62, PI-0.62]) for(const s0 of [12.2, 13.7]) for(let k=0;k<6;k++){
    const s = s0 + k*0.07, p = fusPt(s, t), n = fusN(s, t);
    orientBox(new THREE.BoxGeometry(0.03, 0.02, 0.2), darkG, p.clone().addScaledVector(n, 0.006), V(1,0,0), n);
  }
  // wing top access panels
  for(const sg of [1,-1]) for(const [z,u] of [[1.5,0.42],[2.4,0.42],[3.3,0.42],[1.9,0.67],[2.9,0.67],[3.9,0.6]]){
    const zz = sg*z, x = wingLE(z) - (wingLE(z)-wingTE(z))*u, p = wingPt(x, zz, 1);
    orientBox(new THREE.BoxGeometry(0.4, 0.012, 0.26), panelM, p.clone().add(V(0,0.003,0)), V(1,0,0), V(0,1,0));
  }
  // formation lights and nav lights on the fuselage
  for(const sg of [1,-1]){
    for(const s of [4.4, 12.6]){ const t = sg>0?0.12:PI-0.12, p = fusPt(s, t), n = fusN(s, t); orientBox(new THREE.BoxGeometry(0.5, 0.012, 0.05), formL, p.clone().addScaledVector(n, 0.005), V(1,0,0), n); }
  }
  { const p = fusPt(12.6, -PI/2); add(cyl(0.06,0.07,0.06,12), redL, p.x, p.y-0.02, 0); }
  // ventral blade antennas
  for(const s of [12.9, 13.9]){ const y = bellyY(s, 0); add(box(0.3, 0.03, 0.06, 0.01), darkG, X(s), y, 0); const b = add(box(0.22, 0.22, 0.025, 0.006), darkG, X(s)-0.03, y-0.11, 0); b.rotation.z = -0.3; }
  { const y = intakeBotAt(4.6, 0); add(box(0.2, 0.03, 0.05, 0.01), darkG, X(4.6), y, 0); add(box(0.12, 0.12, 0.02, 0.004), darkG, X(4.62), y-0.07, 0); }
  // ======================= STAGE 4: extra detail =======================
  // nozzle inner petals and actuator rods
  for(const z of NZ){
    for(let k=0;k<16;k++){
      const g = group(X(15.3)+0.02, NY, z); g.rotation.x = (k+0.5)/16*2*PI;
      const p = add(box(0.6, 0.02, 0.12, 0.006), hot, -0.3, 0.37, 0, g); p.rotation.z = 0.06;
    }
    for(let k=0;k<8;k++){
      const g = group(X(15.3)+0.15, NY, z); g.rotation.x = k/8*2*PI + 0.2;
      add(box(0.32, 0.03, 0.03, 0.008), metal, -0.08, 0.455, 0, g);
    }
  }
  // extra fuselage stringers along the spine and lower aft belly
  for(const th of [1.38, -1.2]) for(const t of [th, PI - th]) fusLong(t, 6.0, 14.75);
  for(const th of [0.05]) for(const t of [th, PI - th]) fusLong(t, 2.3, 5.9);
  // extra wing stringers / ribs
  for(const sg of [1,-1]){
    const W = WING[sg];
    for(const side of [1,-1]){
      const L = (z0,u0,z1,u1) => { const n = Math.max(1, Math.round(Math.hypot((z1-z0), (u1-u0)*4)/0.42)); foilLine(W, UP, aZ(z0), u0, aZ(z1), u1, side, n, LW, lineM); };
      L(1.0,0.16,4.2,0.16); L(1.0,0.68,4.6,0.68);
      if(side < 0){ L(2.55,0.09,5.05,0.09); L(2.55,0,2.55,0.09); L(3.8,0,3.8,0.09); }
    }
    // wing underside access panels
    for(const [z,u] of [[1.5,0.42],[2.4,0.4],[3.0,0.62],[3.9,0.45],[4.5,0.6],[1.8,0.64]]){
      const zz = sg*z, x = wingLE(z) - (wingLE(z)-wingTE(z))*u, p = wingPt(x, zz, -1);
      orientBox(new THREE.BoxGeometry(0.4, 0.012, 0.26), panelM, p.clone().add(V(0,-0.003,0)), V(1,0,0), V(0,-1,0));
    }
  }
  // latch strips on every fuselage access panel
  for(const [s, th] of AP) for(const t of [th, PI-th]){
    if(skipF(s, t)) continue;
    const p = fusPt(s+0.12, t), n = fusN(s+0.12, t);
    orientBox(new THREE.BoxGeometry(0.03, 0.016, 0.12), darkG, p.clone().addScaledVector(n, 0.006), V(1,0,0), n);
    const q = fusPt(s-0.12, t), qn = fusN(s-0.12, t);
    orientBox(new THREE.BoxGeometry(0.03, 0.016, 0.12), darkG, q.clone().addScaledVector(qn, 0.006), V(1,0,0), qn);
  }
  // more access panels on the forward fuselage and intake sides
  for(const [s,th] of [[3.7,-0.55],[4.9,-0.2],[5.4,0.3],[6.35,0.25],[14.0,1.0],[11.7,1.2],[9.0,-0.8]]) for(const t of [th, PI-th]){
    if(skipF(s,t)) continue; const p = fusPt(s,t), n = fusN(s,t);
    orientBox(new THREE.BoxGeometry(0.3, 0.012, 0.2), panelM, p.clone().addScaledVector(n, 0.003), V(1,0,0), n);
  }
  for(const [s,th] of [[5.6,0.1],[7.4,0.1],[8.7,-0.3],[6.5,-0.35]]) for(const t of [th, PI-th]){
    const p = intakePt(s,t), n = intakeN(s,t);
    orientBox(new THREE.BoxGeometry(0.34, 0.012, 0.2), panelM, p.clone().addScaledVector(n, 0.003), V(1,0,0), n);
  }
  // fin: more panels
  for(const side of [1,-1]){
    foilLine(FINSEC, ZD, 0.15, 0.2, 0.15, 0.7, side, 3, LW, lineM);
    foilLine(FINSEC, ZD, 0.85, 0.08, 0.85, 0.95, side, 3, LW, lineM);
    const p = foilPt(FINSEC, ZD, 0.35, 0.55, side), n = foilN(FINSEC, ZD, 0.35, 0.55, side);
    orientBox(new THREE.BoxGeometry(0.35, 0.012, 0.25), panelM, p.clone().addScaledVector(n, 0.003), V(1,0,0), n);
  }
  // fuel vent pipe at the fin trailing-edge root and towed-decoy fairing
  { const p = foilPt(FINSEC, ZD, 0.02, 0.97, 1); rod(V(p.x+0.1, p.y+0.12, 0), V(p.x-0.12, p.y+0.12, 0), 0.025, 0.025, darkG, 8); }

  // gear extras: hinges, actuators, brake lines, door struts
  {
    const x = X(5.7), top = intakeBotAt(5.7, 0) + 0.04;
    for(const zz of [-0.24, 0.24]){
      rod(V(X(5.3), top-0.05, zz*0.9), V(X(5.3), top-0.3, zz), 0.012, 0.012, gearM, 6);
      for(const dx of [-0.45, 0, 0.45]) add(box(0.07, 0.05, 0.05, 0.01), darkG, X(5.55)+dx, top-0.01, zz*0.93);
    }
    rod(V(x+0.0, 0.95, 0.06), V(x+0.4, top-0.02, 0.1), 0.02, 0.02, darkG, 6);   // steering actuator
    rod(V(x+0.05, 0.5, 0.08), V(x+0.05, top, 0.08), 0.008, 0.008, black, 5);     // hydraulic line
  }
  for(const sg of [1,-1]){
    const s = 10.65, x = X(s), z = sg*1.66, legZ = z - sg*0.2, wy = wingPt(x, z, -1).y;
    rod(V(x-0.02, 0.5, legZ+sg*0.06), V(x-0.02, wy, legZ+sg*0.06), 0.009, 0.009, black, 5);   // brake line
    rod(V(x+0.2, 1.3, legZ), V(x+0.55, wy+0.02, legZ - sg*0.1), 0.035, 0.035, darkG, 8);     // retraction jack
    for(const dx of [-0.3, 0.3]) add(box(0.08, 0.06, 0.06, 0.01), darkG, X(s-0.1)+dx, bellyY(s-0.1, sg*1.0) - 0.01, sg*1.0);
    rod(V(X(s-0.1), bellyY(s-0.1, sg*1.0)-0.35, sg*1.0), V(X(s-0.1), bellyY(s-0.1, sg*0.75)-0.01, sg*0.75), 0.012, 0.012, gearM, 6);
    for(const dy of [0.85, 1.3]) add(box(0.06, 0.05, 0.05, 0.01), darkG, x+0.05, dy, legZ + sg*0.1);
    add(box(0.25, 0.04, 0.3, 0.01), darkG, x, 0.81, legZ);                     // oleo collar
  }
  // boarding ladder hooked on the port cockpit sill
  {
    const top = canPt(3.4, NC-1, 0.02), zt = top.z - 0.02, zb = zt - 0.75;
    for(const dx of [-0.17, 0.17]){
      rod(V(top.x+dx, 0.02, zb), V(top.x+dx, top.y-0.02, zt), 0.022, 0.022, yellow, 8);
      add(box(0.1, 0.04, 0.12, 0.01), black, top.x+dx, 0.02, zb);
      add(box(0.06, 0.08, 0.1, 0.01), darkG, top.x+dx, top.y-0.02, zt+0.02);
    }
    for(let k=1;k<=8;k++){ const f = k/9; add(box(0.36, 0.03, 0.06, 0.008), darkG, top.x, 0.02+(top.y-0.04)*f, zb + (zt-zb)*f); }
  }
  // wheel chocks with a connecting rope on the mains
  for(const sg of [1,-1]){
    const x = X(10.65), z = sg*1.66;
    for(const d of [1,-1]){
      K.extrude([[x+d*0.38, 0],[x+d*0.62, 0],[x+d*0.62, 0.12],[x+d*0.335, 0.2]].map(p => p), 0.3, yellow, z, undefined, 0.015);
    }
    add(box(1.2, 0.025, 0.025, 0), M(0x8a7a52), x, 0.02, z - sg*0.17);
  }
  // remove-before-flight streamers on the pitots and missile seekers
  for(const sg of [1,-1]){
    const b = fusPt(1.35, sg*0.15);
    const tip = V(b.x+0.4, b.y+0.02, b.z+sg*0.045);
    add(box(0.06, 0.05, 0.05, 0.01), redL, tip.x, tip.y, tip.z);
    add(box(0.015, 0.24, 0.035, 0), redL, tip.x, tip.y-0.14, tip.z);
  }
  // canopy detail: canopy seal strip, de-mist ducts, seat details
  for(const j of [0, NC-1]) for(let s=3.0; s<5.4; s+=0.4) strip(canPt(s, j, 0.0), canPt(s+0.4, j, 0.0), V(0, 0.4, j?-1:1).normalize(), 0.03, 0.02, darkG, 0.01);
  { const sx = X(4.55), yb = fusTopAt(4.55, 0);
    for(const dz of [-0.17, 0.17]) add(box(0.06, 0.45, 0.06, 0.01), darkG, sx+0.0, yb+0.02, dz);   // seat rails
    add(box(0.18, 0.05, 0.3, 0.01), M(0x4b5320), sx+0.05, yb+0.24, 0);                        // harness pack
    add(box(0.3, 0.06, 0.5, 0.01), darkG, X(3.95), fusTopAt(3.95,0)-0.02, 0);                 // instrument panel
  }
  // ======================= STAGE 5: finishing detail =======================
  // wingtip pod panel rings
  for(const sg of [1,-1]) for(const dx of [0.35, 0.95, 1.95]) add(cyl(0.157,0.157,0.02,20), lineM, X(14.05)+dx, WY, sg*5.30).rotation.z = PI/2;
  // nozzle shroud rings
  for(const z of NZ) for(const dx of [0.12, 0.36]) add(cyl(0.468,0.468,0.025,28), darkG, X(15.3)+dx, NY, z).rotation.z = PI/2;
  // wheel hub bolts
  const hubBolts = (x, y, z, rr, n, dz) => { for(let k=0;k<n;k++){ const a = k/n*2*PI; add(cyl(0.018,0.018,0.02,6), darkG, x+Math.cos(a)*rr, y+Math.sin(a)*rr, z+dz).rotation.x = PI/2; } };
  for(const d of [1,-1]) hubBolts(X(5.7), 0.30, 0, 0.11, 6, d*0.093);
  for(const sg of [1,-1]) for(const d of [1,-1]) hubBolts(X(10.65), 0.39, sg*1.66, 0.14, 8, d*0.116);
  // NACA ducts and small scoops on the fuselage
  for(const [s, th] of [[7.0,0.95],[9.9,0.7],[12.0,1.25],[13.3,0.95]]) for(const t of [th, PI-th]){
    const p = fusPt(s, t), n = fusN(s, t);
    orientBox(new THREE.BoxGeometry(0.28, 0.014, 0.09), black, p.clone().addScaledVector(n, 0.002), V(1,0,0), n);
    orientBox(new THREE.BoxGeometry(0.05, 0.02, 0.13), grey, p.clone().addScaledVector(n, 0.006).add(V(-0.15,0,0)), V(1,0,0), n);
  }
  // chaff / flare dispensers under the rear fuselage
  for(const sg of [1,-1]) for(let k=0;k<6;k++){
    const s = 13.15 + (k%3)*0.13, z = sg*(0.85 + Math.floor(k/3)*0.11), y = fusBotAt(s, z);
    add(box(0.11, 0.02, 0.09, 0.005), black, X(s), y + 0.002, z);
  }
  // extra flaperon actuator fairings, dischargers and underside spar line
  for(const sg of [1,-1]){
    for(const z of [2.6, 4.05]){
      const zz = sg*z, te = wingTE(z), c = wingLE(z) - te, xa = te + c*0.25, yy = wingPt(xa, zz, -1).y;
      latheX([[0.02,0],[0.045,0.06],[0.05,0.3],[0.03,c*0.25+0.03],[0.004,c*0.25+0.18]], grey, te-0.08, yy-0.028, zz, 10);
      rod(V(te+0.02, WY, zz+sg*0.2), V(te-0.15, WY, zz+sg*0.2), 0.007, 0.004, darkG, 5);
    }
    foilLine(WING[sg], UP, aZ(1.0), 0.42, aZ(4.8), 0.42, -1, 10, LW, lineM);
  }
  // spine antennas, GPS patch, IFF blades
  { const p = fusPt(10.9, PI/2); add(box(0.24, 0.015, 0.24, 0.005), darkG, p.x, p.y+0.003, 0); }
  for(const [s, th] of [[7.9, PI/2+0.35],[11.6, PI/2-0.35]]){
    const p = fusPt(s, th), n = fusN(s, th);
    orientBox(box(0.26, 0.03, 0.06, 0.008), darkG, p, V(1,0,0), n);
    const b = orientBox(new THREE.BoxGeometry(0.18, 0.16, 0.02), darkG, p.clone().addScaledVector(n, 0.08), V(1,0,0), n);
  }
  { const y = intakeBotAt(7.3, 0); add(box(0.3, 0.03, 0.06, 0.01), darkG, X(7.3), y, 0); add(box(0.2, 0.18, 0.022, 0.005), darkG, X(7.33), y-0.09, 0); }
  // store details: umbilical fairings and suspension lugs on the wing missiles
  for(const sg of [1,-1]){
    for(const [s, z, r, len] of [[11.05, 3.3, 0.089, 1.2],[11.8, 4.25, 0.083, 1.0]]){
      const xc = X(s), yb = wingLowTop(X(s===11.05?11.1:11.9), s===11.05?1.4:1.25, sg*z) - (s===11.05?0.24:0.22) - 0.07;
      add(box(len, 0.025, 0.035, 0.008), darkG, xc, yb - 0.005, sg*z);
      for(const dx of [-0.4, 0.4]) add(box(0.06, 0.03, 0.04, 0.008), darkG, xc+dx, yb, sg*z);
    }
  }
  // tank tail cone stripe and filler, Paveway lugs
  { const xc = X(11.7), yb = Math.max(bellyY(11.0,0), bellyY(12.4,0)) + 0.02 - 0.2 - 0.05 - 0.31;
    add(cyl(0.2,0.2,0.02,18), lineM, xc-1.35, yb, 0).rotation.z = PI/2;
    for(const dx of [-0.25, 0.25]) add(box(0.06, 0.05, 0.05, 0.01), darkG, xc+dx, yb+0.3, 0); }
  function plateRecess(x, z, lx, lz, sg){
    const y = wingPt(x, z, -1).y;
    add(box(lx, 0.02, lz, 0), black, x, y - 0.005, z);
  }
}});
