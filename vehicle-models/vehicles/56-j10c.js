// Chengdu J-10C "Vigorous Dragon" — single-engine canard-delta multirole fighter (PLAAF)
// Built from scratch. Units: metres. +X nose, +Y up, +Z starboard. Parked, gear down.
registerVehicle({ id:'j10c', name:'Chengdu J-10C Vigorous Dragon', nation:'China', role:'Single-engine multirole fighter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const SM = {flatShading:false};
  // ---------- materials (PLAAF light / medium greys) ----------
  const grey   = paint(0x949da2, SM);   // main light grey
  const greyM  = paint(0x8a9398, SM);   // medium grey panels
  const greyL  = paint(0x9da5a9, SM);   // light panels
  const greyD  = paint(0x737b80, SM);   // control surfaces / darker grey
  const radomeM= paint(0x8e9595, SM);
  const seamM  = M(0x6a7175, SM);
  const gapM   = M(0x3e4346, SM);
  const glassM = M(0x4c4426, {roughness:0.22, metalness:0.45, flatShading:false}); // gold-tinted canopy
  const frameM = M(0x5d6468, SM);
  const metal  = M(0x5b5650, {roughness:0.55, metalness:0.35, flatShading:false});
  const metalD = M(0x3a3633, {roughness:0.6, metalness:0.3, flatShading:false});
  const burnt  = M(0x6c6152, {roughness:0.5, metalness:0.4, flatShading:false});
  const chrome = M(0xc4c8ca, {roughness:0.3, metalness:0.6, flatShading:false});
  const gearM  = paint(0xc9cdcf, SM);   // light grey gear legs / wheels
  const hubM   = M(0x9aa0a3, SM);
  const tyreM  = M(0x1c1c1c, SM);
  const darkM  = M(0x262626, SM);
  const team   = mats.team, lamp = mats.lamp;
  const redM   = M(0xa32a1e, SM), greenL = M(0x2f9a4a, SM), whiteM = M(0xe8e8e4, SM);
  const missW  = paint(0xc9ccc9, SM);   // missile white/light grey
  const missG  = paint(0xb9bdbb, SM);
  const tankM  = paint(0x9ba3a7, SM);

  // ---------- small helpers ----------
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function GB(){
    const P = [], I = [];
    return {
      v(x,y,z){ P.push(x,y,z); return P.length/3 - 1; },
      t(a,b,c){ I.push(a,b,c); },
      geo(){
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        const uv = []; for(let i=0;i<P.length;i+=3) uv.push(P[i] + P[i+2]*0.7, P[i+1] + P[i+2]*0.7);
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(I); g.computeVertexNormals(); return g;
      }
    };
  }
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  // cylinder between two points
  function rod(a, b, r, mat, seg=8, r2){
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const m = add(cyl(r2 === undefined ? r : r2, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
    return m;
  }
  function sph(r, mat, x, y, z, sx=1, sy=1, sz=1, seg=14){
    const m = add(new THREE.SphereGeometry(r, seg, Math.max(6, seg>>1)), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
  }
  // lathe solid along +X: profile [[x, r], ...] ascending or descending in x
  function latheX(prof, mat, x, y, z, seg=16){
    if(prof[0][0] > prof[prof.length-1][0]) prof = prof.slice().reverse();
    const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0.0005, p[1]), p[0])), seg);
    g.rotateZ(-Math.PI/2);  // lathe Y axis -> +X ... (rotZ(-90): y->x)
    return add(g, mat, x, y, z);
  }
  // Hermite interpolation over a table [[x, v1, v2...], ...] ascending in x
  function interp(tab){
    const n = tab.length, k = tab[0].length - 1;
    return x => {
      if(x <= tab[0][0]) return tab[0].slice(1);
      if(x >= tab[n-1][0]) return tab[n-1].slice(1);
      let i = 0; while(tab[i+1][0] < x) i++;
      const x0 = tab[i][0], x1 = tab[i+1][0], h = x1 - x0, t = (x - x0)/h;
      const t2 = t*t, t3 = t2*t, h00 = 2*t3-3*t2+1, h10 = t3-2*t2+t, h01 = -2*t3+3*t2, h11 = t3-t2;
      const out = [];
      for(let c=1;c<=k;c++){
        const p0 = tab[i][c], p1 = tab[i+1][c], pm = i>0 ? tab[i-1] : null, pp = i+2<n ? tab[i+2] : null;
        const m0 = pm ? (p1 - pm[c])/(x1 - pm[0]) : (p1 - p0)/h;
        const m1 = pp ? (pp[c] - p0)/(pp[0] - x0) : (p1 - p0)/h;
        out.push(h00*p0 + h10*h*m0 + h01*p1 + h11*h*m1);
      }
      return out;
    };
  }
  // superellipse cross-section point; th = 0 starboard, PI/2 top
  function fpt(s, th, off=0){
    const c = Math.cos(th), sn = Math.sin(th);
    const n = sn >= 0 ? s.nt : s.nb, h = sn >= 0 ? s.ht : s.hb, e = 2/n;
    return [ (s.w+off)*Math.sign(c)*Math.pow(Math.abs(c), e), s.yc + (h+off)*Math.sign(sn)*Math.pow(Math.abs(sn), e) ];
  }
  // loft over x in [x0,x1] and angle [th0,th1]; F(x) -> section
  function loft(F, x0, x1, nx, th0, th1, nth, off, mat, xform){
    const g = GB(), cols = nth + 1;
    for(let i=0;i<=nx;i++){
      const x = x0 + (x1-x0)*i/nx, s = F(x);
      for(let j=0;j<=nth;j++){
        const [z,y] = fpt(s, th0 + (th1-th0)*j/nth, off);
        const p = xform ? xform(x,y,z) : [x,y,z];
        g.v(p[0], p[1], p[2]);
      }
    }
    for(let i=0;i<nx;i++) for(let j=0;j<nth;j++){
      const a = i*cols+j, b = (i+1)*cols+j, c = a+1, d = b+1;
      g.t(a,b,c); g.t(b,d,c);
    }
    return add(g.geo(), mat);
  }
  function capX(F, x, nth, mat, facing){ // flat cap at x, facing +1 (+X) / -1
    const g = GB(), s = F(x), c0 = g.v(x, s.yc, 0), ring = [];
    for(let j=0;j<nth;j++){ const [z,y] = fpt(s, j/nth*Math.PI*2); ring.push(g.v(x,y,z)); }
    for(let j=0;j<nth;j++){ const a = ring[j], b = ring[(j+1)%nth]; if(facing > 0) g.t(c0, b, a); else g.t(c0, a, b); }
    return add(g.geo(), mat);
  }
  // ---------- thin lifting surfaces ----------
  const thk = u => 5*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
  // pf: {s0,s1,le0,te0,le1,te1}; fr: {y, z, D:[dy,dz], N:[ny,nz]}
  function surfPt(pf, fr, tr, u, s, side, off=0){
    const f = (s - pf.s0)/(pf.s1 - pf.s0);
    const le = pf.le0 + (pf.le1 - pf.le0)*f, te = pf.te0 + (pf.te1 - pf.te0)*f;
    const x = le + (te - le)*u, t = side*(thk(u)*(le - te)*tr + off);
    return [x, fr.y + s*fr.D[0] + t*fr.N[0], fr.z + s*fr.D[1] + t*fr.N[1]];
  }
  function surf(pf, fr, tr, mat, o={}){
    const u0 = o.u0 ?? 0, u1 = o.u1 ?? 1, sa = o.sa ?? pf.s0, sb = o.sb ?? pf.s1, off = o.off || 0;
    const nu = o.nu || 14, nv = o.nv || 6, sides = o.sides || [1,-1];
    const hand = fr.D[1]*fr.N[0] - fr.D[0]*fr.N[1];
    const g = GB();
    const us = []; for(let i=0;i<=nu;i++){ const k = o.lin ? i/nu : (1 - Math.cos(Math.PI*i/nu))/2; us.push(u0 + (u1-u0)*k); }
    const grid = {};
    for(const side of sides){
      const base = [];
      for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){
        const p = surfPt(pf, fr, tr, us[i], sa + (sb-sa)*j/nv, side, off); base.push(g.v(p[0],p[1],p[2]));
      }
      grid[side] = base;
      const normal = (side > 0) === (hand > 0);
      for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){
        const a = base[j*(nu+1)+i], b = base[j*(nu+1)+i+1], c = base[(j+1)*(nu+1)+i], d = base[(j+1)*(nu+1)+i+1];
        if(normal){ g.t(a,b,c); g.t(b,d,c); } else { g.t(a,c,b); g.t(b,c,d); }
      }
    }
    if(o.close){ // trailing edge strip and tip cap, both windings with own vertices
      const quad = (p1,p2,p3,p4) => { for(const w of [0,1]){ const a=g.v(...p1), b=g.v(...p2), c=g.v(...p3), d=g.v(...p4); if(w){ g.t(a,b,c); g.t(a,c,d); } else { g.t(a,c,b); g.t(a,d,c); } } };
      for(let j=0;j<nv;j++){
        const s1 = sa + (sb-sa)*j/nv, s2 = sa + (sb-sa)*(j+1)/nv;
        quad(surfPt(pf,fr,tr,u1,s1,1,off), surfPt(pf,fr,tr,u1,s2,1,off), surfPt(pf,fr,tr,u1,s2,-1,off), surfPt(pf,fr,tr,u1,s1,-1,off));
      }
      for(let i=0;i<nu;i++){
        quad(surfPt(pf,fr,tr,us[i],sb,1,off), surfPt(pf,fr,tr,us[i+1],sb,1,off), surfPt(pf,fr,tr,us[i+1],sb,-1,off), surfPt(pf,fr,tr,us[i],sb,-1,off));
      }
    }
    return add(g.geo(), mat);
  }

  // =====================================================================
  // FUSELAGE
  // =====================================================================
  // [x, yc, w, ht, hb, nt, nb]
  const FT = interp([
    [-7.75, 2.30, .55, .55, .55, 2.0, 2.0],
    [-7.0,  2.30, .61, .59, .59, 2.0, 2.2],
    [-6.0,  2.28, .67, .61, .63, 2.0, 2.4],
    [-4.5,  2.26, .75, .62, .69, 2.2, 2.6],
    [-3.0,  2.25, .81, .62, .74, 2.2, 2.8],
    [-1.5,  2.25, .85, .62, .78, 2.2, 2.8],
    [ 0.0,  2.25, .87, .62, .80, 2.2, 2.8],
    [ 1.5,  2.25, .85, .62, .78, 2.2, 2.8],
    [ 3.0,  2.25, .79, .61, .68, 2.2, 2.5],
    [ 4.2,  2.25, .71, .62, .60, 2.1, 2.2],
    [ 5.2,  2.24, .65, .62, .58, 2.0, 2.1],
    [ 6.2,  2.22, .57, .55, .52, 2.0, 2.0],
    [ 7.0,  2.20, .45, .44, .42, 2.0, 2.0],
    [ 7.7,  2.19, .29, .29, .28, 2.0, 2.0],
    [ 8.2,  2.18, .12, .12, .12, 2.0, 2.0],
    [ 8.45, 2.18, .012,.012,.012,2.0, 2.0],
  ]);
  const F = x => { const a = FT(x); return {yc:a[0], w:a[1], ht:a[2], hb:a[3], nt:a[4], nb:a[5]}; };
  const onF = (x, th, off=0) => { const [z,y] = fpt(F(x), th, off); return V(x,y,z); };
  const HALF = Math.PI/2;
  loft(F, -7.75, 6.35, 80, -HALF, 1.5*Math.PI, 36, 0, grey);           // main fuselage
  loft(F, 6.35, 8.45, 16, -HALF, 1.5*Math.PI, 36, 0, radomeM);         // radome
  capX(F, -7.75, 36, metalD, -1);
  loft(F, 6.33, 6.39, 1, -HALF, 1.5*Math.PI, 36, 0.006, seamM);        // radome joint ring
  loft(F, 7.6, 7.64, 1, -HALF, 1.5*Math.PI, 30, 0.004, seamM);         // radome lightning strip ring

  // ---------- intake trunk (DSI chin intake, raked lip) ----------
  const IT = interp([
    [-3.6, 1.86, .70, .20],
    [-2.5, 1.70, .77, .30],
    [-1.0, 1.58, .81, .36],
    [ 0.5, 1.50, .82, .40],
    [ 2.0, 1.45, .78, .42],
    [ 3.5, 1.43, .71, .42],
    [ 4.65,1.42, .63, .40],
  ]);
  const IF = x => { const a = IT(x); return {yc:a[0], w:a[1], ht:a[2], hb:a[2], nt:3.4, nb:3.6}; };
  const rake = (x,y,z) => x > 4.5 ? [x + (1.42 - y)*0.38, y, z] : [x,y,z];
  loft(IF, -3.6, 4.65, 40, -HALF, 1.5*Math.PI, 32, 0, grey, rake);
  loft(IF, 4.55, 4.66, 1, -HALF, 1.5*Math.PI, 32, 0.022, greyM, rake);   // intake lip
  // dark duct face
  { const g = GB(), s = IF(4.6), ring = []; const ctr = rake(4.6, s.yc, 0), c0 = g.v(...ctr);
    for(let j=0;j<32;j++){ const [z,y] = fpt(s, j/32*Math.PI*2, -0.012); ring.push(g.v(...rake(4.6,y,z))); }
    for(let j=0;j<32;j++) g.t(c0, ring[(j+1)%32], ring[j]);
    add(g.geo(), darkM); }
  { const duct = loft(IF, 4.52, 4.66, 1, -HALF, 1.5*Math.PI, 32, -0.01, darkM.clone(), rake); duct.material.side = THREE.DoubleSide; }
  sph(1, grey, 4.9, 1.70, 0, 0.75, 0.13, 0.42, 20);                     // DSI bump
  // compressor face hint (dark disc + hub inside the duct)

  // ---------- canopy ----------
  const CT = interp([
    [2.95, 2.74, .20, .05],
    [3.3,  2.66, .36, .26],
    [3.9,  2.60, .50, .45],
    [4.5,  2.57, .55, .52],
    [5.1,  2.58, .55, .45],
    [5.6,  2.60, .49, .26],
    [5.98, 2.63, .30, .02],
  ]);
  const CF = x => { const a = CT(x); return {yc:a[0], w:a[1], ht:a[2], hb:a[2], nt:2.3, nb:2.3}; };
  loft(CF, 3.1, 5.62, 28, 0, Math.PI, 24, 0, glassM);
  { const g = GB(), sc = CF(5.655), c0 = g.v(5.655, sc.yc - 0.02, 0), ring = [];   // windscreen front closure
    for(let j=0;j<=20;j++){ const [z,y] = fpt(sc, -0.03 + (Math.PI+0.06)*j/20, 0.014); ring.push(g.v(5.655, y, z)); }
    for(let j=0;j<20;j++) g.t(c0, ring[j+1], ring[j]);
    add(g.geo(), frameM); }
  for(const xb of [5.28, 3.55]) loft(CF, xb-0.035, xb+0.035, 1, -0.02, Math.PI+0.02, 24, 0.014, frameM);  // bows
  loft(CF, 5.5, 5.66, 2, -0.03, Math.PI+0.03, 20, 0.014, frameM);     // windscreen base frame
  loft(CF, 3.15, 5.95, 20, -0.03, 0.08, 2, 0.012, frameM);              // sills
  loft(CF, 3.15, 5.95, 20, Math.PI-0.08, Math.PI+0.03, 2, 0.012, frameM);
  // dorsal spine behind canopy
  const ST = interp([
    [-3.9, 2.80, .17, .07],
    [-2.0, 2.79, .22, .13],
    [ 0.0, 2.75, .26, .18],
    [ 2.0, 2.68, .32, .25],
    [ 3.25,2.60, .43, .36],
    [ 3.5, 2.60, .43, .33],
  ]);
  const SF = x => { const a = ST(x); return {yc:a[0], w:a[1], ht:a[2], hb:a[2], nt:2.2, nb:2.2}; };
  loft(SF, -3.9, 3.5, 30, 0, Math.PI, 16, 0, grey);
  capX(SF, 3.5, 16, frameM, 1);

  // =====================================================================
  // WINGS, CANARDS, TAILS
  // =====================================================================
  const WP = {s0:.45, s1:4.875, le0:2.1, te0:-5.4, le1:-3.98, te1:-5.3};
  const WTR = 0.045, dih = -0.0175;
  const WF = sg => ({y:1.85, z:0, D:[dih, sg*Math.sqrt(1-dih*dih)], N:[Math.sqrt(1-dih*dih), -sg*dih]});
  const CP = {s0:.5, s1:2.7, le0:4.25, te0:2.35, le1:1.11, te1:0.65};
  const CTR = 0.04;
  const CFR = sg => ({y:2.22, z:0, D:[0, sg], N:[1, 0]});
  const FP = {s0:0, s1:2.6, le0:-3.5, te0:-7.75, le1:-6.6, te1:-7.95};
  const FTR = 0.05, FFR = {y:2.7, z:0, D:[1,0], N:[0,1]};
  const VP = {s0:0, s1:0.78, le0:-5.6, te0:-7.3, le1:-6.45, te1:-7.42};
  const VFR = sg => ({y:1.82, z:sg*0.30, D:[-0.866, sg*0.5], N:[0.5, -sg*0.866]});
  for(const sg of [1,-1]){
    surf(WP, WF(sg), WTR, grey, {nu:16, nv:8, close:true});
    surf(CP, CFR(sg), CTR, grey, {nu:12, nv:5, close:true});
    surf(VP, VFR(sg), 0.06, grey, {nu:8, nv:3, close:true});
  }
  surf(FP, FFR, FTR, grey, {nu:14, nv:8, close:true});
  // fin-tip ECM / RWR fairing
  latheX([[-6.45,0],[-6.55,.07],[-6.8,.12],[-7.6,.13],[-8.05,.10],[-8.25,0]], grey, 0, 5.3, 0, 14);


  // =====================================================================
  // LANDING GEAR
  // =====================================================================
  function wheel(x, y, z, r, w, nTread){
    const prof = [[r*.58,-w/2],[r*.86,-w/2],[r*.95,-w*.43],[r*.99,-w*.28],[r*.99,w*.28],[r*.95,w*.43],[r*.86,w/2],[r*.58,w/2]];
    const tg = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 28); tg.rotateX(Math.PI/2);
    add(tg, tyreM, x, y, z);
    const hub = add(cyl(r*.6, r*.6, w*1.04, 18), hubM, x, y, z); hub.rotation.x = Math.PI/2;
    for(const sd of [1,-1]){
      const cap = add(cyl(r*.26, r*.3, 0.03, 12), gearM, x, y, z + sd*(w*.52+0.012)); cap.rotation.x = Math.PI/2;
      for(let k=0;k<5;k++){ const a = (k+0.5)/5*Math.PI*2; const sp = add(box(r*0.3, 0.03, 0.02, 0.005), gearM, x + Math.cos(a)*r*0.43, y + Math.sin(a)*r*0.43, z + sd*(w*.52+0.005)); sp.rotation.z = a; }
      for(let k=0;k<6;k++){ const a = k/6*Math.PI*2; const b = add(cyl(0.014,0.014,0.025,6), metalD, x + Math.cos(a)*r*.42, y + Math.sin(a)*r*.42, z + sd*(w*.52+0.01)); b.rotation.x = Math.PI/2; }
    }
    for(let k=0;k<nTread;k++){
      const a = -Math.PI/2 + k/nTread*Math.PI*2;
      const t = add(box(0.024, 2*Math.PI*r/nTread*0.55, w*0.8, 0.006), tyreM, x + Math.cos(a)*(r - 0.0115), y + Math.sin(a)*(r - 0.0115), z);
      t.rotation.z = a;
    }
  }
  // --- main gear ---
  const MX = -1.8, MR = 0.38, MW = 0.24;
  for(const sg of [1,-1]){
    const zl = sg*1.30, zw = sg*1.52;
    wheel(MX, MR, zw, MR, MW, 40);
    rod(V(MX, MR, zl), V(MX, MR, zw - sg*0.1), 0.055, chrome, 10);                   // axle
    add(box(0.2, 0.2, 0.16), gearM, MX, MR + 0.04, zl);                               // knuckle
    rod(V(MX, MR+0.12, zl), V(MX, 1.0, zl), 0.065, chrome, 12);                       // oleo piston
    rod(V(MX, 0.95, zl), V(MX, 1.80, zl), 0.09, gearM, 12);                           // main strut
    add(cyl(0.11,0.11,0.06,12), gearM, MX, 0.98, zl);                                  // gland nut
    rod(V(MX, 1.25, zl), V(MX, 1.50, sg*0.80), 0.04, gearM, 8);                       // side brace
    rod(V(MX, 1.55, zl), V(MX-0.9, 1.72, sg*1.05), 0.035, gearM, 8);                  // retraction jack
    rod(V(MX, 1.40, zl), V(MX+0.85, 1.74, sg*1.20), 0.035, gearM, 8);                 // drag brace
  }
  // --- nose gear ---
  const NX = 2.75, NR = 0.28, NW = 0.18;
  wheel(NX, NR, 0, NR, NW, 32);
  for(const sd of [1,-1]) add(box(0.16, 0.42, 0.035), gearM, NX, NR + 0.17, sd*0.115);  // fork
  add(box(0.2, 0.08, 0.27), gearM, NX, NR + 0.38, 0);                                    // fork crown
  rod(V(NX, NR+0.38, 0), V(NX+0.02, 0.78, 0), 0.05, chrome, 10);
  rod(V(NX+0.02, 0.72, 0), V(NX+0.05, 1.12, 0), 0.07, gearM, 12);
  rod(V(NX+0.04, 0.95, 0), V(NX+0.75, 1.10, 0), 0.03, gearM, 8);                       // drag brace

  // =====================================================================
  // ENGINE NOZZLE (WS-10 style, petals)
  // =====================================================================
  const NYC = 2.30;
  latheX([[-7.70,0],[-7.70,.565],[-7.80,.57],[-7.96,.56],[-7.96,0]], burnt, 0, NYC, 0, 28);   // nozzle base ring
  for(let k=0;k<20;k++){                                                                    // outer petals
    const a = k/20*Math.PI*2, g = group(-8.2, NYC, 0); g.rotation.x = a;
    const p = add(box(0.54, 0.024, 0.165, 0.008), k%2 ? metal : burnt, 0, 0.523, 0, g); p.rotation.z = Math.atan2(0.07, 0.5);
    const ac = add(box(0.3, 0.03, 0.03, 0.006), metalD, 0.12, 0.556, 0, g); ac.rotation.z = Math.atan2(0.07, 0.5);  // actuator rib
  }
  { const liner = add(new THREE.CylinderGeometry(0.47, 0.5, 0.9, 24, 1, true), metalD, -8.0, NYC, 0); liner.rotation.z = Math.PI/2; liner.material = metalD.clone(); liner.material.side = THREE.DoubleSide; }
  latheX([[-7.62,0],[-7.62,.49],[-7.64,.49],[-7.64,0]], darkM, 0, NYC, 0, 24);             // flameholder back wall
  latheX([[-7.95,0],[-7.68,.16],[-7.64,.17],[-7.64,0]], metal, 0, NYC, 0, 16);              // tail cone
  for(const rr of [0.25, 0.38]){ const t = add(new THREE.TorusGeometry(rr, 0.018, 6, 28), burnt, -7.70, NYC, 0); t.rotation.y = Math.PI/2; }  // AB rings
  for(let k=0;k<10;k++){ const a = k/10*Math.PI*2; const sp = add(box(0.03, 0.30, 0.025, 0.005), burnt, -7.68, NYC + Math.cos(a)*0.32, Math.sin(a)*0.32); sp.rotation.x = -a; }   // spray bars
  // drag-chute housing at fin base
  latheX([[-7.25,0],[-7.3,.08],[-7.45,.16],[-8.3,.16],[-8.38,.12],[-8.42,0]], grey, 0, 2.93, 0, 16);
  add(box(0.05, 0.22, 0.24, 0.01), seamM, -8.0, 2.93, 0);

  // =====================================================================
  // GEAR DOORS AND DETAIL
  // =====================================================================
  for(const sg of [1,-1]){
    // main leg door (outboard of strut), linked to strut
    const d = add(box(0.95, 0.95, 0.03, 0.01), grey, MX + 0.05, 1.25, sg*1.43); d.rotation.x = sg*0.06;
    for(const yy of [0.95, 1.55]) rod(V(MX, yy, sg*1.30), V(MX, yy, sg*1.42), 0.02, gearM, 6);
    // fuselage bay door hanging from the trunk side
    const bd = add(box(1.4, 0.55, 0.03, 0.01), grey, MX + 0.1, 1.30, sg*0.96); bd.rotation.x = -sg*0.12;
    rod(V(MX+0.1, 1.55, sg*0.93), V(MX+0.1, 1.48, sg*0.80), 0.025, gearM, 6);
    // torque links (V at front of strut)
    const tl1 = add(box(0.06, 0.26, 0.05, 0.01), chrome, MX + 0.09, 0.82, sg*1.30); tl1.rotation.z = 0.5;
    const tl2 = add(box(0.06, 0.26, 0.05, 0.01), gearM, MX + 0.09, 0.60, sg*1.30); tl2.rotation.z = -0.5;
    rod(V(MX+0.03, 0.70, sg*1.30), V(MX+0.15, 0.70, sg*1.30), 0.02, steel(), 6);
    // brake line down the leg
    rod(V(MX-0.1, 0.45, sg*1.36), V(MX-0.1, 1.75, sg*1.36), 0.012, darkM, 5);
    add(box(0.12, 0.12, 0.08, 0.01), metalD, MX - 0.02, MR, sg*(1.52 - 0.15));               // brake unit
  }
  function steel(){ return mats.steel; }
  // nose gear: doors, torque links, taxi lights
  for(const sd of [1,-1]){
    const d = add(box(0.85, 0.36, 0.03, 0.01), grey, NX + 0.6, 0.86, sd*0.24); d.rotation.x = -sd*0.08;
    rod(V(NX+0.55, 1.03, sd*0.24), V(NX+0.55, 1.03, sd*0.15), 0.02, gearM, 6);
  }
  const ntl1 = add(box(0.05, 0.2, 0.04, 0.01), chrome, NX - 0.07, 0.83, 0); ntl1.rotation.z = -0.45;
  const ntl2 = add(box(0.05, 0.2, 0.04, 0.01), gearM, NX - 0.07, 0.68, 0); ntl2.rotation.z = 0.45;
  add(box(0.08, 0.06, 0.24, 0.01), gearM, NX + 0.08, 0.95, 0);                                    // light bracket
  for(const sd of [1,-1]){ const lt = add(cyl(0.045, 0.05, 0.06, 10), lamp, NX + 0.14, 0.95, sd*0.09); lt.rotation.z = Math.PI/2;
    const rim = add(cyl(0.055, 0.055, 0.05, 10), metalD, NX + 0.10, 0.95, sd*0.09); rim.rotation.z = Math.PI/2; }
  rod(V(NX+0.02, 0.6, 0.05), V(NX+0.05, 1.1, 0.05), 0.01, darkM, 5);

  // =====================================================================
  // STORES: 2x 1100 L tanks, 4x PL-15, 2x PL-10
  // =====================================================================
  const wFr = WF(1);
  function wingY(x, z, side){
    const s = Math.abs(z)/wFr.D[1], f = (s - WP.s0)/(WP.s1 - WP.s0);
    const le = WP.le0 + (WP.le1 - WP.le0)*f, te = WP.te0 + (WP.te1 - WP.te0)*f;
    const u = Math.min(1, Math.max(0, (le - x)/(le - te)));
    return surfPt(WP, wFr, WTR, u, s, side)[1];
  }
  function pylonProfile(x0, x1, yTop, yBot, z, w, mat){
    const pts = [[x0, yTop],[x0 + 0.05, yBot + 0.12],[x0 - 0.12, yBot],[x1 + 0.3, yBot],[x1 - 0.05, yBot + 0.1],[x1 - 0.12, yTop]];
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, {depth:w - 0.02, bevelEnabled:true, bevelThickness:0.01, bevelSize:0.01, bevelSegments:1});
    g.translate(0, 0, -(w - 0.02)/2);
    return add(g, mat, 0, 0, z);
  }
  function fin(x, y, z, a, pts, th, mat){
    const g = group(x, y, z); g.rotation.x = a;
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false}); geo.translate(0, 0, -th/2);
    return add(geo, mat, 0, 0, 0, g);
  }
  // PL-15 long-range AAM: nose at xn, axis at (y, z)
  function pl15(xn, y, z){
    const L = 3.99, r = 0.103;
    latheX([[xn,0],[xn-0.08,.035],[xn-0.25,.075],[xn-0.5,r],[xn-L+0.05,r],[xn-L,.085],[xn-L,0]], missW, 0, y, z, 16);
    for(const bx of [xn-0.52, xn-1.6, xn-3.3]){ const b = add(cyl(r+0.004, r+0.004, 0.035, 16), missG, bx, y, z); b.rotation.z = Math.PI/2; }
    for(let k=0;k<4;k++){
      const a = Math.PI/4 + k*Math.PI/2;
      fin(0, y, z, a, [[xn-L+0.05, r-0.01],[xn-L+0.42, r-0.01],[xn-L+0.25, r+0.13],[xn-L+0.06, r+0.13]], 0.012, missG);   // tail control fins
      fin(0, y, z, a, [[xn-1.75, r-0.01],[xn-0.9, r-0.01],[xn-1.05, r+0.035],[xn-1.7, r+0.035]], 0.01, missG);          // body strakes
    }
    latheX([[xn-L-0.02,0],[xn-L-0.02,.06],[xn-L+0.01,.06],[xn-L+0.01,0]], metalD, 0, y, z, 12);                         // motor nozzle
    for(const hx of [xn-1.4, xn-2.9]) add(box(0.08, 0.05, 0.04, 0.01), metalD, hx, y + r + 0.015, z);                   // hooks
    add(box(0.9, 0.035, 0.05, 0.012), missG, xn - 2.1, y + r, z);                                                         // umbilical fairing
  }
  // PL-10 short-range AAM
  function pl10(xn, y, z){
    const L = 3.0, r = 0.08;
    latheX([[xn,0],[xn-0.01,.04],[xn-0.06,.07],[xn-0.12,r],[xn-L,r],[xn-L,0]], missW, 0, y, z, 16);
    sph(0.06, glassM, xn - 0.04, y, z, 1, 1, 1, 10);                                                                     // IR seeker dome
    for(const bx of [xn-0.14, xn-0.75]){ const b = add(cyl(r+0.004, r+0.004, 0.03, 16), missG, bx, y, z); b.rotation.z = Math.PI/2; }
    for(let k=0;k<4;k++){
      const a = Math.PI/4 + k*Math.PI/2;
      fin(0, y, z, a, [[xn-L+0.04, r-0.01],[xn-L+0.36, r-0.01],[xn-L+0.2, r+0.11],[xn-L+0.05, r+0.11]], 0.01, missG);     // tail fins
      fin(0, y, z, a, [[xn-2.3, r-0.01],[xn-0.55, r-0.01],[xn-0.75, r+0.03],[xn-2.2, r+0.03]], 0.008, missG);            // long strakes
    }
    latheX([[xn-L-0.02,0],[xn-L-0.02,.05],[xn-L+0.01,.05],[xn-L+0.01,0]], metalD, 0, y, z, 12);
    for(const hx of [xn-1.1, xn-2.1]) add(box(0.07, 0.04, 0.035, 0.01), metalD, hx, y + r + 0.012, z);
  }
  function rail(x0, x1, y, z){ // launch rail hanging under a pylon, its top at y
    add(box(x0 - x1, 0.07, 0.085, 0.015), greyM, (x0 + x1)/2, y - 0.035, z);
    add(box(x0 - x1 - 0.06, 0.02, 0.11, 0.006), metalD, (x0 + x1)/2, y - 0.075, z);
    add(box(0.12, 0.05, 0.09, 0.012), greyM, x0 - 0.06, y - 0.04, z);           // nose fairing
  }
  function tank(xn, y, z){ // 1100 L drop tank
    const L = 4.3, r = 0.3;
    latheX([[xn,0],[xn-0.08,.07],[xn-0.4,.19],[xn-1.0,.28],[xn-1.6,r],[xn-2.8,r],[xn-3.6,.24],[xn-4.15,.1],[xn-L,0]], tankM, 0, y, z, 20);
    for(const bx of [xn-1.6, xn-2.8]){ const b = add(cyl(r+0.006, r+0.006, 0.04, 20), seamM, bx, y, z); b.rotation.z = Math.PI/2; }
    add(cyl(0.04, 0.04, 0.03, 8), metalD, xn - 2.2, y + r, z);                    // filler cap
    for(let k=0;k<3;k++){ fin(0, y, z, k*Math.PI*2/3 + Math.PI, [[xn-L+0.15, 0.06],[xn-L+0.6, 0.15],[xn-L+0.5, 0.3],[xn-L+0.25, 0.3]], 0.015, tankM); }
    return {top: y + r};
  }
  for(const sg of [1,-1]){
    // inner wing: drop tank
    { const z = sg*2.05, x0 = -0.75, x1 = -2.95, yb = Math.min(wingY(x0,z,-1), wingY(x1,z,-1)) - 0.22;
      pylonProfile(x0, x1, 1.83, yb, z, 0.13, greyM);
      const ty = yb - 0.3 - 0.005; tank(0.3, ty, z);
      for(const bx of [x0 - 0.25, x1 + 0.35]) for(const sd of [1,-1]) rod(V(bx, yb + 0.02, z + sd*0.05), V(bx, ty + 0.2, z + sd*0.2), 0.018, metalD, 6);   // sway braces
    }
    // mid wing: PL-15
    { const z = sg*3.0, x0 = -1.7, x1 = -3.55, yb = Math.min(wingY(x0,z,-1), wingY(x1,z,-1)) - 0.17;
      pylonProfile(x0, x1, 1.80, yb, z, 0.11, greyM);
      rail(x0 + 0.1, x1 - 0.1, yb + 0.005, z);
      pl15(-0.85, yb - 0.09 - 0.103 - 0.015, z);
    }
    // outer wing: PL-10
    { const z = sg*3.95, x0 = -3.0, x1 = -4.45, yb = Math.min(wingY(x0,z,-1), wingY(x1,z,-1)) - 0.14;
      pylonProfile(x0, x1, 1.78, yb, z, 0.10, greyM);
      rail(x0 + 0.15, x1 - 0.05, yb + 0.005, z);
      pl10(-2.0, yb - 0.09 - 0.08 - 0.012, z);
    }
    // fuselage station under the intake trunk: PL-15
    { const z = sg*0.60, x0 = 1.9, x1 = -0.5;
      pylonProfile(x0, x1, 1.25, 1.03, z, 0.11, greyM);
      rail(x0 + 0.1, x1 - 0.1, 1.035, z);
      pl15(2.35, 1.035 - 0.09 - 0.103 - 0.015, z);
    }
  }

  // =====================================================================
  // SENSORS, PROBES, ANTENNAS, LIGHTS
  // =====================================================================
  { const p = onF(6.05, 1.2, 0.0); add(cyl(0.12, 0.13, 0.08, 14), greyM, p.x, p.y + 0.02, p.z); sph(0.1, glassM, p.x, p.y + 0.08, p.z, 1, 1, 1, 14); }   // IRST
  // fixed refuelling probe, starboard side ahead of cockpit
  { const a = onF(4.4, 0.62, 0), b = onF(6.5, 0.62, 0);
    rod(V(4.3, a.y, a.z - 0.06), V(6.4, b.y, b.z - 0.04), 0.075, grey, 12, 0.06);
    rod(V(6.3, b.y + 0.01, b.z - 0.02), V(7.15, b.y + 0.04, b.z + 0.03), 0.04, grey, 10, 0.035);
    const tip = add(cyl(0.05, 0.03, 0.12, 10), metal, 7.2, b.y + 0.04, b.z + 0.035); tip.rotation.z = Math.PI/2; }
  // pitot / AoA probes on the radome sides
  for(const sd of [1,-1]){ const p = onF(7.0, sd > 0 ? 0.25 : Math.PI - 0.25, 0); const q = V(7.55, p.y + 0.02, p.z + sd*0.12);
    rod(p, q, 0.016, metal, 6); add(cyl(0.022, 0.022, 0.03, 8), metalD, p.x, p.y, p.z).rotation.z = Math.PI/2; }
  // missile approach warning sensors (nose sides, tail)
  for(const sd of [1,-1]){
    for(const [x, th] of [[6.1, -0.15], [-6.9, 0.35]]){ const p = onF(x, sd > 0 ? th : Math.PI - th, 0); sph(0.075, glassM, p.x, p.y, p.z, 1, 1, 1, 10); add(cyl(0.09, 0.09, 0.04, 12), greyM, p.x, p.y, p.z).rotation.x = Math.PI/2; }
  }
  // blade antennas on spine and belly (with bases)
  for(const [x, top] of [[1.2, 1], [-1.6, 1], [-0.2, 0], [1.6, 0]]){
    const y = top ? ST(x)[0] + ST(x)[2] : IT(x)[0] - IT(x)[2], d = top ? 1 : -1;
    add(box(0.32, 0.04, 0.12, 0.01), greyM, x, y + d*0.005, 0);
    const bl = add(box(0.26, 0.28, 0.025, 0.008), darkM, x - 0.04, y + d*0.15, 0); bl.rotation.z = d*0.35;
  }
  // anti-collision lights
  { const y = ST(-0.8)[0] + ST(-0.8)[2]; add(cyl(0.06, 0.07, 0.03, 10), greyM, -0.8, y, 0); sph(0.045, redM, -0.8, y + 0.025, 0, 1, 0.7, 1, 8); }
  { const y = IT(-2.2)[0] - IT(-2.2)[2]; add(cyl(0.06, 0.07, 0.03, 10), greyM, -2.2, y, 0); sph(0.045, redM, -2.2, y - 0.025, 0, 1, 0.7, 1, 8); }

  // =====================================================================
  // SURFACE DETAIL: control surfaces, panel lines, panels, markings
  // =====================================================================
  const OFFP = 0.003, OFFS = 0.006, OFFB = 0.009;
  const pick = a => a[Math.floor(rnd()*a.length)];
  // --- fuselage helpers ---
  const fseam = (Fn, x, th0, th1, mat=seamM, w=0.014) => loft(Fn, x - w/2, x + w/2, 1, th0, th1, Math.max(2, Math.round((th1-th0)*8)), OFFS, mat);
  const fline = (Fn, x0, x1, th, mat=seamM, r=0.8) => { const d = 0.007/r; return loft(Fn, x0, x1, Math.max(1, Math.round((x1-x0)*2)), th - d, th + d, 1, OFFS, mat); };
  const fpatch = (Fn, x0, x1, th0, th1, mat, off=OFFP) => loft(Fn, x0, x1, Math.max(1, Math.round((x1-x0)*2)), th0, th1, Math.max(2, Math.round((th1-th0)*6)), off, mat);
  const inTrunk = x => x < 4.7 && x > -3.7;
  const inCanopy = x => x > 2.85 && x < 6.05;
  const inSpine = x => x > -3.95 && x < 3.5;
  const PI = Math.PI;
  // frames (circumferential panel lines)
  const frames = [];
  for(let x = 7.9; x > -7.6; x -= 0.42) frames.push(+x.toFixed(3));
  for(const x of frames){
    const top = inCanopy(x) ? 0.5 : (inSpine(x) || (x < -3.4) ? 1.12 : 1.5);
    if(x < 6.3){
      const mid = top > 0.6 ? 0.55 : top;
      fseam(F, x, 0.04, mid); fseam(F, x, PI - mid, PI - 0.04);
      if(top > 0.6){ fseam(F, x, mid + 0.03, top); fseam(F, x, PI - top, PI - mid - 0.03); }
      if(!inTrunk(x)){ fseam(F, x, -1.45, -0.05); fseam(F, x, PI + 0.05, PI + 1.45); }
    }
    if(x < 4.4 && x > -3.2){ fseam(IF, x, -1.35, -0.5); fseam(IF, x, -0.47, 0.25); fseam(IF, x, PI - 0.25, PI + 0.47); fseam(IF, x, PI + 0.5, PI + 1.35); }
  }
  // longitudinal panel lines, broken at every frame
  for(let i=0;i<frames.length-1;i++){
    const xa = frames[i+1] + 0.01, xb = frames[i] - 0.01, xm = (xa + xb)/2;
    if(xb > 6.3) continue;
    const ths = [0.5];
    if(!inCanopy(xm)) ths.push(1.0);
    if(!inTrunk(xm)) ths.push(-0.55);
    for(const th of ths){ fline(F, xa, xb, th); fline(F, xa, xb, PI - th); }
    if(xm < 4.4 && xm > -3.2){ fline(IF, xa, xb, -0.95, seamM, 0.7); fline(IF, xa, xb, PI + 0.95, seamM, 0.7); }
  }
  // tone panels on fuselage and trunk
  for(let i=0;i<frames.length-1;i++){
    const xa = frames[i+1] + 0.03, xb = frames[i] - 0.03, xm = (xa + xb)/2;
    if(xb > 6.3) continue;
    for(const sd of [0, 1]){
      const map = th => sd ? PI - th : th;
      if(rnd() < 0.55){ const a = 0.08 + rnd()*0.12; const t0 = map(a), t1 = map(0.47); fpatch(F, xa, xb, Math.min(t0,t1), Math.max(t0,t1), pick([greyM, greyL, greyM])); }
      if(!inCanopy(xm) && rnd() < 0.5){ const t0 = map(0.53), t1 = map(0.97); fpatch(F, xa, xb, Math.min(t0,t1), Math.max(t0,t1), pick([greyL, greyM])); }
      if(!inTrunk(xm) && rnd() < 0.6){ const t0 = map(-0.52), t1 = map(-0.08); fpatch(F, xa, xb, Math.min(t0,t1), Math.max(t0,t1), pick([greyM, greyL])); }
      if(xm < 4.4 && xm > -3.2 && rnd() < 0.5){ const t0 = map(-0.92), t1 = map(-0.5); fpatch(IF, xa, xb, Math.min(t0,t1), Math.max(t0,t1), pick([greyM, greyL])); }
    }
  }
  // small access hatches with latch strips
  for(const [x, th] of [[5.5,-0.25],[4.0,0.2],[2.2,0.62],[0.6,0.3],[-1.2,0.72],[-2.6,0.25],[-4.4,0.62],[-5.2,-0.35],[-6.3,0.2],[7.3,-0.1],[6.8,0.3]]){
    for(const sd of [0,1]){ const t = sd ? PI - th : th, d = 0.11;
      fpatch(F, x - 0.16, x + 0.16, t - d, t + d, greyD, OFFP + 0.001);
      fpatch(F, x + 0.1, x + 0.14, t - d*0.6, t + d*0.6, darkM, OFFP + 0.003); }
  }
  // heat-shield band around the tail end
  for(let k=0;k<8;k++){ const a = -HALF + k*PI/4; fpatch(F, -7.74, -7.18, a + 0.02, a + PI/4 - 0.02, k%2 ? metal : burnt, OFFP + 0.002); }
  fseam(F, -7.17, -HALF, 1.5*PI, metalD, 0.02);
  // speed brakes (rear fuselage sides): outline + hinge
  for(const sd of [0,1]){ const m = th => sd ? PI - th : th;
    const t0 = m(0.42), t1 = m(0.86);
    fpatch(F, -6.75, -5.75, Math.min(t0,t1), Math.max(t0,t1), greyD, OFFP + 0.001);
    fseam(F, -5.74, Math.min(t0,t1), Math.max(t0,t1), gapM, 0.02); fseam(F, -6.76, Math.min(t0,t1), Math.max(t0,t1), gapM, 0.02);
    const hp = onF(-5.8, m(0.64), 0.01); add(box(0.12, 0.05, 0.08, 0.01), metalD, hp.x, hp.y, hp.z);
  }
  // engine bay cooling louvres (lower rear fuselage)
  for(const sd of [0,1]) for(const x of [-4.4, -5.0]){
    const th = sd ? PI + 0.32 : -0.32;
    fpatch(F, x - 0.2, x + 0.2, th - 0.1, th + 0.1, darkM, OFFP + 0.001);
    for(let k=0;k<4;k++) fseam(F, x - 0.15 + k*0.1, th - 0.09, th + 0.09, greyM, 0.025);
  }
  // kick-in steps and hand-hold (port side below cockpit)
  for(const [x, th] of [[4.2, PI + 0.55], [4.5, PI + 0.05], [4.4, PI - 0.4]]){ fpatch(IF.call ? (x < 4.6 && th > PI + 0.3 ? IF : F) : F, x - 0.09, x + 0.09, th - 0.07, th + 0.07, darkM, OFFP + 0.002); }
  // internal GSh-23 cannon fairing (port lower trunk) with muzzles
  { const p = onF(0, 0, 0); void p;
    latheX([[2.85,0],[2.8,.04],[2.65,.075],[1.5,.075],[1.25,.045],[1.15,0]], grey, 0, 1.24, -0.73, 12);
    for(const dz of [-0.03, 0.03]){ const mz = add(cyl(0.018, 0.018, 0.1, 8), metalD, 2.88, 1.24 + dz*0.8, -0.73); mz.rotation.z = Math.PI/2; }
    for(let k=0;k<3;k++) add(box(0.12, 0.02, 0.04, 0.004), darkM, 2.4 - k*0.18, 1.31, -0.73);   // gas vents
  }
  // formation light strips (fuselage + fin)
  for(const sd of [1,-1]){
    const p = onF(5.3, sd > 0 ? -0.05 : PI + 0.05, 0.004); add(box(0.45, 0.05, 0.02, 0.006), greenL, p.x, p.y, p.z);
    const q = onF(-4.5, sd > 0 ? 0.05 : PI - 0.05, 0.004); add(box(0.45, 0.05, 0.02, 0.006), greenL, q.x, q.y, q.z);
  }
  // canopy: periscope on front bow, rear hinge fairing, external release handle
  { const ct = CT(5.28); add(box(0.1, 0.05, 0.06, 0.01), frameM, 5.28, ct[0] + ct[2] + 0.03, 0);
    add(box(0.035, 0.06, 0.035, 0.006), frameM, 5.28, ct[0] + ct[2] + 0.005, 0);
    const st = ST(3.3); add(box(0.25, 0.08, 0.12, 0.02), frameM, 3.25, st[0] + st[2] - 0.01, 0);
    const h = onF(4.9, PI - 0.25, 0.006); add(box(0.14, 0.05, 0.02, 0.006), redM, h.x, h.y, h.z); }
  // team-colour bands: segmented along both fuselage sides
  for(const sd of [1,-1]){
    for(let k=0;k<6;k++){
      const x1 = 1.55 - k*1.27, x0 = x1 - 1.0;
      const a0 = sd > 0 ? 0.06 : PI - 0.34, a1 = sd > 0 ? 0.34 : PI - 0.06;
      loft(F, x0, x1, 4, a0, a1, 4, OFFB, team);
    }
    const n0 = sd > 0 ? -0.35 : PI + 0.05, n1 = sd > 0 ? -0.05 : PI + 0.35;   // nose number plate
    loft(F, 5.4, 5.9, 2, n0, n1, 3, OFFB, team);
  }

  // --- wings ---
  const wseamS = (fr, s, u0, u1, side, mat=seamM, pf=WP, tr=WTR) => surf(pf, fr, tr, mat, {sa:s - 0.007, sb:s + 0.007, u0, u1, off:OFFS, sides:[side], nu:6, nv:1, lin:true});
  const wseamU = (fr, u, sa, sb, side, mat=seamM, pf=WP, tr=WTR, du=0.004) => surf(pf, fr, tr, mat, {sa, sb, u0:u - du, u1:u + du, off:OFFS, sides:[side], nu:1, nv:Math.max(1, Math.round(sb - sa)), lin:true});
  const wpatch = (fr, sa, sb, u0, u1, side, mat, off=OFFP, pf=WP, tr=WTR) => surf(pf, fr, tr, mat, {sa, sb, u0, u1, off, sides:[side], nu:4, nv:2, lin:true});
  const wSt = [0.95, 1.5, 2.05, 2.6, 3.15, 3.7, 4.25];
  const wUs = [0.12, 0.26, 0.4, 0.55, 0.7];
  for(const sg of [1,-1]){
    const fr = WF(sg);
    for(const side of [1,-1]){
      // elevons (inboard / outboard) with hinge gaps
      for(const [sa, sb] of [[0.95, 2.75], [2.8, 4.55]]){
        wpatch(fr, sa, sb, 0.86, 0.995, side, greyD, OFFP);
        wseamU(fr, 0.855, sa, sb, side, gapM);
      }
      wseamS(fr, 2.775, 0.85, 1.0, side, gapM);
      // leading-edge flap line
      wseamU(fr, 0.1, 0.9, 4.75, side, gapM, WP, WTR, 0.005);
      wseamS(fr, 2.7, 0.0, 0.1, side, gapM);
      // panel grid
      for(const s of wSt) wseamS(fr, s, 0.12, 0.85, side);
      for(const u of wUs) for(let j=0;j<wSt.length-1;j++) if(u < 0.8) wseamU(fr, u, wSt[j] + 0.008, wSt[j+1] - 0.008, side);
      for(let j=0;j<wSt.length-1;j++) for(let i=0;i<wUs.length-1;i++) if(rnd() < 0.42)
        wpatch(fr, wSt[j] + 0.02, wSt[j+1] - 0.02, wUs[i] + 0.01, wUs[i+1] - 0.01, side, pick([greyM, greyL, greyM]));
    }
    // wingtip team band (upper and lower)
    wpatch(fr, 4.45, 4.8, 0.02, 0.84, 1, team, OFFB);
    wpatch(fr, 4.45, 4.8, 0.02, 0.84, -1, team, OFFB);
    // elevon hinge / actuator fairings under the wing
    for(const s of [1.3, 2.4, 3.6]){
      const p = surfPt(WP, fr, WTR, 0.88, s, -1);
      latheX([[p[0]+0.5,0],[p[0]+0.35,.045],[p[0]-0.1,.05],[p[0]-0.35,0]], greyM, 0, p[1] + 0.01, p[2], 10);
    }
    // static dischargers on elevon trailing edges
    for(const s of [3.4, 4.0, 4.5]){
      const p = surfPt(WP, fr, WTR, 1.0, s, 1);
      add(box(0.06, 0.02, 0.03, 0.005), metalD, p[0] + 0.01, p[1], p[2]);
      rod(V(p[0], p[1], p[2]), V(p[0] - 0.17, p[1], p[2]), 0.005, darkM, 4);
    }
    // wingtip nav / formation light
    { const p = surfPt(WP, fr, WTR, 0.15, 4.86, 1); add(box(0.2, 0.035, 0.02, 0.006), sg > 0 ? greenL : redM, p[0] - 0.05, p[1] - 0.01, p[2] - sg*0.005); }
  }

  // --- canards ---
  for(const sg of [1,-1]){
    const fr = CFR(sg);
    for(const side of [1,-1]){
      for(const s of [1.1, 1.7, 2.3]) wseamS(fr, s, 0.08, 0.92, side, seamM, CP, CTR);
      for(const u of [0.3, 0.62]) wseamU(fr, u, 0.75, 2.6, side, seamM, CP, CTR, 0.005);
      for(const [sa, sb, u0, u1] of [[1.12, 1.68, 0.31, 0.61], [1.72, 2.28, 0.63, 0.92], [0.8, 1.08, 0.1, 0.29]]) wpatch(fr, sa, sb, u0, u1, side, side > 0 ? greyM : greyL, OFFP, CP, CTR);
    }
    // pivot fairing at the root
    { const p = surfPt(CP, fr, CTR, 0.45, 0.62, 1); sph(0.16, grey, p[0], 2.22, sg*0.66, 2.2, 0.55, 0.6, 12); }
    for(const s of [2.2, 2.6]){ const p = surfPt(CP, fr, CTR, 1.0, s, 1); add(box(0.05, 0.018, 0.025, 0.004), metalD, p[0] + 0.01, p[1], p[2]); rod(V(p[0], p[1], p[2]), V(p[0] - 0.14, p[1], p[2]), 0.005, darkM, 4); }
  }

  // --- vertical fin ---
  for(const side of [1,-1]){
    // rudder
    for(const [sa, sb] of [[0.35, 1.45], [1.5, 2.35]]){ wpatch(FFR, sa, sb, 0.74, 0.995, side, greyD, OFFP, FP, FTR); wseamU(FFR, 0.735, sa, sb, side, gapM, FP, FTR, 0.005); }
    wseamS(FFR, 1.475, 0.73, 1.0, side, gapM, FP, FTR);
    for(const s of [0.35, 0.8, 1.25, 1.9, 2.4]) wseamS(FFR, s, 0.08, 0.72, side, seamM, FP, FTR);
    for(const u of [0.25, 0.5]) wseamU(FFR, u, 0.36, 2.4, side, seamM, FP, FTR, 0.005);
    for(const [sa, sb, u0, u1] of [[0.37, 0.78, 0.27, 0.48], [0.82, 1.23, 0.52, 0.71], [1.92, 2.38, 0.1, 0.24], [0.37, 0.78, 0.52, 0.71]]) wpatch(FFR, sa, sb, u0, u1, side, side > 0 ? greyM : greyL, OFFP, FP, FTR);
    // team band across the fin
    wpatch(FFR, 1.55, 1.85, 0.03, 0.97, side, team, OFFB, FP, FTR);
    // formation light strip
    const p = surfPt(FP, FFR, FTR, 0.22, 1.0, side, 0.005); const fl = add(box(0.5, 0.05, 0.02, 0.006), greenL, p[0], p[1], p[2]); fl.rotation.z = -0.7;
    // RWR fairing at fin leading-edge root
    const r = surfPt(FP, FFR, FTR, 0.05, 2.2, side, 0); sph(0.07, greyM, r[0] - 0.15, r[1], r[2], 2.2, 0.8, 0.8, 10);
  }
  for(const s of [1.7, 2.1, 2.45]){ const p = surfPt(FP, FFR, FTR, 1.0, s, 1, 0); add(box(0.05, 0.03, 0.02, 0.005), metalD, p[0] + 0.01, p[1], 0); rod(V(p[0], p[1], 0), V(p[0] - 0.17, p[1] - 0.02, 0), 0.005, darkM, 4); }
  // fin-tip fairing detail: radome cap, light, aerial
  latheX([[-6.45,0],[-6.5,.055],[-6.62,.1],[-6.64,.1],[-6.64,0]], radomeM, 0, 5.3, 0, 12);
  sph(0.04, lamp, -8.2, 5.3, 0, 1, 1, 1, 8);
  { const b = add(box(0.12, 0.04, 0.05, 0.01), greyM, -5.0, 3.5, 0); void b; }
  // fin leading-edge root antenna
  { const p = surfPt(FP, FFR, FTR, 0.0, 0.4, 1, 0); add(box(0.18, 0.06, 0.04, 0.01), greyM, p[0] - 0.05, p[1], 0); }
  // ventral fins: seams + panel
  for(const sg of [1,-1]){ const fr = VFR(sg); for(const side of [1,-1]){ wseamS(fr, 0.4, 0.08, 0.92, side, seamM, VP, 0.06); wpatch(fr, 0.45, 0.72, 0.15, 0.6, side, greyM, OFFP, VP, 0.06); } }

  // =====================================================================
  // FINE DETAIL: gear bays, nozzle serrations, antennas, pylon detail, fasteners
  // =====================================================================
  // main gear wells (open, under the trunk) with structural ribs
  for(const sg of [1,-1]){
    const yb = IT(-1.75)[0] - IT(-1.75)[2];
    add(box(1.5, 0.02, 0.32, 0.005), darkM, -1.6, yb + 0.004, sg*0.55);
    for(let k=0;k<4;k++) add(box(0.03, 0.025, 0.28, 0.005), metalD, -2.2 + k*0.4, yb - 0.008, sg*0.55);
    add(box(0.1, 0.06, 0.06, 0.01), metalD, -1.1, yb - 0.02, sg*0.6);                 // uplock hook
  }
  { const yb = IT(2.8)[0] - IT(2.8)[2];
    add(box(1.05, 0.02, 0.26, 0.005), darkM, 2.9, yb + 0.006, 0);
    for(let k=0;k<3;k++) add(box(0.03, 0.025, 0.22, 0.005), metalD, 2.55 + k*0.35, yb - 0.006, 0); }
  // hydraulic lines on the main legs
  for(const sg of [1,-1]){ rod(V(MX + 0.1, 1.0, sg*1.25), V(MX + 0.1, 1.75, sg*1.25), 0.012, metalD, 5); rod(V(MX - 0.08, 1.05, sg*1.24), V(MX - 0.08, 1.75, sg*1.24), 0.01, burnt, 5); }
  // nozzle: inner divergent flaps and serrated petal tips
  for(let k=0;k<20;k++){
    const a = (k + 0.5)/20*Math.PI*2, g = group(-8.2, NYC, 0); g.rotation.x = a;
    const ip = add(box(0.5, 0.015, 0.15, 0.005), metalD, 0, 0.47, 0, g); ip.rotation.z = Math.atan2(0.07, 0.5);
    const g2 = group(-8.39, NYC, 0); g2.rotation.x = a - Math.PI/20;
    const t = add(box(0.09, 0.02, 0.09, 0.004), burnt, 0, 0.485, 0, g2); t.rotation.y = Math.PI/4;
  }
  // extra antennas: IFF under nose, datalink + satnav on spine, radar altimeter + VHF on belly
  for(const sd of [1,-1]){ const p = onF(6.25, -HALF + sd*0.35, 0); add(box(0.14, 0.03, 0.06, 0.008), greyM, p.x, p.y, p.z); const b = add(box(0.1, 0.12, 0.015, 0.004), darkM, p.x - 0.02, p.y - 0.06, p.z); b.rotation.z = -0.3; }
  { const y = ST(2.4)[0] + ST(2.4)[2]; add(cyl(0.14, 0.16, 0.04, 16), greyD, 2.4, y, 0); }
  { const y = ST(-2.9)[0] + ST(-2.9)[2]; add(cyl(0.09, 0.1, 0.03, 12), greyL, -2.9, y, 0); }
  for(const x of [-0.75, -1.2]){ const y = IT(x)[0] - IT(x)[2]; add(box(0.2, 0.025, 0.2, 0.006), greyD, x, y - 0.003, 0); }
  { const fs = F(-4.6), y = fs.yc - fs.hb; add(box(0.3, 0.04, 0.1, 0.01), greyM, -4.6, y + 0.01, 0); const b = add(box(0.24, 0.3, 0.025, 0.006), darkM, -4.66, y - 0.15, 0); b.rotation.z = 0.35; }
  // pylon detail: sway-brace adapters and seam
  for(const sg of [1,-1]) for(const [x0, x1, z, yb] of [[-0.75, -2.95, 2.05, null], [-1.7, -3.55, 3.0, null], [-3.0, -4.45, 3.95, null], [1.9, -0.5, 0.6, 1.03]]){
    const zz = sg*z, ybot = yb !== null ? yb : Math.min(wingY(x0, zz, -1), wingY(x1, zz, -1)) - 0.17;
    add(box(0.02, 0.1, 0.12, 0.004), seamM, (x0 + x1)/2, ybot + 0.08, zz);
    for(const bx of [x0 - 0.3, x1 + 0.35]) add(box(0.06, 0.03, 0.14, 0.006), metalD, bx, ybot + 0.04, zz);
  }
  // fasteners (rivet heads) along main panel joints
  const rivG = new THREE.CylinderGeometry(0.02, 0.02, 0.012, 6), rivM = M(0x7d868b, SM);
  const rivF = (Fn, x, th) => {
    const s = Fn(x), [z0, y0] = fpt(s, th, 0.002), [z1, y1] = fpt(s, th + 0.01, 0.002);
    const tz = z1 - z0, ty = y1 - y0, L = Math.hypot(tz, ty) || 1;
    const m = add(rivG, rivM, x, y0, z0); m.quaternion.setFromUnitVectors(V(0,1,0), V(0, -tz/L, ty/L)); return m;
  };
  const rivW = (pf, fr, tr, u, sp, side) => { const p = surfPt(pf, fr, tr, u, sp, side, 0.002); const m = add(rivG, rivM, p[0], p[1], p[2]);
    m.quaternion.setFromUnitVectors(V(0,1,0), V(0, side*fr.N[0], side*fr.N[1])); return m; };
  for(let x = 6.1; x > -7.1; x -= 0.21){ if(frames.some(f => Math.abs(f - x) < 0.04)) continue; rivF(F, x, 0.53); rivF(F, x, PI - 0.53); }
  for(let x = 3.3; x > -3.8; x -= 0.24){ const st = ST(x); for(const sd of [1,-1]){ const fs = F(x); const zz = sd*st[1]*0.98, sn = Math.min(1, Math.max(-1, 0)); void sn; void fs;
    const m = add(rivG, rivM, x, st[0] + 0.012, zz); m.rotation.x = sd*0.3; } }
  for(const sg of [1,-1]){ const fr = WF(sg);
    for(let sp = 1.0; sp < 4.6; sp += 0.2){ rivW(WP, fr, WTR, 0.115, sp, 1); rivW(WP, fr, WTR, 0.84, sp, 1); rivW(WP, fr, WTR, 0.84, sp, -1); }
    for(let u = 0.15; u < 0.84; u += 0.07){ rivW(WP, fr, WTR, u, 0.93, 1); rivW(WP, fr, WTR, u, 0.93, -1); }
    for(let u = 0.12; u < 0.9; u += 0.1){ rivW(CP, CFR(sg), CTR, u, 0.78, 1); }
  }
  for(let sp = 0.4; sp < 2.4; sp += 0.18) for(const side of [1,-1]){ rivW(FP, FFR, FTR, 0.72, sp, side); rivW(FP, FFR, FTR, 0.08, sp, side); }
  // fasteners around access hatches
  for(const [x, th] of [[5.5,-0.25],[4.0,0.2],[2.2,0.62],[0.6,0.3],[-1.2,0.72],[-2.6,0.25],[-4.4,0.62],[-5.2,-0.35],[-6.3,0.2],[7.3,-0.1],[6.8,0.3]]){
    for(const sd of [0,1]){ const t = sd ? PI - th : th;
      for(const [dx, dt] of [[-0.18,-0.13],[0,-0.13],[0.18,-0.13],[-0.18,0.13],[0,0.13],[0.18,0.13]]) rivF(F, x + dx, t + dt); }
  }

  // canopy sill, trunk and lower-fuselage fasteners; static ports; tank detail
  for(let x = 3.35; x < 5.9; x += 0.2) for(const sd of [1,-1]){ const ct = CT(x); add(rivG, rivM, x, ct[0] + 0.03, sd*(ct[1] + 0.008)).rotation.x = sd*1.3; }
  for(let x = 4.2; x > -3.0; x -= 0.3){ rivF(IF, x, -0.75); rivF(IF, x, PI + 0.75); }
  for(const sd of [1,-1]) for(const x of [6.7, 6.55]){ const p = onF(x, sd > 0 ? 0.05 : PI - 0.05, 0.002); const sp = add(cyl(0.03, 0.03, 0.01, 10), metalD, p.x, p.y, p.z); sp.rotation.x = Math.PI/2; }
  for(const sg of [1,-1]){ const ty = Math.min(wingY(-0.75, sg*2.05, -1), wingY(-2.95, sg*2.05, -1)) - 0.22 - 0.305;
    for(const [bx, br] of [[-0.95, 0.293], [-3.25, 0.247]]){ const b = add(cyl(br, br, 0.03, 20), seamM, bx, ty, sg*2.05); b.rotation.z = Math.PI/2; }
    rod(V(-4.0, ty - 0.02, sg*2.05), V(-4.25, ty - 0.12, sg*2.05), 0.012, metalD, 5); }
  for(const [x, z, dx] of [[NX, 0.13, 0.08], [MX, 1.30, 0.075], [MX, -1.30, 0.075]]){ const t = add(new THREE.TorusGeometry(0.04, 0.012, 6, 10), metalD, x - dx, 0.62, z); t.rotation.y = Math.PI/2; }
}});
