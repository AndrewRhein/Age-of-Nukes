// Sukhoi Su-57 "Felon" — Russian fifth-generation stealth multirole fighter, parked.
// +X nose, +Y up, +Z starboard. Metres.
registerVehicle({ id:'su57', name:'Sukhoi Su-57', nation:'Russia', role:'Stealth multirole fighter', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, root} = K;
  const V3 = THREE.Vector3;
  const SM = {flatShading:false};
  const STAGE = 4;
  const CELL = 0.28;

  // ---------------- materials ----------------
  const skin   = paint(0xa3aeb7, SM);              // light blue-grey base of the digital scheme
  const skinF  = paint(0xa3aeb7);                  // same, flat surfaces
  const radome = paint(0x959fa7, SM);
  const tMid   = M(0x7a8b9c, {roughness:0.85});    // digital camo mid blue-grey
  const tDark  = M(0x4c5d72, {roughness:0.85});    // digital camo dark slate blue
  const seam   = M(0x6f7b86);                      // panel lines, hinge gaps
  const ramC   = M(0x7d8790, {roughness:0.8});     // RAM-coated edge strips
  const metal  = M(0x6c6a66, {roughness:0.45, metalness:0.5});
  const hot    = M(0x4a4540, {roughness:0.5, metalness:0.4});
  const glass  = M(0x6e6236, {roughness:0.25, metalness:0.3, flatShading:false}); // gold-tinted canopy
  const glassD = M(0x2b3d48, {roughness:0.3, flatShading:false});
  const gearW  = M(0xc9cdd0);                       // light grey gear legs
  const tyre   = mats.rubber;
  const hubM   = M(0x9ea5aa, {roughness:0.6});
  const team   = mats.team;

  // ---------------- small math ----------------
  const pw = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
  function crInterp(T, x){ // T rows [x, v...], x descending; Catmull-Rom per value
    const n = T.length;
    if (x >= T[0][0]) return T[0].slice(1);
    if (x <= T[n-1][0]) return T[n-1].slice(1);
    let i = 0; while (i < n-2 && x < T[i+1][0]) i++;
    const A = T[Math.max(0,i-1)], B = T[i], C = T[i+1], D = T[Math.min(n-1,i+2)];
    const t = (B[0]-x)/(B[0]-C[0]);
    const out = [];
    for (let k=1;k<B.length;k++){
      const m1 = (i>0) ? (C[k]-A[k])/(A[0]-C[0])*(B[0]-C[0]) : (C[k]-B[k]);
      const m2 = (i+2<n) ? (D[k]-B[k])/(B[0]-D[0])*(B[0]-C[0]) : (C[k]-B[k]);
      const t2=t*t, t3=t2*t;
      let v = (2*t3-3*t2+1)*B[k] + (t3-2*t2+t)*m1 + (-2*t3+3*t2)*C[k] + (t3-t2)*m2;
      const lo=Math.min(B[k],C[k]), hi=Math.max(B[k],C[k]);
      // limit overshoot
      v = Math.max(lo-0.15*(hi-lo+0.01), Math.min(hi+0.15*(hi-lo+0.01), v));
      out.push(v);
    }
    return out;
  }

  // ---------------- value noise for the digital camouflage ----------------
  function hsh(i,j,k){ let h = Math.imul(i,374761393) ^ Math.imul(j,668265263) ^ Math.imul(k,1274126177); h = Math.imul(h ^ (h>>>13), 1103515245); h ^= h>>>16; return (h>>>0)/4294967296; }
  function vnoise(x,y,z){
    const xi=Math.floor(x), yi=Math.floor(y), zi=Math.floor(z);
    const fx=x-xi, fy=y-yi, fz=z-zi, s=t=>t*t*(3-2*t);
    const u=s(fx), v=s(fy), w=s(fz);
    let r=0;
    for (let a=0;a<2;a++) for (let b=0;b<2;b++) for (let c=0;c<2;c++)
      r += hsh(xi+a,yi+b,zi+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w);
    return r;
  }
  function camoClass(p){
    const n = 0.62*vnoise(p.x/1.7+11, p.y/1.7+3, p.z/1.7+7) + 0.38*vnoise(p.x/0.75, p.y/0.75+19, p.z/0.75+5);
    const m = vnoise(p.x/1.1+40, p.y/1.1, p.z/1.1+40);
    if (n > 0.6) return 2;
    if (n > 0.47 || m > 0.72) return 1;
    return 0;
  }

  // ---------------- solids registry (for "is this point buried" tests) ----------------
  const solids = [];
  const buried = (p, self) => solids.some(s => s !== self && s.inside(p));

  // ---------------- lofted bodies with superelliptic sections ----------------
  // row: [x, zc, yc, hw, ht, hb, a, bt, bb]; z = zc + hw*c^a ; y = yc + (ht|hb)*s^b
  function Loft(T, mat, m=1, opt={}){
    const x0 = T[0][0], x1 = T[T.length-1][0];
    const sec = x => { const v = crInterp(T, x); return {zc:v[0]*m, yc:v[1], hw:Math.max(0.005,v[2]), ht:Math.max(0.005,v[3]), hb:Math.max(0.005,v[4]), a:v[5], bt:v[6], bb:v[7]}; };
    const pt = (x, th, S) => { S = S || sec(x); const c=Math.cos(th), s=Math.sin(th);
      return new V3(x, S.yc + (s>=0 ? S.ht*pw(s,S.bt) : S.hb*pw(s,S.bb)), S.zc + S.hw*pw(c,S.a)); };
    const L = {x0, x1, sec, pt, m};
    L.inside = p => {
      if (p.x > x0 || p.x < x1) return false;
      const S = sec(p.x), dy = p.y - S.yc;
      const h = dy>=0 ? S.ht : S.hb, b = dy>=0 ? S.bt : S.bb;
      return Math.pow(Math.abs(p.z-S.zc)/S.hw, 2/S.a) + Math.pow(Math.abs(dy)/h, 2/b) < 1;
    };
    L.normal = (x, th) => {
      const e = 0.01, S = sec(x);
      const a = pt(x, th+e, S).sub(pt(x, th-e, S)), b = pt(x-e, th).sub(pt(x+e, th));
      const n = a.cross(b).normalize();
      const p = pt(x, th, S), c = new V3(x, S.yc, S.zc);
      if (n.dot(p.clone().sub(c)) < 0) n.negate();
      return n;
    };
    const xa = opt.xa ?? x0, xb = opt.xb ?? x1;
    const nu = Math.max(8, Math.ceil((xa-xb)/0.1)), nv = opt.nv || 56;
    const pos = [], idx = [];
    for (let i=0;i<=nu;i++){ const x = xa - (xa-xb)*i/nu, S = sec(x);
      for (let j=0;j<nv;j++){ const p = pt(x, j/nv*Math.PI*2, S); pos.push(p.x,p.y,p.z); } }
    for (let i=0;i<nu;i++) for (let j=0;j<nv;j++){
      const a=i*nv+j, b=(i+1)*nv+j, c=(i+1)*nv+(j+1)%nv, d=i*nv+(j+1)%nv;
      idx.push(a,b,c, a,c,d);
    }
    // caps
    const capF = pos.length/3; { const S = sec(xa); pos.push(xa, S.yc, S.zc); for (let j=0;j<nv;j++) idx.push(capF, j, (j+1)%nv); }
    const capB = pos.length/3; { const S = sec(xb); pos.push(xb, S.yc, S.zc); const o = nu*nv; for (let j=0;j<nv;j++) idx.push(capB, o+(j+1)%nv, o+j); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // winding test at mid station, theta=0 (outward +z relative to zc)
    const i0 = Math.floor(nu/2)*nv, P = k => new V3(pos[k*3],pos[k*3+1],pos[k*3+2]);
    const tn = P(i0+nv).sub(P(i0)).cross(P(i0+nv+1).sub(P(i0)));
    if (tn.z < 0) for (let k=0;k<idx.length;k+=3){ const t=idx[k+1]; idx[k+1]=idx[k+2]; idx[k+2]=t; }
    g.setIndex(idx); g.computeVertexNormals();
    L.mesh = add(g, mat, 0, 0, 0, opt.parent || root);
    if (opt.name) L.mesh.name = opt.name;
    if (opt.solid !== false) solids.push(L);
    return L;
  }

  // surface patch on a loft between x in [xa,xb] and arc-length fraction range, offset along normal
  function arcTable(L, x){
    const S = L.sec(x), N = 160, th = [0], s = [0]; let prev = L.pt(x, 0, S), acc = 0;
    for (let k=1;k<=N;k++){ const t = k/N*Math.PI*2, p = L.pt(x, t, S); acc += p.distanceTo(prev); prev = p; th.push(t); s.push(acc); }
    return {th, s, len: acc, at(sv){ sv = ((sv % acc) + acc) % acc; let k = 1; while (k < s.length-1 && s[k] < sv) k++; const f = (sv - s[k-1])/(s[k]-s[k-1] || 1); return th[k-1] + f*(th[k]-th[k-1]); }};
  }
  function patch(L, xa, xb, ta, tb, off, mat, n=3, parent=root, nj=n){
    const pos = [], idx = [];
    const tabs = [];
    for (let i=0;i<=n;i++){ const x = xa + (xb-xa)*i/n; const T = arcTable(L, x); tabs.push(T);
      const TA = typeof ta==='function' ? ta(T) : ta, TB = typeof tb==='function' ? tb(T) : tb;
      for (let j=0;j<=nj;j++){ const th = T.at(TA + (TB-TA)*j/nj); const p = L.pt(x, th), q = L.normal(x, th); p.addScaledVector(q, off); pos.push(p.x,p.y,p.z); } }
    for (let i=0;i<n;i++) for (let j=0;j<nj;j++){ const a=i*(nj+1)+j, b=(i+1)*(nj+1)+j, c=b+1, d=a+1; idx.push(a,b,c, a,c,d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // orient outward
    const P = k => new V3(pos[k*3],pos[k*3+1],pos[k*3+2]);
    const mid = Math.floor(n/2)*(nj+1)+Math.floor(nj/2), ni = Math.min(mid+nj+1, pos.length/3-2);
    const fnrm = P(mid+nj+1).sub(P(mid)).cross(P(mid+1).sub(P(mid)));
    const Tm = tabs[Math.floor(n/2)], TA_ = typeof ta==='function' ? ta(Tm) : ta, TB_ = typeof tb==='function' ? tb(Tm) : tb;
    const xm = xa + (xb-xa)*Math.floor(n/2)/n, thm = Tm.at(TA_ + (TB_-TA_)*(Math.floor(nj/2)+0.5)/nj);
    if (fnrm.dot(L.normal(xm, thm)) < 0) for (let k=0;k<idx.length;k+=3){ const t=idx[k+1]; idx[k+1]=idx[k+2]; idx[k+2]=t; }
    g.setIndex(idx); g.computeVertexNormals();
    return add(g, mat, 0, 0, 0, parent);
  }
  // digital camo tiles over a loft
  function loftCamo(L, xa, xb, cell=CELL, filter=null){
    let cnt = 0;
    for (let x = xa; x - cell >= xb - 1e-6; x -= cell){
      const T = arcTable(L, x - cell/2), nC = Math.max(4, Math.round(T.len/cell)), ds = T.len/nC;
      for (let j=0;j<nC;j++){
        const s0 = j*ds, th = T.at(s0 + ds/2), xm = x - cell/2;
        const p = L.pt(xm, th), nn = L.normal(xm, th);
        const cls = camoClass(p); if (!cls) continue;
        if (filter && !filter(p, nn)) continue;
        const probe = p.clone().addScaledVector(nn, 0.04);
        if (buried(probe, L)) continue;
        // corners must not be buried either
        const c1 = L.pt(x, T.at(s0)).addScaledVector(nn, 0.04), c2 = L.pt(x-cell, T.at(s0+ds)).addScaledVector(nn, 0.04);
        if (buried(c1, L) || buried(c2, L)) continue;
        const f0 = s0/T.len, f1 = (s0+ds)/T.len;
        patch(L, x, x-cell, TT => f0*TT.len, TT => f1*TT.len, 0.012, cls===2 ? tDark : tMid, 2); cnt++;
      }
    }
    return cnt;
  }

  // ---------------- planar slabs (wings, tails) ----------------
  // outline [[x,z]] in parent space, top/bottom y are functions of (x,z). Faceted.
  function Slab(outline, yTop, yBot, mat, parent=root, opt={}){
    const n = outline.length;
    const area = outline.reduce((a,p,i)=>{ const q=outline[(i+1)%n]; return a + p[0]*q[1]-q[0]*p[1]; },0)/2;
    const ccw = area > 0;
    const pos = [];
    const T = p => new V3(p[0], yTop(p[0],p[1]), p[1]), B = p => new V3(p[0], yBot(p[0],p[1]), p[1]);
    const tri = (a,b,c,want) => { const nn = b.clone().sub(a).cross(c.clone().sub(a)); if (nn.dot(want) < 0) pos.push(a.x,a.y,a.z,c.x,c.y,c.z,b.x,b.y,b.z); else pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z); };
    const faces = THREE.ShapeUtils.triangulateShape(outline.map(p=>new THREE.Vector2(p[0],p[1])), []);
    for (const f of faces){ tri(T(outline[f[0]]),T(outline[f[1]]),T(outline[f[2]]), new V3(0,1,0)); tri(B(outline[f[0]]),B(outline[f[1]]),B(outline[f[2]]), new V3(0,-1,0)); }
    for (let i=0;i<n;i++){ const p=outline[i], q=outline[(i+1)%n];
      const dx=q[0]-p[0], dz=q[1]-p[1]; const out = ccw ? new V3(dz,0,-dx) : new V3(-dz,0,dx);
      tri(T(p),T(q),B(q),out); tri(T(p),B(q),B(p),out); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const mesh = add(g, mat, 0, 0, 0, parent);
    const S = {outline, yTop, yBot, mesh, parent};
    S.inPoly = (x,z) => { let c=false; for (let i=0,j=n-1;i<n;j=i++){ const a=outline[i], b=outline[j]; if (((a[1]>z)!==(b[1]>z)) && (x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; };
    S.toLocal = p => { if (parent === root) return p; parent.updateMatrixWorld(true); return parent.worldToLocal(p.clone()); };
    S.inside = p => { const q = S.toLocal(p); return S.inPoly(q.x,q.z) && q.y < yTop(q.x,q.z) && q.y > yBot(q.x,q.z); };
    if (opt.solid !== false) solids.push(S);
    return S;
  }
  // digital camo on top and bottom faces of a slab
  function slabCamo(S, cell=CELL, opt={}){
    const xs = S.outline.map(p=>p[0]), zs = S.outline.map(p=>p[1]);
    const xmin=Math.min(...xs), xmax=Math.max(...xs), zmin=Math.min(...zs), zmax=Math.max(...zs);
    let cnt = 0;
    const kx = 0.02, kz = 0.02;
    for (let x = Math.floor(xmax/cell)*cell; x > xmin; x -= cell)
      for (let z = Math.floor(zmin/cell)*cell; z < zmax; z += cell){
        const cx = x - cell/2, cz = z + cell/2;
        if (!(S.inPoly(x-0.03,z+0.03) && S.inPoly(x-cell+0.03,z+0.03) && S.inPoly(x-0.03,z+cell-0.03) && S.inPoly(x-cell+0.03,z+cell-0.03))) continue;
        for (const side of (opt.sides || [1,-1])){
          const f = side>0 ? S.yTop : S.yBot;
          const y = f(cx, cz);
          const slz = (f(cx, cz+kz) - f(cx, cz-kz))/(2*kz), slx = (f(cx+kx, cz) - f(cx-kx, cz))/(2*kx);
          const nl = new V3(-slx, 1, -slz).normalize().multiplyScalar(side);
          const pl = new V3(cx, y, cz).addScaledVector(nl, 0.006);
          S.parent.updateMatrixWorld(true);
          const pw_ = S.parent === root ? pl.clone() : S.parent.localToWorld(pl.clone());
          const probeL = pl.clone().addScaledVector(nl, 0.04);
          const probe = S.parent === root ? probeL : S.parent.localToWorld(probeL);
          const cls = camoClass(new V3(pw_.x, pw_.y + (side<0?7:0), pw_.z)); if (!cls) continue;
          if (buried(probe, S)) continue;
          const t = add(box(cell, 0.012, cell, 0), cls===2 ? tDark : tMid, pl.x, pl.y, pl.z, S.parent);
          t.quaternion.setFromUnitVectors(new V3(0,1,0), nl.clone().multiplyScalar(side));
          cnt++;
        }
      }
    return cnt;
  }
  const mirrorPts = pts => pts.map(([x,z]) => [x,-z]);
  const lin2 = (z0,v0,z1,v1) => z => v0 + (v1-v0)*Math.min(1,Math.max(0,(Math.abs(z)-z0)/(z1-z0)));

  // =====================================================================
  // STAGE 1: airframe
  // =====================================================================
  // forebody with chines: [x, zc, yc, hw, ht, hb, a, bt, bb]
  const FB_T = [
    [10.05, 0, 1.98, 0.03, 0.03, 0.03, 1, 1.6, 1.4],
    [ 9.75, 0, 1.99, 0.22, 0.16, 0.16, 1, 1.7, 1.4],
    [ 9.10, 0, 2.02, 0.43, 0.31, 0.31, 1, 1.8, 1.4],
    [ 8.10, 0, 2.06, 0.61, 0.43, 0.44, 1, 1.8, 1.35],
    [ 7.00, 0, 2.10, 0.76, 0.49, 0.53, 1, 1.8, 1.3],
    [ 6.00, 0, 2.14, 0.86, 0.51, 0.59, 1, 1.8, 1.25],
    [ 5.00, 0, 2.18, 0.96, 0.49, 0.67, 1, 1.8, 1.2],
    [ 4.00, 0, 2.22, 1.05, 0.44, 0.74, 1, 1.8, 1.15],
    [ 3.00, 0, 2.24, 1.08, 0.40, 0.78, 1, 1.8, 1.1],
    [ 2.00, 0, 2.24, 1.08, 0.38, 0.78, 1, 1.8, 1.1],
  ];
  const radomeL = Loft(FB_T, radome, 1, {xa:10.05, xb:8.6, name:'radome', solid:false});
  const FB = Loft(FB_T, skin, 1, {xa:8.6, xb:2.0, name:'forebody'});
  FB.x0 = 10.05;   // inside-test over full length
  // central body + tunnel + tail stinger
  const CB = Loft([
    [ 3.6, 0, 1.99, 0.90, 0.54, 0.51, 0.5, 0.5, 0.45],
    [ 0.0, 0, 1.98, 1.05, 0.53, 0.52, 0.5, 0.5, 0.4],
    [-4.0, 0, 1.97, 1.05, 0.50, 0.50, 0.5, 0.5, 0.4],
    [-7.0, 0, 1.97, 0.98, 0.42, 0.45, 0.55, 0.55, 0.45],
    [-8.3, 0, 1.98, 0.62, 0.30, 0.30, 0.6, 0.6, 0.55],
    [-9.3, 0, 2.00, 0.44, 0.19, 0.17, 0.7, 0.7, 0.7],
    [-10.05,0, 2.00, 0.18, 0.06, 0.06, 0.8, 0.8, 0.8],
  ], skin, 1, {name:'centre body'});
  // raised spine behind cockpit
  const SP = Loft([
    [ 3.8, 0, 2.30, 0.50, 0.36, 0.2, 0.9, 0.9, 0.9],
    [ 1.0, 0, 2.30, 0.62, 0.32, 0.2, 0.8, 0.9, 0.9],
    [-3.0, 0, 2.30, 0.55, 0.27, 0.2, 0.8, 0.9, 0.9],
    [-6.5, 0, 2.28, 0.40, 0.12, 0.2, 0.8, 0.9, 0.9],
  ], skin, 1, {name:'spine'});
  // engine nacelles
  const NAC = [1,-1].map(m => Loft([
    [ 2.95, 1.66, 1.68, 0.54, 0.56, 0.56, 0.5, 0.5, 0.5],
    [ 1.00, 1.64, 1.73, 0.56, 0.66, 0.60, 0.5, 0.5, 0.5],
    [-3.00, 1.62, 1.76, 0.57, 0.66, 0.62, 0.5, 0.5, 0.5],
    [-6.00, 1.58, 1.80, 0.57, 0.60, 0.60, 0.7, 0.7, 0.7],
    [-7.60, 1.55, 1.82, 0.56, 0.57, 0.57, 1, 1, 1],
    [-8.25, 1.55, 1.82, 0.55, 0.55, 0.55, 1, 1, 1],
  ], skin, m, {name:'nacelle'}));
  // tail booms (carry fins and stabilators)
  const BOOM = [1,-1].map(m => Loft([
    [-3.6, 2.25, 2.20, 0.08, 0.14, 0.10, 0.6, 0.6, 0.6],
    [-4.8, 2.31, 2.17, 0.20, 0.25, 0.22, 0.6, 0.6, 0.6],
    [-8.4, 2.32, 2.17, 0.20, 0.25, 0.22, 0.6, 0.6, 0.6],
    [-9.3, 2.32, 2.17, 0.12, 0.14, 0.12, 0.8, 0.8, 0.8],
    [-9.8, 2.32, 2.17, 0.03, 0.03, 0.03, 1, 1, 1],
  ], skin, m, {name:'tail boom', nv:32}));

  // wings
  const WING_O = [[1.35,1.9],[-4.3,7.05],[-5.75,7.05],[-6.1,2.55],[-6.1,1.9]];
  const wT = lin2(1.9,0.20,7.05,0.06);
  const WY = 2.25;
  const WING = [1,-1].map(m => Slab(m>0?WING_O:mirrorPts(WING_O), (x,z)=>WY+wT(z)/2, (x,z)=>WY-wT(z)/2, skinF));
  // LERX (fixed) and LEVCONs
  const LERX_O = [[3.75,1.0],[2.3,1.55],[2.55,1.72],[1.2,2.05],[0.4,2.05],[0.4,1.0]];
  const LEVC_O = [[4.95,1.0],[2.55,1.72],[2.3,1.55],[3.75,1.0]];
  const LERX = [1,-1].map(m => Slab(m>0?LERX_O:mirrorPts(LERX_O), ()=>2.34, ()=>2.21, skinF));
  const LEVC = [1,-1].map(m => Slab(m>0?LEVC_O:mirrorPts(LEVC_O), ()=>2.335, ()=>2.215, skinF));
  // all-moving stabilators
  const STAB_O = [[-6.4,2.3],[-8.35,4.55],[-9.45,4.55],[-9.3,2.9],[-9.3,2.3]];
  const sT = lin2(2.3,0.11,4.55,0.04);
  const STAB = [1,-1].map(m => Slab(m>0?STAB_O:mirrorPts(STAB_O), (x,z)=>2.06+sT(z)/2, (x,z)=>2.06-sT(z)/2, skinF));
  // all-moving canted fins: inner group has local (x, z=span), thickness along local y
  const FIN_O = [[-4.7,0],[-7.15,2.45],[-8.45,2.45],[-7.85,0]];
  const fT = z => 0.14 - 0.09*Math.min(1,Math.max(0,z/2.45));
  const FINS = [1,-1].map(m => {
    const g0 = group(0, 2.37, 2.32*m); g0.rotation.x = 0.454*m;
    const g1 = group(0, 0, 0, g0); g1.rotation.x = -Math.PI/2*m;
    root.updateMatrixWorld(true);
    // after g1 rotation, local z maps to world up (for both signs because m flips both)
    const outline = m>0 ? FIN_O : mirrorPts(FIN_O);
    const S = Slab(outline, (x,z)=>fT(Math.abs(z))/2, (x,z)=>-fT(Math.abs(z))/2, skinF, g1);
    S.g0 = g0; S.g1 = g1; S.m = m;
    return S;
  });

  // canopy
  const canopyG = new THREE.SphereGeometry(1, 36, 14, 0, Math.PI*2, 0, Math.PI/2);
  const canopy = add(canopyG, glass, 5.2, 2.56, 0); canopy.scale.set(1.9, 0.67, 0.45); canopy.name = 'canopy';

  // ---------------- landing gear ----------------
  function wheel(x, y, z, r, w, nTread, parent=root){
    const g = group(x, y, z, parent);
    const t = add(new THREE.TorusGeometry(r - w*0.42, w*0.45, 10, 28), tyre, 0, 0, 0, g); t.scale.z = 1.0;
    const tc = add(cyl(r-0.02, r-0.02, w*0.86, 28), tyre, 0, 0, 0, g); tc.rotation.x = Math.PI/2;
    const hub = add(cyl(r*0.55, r*0.55, w*0.92, 18), hubM, 0, 0, 0, g); hub.rotation.x = Math.PI/2;
    const cap = add(cyl(r*0.22, r*0.26, w*1.04, 12), metal, 0, 0, 0, g); cap.rotation.x = Math.PI/2;
    for (let i=0;i<nTread;i++){ const a = i/nTread*Math.PI*2;
      const tb = add(box(0.03, 0.035, w*0.7, 0), mats.pad, Math.cos(a)*(r-0.008), Math.sin(a)*(r-0.008), 0, g); tb.rotation.z = a; }
    // brake / hub bolts
    for (let i=0;i<6;i++){ const a=i/6*Math.PI*2; add(cyl(0.02,0.02,w*0.98,6), metal, Math.cos(a)*r*0.38, Math.sin(a)*r*0.38, 0, g).rotation.x = Math.PI/2; }
    return g;
  }
  // nose gear (twin wheels, mudguard), x = 5.6
  const NGX = 5.6, NWR = 0.31;
  add(cyl(0.075,0.075,0.9,12), gearW, NGX, 1.17, 0).name = 'nose leg';
  add(cyl(0.062,0.062,0.5,12), metal, NGX, 0.62, 0).name = 'nose oleo';
  add(cyl(0.045,0.045,0.56,10), metal, NGX, NWR, 0).rotation.x = Math.PI/2;
  add(box(0.16,0.12,0.16), gearW, NGX, 0.4, 0);
  for (const s of [1,-1]) wheel(NGX, NWR, 0.17*s, NWR, 0.17, 20);
  // main gear, x = -1.6
  const MGX = -1.6, MWR = 0.515;
  for (const m of [1,-1]){
    add(cyl(0.1,0.1,0.75,12), gearW, MGX, 0.95, 1.72*m).name = 'main leg';
    add(cyl(0.085,0.085,0.5,12), metal, MGX, 0.6, 1.72*m);
    const ax = add(cyl(0.065,0.065,0.5,10), metal, MGX, MWR, 1.9*m); ax.rotation.x = Math.PI/2;
    wheel(MGX, MWR, 2.0*m, MWR, 0.33, 30);
  }

  // ---------------- nozzles ----------------
  function nozzle(m){
    const g = group(-8.25, 1.82, 1.55*m);
    const ring = add(cyl(0.575,0.575,0.24,32), metal, -0.08, 0, 0, g); ring.rotation.z = Math.PI/2;
    const liner = add(cyl(0.47,0.47,0.55,28), hot, -0.35, 0, 0, g); liner.rotation.z = Math.PI/2;
    const back = add(cyl(0.44,0.44,0.04,28), M(0x1e1c1a), -0.64, 0, 0, g); back.rotation.z = Math.PI/2;
    const cone = add(new THREE.ConeGeometry(0.16, 0.35, 16), M(0x3b3835), -0.8, 0, 0, g); cone.rotation.z = Math.PI/2;
    const N = 24;
    for (let i=0;i<N;i++){
      const a = i/N*Math.PI*2;
      const pg = group(0,0,0,g); pg.rotation.x = a;
      const p = add(box(1.15, 0.045, 0.15, 0.01), metal, -0.72, 0.535, 0, pg); p.rotation.z = Math.atan(0.08/1.15);
      const q = add(box(1.0, 0.03, 0.12, 0.008), hot, -0.68, 0.47, 0, pg); q.rotation.z = Math.atan(0.06/1.0);
      if (i%4===0){ const r = add(cyl(0.025,0.025,0.55,6), steel_(), -0.35, 0.6, 0, pg); r.rotation.z = Math.PI/2 + 0.05; }
    }
    return g;
  }
  function steel_(){ return mats.steel; }
  [1,-1].forEach(nozzle);

  // ---------------- helpers used by stages 2-3 ----------------
  function surfY(L, x, z, top=true){
    const S = L.sec(x); let c = Math.min(1, Math.abs(z-S.zc)/S.hw); c = Math.pow(c, 1/S.a);
    const s = Math.sqrt(Math.max(0, 1-c*c));
    return top ? S.yc + S.ht*Math.pow(s, S.bt) : S.yc - S.hb*Math.pow(s, S.bb);
  }
  function rod(a, b, r, mat, seg=8, parent=root){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A);
    const m = add(cyl(r, r, d.length(), seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
    return m;
  }
  function bar(A, B, w, h, mat, parent=root, up=new V3(0,1,0)){
    const d = B.clone().sub(A), len = d.length(), xa = d.normalize();
    const za = new V3().crossVectors(xa, up).normalize(), ya = new V3().crossVectors(za, xa);
    const m = add(box(len, h, w, 0), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, ya, za));
    return m;
  }
  function slabStrip(S, p1, p2, side, w, mat, h=0.016, off=0.01){
    const f = side>0 ? S.yTop : S.yBot;
    const A = new V3(p1[0], f(p1[0],p1[1])+off*side, p1[1]), B = new V3(p2[0], f(p2[0],p2[1])+off*side, p2[1]);
    return bar(A, B, w, h, mat, S.parent, new V3(0, side, 0));
  }
  function loftBar(L, x1, z1, x2, z2, top, w, mat, h=0.016, off=0){
    const A = new V3(x1, surfY(L,x1,z1,top) + (top?off:-off), z1), B = new V3(x2, surfY(L,x2,z2,top) + (top?off:-off), z2);
    return bar(A, B, w, h, mat, root, new V3(0, top?1:-1, 0));
  }
  const xTE = z => -6.1 + (Math.abs(z)-2.55)*(0.35/4.5);
  const xLE = z => 1.35 - (Math.abs(z)-1.9)*(5.65/5.15);
  const wTop = z => WY + wT(z)/2, wBot = z => WY - wT(z)/2;

  function stage2(){
    // ---------------- intakes ----------------
    for (const m of [1,-1]){
      const zo = 2.17*m, zi = 1.12*m, zc = 1.645*m, wz = 1.05;
      K.extrude([[3.95,1.12],[3.4,2.21],[2.85,2.21],[2.85,1.12]], 0.07, skinF, zo).name = 'intake outer wall';
      K.extrude([[4.12,1.12],[3.52,2.21],[2.85,2.21],[2.85,1.12]], 0.06, skinF, zi).name = 'intake splitter';
      K.extrude([[3.99,1.115],[3.9,1.19],[2.85,1.19],[2.85,1.115]], wz+0.06, skinF, zc).name = 'intake lower lip';
      add(box(0.6, 0.08, wz, 0.01), skinF, 3.13, 2.17, zc);
      // camo on the intake outer wall
      for (let x=3.9; x>2.9; x-=CELL) for (let y=1.14; y<2.2; y+=CELL){
        const xa=x, xb=x-CELL, ya=y, yb=y+CELL;
        const edge = yy => 3.95 - (yy-1.12)*(0.55/1.09);
        if (xa > edge(yb) - 0.02 || xb < 2.86 || yb > 2.2) continue;
        const cls = camoClass(new V3(x-CELL/2, y+CELL/2, zo)); if (!cls) continue;
        add(box(CELL, CELL, 0.012, 0), cls===2 ? tDark : tMid, x-CELL/2, y+CELL/2, zo + 0.041*m);
      }
      // dark duct
      add(box(0.06, 0.95, 0.95, 0), mats.dark, 2.93, 1.665, zc).name = 'duct face';
      add(box(1.0, 0.02, 0.97, 0), mats.dark, 3.38, 1.2, zc);
      for (const zz of [zo - 0.045*m, zi + 0.04*m]) K.extrude([[3.88,1.19],[3.36,2.14],[2.9,2.14],[2.9,1.19]], 0.015, mats.dark, zz, root, 0);
      add(box(0.45, 0.02, 0.97, 0), mats.dark, 3.13, 2.125, zc);
      // radar blocker vanes + compressor hub
      for (let k=0;k<5;k++) add(box(0.22, 0.9, 0.025, 0), M(0x3a3e42), 3.06, 1.665, zc + (k-2)*0.18*m).rotation.y = 0.35*m;
      add(box(0.22, 0.03, 0.9, 0), M(0x3a3e42), 3.06, 1.665, zc);
      // boundary-layer diverter between splitter and forebody
      K.frustum([[3.7,0.62*m],[3.7,1.1*m],[2.4,1.1*m],[2.4,0.62*m]].map(p=>[p[0],p[1]]), [[3.3,0.9*m],[3.3,1.1*m],[2.4,1.1*m],[2.4,0.9*m]], 1.45, 2.15, skinF);
      // sawtooth panel line on intake top
      for (let k=0;k<6;k++){ const z0 = zi + (k/6)*(zo-zi), z1 = zi + ((k+0.5)/6)*(zo-zi), z2 = zi + ((k+1)/6)*(zo-zi);
        bar(new V3(2.75,2.353,z0), new V3(2.55,2.353,z1), 0.02, 0.012, seam);
        bar(new V3(2.55,2.353,z1), new V3(2.75,2.353,z2), 0.02, 0.012, seam); }
    }

    // ---------------- canopy frames, IRST, nose probes ----------------
    const cx = 5.2, cy = 2.56, crx = 1.9, cry = 0.67, crz = 0.45;
    for (const fx of [6.45, 3.95]){
      const f = Math.sqrt(1 - Math.pow((fx-cx)/crx, 2));
      const t = add(new THREE.TorusGeometry(1, 0.085, 6, 28, Math.PI), skinF, fx, cy, 0);
      t.rotation.y = Math.PI/2; t.scale.set(crz*f, cry*f, 0.5);
    }
    // sill rails (short segments following the canopy base)
    for (const m of [1,-1]) for (let k=0;k<14;k++){
      const a0 = -0.97 + k/14*1.94, a1 = -0.97 + (k+1)/14*1.94;
      const p0 = new V3(cx + crx*a0, cy+0.01, m*crz*Math.sqrt(1-a0*a0)+0.01*m), p1 = new V3(cx + crx*a1, cy+0.01, m*crz*Math.sqrt(1-a1*a1)+0.01*m);
      bar(p0, p1, 0.07, 0.06, skinF);
    }
    // canopy aft fairing
    add(box(0.55, 0.16, 0.5, 0.05), skinF, 3.55, 2.66, 0);
    // IRST ball (starboard of centreline, ahead of windscreen)
    const iy = surfY(FB, 7.45, 0.16);
    add(cyl(0.15, 0.17, 0.08, 16), skinF, 7.45, iy+0.02, 0.16);
    add(new THREE.SphereGeometry(0.13, 16, 12), glassD, 7.45, iy+0.1, 0.16);
    add(box(0.08, 0.06, 0.12, 0.01), skinF, 7.62, iy+0.03, 0.16);
    // pitot / air-data probes on nose sides
    for (const m of [1,-1]){
      const S = FB.sec(8.35);
      add(box(0.18, 0.08, 0.06, 0.02), skinF, 8.35, S.yc, (S.hw-0.01)*m);
      const p = rod([8.4, S.yc, (S.hw+0.01)*m], [8.95, S.yc+0.02, (S.hw+0.06)*m], 0.014, metal, 6);
      rod([8.93, S.yc+0.02, (S.hw+0.055)*m], [9.05, S.yc+0.022, (S.hw+0.065)*m], 0.008, metal, 6);
      // AoA vanes
      const S2 = FB.sec(7.7);
      const vb = add(cyl(0.035,0.035,0.03,8), metal, 7.7, S2.yc-0.18, (surfZ(FB,7.7,S2.yc-0.18))*m); vb.rotation.x = Math.PI/2;
      const vn = add(box(0.12, 0.05, 0.012, 0), metal, 7.76, S2.yc-0.18, (surfZ(FB,7.7,S2.yc-0.18)+0.02)*m);
      // ice detector / temp probe
      add(box(0.05, 0.1, 0.03, 0.01), metal, 8.0, S2.yc-0.32, (surfZ(FB,8.0,S2.yc-0.32))*m);
    }
    // radome joint band
    patchRing(FB, 8.6, 8.57, 0.006, seam);

    // ---------------- nose gear details ----------------
    rod([NGX, 1.0, 0], [6.35, 1.55, 0], 0.035, gearW);                    // drag brace
    rod([NGX, 1.25, 0.06], [5.15, 1.58, 0.06], 0.03, metal);              // retraction actuator
    add(box(0.12, 0.06, 0.05, 0.01), metal, NGX+0.09, 0.82, 0);          // torque links
    add(box(0.12, 0.06, 0.05, 0.01), metal, NGX+0.09, 0.72, 0);
    rod([NGX+0.06, 0.86, 0], [NGX+0.12, 0.68, 0], 0.015, metal);
    // mudguard (Sukhoi style) behind the wheels
    const mg = add(box(0.34, 0.035, 0.6, 0.01), gearW, NGX-0.3, 0.5, 0); mg.rotation.z = -1.05;
    rod([NGX-0.04, 0.55, 0], [NGX-0.24, 0.55, 0], 0.025, metal);
    // taxi and landing lights on the leg
    for (const s of [1,-1]){ add(box(0.06, 0.05, 0.05, 0.01), metal, NGX+0.08, 1.12, 0.06*s);
      add(cyl(0.045,0.045,0.04,10), mats.lamp, NGX+0.12, 1.12, 0.06*s).rotation.z = Math.PI/2; }
    // nose bay doors
    for (const s of [1,-1]){
      const dz = 0.3*s, yb = surfY(FB, NGX, dz, false);
      add(box(1.25, 0.48, 0.03, 0.01), skinF, NGX+0.05, yb-0.22, dz).name = 'nose gear door';
      for (let k=0;k<3;k++) add(box(0.06, 0.06, 0.05, 0.01), metal, NGX-0.4+k*0.45, yb+0.0, dz);
    }
    add(box(0.5, 0.03, 0.44, 0.01), skinF, NGX+0.85, surfY(FB, NGX+0.85, 0, false)-0.2, 0).rotation.z = 0.0;
    rod([NGX+0.85, surfY(FB, NGX+0.85, 0, false)+0.02, 0], [NGX+0.85, surfY(FB, NGX+0.85, 0, false)-0.19, 0], 0.02, metal);

    // ---------------- main gear details ----------------
    for (const m of [1,-1]){
      const zl = 1.72*m;
      rod([MGX, 1.0, zl], [MGX, surfY(NAC[m>0?0:1], MGX, 1.3*m, false)+0.05, 1.3*m], 0.045, gearW);   // side brace
      rod([MGX, 0.98, zl], [MGX+1.0, surfY(NAC[m>0?0:1], MGX+1.0, 1.72*m, false)+0.05, zl], 0.05, gearW); // drag strut
      rod([MGX+0.05, 1.2, zl], [MGX+0.7, surfY(NAC[m>0?0:1], MGX+0.7, 1.95*m, false)+0.05, 1.95*m], 0.035, metal); // actuator
      add(box(0.16, 0.08, 0.07, 0.01), metal, MGX+0.12, 0.74, zl);
      add(box(0.16, 0.08, 0.07, 0.01), metal, MGX+0.12, 0.62, zl);
      rod([MGX+0.08, 0.77, zl], [MGX+0.18, 0.6, zl], 0.018, metal);
      add(box(0.24, 0.2, 0.12, 0.02), gearW, MGX, MWR, 1.78*m);           // axle yoke
      rod([MGX-0.06, 1.1, zl+0.07*m], [MGX-0.06, MWR+0.1, 1.82*m], 0.012, mats.dark, 5); // brake line
      // gear bay door, inboard of the leg
      const dz = 1.42*m, yb = surfY(NAC[m>0?0:1], MGX-0.2, dz, false);
      add(box(1.8, 0.46, 0.03, 0.01), skinF, MGX-0.2, yb-0.2, dz).name = 'main gear door';
      for (let k=0;k<3;k++) add(box(0.07, 0.06, 0.06, 0.01), metal, MGX-0.85+k*0.65, yb, dz);
      // leg door
      add(box(0.5, 0.42, 0.025, 0.01), skinF, MGX, 0.98, (1.72+0.12)*m);
      add(box(0.06, 0.05, 0.07, 0.01), metal, MGX, 1.08, (1.72+0.08)*m);
      // aft small door
      const yb2 = surfY(NAC[m>0?0:1], MGX-1.4, 1.9*m, false);
      add(box(0.6, 0.3, 0.025, 0.01), skinF, MGX-1.4, yb2-0.12, 1.97*m);
    }

    // ---------------- wing control surfaces ----------------
    for (const [i,m] of [[0,1],[1,-1]]){
      const S = WING[i];
      const hinge = z => xTE(z) + 0.72;
      // flaperon + aileron hinge lines, top and bottom
      for (const side of [1,-1]){
        slabStrip(S, [hinge(2.3), 2.3*m], [hinge(4.65), 4.65*m], side, 0.03, seam);
        slabStrip(S, [hinge(4.75), 4.75*m], [hinge(6.95), 6.95*m], side, 0.03, seam);
        slabStrip(S, [hinge(4.7), 4.7*m], [xTE(4.7)+0.02, 4.7*m], side, 0.03, seam);
        // leading-edge flap line
        slabStrip(S, [xLE(2.4)-0.55, 2.4*m], [xLE(6.95)-0.5, 6.95*m], side, 0.03, seam);
        slabStrip(S, [xLE(4.6)-0.02, 4.6*m], [xLE(4.6)-0.55, 4.6*m], side, 0.03, seam);
      }
      // RAM-coated leading edge strip and wing tip cap
      slabStrip(S, [xLE(2.1)-0.05, 2.1*m], [xLE(7.0)-0.05, 7.0*m], 1, 0.1, ramC, 0.02);
      // hinge fairings under the wing
      for (const z of [3.0, 4.4, 5.9]){
        const y = wBot(z), xh = hinge(z);
        const f = add(box(0.9, 0.09, 0.08, 0.03), skinF, xh-0.15, y-0.035, z*m);
      }
      // wingtip: nav light, static dischargers
      add(box(0.25, 0.06, 0.06, 0.02), m>0 ? M(0x2c8a3c) : mats.red, xLE(7.05)-0.25, WY, 7.02*m);
      for (const k of [0,1,2]){ const x = -4.9 - k*0.35; rod([x, WY, 6.98*m], [x-0.25, WY, 6.98*m], 0.008, mats.dark, 4); }
      // static dischargers on aileron trailing edge
      for (const z of [5.4, 6.4]) rod([xTE(z)+0.02, WY, z*m], [xTE(z)-0.2, WY, z*m], 0.008, mats.dark, 4);
    }
    // LEVCON hinge gaps
    for (const [i,m] of [[0,1],[1,-1]]){
      bar(new V3(3.75, 2.353, 1.02*m), new V3(2.3, 2.353, 1.55*m), 0.03, 0.012, seam);
      bar(new V3(2.3, 2.353, 1.55*m), new V3(2.55, 2.353, 1.72*m), 0.03, 0.012, seam);
      bar(new V3(3.75, 2.197, 1.02*m), new V3(2.3, 2.197, 1.55*m), 0.03, 0.012, seam);
      bar(new V3(4.9, 2.353, 1.03*m), new V3(2.6, 2.353, 1.71*m), 0.06, 0.014, ramC);
      // actuator fairing under LEVCON hinge
      add(box(0.6, 0.08, 0.1, 0.03), skinF, 3.0, 2.18, 1.3*m).rotation.y = 0.36*m;
    }

    // ---------------- tail: stab pivots, fin pivots, tips ----------------
    for (const [i,m] of [[0,1],[1,-1]]){
      const pv = add(cyl(0.12, 0.12, 0.2, 12), skinF, -8.1, 2.06, 2.53*m); pv.rotation.x = Math.PI/2;
      add(box(0.6, 0.12, 0.08, 0.03), skinF, -8.0, 2.06, 2.5*m);
      // stab trailing-edge dischargers and RAM leading edge
      for (const z of [3.6, 4.3]) rod([-9.3 - (z-2.9)*0.09, 2.06, z*m], [-9.55 - (z-2.9)*0.09, 2.06, z*m], 0.008, mats.dark, 4);
      slabStrip(STAB[i], [-6.45, 2.35*m], [-8.3, 4.5*m], 1, 0.08, ramC, 0.02);
      // boom tail cone details
      add(new THREE.SphereGeometry(0.05, 8, 6), mats.lamp, -9.78, 2.17, 2.32*m);
      rod([-9.0, 2.4, 2.32*m], [-9.25, 2.55, 2.32*m], 0.012, mats.dark, 4);
      add(box(0.12, 0.04, 0.06, 0.01), skinF, -9.0, 2.4, 2.32*m);
      // fin pivot fairing and fin details
      const F = FINS[i];
      add(box(1.4, 0.14, 0.26, 0.05), skinF, -6.5, 2.42, 2.32*m).name = 'fin pivot fairing';
      // fin tip dielectric cap + RAM leading edge + dischargers (in fin local frame)
      const tipZ = 2.45*m;
      add(box(1.3, fT(2.4)*1.02, 0.1, 0.01), ramC, -7.8, 0, tipZ - 0.05*m, F.g1);
      bar(new V3(-4.75, 0, 0.05*m), new V3(-7.15, 0, 2.4*m), 0.08, fT(0)*1.05, ramC, F.g1, new V3(0,1,0));
      for (const z of [1.6, 2.2]) rod([-7.85 - z*0.245 + 0.02, 0, z*m], [-8.1 - z*0.245, 0, z*m], 0.008, mats.dark, 4, F.g1);
      // formation light strip
      add(box(0.5, fT(1.2)+0.01, 0.04, 0), mats.lamp, -6.7, 0, 1.2*m, F.g1);
    }
    // stinger tail: light, antenna, drag-chute cap
    add(new THREE.SphereGeometry(0.06, 10, 8), mats.lamp, -9.99, 2.0, 0);
    add(box(0.5, 0.1, 0.3, 0.03), seam, -9.75, 2.03, 0);
    rod([-9.2, surfY(CB,-9.2,0), 0], [-9.45, surfY(CB,-9.2,0)+0.18, 0], 0.012, mats.dark, 4);
    add(box(0.2, 0.04, 0.06, 0.01), skinF, -9.2, surfY(CB,-9.2,0), 0);

    // ---------------- spine: antennas, scoops ----------------
    for (const x of [1.6, -2.2, -4.6]){
      const y = surfY(SP, x, 0);
      add(box(0.3, 0.04, 0.1, 0.01), skinF, x, y, 0);
      const bl = K.extrude([[x+0.12, y], [x-0.02, y+0.24], [x-0.14, y+0.24], [x-0.12, y]], 0.025, mats.dark, 0, root, 0);
    }
    for (const m of [1,-1]){
      const x = 0.6, z = 0.42*m, y = surfY(SP, x, z);
      K.frustum([[x+0.3,z-0.09],[x+0.3,z+0.09],[x-0.3,z+0.11],[x-0.3,z-0.11]], [[x+0.25,z-0.07],[x+0.25,z+0.07],[x-0.3,z+0.09],[x-0.3,z-0.09]], y-0.05, y+0.09, skinF);
      add(box(0.03, 0.08, 0.15, 0), mats.dark, x+0.27, y+0.04, z);
    }
    // MAWS sensor domes
    for (const [x,z,top] of [[2.8,0,true],[7.9,0,false],[-7.6,0,true],[-7.4,0,false]]){
      const L = (x > 2) ? FB : CB;
      const y = surfY(L, x, z, top);
      add(new THREE.SphereGeometry(0.07, 10, 6), glassD, x, y, z);
      add(cyl(0.085, 0.085, 0.03, 10), skinF, x, y, z);
    }

    // ---------------- weapon bays (tunnel underside) ----------------
    const tb = x => surfY(CB, x, 0.3, false) - 0.011;
    for (const [xa, xb] of [[1.1,-2.5],[-2.75,-6.2]]){
      for (const m of [1,-1]){
        bar(new V3(xa, tb(xa), 0.03*m), new V3(xb, tb(xb), 0.03*m), 0.025, 0.016, seam);
        bar(new V3(xa, tb(xa), 0.62*m), new V3(xb, tb(xb), 0.62*m), 0.025, 0.016, seam);
        // sawtooth ends
        for (const xe of [xa, xb]){ const dir = xe===xa ? -1 : 1;
          for (let k=0;k<3;k++){ const z0 = 0.03+k*0.2, z1 = z0+0.1, z2 = z0+0.2;
            bar(new V3(xe, tb(xe), z0*m), new V3(xe+0.12*dir, tb(xe), z1*m), 0.025, 0.016, seam);
            bar(new V3(xe+0.12*dir, tb(xe), z1*m), new V3(xe, tb(xe), Math.min(z2,0.62)*m), 0.025, 0.016, seam); } }
        // door actuator bumps
        for (let k=0;k<3;k++){ const x = xa - (k+0.5)*(xa-xb)/3; add(box(0.12, 0.03, 0.05, 0.01), seam, x, tb(x)-0.005, 0.58*m); }
      }
    }

    // ---------------- external stores on wing pylons ----------------
    for (const m of [1,-1]){
      // inner: Kh-38 class air-to-surface missile
      pylon(3.7*m, -1.0, -3.7, 3.8, 0.155);
      // outer: R-74M short-range AAM
      pylon(5.45*m, -2.9, -4.9, 2.9, 0.085);
    }
    function pylon(z, xf, xr, mlen, mr){
      const yb = wBot(Math.abs(z));
      const ph = 0.28, xm = (xf+xr)/2;
      K.extrude([[xf, yb+0.04], [xr, yb+0.04], [xr+0.3, yb-ph], [xf-0.25, yb-ph]], 0.11, skinF, z).name = 'pylon';
      add(box((xf-xr)*0.85, 0.06, 0.07, 0.01), metal, xm, yb-ph-0.03, z);            // launch rail
      const my = yb - ph - 0.06 - mr;
      for (const dx of [-0.6, 0.6]) add(box(0.08, 0.06, 0.05, 0.01), metal, xm+dx, my+mr+0.02, z); // lugs
      const g = group(xm - 0.1, my, z);
      const bodyM = M(0xc9cdcf, {flatShading:false}), noseM = M(0x8a8f90, {flatShading:false});
      const b = add(cyl(mr, mr, mlen*0.82, 18), bodyM, 0, 0, 0, g); b.rotation.z = Math.PI/2;
      const n = add(new THREE.SphereGeometry(mr, 16, 10, 0, Math.PI*2, 0, Math.PI/2), mr > 0.1 ? noseM : glassD, mlen*0.41, 0, 0, g); n.rotation.z = -Math.PI/2; n.scale.y = mr > 0.1 ? 2.2 : 1.6;
      const t = add(cyl(mr*0.8, mr, 0.12, 14), M(0x3a3a3a), -mlen*0.44, 0, 0, g); t.rotation.z = Math.PI/2;
      for (let k=0;k<4;k++){
        const a = Math.PI/4 + k*Math.PI/2;
        const fg = group(0,0,0,g); fg.rotation.x = a;
        const span = mr > 0.1 ? 0.22 : 0.13;
        // tail fins
        K.extrude([[-mlen*0.36, mr*0.9], [-mlen*0.41+0.02, mr+span], [-mlen*0.41-0.08, mr+span], [-mlen*0.41-0.02, mr*0.9]], 0.012, M(0xb8bcbe), 0, fg, 0);
        // mid wings / canards
        if (mr > 0.1) K.extrude([[mlen*0.05, mr*0.9], [-mlen*0.05, mr+0.16], [-mlen*0.12, mr+0.16], [-mlen*0.12, mr*0.9]], 0.012, M(0xb8bcbe), 0, fg, 0);
        else K.extrude([[mlen*0.32, mr*0.9], [mlen*0.28, mr+0.07], [mlen*0.24, mr+0.07], [mlen*0.24, mr*0.9]], 0.01, M(0xb8bcbe), 0, fg, 0);
      }
      // warhead band
      const wb = add(cyl(mr*1.02, mr*1.02, 0.06, 18), M(0xb59c3a), mlen*0.22, 0, 0, g); wb.rotation.z = Math.PI/2;
    }
  }
  function surfZ(L, x, y){ // outer z of loft surface at height y (positive side, zc assumed 0)
    const S = L.sec(x), dy = y - S.yc, h = dy>=0?S.ht:S.hb, b = dy>=0?S.bt:S.bb;
    const s = Math.min(1, Math.pow(Math.abs(dy)/h, 1/b)); const c = Math.sqrt(Math.max(0,1-s*s));
    return S.hw*Math.pow(c, S.a);
  }
  function patchRing(L, xa, xb, off, mat){ const T = arcTable(L, (xa+xb)/2); return patch(L, xa, xb, 0, T.len*0.999, off, mat, 1, root, 48); }
  function stage3(){
    // canopy as a solid so camo never lands under it
    solids.push({inside: p => p.y > 2.5 && Math.pow((p.x-5.2)/1.95,2) + Math.pow((p.y-2.56)/0.7,2) + Math.pow(p.z/0.48,2) < 1});
    // ---------------- team-colour markings ----------------
    // segmented band along both fuselage sides (forebody below the chine, then nacelle outer sides)
    const sideBand = (L, m, xa, xb, s0, s1) => {
      const ta = T => m>0 ? s0 : T.len/2 - s1, tb = T => m>0 ? s1 : T.len/2 - s0;
      const p = patch(L, xa, xb, ta, tb, 0.022, team, 3); p.name = 'team band';
      return p;
    };
    for (const [i,m] of [[0,1],[1,-1]]){
      for (let k=0;k<4;k++){ const xa = 7.7 - k*0.95; sideBand(FB, m, xa, xa-0.78, -0.42, -0.2); }
      for (let k=0;k<9;k++){ const xa = 2.75 - k*1.08; sideBand(NAC[i], m, xa, xa-0.9, -0.2, 0.08); }
      // band across each side of each fin (follows the fin's faces)
      const F = FINS[i];
      const z0 = 1.15*m, z1 = 1.5*m;
      const ol = [[-4.7-1.15, z0], [-4.7-1.5, z1], [-7.85-1.5*0.245, z1], [-7.85-1.15*0.245, z0]];
      for (const s of [1,-1]){
        Slab(ol, (x,z)=> s>0 ? fT(Math.abs(z))/2+0.014 : -fT(Math.abs(z))/2-0.003, (x,z)=> s>0 ? fT(Math.abs(z))/2+0.003 : -fT(Math.abs(z))/2-0.014, team, F.g1, {solid:false}).mesh.name = 'fin team band';
      }
      // wing-tip team bands (top and bottom)
      const wol = [[xLE(6.3), 6.3*m], [xLE(6.75), 6.75*m], [xTE(6.75), 6.75*m], [xTE(6.3), 6.3*m]];
      Slab(wol, (x,z)=>wTop(Math.abs(z))+0.016, (x,z)=>wTop(Math.abs(z))+0.004, team, root, {solid:false});
      Slab(wol, (x,z)=>wBot(Math.abs(z))-0.004, (x,z)=>wBot(Math.abs(z))-0.016, team, root, {solid:false});
      // small team-colour board-number plate on the nose side, above the band
      patch(FB, 6.9, 6.25, m>0 ? 0.05 : T=>T.len/2-0.25, m>0 ? 0.25 : T=>T.len/2-0.05, 0.02, team, 2);
    }

    // ---------------- digital camouflage ----------------
    let n = 0;
    n += loftCamo(FB, 8.6, 2.0);
    n += loftCamo(CB, 3.6, -10.0);
    n += loftCamo(SP, 3.8, -6.5);
    for (const L of NAC) n += loftCamo(L, 2.95, -8.2);
    for (const L of BOOM) n += loftCamo(L, -3.7, -9.7);
    for (const S of WING) n += slabCamo(S);
    for (const S of LERX) n += slabCamo(S);
    for (const S of LEVC) n += slabCamo(S);
    for (const S of STAB) n += slabCamo(S);
    for (const S of FINS) n += slabCamo(S);
    K.__camo = n;
  }
  function stage4(){
    const OFF = 0.014;
    const panelL = (L, xa, xb, za, zb, top) => {
      loftBar(L, xa, za, xb, za, top, 0.025, seam, 0.016, OFF); loftBar(L, xb, za, xb, zb, top, 0.025, seam, 0.016, OFF);
      loftBar(L, xb, zb, xa, zb, top, 0.025, seam, 0.016, OFF); loftBar(L, xa, zb, xa, za, top, 0.025, seam, 0.016, OFF);
    };
    const panelS = (S, xa, xb, za, zb, side) => {
      slabStrip(S, [xa,za],[xb,za], side, 0.025, seam, 0.016, 0.012); slabStrip(S, [xb,za],[xb,zb], side, 0.025, seam, 0.016, 0.012);
      slabStrip(S, [xb,zb],[xa,zb], side, 0.025, seam, 0.016, 0.012); slabStrip(S, [xa,zb],[xa,za], side, 0.025, seam, 0.016, 0.012);
    };
    for (const [i,m] of [[0,1],[1,-1]]){
      const N = NAC[i];
      // nacelle top and bottom access panels
      for (const [xa,xb] of [[-0.5,-2.0],[-2.3,-3.8],[-4.1,-5.6]]) panelL(N, xa, xb, 1.3*m, 1.85*m, true);
      for (const [xa,xb] of [[2.4,0.6],[-2.8,-4.6],[-5.0,-6.6]]) panelL(N, xa, xb, 1.3*m, 1.95*m, false);
      // wing panels, top and bottom
      for (const side of [1,-1]){
        for (const [xa,xb,za,zb] of [[-1.2,-2.6,2.6,3.4],[-3.0,-4.4,2.4,3.4],[-2.8,-3.9,4.0,4.8],[-4.0,-4.9,5.7,6.4]]) panelS(WING[i], xa, xb, za*m, zb*m, side);
        panelS(STAB[i], -7.6, -8.6, 2.7*m, 3.3*m, side);
      }
      // fin panels on both faces (fin local frame)
      const F = FINS[i];
      for (const s of [1,-1]){
        const yy = z => s*(fT(Math.abs(z))/2 + 0.012);
        const P = (x,z) => new V3(x, yy(z), z*m);
        const pts = [[-5.6,0.3],[-6.8,0.3],[-6.9,0.85],[-5.9,0.85]];
        for (let k=0;k<4;k++){ const a = pts[k], b = pts[(k+1)%4]; bar(P(a[0],a[1]), P(b[0],b[1]), 0.025, 0.016, seam, F.g1, new V3(0,s,0)); }
      }
      // nacelle aft cooling scoops
      for (const dz of [-0.25, 0.2]){
        const x = -7.0, z = (1.58+dz)*m, y = surfY(N, x, z, true);
        K.frustum([[x+0.25,z-0.07],[x+0.25,z+0.07],[x-0.25,z+0.09],[x-0.25,z-0.09]], [[x+0.2,z-0.05],[x+0.2,z+0.05],[x-0.25,z+0.07],[x-0.25,z-0.07]], y-0.04, y+0.07, skinF);
        add(box(0.02, 0.06, 0.13, 0), mats.dark, x+0.22, y+0.03, z);
      }
      // cheek side-looking radar arrays (dielectric panels below the cockpit)
      patch(FB, 7.35, 6.2, m>0 ? -0.17 : T=>T.len/2+0.05, m>0 ? -0.05 : T=>T.len/2+0.17, 0.017, radome, 2);
      // nose formation-light strips
      patch(FB, 8.2, 7.9, m>0 ? -0.03 : T=>T.len/2-0.03, m>0 ? 0.03 : T=>T.len/2+0.03, 0.02, mats.lamp, 1);
    }
    // centre body / forebody panels
    panelL(CB, -6.7, -8.1, 0.15, 0.5, true); panelL(CB, -6.7, -8.1, -0.15, -0.5, true);
    panelL(FB, 8.3, 7.75, -0.3, 0.3, true);
    panelL(FB, 8.2, 6.7, -0.28, 0.28, false);
    panelL(FB, 4.6, 3.6, -0.32, 0.32, false);
    panelL(FB, 8.0, 7.2, -0.25, -0.45, true);                 // refuelling-probe door (port)
    // louvred vents on the spine
    for (const m of [1,-1]){
      const x = -5.3, z = 0.22*m, y = surfY(SP, x, z, true);
      add(box(0.7, 0.03, 0.22, 0.01), mats.dark, x, y+0.005, z);
      for (let k=0;k<5;k++) { const sl = add(box(0.05, 0.03, 0.2, 0), M(0x5d666e), x-0.28+k*0.14, y+0.025, z); sl.rotation.z = 0.5; }
    }
    // anti-collision beacons and belly blade antennas
    add(new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI*2, 0, Math.PI/2), mats.red, -1.0, surfY(SP,-1.0,0)-0.01, 0);
    add(cyl(0.07, 0.07, 0.03, 10), skinF, -1.0, surfY(SP,-1.0,0), 0);
    { const y = surfY(CB, -2.62, 0, false); const b = add(new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI*2, 0, Math.PI/2), mats.red, -2.62, y+0.01, 0); b.rotation.x = Math.PI; add(cyl(0.07,0.07,0.03,10), skinF, -2.62, y, 0); }
    for (const [L,x] of [[FB,3.95],[CB,-6.6]]){
      const y = surfY(L, x, 0, false);
      add(box(0.3, 0.04, 0.1, 0.01), skinF, x, y, 0);
      K.extrude([[x+0.12, y], [x-0.02, y-0.22], [x-0.14, y-0.22], [x-0.12, y]], 0.025, mats.dark, 0, root, 0);
    }
    // remove-before-flight streamers on the pitot probes
    const rbf = M(0xc8281e);
    for (const m of [1,-1]){
      const S = FB.sec(8.35), x = 8.9, z = (S.hw+0.055)*m, y = S.yc+0.02;
      add(cyl(0.025, 0.025, 0.12, 8), rbf, x, y, z).rotation.z = Math.PI/2;
      add(box(0.05, 0.32, 0.006, 0), rbf, x-0.03, y-0.17, z);
    }
    // wheel chocks with tie ropes
    const chockM = M(0x9a6a2c);
    for (const m of [1,-1]){
      for (const s of [1,-1]) add(box(0.26, 0.18, 0.42, 0.03), chockM, MGX + s*0.41, 0.09, 2.0*m);
      add(box(0.84, 0.03, 0.03, 0), M(0xd8c9a0), MGX, 0.05, (2.0+0.19)*m);
    }
    for (const s of [1,-1]) add(box(0.18, 0.13, 0.55, 0.03), chockM, NGX + s*0.29, 0.065, 0);
    add(box(0.6, 0.03, 0.03, 0), M(0xd8c9a0), NGX, 0.05, 0.3);
    // crew boarding ladder hooked on the port cockpit sill
    const lad = M(0xd7d2c4, {roughness:0.6});
    const LX = 5.95, bot = [-1.55, 0], top = [-0.97, 2.25];
    for (const dx of [-0.22, 0.22]){
      rod([LX+dx, 0.02, bot[0]], [LX+dx, top[1], top[0]], 0.03, lad, 8);
      add(box(0.08, 0.04, 0.12, 0.01), M(0x222222), LX+dx, 0.02, bot[0]);                 // rubber foot
      const zt = -surfZ(FB, LX+dx, 2.42) - 0.03;
      rod([LX+dx, top[1], top[0]], [LX+dx, 2.42, zt], 0.025, lad, 6);                         // hook arm
      add(box(0.08, 0.04, 0.08, 0.01), M(0x222222), LX+dx, 2.42, zt);                        // hook pad
    }
    for (let k=1;k<=8;k++){ const f = k/9; rod([LX-0.22, f*top[1], bot[0]+f*(top[0]-bot[0])], [LX+0.22, f*top[1], bot[0]+f*(top[0]-bot[0])], 0.018, lad, 6); }
  }

  if (STAGE >= 2) stage2();
  if (STAGE >= 3) stage3();
  if (STAGE >= 4) stage4();
}});
