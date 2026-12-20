// Bell Boeing MV-22B Osprey — tiltrotor assault transport, parked in helicopter mode.
// Built from scratch: lofted superellipse fuselage, airfoil-lofted wing/tail/blades, lathe nacelles.
registerVehicle({ id:'mv22b', name:'MV-22B Osprey', nation:'United States', role:'Tiltrotor assault transport', build(K){
const {THREE, add, box, cyl, group, paint, M, mats} = K;
const V3 = THREE.Vector3, UP = new V3(0,1,0), PI = Math.PI;
const team = mats.team;

// ---------- materials (USMC tactical grey) ----------
const body   = paint(0x7a8288, {flatShading:false});
const bodyD  = paint(0x667075, {flatShading:false});
const panelM = paint(0x71797f, {flatShading:false});
const walk   = paint(0x4b5155, {flatShading:false});
const radomeM= paint(0x838a8f, {flatShading:false});
const bladeM = paint(0x585e63, {flatShading:false});
const frameM = paint(0x596065, {flatShading:false});
const glass  = M(0x1b465e, {roughness:0.22, metalness:0.25, flatShading:false});
const seam   = M(0x4c5257, {flatShading:false});
const steel  = mats.steel, dark = mats.dark, rubber = mats.rubber;
const metal  = M(0x9ca2a6, {roughness:0.4, metalness:0.5, flatShading:false});
const chrome = M(0xc8ccd0, {roughness:0.25, metalness:0.7, flatShading:false});
const gearM  = paint(0x8a9196, {flatShading:false});
const exhM   = M(0x2d2926, {roughness:0.6, metalness:0.4, flatShading:false});
const soot   = M(0x3d3a37, {roughness:0.8, flatShading:false});
const lampW  = mats.lamp;
const redL   = M(0xc4261c, {roughness:0.35});
const grnL   = M(0x1d9e48, {roughness:0.35});
const slime  = M(0x9fb07a, {roughness:0.5, flatShading:false});   // formation light strips
const black  = M(0x161616, {flatShading:false});

// ---------- generic geometry tools ----------
function gridGeo(NU, NV, P, closeV, caps){
  const pos = [], uv = [], idx = [], ncol = closeV ? NV : NV + 1;
  for(let i=0;i<=NU;i++) for(let j=0;j<ncol;j++){ const p = P(i,j); pos.push(p.x,p.y,p.z); uv.push(i/NU*3, j/NV*3); }
  for(let i=0;i<NU;i++) for(let j=0;j<NV;j++){
    const j1 = closeV ? (j+1)%ncol : j+1;
    const a = i*ncol+j, b = i*ncol+j1, c = (i+1)*ncol+j, d = (i+1)*ncol+j1;
    idx.push(a,b,d, a,d,c);
  }
  if(caps){
    [0, NU].forEach(ri => {
      const base = pos.length/3; let cx=0, cy=0, cz=0;
      for(let j=0;j<ncol;j++){ const k=(ri*ncol+j)*3; cx+=pos[k]; cy+=pos[k+1]; cz+=pos[k+2]; }
      for(let j=0;j<ncol;j++){ const k=(ri*ncol+j)*3; pos.push(pos[k],pos[k+1],pos[k+2]); uv.push(0,0); }
      pos.push(cx/ncol, cy/ncol, cz/ncol); uv.push(0,0);
      const ctr = base + ncol;
      for(let j=0;j<NV;j++){ const j1 = closeV ? (j+1)%ncol : j+1; idx.push(ctr, base+j, base+j1); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function flipGeo(g){ const ix = g.index.array; for(let i=0;i<ix.length;i+=3){ const t=ix[i+1]; ix[i+1]=ix[i+2]; ix[i+2]=t; } g.index.needsUpdate = true; g.computeVertexNormals(); }
// closed meshes: make the signed volume positive (outward faces)
function fixOrient(g){
  if(!g.index) g = toIndexed(g);
  const p = g.attributes.position, ix = g.index.array; let v = 0;
  const a = new V3(), b = new V3(), c = new V3();
  for(let i=0;i<ix.length;i+=3){ a.fromBufferAttribute(p,ix[i]); b.fromBufferAttribute(p,ix[i+1]); c.fromBufferAttribute(p,ix[i+2]); v += a.dot(b.clone().cross(c)); }
  if(v < 0) flipGeo(g);
  return g;
}
function toIndexed(g){ const n = g.attributes.position.count, ix = []; for(let i=0;i<n;i++) ix.push(i); g.setIndex(ix); return g; }
// open patches: orient so the middle triangle faces along outFn(point)
function orientOpen(g, outFn){
  const p = g.attributes.position, ix = g.index.array, m = Math.floor(ix.length/6)*3;
  const a = new V3().fromBufferAttribute(p,ix[m]), b = new V3().fromBufferAttribute(p,ix[m+1]), c = new V3().fromBufferAttribute(p,ix[m+2]);
  const n = b.clone().sub(a).cross(c.clone().sub(a));
  if(n.dot(outFn(a)) < 0) flipGeo(g);
  return g;
}
// place a mesh on a surface frame {p, n, tx}: local Y = normal, local X = tangent
const _m4 = new THREE.Matrix4();
function onFrame(geo, mat, f, parent){
  const m = add(geo, mat, f.p.x, f.p.y, f.p.z, parent);
  const Y = f.n.clone().normalize(), X = f.tx.clone(); X.addScaledVector(Y, -X.dot(Y)).normalize();
  const Z = new V3().crossVectors(X, Y);
  m.quaternion.setFromRotationMatrix(_m4.makeBasis(X, Y, Z));
  return m;
}
// cylinder (axis Y) stretched between two points
function rod(p1, p2, r, mat, seg=8, parent){
  const d = new V3().subVectors(p2, p1), L = d.length();
  const m = add(cyl(r, r, L, seg), mat, (p1.x+p2.x)/2, (p1.y+p2.y)/2, (p1.z+p2.z)/2, parent);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
const v3 = (x,y,z) => new V3(x,y,z);

// superellipse loft along X. S rows: [x, yBottom, yTop, halfWidth, exponent], descending x.
function Loft(S, zc=0){
  // monotone cubic (Fritsch-Carlson) interpolation of each section parameter along x -> smooth skin
  const nS = S.length, T = S.map(() => [0,0,0,0,0]);
  for(let q=1;q<5;q++){
    const d = []; for(let i=0;i<nS-1;i++) d.push((S[i+1][q]-S[i][q])/(S[i+1][0]-S[i][0]));
    for(let i=0;i<nS;i++){
      if(i===0) T[i][q] = d[0]; else if(i===nS-1) T[i][q] = d[nS-2];
      else T[i][q] = (d[i-1]*d[i] <= 0) ? 0 : (d[i-1]+d[i])/2;
    }
    for(let i=0;i<nS-1;i++){ if(d[i]===0){ T[i][q]=0; T[i+1][q]=0; continue; } const a=T[i][q]/d[i], b=T[i+1][q]/d[i], h=a*a+b*b; if(h>9){ const t=3/Math.sqrt(h); T[i][q]=t*a*d[i]; T[i+1][q]=t*b*d[i]; } }
  }
  const sec = x => {
    if(x >= S[0][0]) return S[0];
    for(let i=0;i<nS-1;i++){ const a=S[i], b=S[i+1]; if(x<=a[0] && x>=b[0]){
      const h = b[0]-a[0], k = (x-a[0])/h, k2 = k*k, k3 = k2*k;
      const h00 = 2*k3-3*k2+1, h10 = k3-2*k2+k, h01 = -2*k3+3*k2, h11 = k3-k2;
      return a.map((v,q) => q===0 ? x : h00*v + h10*h*T[i][q] + h01*b[q] + h11*h*T[i+1][q]);
    } }
    return S[nS-1];
  };
  const yc = x => { const s = sec(x); return (s[1]+s[2])/2; };
  const raw = (x,t) => {
    const s = sec(x), a = (s[2]-s[1])/2, c = Math.cos(t), si = Math.sin(t), e = 2/s[4];
    return new V3(x, (s[1]+s[2])/2 + a*Math.sign(c)*Math.pow(Math.abs(c),e), zc + s[3]*Math.sign(si)*Math.pow(Math.abs(si),e));
  };
  const outv = p => new V3(0, p.y - yc(p.x), p.z - zc);
  function frame(x, t, off=0){
    const p = raw(x,t);
    const tx = raw(x+0.02,t).sub(raw(x-0.02,t)).normalize();
    const tt = raw(x,t+0.006).sub(raw(x,t-0.006)).normalize();
    let n = new V3().crossVectors(tx, tt).normalize();
    const o = outv(p);
    if(!isFinite(n.x) || n.lengthSq() < 0.5) n = o.clone().normalize();
    if(n.dot(o) < 0) n.negate();
    return {p: p.addScaledVector(n, off), n, tx, tt};
  }
  function patch(x0, x1, t0, t1, off, mat, nx=8, nt=8, parent){
    const g = gridGeo(nx, nt, (i,j) => frame(x0+(x1-x0)*i/nx, t0+(t1-t0)*j/nt, off).p, false, false);
    orientOpen(g, outv);
    return add(g, mat, 0, 0, 0, parent);
  }
  function solid(mat, step=0.2, nt=48){
    const xs = new Set(S.map(r => +r[0].toFixed(3)));
    for(let x = S[0][0]; x > S[S.length-1][0]; x -= step) xs.add(+x.toFixed(3));
    for(let k=1;k<24;k++){ xs.add(+(S[0][0] - k*0.035).toFixed(3)); xs.add(+(S[S.length-1][0] + k*0.03).toFixed(3)); }
    const arr = [...xs].sort((a,b) => b-a);
    const g = gridGeo(arr.length-1, nt, (i,j) => raw(arr[i], -PI + 2*PI*j/nt), true, true);
    fixOrient(g);
    return add(g, mat);
  }
  return {sec, yc, raw, frame, patch, solid};
}

// airfoil loft. secs: {le:[x,y,z], cd:[chord dir], td:[thickness dir], c, t, umax?, s?} along the span
function Foil(secs){
  const N = secs.length; secs.forEach((s,i) => { if(s.s === undefined) s.s = i/(N-1); if(s.umax === undefined) s.umax = 1; });
  const ht = (u,t) => 5*t*(0.2969*Math.sqrt(Math.max(u,0)) - 0.1260*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
  function at(sf){
    let i = 0; while(i < N-2 && sf > secs[i+1].s) i++;
    const a = secs[i], b = secs[i+1], k = Math.min(1, Math.max(0, (sf-a.s)/(b.s-a.s)));
    const L = (p,q) => new V3(p[0]+(q[0]-p[0])*k, p[1]+(q[1]-p[1])*k, p[2]+(q[2]-p[2])*k);
    return {le:L(a.le,b.le), cd:L(a.cd,b.cd).normalize(), td:L(a.td,b.td).normalize(), c:a.c+(b.c-a.c)*k, t:a.t+(b.t-a.t)*k, umax:a.umax+(b.umax-a.umax)*k};
  }
  function pt(sf, u, side, off=0){ const s = at(sf); return s.le.clone().addScaledVector(s.cd, u*s.c).addScaledVector(s.td, side*(ht(u,s.t)*s.c + off)); }
  function frame(sf, u, side, off=0){
    const s = at(sf), p = pt(sf,u,side,off);
    const span = pt(Math.min(1,sf+0.01),u,side,off).sub(pt(Math.max(0,sf-0.01),u,side,off)).normalize();
    return {p, n: s.td.clone().multiplyScalar(side), tx: span, cd: s.cd};
  }
  function solid(mat, nu=12, ns, parent){
    ns = ns || (N-1)*6;
    const g = gridGeo(ns, 2*nu, (i,j) => {
      const sf = i/ns, um = at(sf).umax;
      const U = k => um*(1-Math.cos(PI*k/nu))/2;
      return j <= nu ? pt(sf, U(nu-j), 1) : pt(sf, U(j-nu), -1);
    }, true, true);
    fixOrient(g);
    return add(g, mat, 0, 0, 0, parent);
  }
  function patch(sf0, sf1, u0, u1, side, off, mat, ns=6, nu=6, parent){
    const g = gridGeo(ns, nu, (i,j) => pt(sf0+(sf1-sf0)*i/ns, u0+(u1-u0)*j/nu, side, off), false, false);
    const td = at((sf0+sf1)/2).td.clone().multiplyScalar(side);
    orientOpen(g, () => td);
    return add(g, mat, 0, 0, 0, parent);
  }
  return {at, pt, frame, solid, patch};
}

// small reusable geometries
const rivG  = cyl(0.021, 0.021, 0.014, 6);
const boltG = cyl(0.03, 0.03, 0.03, 6);
const UPV = v3(0,1,0);

// =====================================================================
// FUSELAGE
// =====================================================================
const FUS = Loft([
  [ 8.32, 1.63, 1.73, 0.05, 2.2],
  [ 8.24, 1.40, 1.97, 0.34, 2.3],
  [ 8.05, 1.17, 2.20, 0.60, 2.4],
  [ 7.70, 0.97, 2.47, 0.86, 2.6],
  [ 7.25, 0.84, 2.78, 1.05, 2.8],
  [ 6.75, 0.76, 3.10, 1.17, 3.0],
  [ 6.15, 0.72, 3.36, 1.25, 3.1],
  [ 5.40, 0.70, 3.50, 1.30, 3.2],
  [ 4.40, 0.70, 3.55, 1.32, 3.2],
  [ 2.60, 0.70, 3.57, 1.33, 3.2],
  [-2.30, 0.70, 3.59, 1.33, 3.2],
  [-2.90, 0.72, 3.59, 1.33, 3.2],
  [-3.50, 0.92, 3.60, 1.31, 3.2],
  [-4.30, 1.36, 3.56, 1.26, 3.1],
  [-5.20, 1.90, 3.53, 1.14, 3.0],
  [-6.10, 2.40, 3.51, 0.97, 2.9],
  [-7.00, 2.82, 3.49, 0.76, 2.8],
  [-7.85, 3.08, 3.47, 0.50, 2.6],
  [-8.45, 3.21, 3.43, 0.22, 2.4],
]);
FUS.solid(body, 0.18, 56);
// wing-root fairing on the cabin roof (carries the wing and its stow ring)
const WF = Loft([
  [ 2.60, 3.20, 3.50, 0.30, 2.4],
  [ 2.00, 3.10, 3.74, 0.86, 2.8],
  [ 1.20, 3.05, 3.86, 1.06, 3.2],
  [-1.80, 3.05, 3.88, 1.08, 3.2],
  [-2.70, 3.08, 3.76, 0.92, 2.8],
  [-3.50, 3.20, 3.56, 0.36, 2.4],
]);
WF.solid(body, 0.15, 40);

// radome seam and darker radome tip
FUS.patch(8.33, 7.62, -PI, PI, 0.004, radomeM, 36, 48);
FUS.patch(7.64, 7.60, -PI, PI, 0.009, seam, 1, 40);

// ---------- cockpit glazing ----------
[-1,1].forEach(s => {
  // windshield panes
  FUS.patch(7.42, 6.38, s*0.05, s*0.86, 0.012, glass, 8, 8);
  // side windows (two panes) and a lower chin window
  FUS.patch(6.88, 6.32, s*0.98, s*1.44, 0.012, glass, 5, 6);
  FUS.patch(6.24, 5.72, s*0.98, s*1.40, 0.012, glass, 5, 6);
  FUS.patch(7.30, 6.80, s*1.62, s*2.02, 0.010, glass, 5, 5);
  // frames
  FUS.patch(7.46, 6.34, s*0.86, s*0.98, 0.02, frameM, 8, 2);   // A-pillar
  FUS.patch(6.42, 6.32, s*0.04, s*0.98, 0.02, frameM, 1, 8);   // windshield top bow
  FUS.patch(7.50, 7.40, s*0.04, s*0.98, 0.02, frameM, 1, 8);   // windshield sill
  FUS.patch(6.92, 5.68, s*1.44, s*1.52, 0.02, frameM, 8, 1);   // side sill
  FUS.patch(6.34, 6.24, s*0.98, s*1.44, 0.02, frameM, 1, 4);   // side mullion
  FUS.patch(5.76, 5.66, s*0.98, s*1.44, 0.02, frameM, 1, 4);   // aft frame
  FUS.patch(7.34, 6.76, s*1.58, s*1.62, 0.018, frameM, 4, 1);
  FUS.patch(7.34, 6.76, s*2.02, s*2.06, 0.018, frameM, 4, 1);
  FUS.patch(6.84, 6.78, s*1.58, s*2.06, 0.018, frameM, 1, 3);
  FUS.patch(7.34, 7.28, s*1.58, s*2.06, 0.018, frameM, 1, 3);
  // wiper
  const wf = FUS.frame(7.32, s*0.45, 0.03);
  const wp = onFrame(box(0.5, 0.02, 0.035, 0.005), black, wf); wp.rotateY(s*0.5);
  onFrame(boltG, black, FUS.frame(7.40, s*0.45, 0.02));
});
FUS.patch(7.46, 6.34, -0.05, 0.05, 0.022, frameM, 8, 1);       // centre post
// anti-glare panel ahead of windshield
FUS.patch(7.62, 7.50, -0.95, 0.95, 0.006, walk, 2, 10);
// eyebrow window frame strip on top of the cockpit
FUS.patch(6.32, 5.40, -0.55, 0.55, 0.006, panelM, 6, 8);

// ---------- cabin door (starboard, split upper/lower) ----------
FUS.patch(4.82, 3.78, 0.98, 2.15, 0.006, panelM, 6, 10);
FUS.patch(4.86, 4.80, 0.94, 2.19, 0.014, seam, 1, 10);
FUS.patch(3.80, 3.74, 0.94, 2.19, 0.014, seam, 1, 10);
FUS.patch(4.86, 3.74, 0.94, 0.98, 0.014, seam, 6, 1);
FUS.patch(4.86, 3.74, 2.15, 2.19, 0.014, seam, 6, 1);
FUS.patch(4.86, 3.74, 1.56, 1.59, 0.014, seam, 6, 1);           // split line
FUS.patch(4.62, 4.00, 1.12, 1.40, 0.012, glass, 4, 4);           // door window
onFrame(box(0.16, 0.04, 0.04, 0.01), black, FUS.frame(3.92, 1.50, 0.02));      // handle
onFrame(box(0.16, 0.04, 0.04, 0.01), black, FUS.frame(3.92, 1.68, 0.02));
[1.85, 2.0].forEach(t => onFrame(box(0.5, 0.03, 0.06, 0.01), steel, FUS.frame(4.30, t, 0.02)));  // integral steps
// door hinge fittings
[4.75, 4.25, 3.85].forEach(x => onFrame(box(0.08, 0.04, 0.06, 0.01), steel, FUS.frame(x, 2.17, 0.02)));
// port crew escape hatch
FUS.patch(4.6, 3.9, -1.05, -1.48, 0.006, panelM, 4, 5);
FUS.patch(4.64, 3.86, -1.03, -1.05, 0.013, seam, 4, 1);
FUS.patch(4.64, 3.86, -1.48, -1.50, 0.013, seam, 4, 1);
FUS.patch(4.64, 4.60, -1.03, -1.50, 0.013, seam, 1, 4);
FUS.patch(3.90, 3.86, -1.03, -1.50, 0.013, seam, 1, 4);
onFrame(box(0.14, 0.04, 0.04, 0.01), redL, FUS.frame(4.25, -1.26, 0.02));

// ---------- cabin windows ----------
[[2.95,1],[1.30,1],[-0.75,1],[3.2,-1],[1.6,-1],[0.0,-1],[-1.6,-1]].forEach(([x,s]) => {
  FUS.patch(x+0.17, x-0.17, s*1.30, s*1.50, 0.010, glass, 3, 3);
  FUS.patch(x+0.21, x-0.21, s*1.27, s*1.30, 0.016, frameM, 3, 1);
  FUS.patch(x+0.21, x-0.21, s*1.50, s*1.53, 0.016, frameM, 3, 1);
  FUS.patch(x+0.21, x+0.17, s*1.27, s*1.53, 0.016, frameM, 1, 3);
  FUS.patch(x-0.17, x-0.21, s*1.27, s*1.53, 0.016, frameM, 1, 3);
});

// ---------- team-colour stripe segments along both fuselage sides ----------
const stripeX = [[3.30,2.05],[1.92,0.67],[0.54,-0.71],[-0.84,-2.09],[-2.22,-3.47],[-3.60,-4.85],[-4.98,-6.23],[-6.36,-7.40]];
[-1,1].forEach(s => stripeX.forEach(([a,b]) => {
  FUS.patch(a, b, s*1.02, s*1.17, 0.012, team, 6, 3);
}));

// ---------- frames / seams and rivet rows ----------
const seamX = [6.95, 5.30, 2.40, 0.60, -1.40, -3.00, -4.70, -6.30, -7.70];
seamX.forEach(x => {
  FUS.patch(x+0.015, x-0.015, -1.62, 1.62, 0.006, seam, 1, 20);
  for(let t=-1.5; t<=1.51; t+=0.15){ if(Math.abs(Math.abs(t)-1.1) < 0.1) continue; onFrame(rivG, seam, FUS.frame(x+0.06, t, 0.003)); }
});
// longitudinal seams on the shoulders and lower sides
[-1,1].forEach(s => {
  FUS.patch(5.30, -7.70, s*0.70, s*0.72, 0.006, seam, 24, 1);
  FUS.patch(5.30, -3.00, s*1.88, s*1.90, 0.006, seam, 16, 1);
  for(let x=5.1; x>-7.6; x-=0.26) onFrame(rivG, seam, FUS.frame(x, s*0.76, 0.003));
  for(let x=5.1; x>-7.6; x-=0.26) onFrame(rivG, seam, FUS.frame(x, s*0.30, 0.003));
});

// ---------- access panels with fasteners ----------
function panelF(x, t, w, h, mat=panelM){
  const f = FUS.frame(x, t, 0.006);
  onFrame(box(w, 0.012, h, 0.004), mat, f);
  const X = f.tx.clone(); X.addScaledVector(f.n, -X.dot(f.n)).normalize(); const Z = new V3().crossVectors(X, f.n);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b]) => {
    const p = f.p.clone().addScaledVector(X, a*(w/2-0.05)).addScaledVector(Z, b*(h/2-0.05)).addScaledVector(f.n, 0.008);
    onFrame(rivG, seam, {p, n:f.n, tx:f.tx});
  });
}
[-1,1].forEach(s => {
  [6.1, 5.7].forEach(x => panelF(x, s*0.4, 0.3, 0.34));
  [3.6, 2.0, 0.2, -1.1, -2.6, -3.6, -5.4, -6.9].forEach(x => panelF(x, s*0.5, 0.45, 0.32));
  [-4.0, -5.0, -6.0, -7.0].forEach(x => panelF(x, s*1.38, 0.5, 0.3));
  [-4.3, -5.6].forEach(x => panelF(x, s*1.75, 0.45, 0.26));
  [6.45, 5.2].forEach(x => panelF(x, s*2.25, 0.36, 0.3));
  [7.0, 5.6].forEach(x => panelF(x, s*1.82, 0.28, 0.24));
  [4.1, 2.6, 1.0].forEach(x => { if(s < 0 || x < 3.6) panelF(x, s*1.78, 0.34, 0.24); });
});
[3.0, 1.4, -0.4, -2.4, -4.0, -6.2, -7.4].forEach(x => panelF(x, 0, 0.5, 0.42));
[5.0, 3.4, 1.6, -0.2, -2.0].forEach(x => panelF(x, PI, 0.5, 0.42));

// ---------- rear loading ramp (closed) and aft door ----------
FUS.patch(-3.02, -6.35, PI-1.05, PI+1.05, 0.006, bodyD, 12, 10);
FUS.patch(-6.35, -7.55, PI-0.95, PI+0.95, 0.006, panelM, 6, 10);
FUS.patch(-2.98, -3.04, PI-1.10, PI+1.10, 0.014, seam, 1, 10);
FUS.patch(-6.32, -6.38, PI-1.10, PI+1.10, 0.014, seam, 1, 10);
[-1,1].forEach(s => {
  FUS.patch(-3.0, -7.55, s*(PI-1.05), s*(PI-1.10), 0.014, seam, 14, 1);
  // ramp side hinge/actuator fairings
  onFrame(box(0.9, 0.08, 0.14, 0.03), bodyD, FUS.frame(-3.6, s*(PI-1.2), 0.03));
  // ramp toe ribs
  [-0.55, 0.55].forEach(dt => onFrame(box(1.4, 0.04, 0.06, 0.01), seam, FUS.frame(-5.4, PI+dt*s, 0.015)));
});
[-0.6, 0, 0.6].forEach(dt => onFrame(box(0.18, 0.06, 0.12, 0.02), steel, FUS.frame(-3.02, PI+dt, 0.02)));
// ramp centre grip strips
for(let x=-3.4; x>-6.2; x-=0.4) onFrame(box(0.06, 0.02, 0.9, 0.005), seam, FUS.frame(x, PI, 0.012));

// ---------- tail cone end ----------
FUS.patch(-8.0, -8.46, -PI, PI, 0.004, bodyD, 3, 24);
add(box(0.12, 0.12, 0.12, 0.03), lampW, -8.48, 3.32, 0);           // tail position light

// =====================================================================
// SPONSONS
// =====================================================================
const spons = [-1,1].map(s => Loft([
  [ 2.50, 1.22, 1.56, 0.20, 2.4],
  [ 2.10, 0.98, 1.86, 0.55, 2.6],
  [ 1.40, 0.87, 2.02, 0.86, 2.8],
  [ 0.60, 0.85, 2.06, 0.96, 3.0],
  [-2.20, 0.85, 2.06, 0.96, 3.0],
  [-2.90, 0.88, 1.98, 0.86, 2.8],
  [-3.50, 1.02, 1.85, 0.56, 2.6],
  [-3.92, 1.26, 1.66, 0.20, 2.4],
], s*1.64));
spons.forEach((SP, k) => {
  const s = k ? 1 : -1;
  SP.solid(body, 0.15, 40);
  // seams
  [1.5, 0.0, -1.6, -2.8].forEach(x => { SP.patch(x+0.015, x-0.015, s*0.15, s*2.9, 0.005, seam, 1, 12); });
  SP.patch(2.2, -3.6, s*1.30, s*1.32, 0.005, seam, 16, 1);
  // fasteners along the top seam
  for(let x=1.9; x>-3.3; x-=0.24) onFrame(rivG, seam, SP.frame(x, s*1.24, 0.003));
  for(let x=1.9; x>-3.3; x-=0.24) onFrame(rivG, seam, SP.frame(x, s*0.55, 0.003));
  // access panels
  [1.0, -0.7, -2.3].forEach(x => {
    const f = SP.frame(x, s*1.7, 0.006); onFrame(box(0.5, 0.012, 0.3, 0.004), panelM, f);
    [-0.19, 0.19].forEach(dx => onFrame(rivG, seam, SP.frame(x+dx, s*1.6, 0.012)));
    [-0.19, 0.19].forEach(dx => onFrame(rivG, seam, SP.frame(x+dx, s*1.82, 0.012)));
  });
  // fuel filler cap and tie-down ring
  onFrame(cyl(0.07, 0.07, 0.03, 10), steel, SP.frame(0.2, s*0.85, 0.01));
  onFrame(cyl(0.05, 0.05, 0.02, 8), steel, SP.frame(-1.1, s*2.3, 0.01));
  const tr = onFrame(new THREE.TorusGeometry(0.06, 0.015, 4, 10), steel, SP.frame(-1.1, s*2.3, 0.03)); tr.rotateX(PI/2);
  // nose of sponson: landing / formation lights
  onFrame(box(0.08, 0.04, 0.3, 0.01), slime, SP.frame(1.6, s*1.55, 0.008));
  onFrame(box(0.08, 0.04, 0.3, 0.01), slime, SP.frame(-3.2, s*1.45, 0.008));
  onFrame(cyl(0.09, 0.09, 0.05, 10), lampW, SP.frame(2.15, s*2.2, 0.01));
  // chaff / flare dispenser (ALE-47) on the aft sponson side
  {
    const f = SP.frame(-2.85, s*1.72, 0.0);
    const d = onFrame(box(0.62, 0.12, 0.34, 0.02), bodyD, f);
    for(let i=0;i<8;i++) for(let j=0;j<3;j++){
      const p = d.localToWorld ? null : null;
      const ff = SP.frame(-2.85 + (i-3.5)*0.07, s*(1.72 + (j-1)*0.085), 0.065);
      onFrame(cyl(0.024, 0.024, 0.03, 6), black, ff);
    }
  }
  // missile warning sensor
  onFrame(cyl(0.07, 0.09, 0.08, 10), bodyD, SP.frame(2.05, s*1.2, 0.0));
  onFrame(new THREE.SphereGeometry(0.06, 10, 6, 0, PI*2, 0, PI/2), glass, SP.frame(2.05, s*1.2, 0.04));
  // step
  onFrame(box(0.36, 0.05, 0.12, 0.01), steel, SP.frame(0.9, s*0.6, 0.03));
  // wheel well recess on sponson underside
  SP.patch(-0.55, -2.05, s*(PI-0.62), s*(PI-0.05), 0.004, black, 6, 4);
});

// =====================================================================
// WING (6 deg forward sweep, slight dihedral), flaperons drooped
// =====================================================================
const WY0 = 4.06, WDH = Math.tan(1.5*PI/180);
const wingSec = (z, c, t, umax) => ({le:[0.56 + Math.abs(z)*Math.tan(6*PI/180), WY0 + Math.abs(z)*WDH, z], cd:[-1,0,0], td:[0,1,0], c, t, umax});
const WING = Foil([wingSec(-7.0, 2.36, 0.21, 0.74), wingSec(0, 2.56, 0.23, 0.74), wingSec(7.0, 2.36, 0.21, 0.74)]);
WING.solid(body, 16, 28);
const wsf = z => (z + 7)/14;       // span fraction from z
// fixed trailing edge over the fuselage
{
  const te = z => { const s = WING.at(wsf(z)); const p = s.le.clone().addScaledVector(s.cd, 0.70*s.c); return {le:[p.x, p.y, z], cd:[-1,0,0], td:[0,1,0], c:0.30*s.c, t:0.10}; };
  Foil([te(-1.45), te(0), te(1.45)]).solid(body, 8, 6);
}
// flaperons (two per side), drooped for helicopter mode
const DROOP = 38*PI/180;
const flaps = [];
[[1.50, 4.05], [4.15, 6.25]].forEach(([za, zb]) => [-1,1].forEach(s => {
  const mk = z => { const sw = WING.at(wsf(z)); const p = sw.le.clone().addScaledVector(sw.cd, 0.705*sw.c).addScaledVector(sw.td, -0.02);
    return {le:[p.x, p.y, z], cd:[-Math.cos(DROOP), -Math.sin(DROOP), 0], td:[-Math.sin(DROOP), Math.cos(DROOP), 0], c:0.31*sw.c, t:0.13}; };
  const F = Foil(s > 0 ? [mk(za), mk(zb)] : [mk(-zb), mk(-za)]);
  F.solid(bodyD, 10, 4);
  flaps.push(F);
  // hinge fairings under the wing
  const n = 3;
  for(let i=0;i<n;i++){
    const z = s*(za + (zb-za)*(i+0.5)/n), sw = WING.at(wsf(z));
    const p = sw.le.clone().addScaledVector(sw.cd, 0.66*sw.c).addScaledVector(sw.td, -0.05);
    const hf = add(box(0.62, 0.16, 0.09, 0.03), bodyD, p.x, p.y - 0.12, z); hf.rotation.z = 0.35;
    add(cyl(0.03,0.03,0.12,6), steel, p.x - 0.22, p.y - 0.18, z).rotation.x = PI/2;
  }
  // static dischargers on the outboard flaperon trailing edge
  if(za > 4){
    [0.3, 0.7].forEach(q => {
      const sf = s > 0 ? q : 1-q; const te = F.pt(sf, 1, 1);
      rod(te, te.clone().add(v3(-0.18*Math.cos(DROOP), -0.18*Math.sin(DROOP), 0)), 0.008, black, 4);
    });
  }
}));
// leading-edge de-ice boots
WING.patch(0.03, 0.42, 0.0, 0.07, 1, 0.006, walk, 12, 3);
WING.patch(0.03, 0.42, 0.0, 0.07, -1, 0.006, walk, 12, 3);
WING.patch(0.58, 0.97, 0.0, 0.07, 1, 0.006, walk, 12, 3);
WING.patch(0.58, 0.97, 0.0, 0.07, -1, 0.006, walk, 12, 3);
// non-skid walkways on the upper surface beside the stow ring
WING.patch(0.40, 0.46, 0.12, 0.62, 1, 0.006, walk, 3, 6);
WING.patch(0.54, 0.60, 0.12, 0.62, 1, 0.006, walk, 3, 6);
// wing stow ring (the wing swivels on this for shipboard stowage)
{
  const p = WING.pt(0.5, 0.42, 1);
  add(cyl(0.85, 0.88, 0.09, 32), panelM, p.x, p.y + 0.01, 0);
  add(new THREE.TorusGeometry(0.85, 0.018, 4, 40), seam, p.x, p.y + 0.055, 0).rotation.x = PI/2;
  for(let i=0;i<24;i++){ const a = i/24*PI*2; add(rivG, seam, p.x + 0.76*Math.cos(a), p.y + 0.058, 0.76*Math.sin(a)); }
}
// spar fastener rows and rib lines on the upper surface
[0.15, 0.62].forEach(u => {
  for(let z=-6.1; z<=6.11; z+=0.28){ if(Math.abs(z) < 1.05) continue; onFrame(rivG, seam, WING.frame(wsf(z), u, 1, 0.004)); }
});
[-5.2, -3.6, -2.1, 2.1, 3.6, 5.2].forEach(z => WING.patch(wsf(z)-0.0015, wsf(z)+0.0015, 0.08, 0.70, 1, 0.005, seam, 1, 6));
// upper-surface access panels
[-5.6, -4.4, -2.9, -1.7, 1.7, 2.9, 4.4, 5.6].forEach(z => {
  const f = WING.frame(wsf(z), 0.38, 1, 0.006);
  onFrame(box(0.36, 0.012, 0.5, 0.004), panelM, {p:f.p, n:f.n, tx:v3(1,0,0)});
  [[-0.14,-0.2],[0.14,-0.2],[0.14,0.2],[-0.14,0.2]].forEach(([dx,dz]) => onFrame(rivG, seam, WING.frame(wsf(z+dz), 0.38 - dx/2.4, 1, 0.014)));
});
// formation light strips near the tips
[-1,1].forEach(s => { const f = WING.frame(wsf(s*5.9), 0.3, 1, 0.006); onFrame(box(0.08, 0.02, 0.6, 0.01), slime, {p:f.p, n:f.n, tx:v3(1,0,0)}); });
// wing-root team bands (on the wing fairing sides)
// (fuselage stripes already carry the band; these are small extras)

// =====================================================================
// NACELLES (vertical) + PROPROTORS
// =====================================================================
const NX = 0.48, NZ = 7.10;
const NP = [[0,2.56],[0.30,2.56],[0.47,2.64],[0.61,2.86],[0.72,3.20],[0.79,3.65],[0.82,4.20],[0.82,4.85],[0.80,5.30],[0.76,5.65],[0.70,5.90],[0.61,6.02],[0,6.05]];
const rN = y => { for(let i=1;i<NP.length-2;i++){ const a=NP[i], b=NP[i+1]; if(y>=a[1] && y<=b[1]){ const k=(y-a[1])/(b[1]-a[1]); return a[0]+(b[0]-a[0])*k; } } return y < 3 ? 0.3 : 0.6; };
const drN = y => (rN(y+0.02) - rN(y-0.02))/0.04;
function nacFrame(cz, y, ang, off=0){
  const r = rN(y) + off, c = Math.cos(ang), s = Math.sin(ang), dr = drN(y);
  return {p: v3(NX + r*c, y, cz + r*s), n: v3(c, -dr, s).normalize(), tx: v3(c*dr, 1, s*dr).normalize()};
}
const bladeSecs = [[0.35,0.50,0.62,34],[0.75,0.72,0.40,34],[1.25,0.90,0.22,31],[2.0,0.90,0.15,25],[3.0,0.84,0.12,16],[4.0,0.76,0.10,8],[5.0,0.66,0.09,0],[5.79,0.56,0.08,-5]];
const bsf = r => (r-0.35)/(5.79-0.35);

[-1,1].forEach(s => {
  const cz = s*NZ, out = s*PI/2, inb = -s*PI/2;
  const lath = new THREE.LatheGeometry(NP.map(([r,y]) => new THREE.Vector2(r,y)), 36);
  fixOrient(lath);
  add(lath, body, NX, 0, cz);
  // pivot spindle housing joining the wing tip
  const ty = WY0 + 7.0*WDH;
  add(cyl(0.36, 0.36, 0.9, 20), bodyD, NX, ty, s*6.55).rotation.x = PI/2;
  add(cyl(0.40, 0.40, 0.06, 20), seam, NX, ty, s*6.95).rotation.x = PI/2;
  // conversion actuator fairing on the inboard face
  {
    const f = nacFrame(cz, 4.9, inb, -0.05);
    onFrame(box(1.1, 0.24, 0.42, 0.08), bodyD, f);
  }
  // seam rings
  [3.1, 3.9, 4.55, 5.25, 5.85].forEach(y => add(new THREE.TorusGeometry(rN(y)+0.004, 0.012, 4, 40), seam, NX, y, cz).rotation.x = PI/2);
  // team band around the nacelle
  const tb = add(new THREE.CylinderGeometry(rN(5.05)+0.008, rN(4.70)+0.008, 0.35, 36, 1, true), team, NX, 4.875, cz);
  tb.material = team;
  // vertical seams between rings
  [0.6, 1.6, 2.6, 3.6, 4.6, 5.6].forEach(a => [[3.12,3.88],[3.92,4.53],[5.27,5.83]].forEach(([y0,y1]) => {
    const f = nacFrame(cz, (y0+y1)/2, a, 0.003);
    onFrame(box(y1-y0, 0.008, 0.022, 0.002), seam, f);
  }));
  // fastener rows on the rings
  [3.9, 4.55, 5.25].forEach(y => { for(let i=0;i<20;i++){ onFrame(rivG, seam, nacFrame(cz, y+0.05, i/20*PI*2, 0.002)); } });
  // access panels on the outboard side
  [[3.5, out-0.35], [3.5, out+0.35], [4.2, out], [5.55, out-0.4], [5.55, out+0.4], [4.2, PI]].forEach(([y,a]) => {
    const f = nacFrame(cz, y, a, 0.005); onFrame(box(0.45, 0.012, 0.36, 0.004), panelM, f);
    [[-0.18,-0.14],[0.18,-0.14],[0.18,0.14],[-0.18,0.14]].forEach(([dy,da]) => onFrame(rivG, seam, nacFrame(cz, y+dy, a+da/rN(y), 0.012)));
  });
  // engine air inlet (faces forward in helicopter mode)
  {
    const g = group(NX + rN(5.15) - 0.06, 5.15, cz);
    add(box(0.30, 0.70, 0.74, 0.10), body, 0.06, 0, 0, g);
    add(box(0.22, 0.52, 0.56, 0.05), black, 0.13, 0, 0, g);
    for(let i=0;i<9;i++) add(box(0.03, 0.52, 0.02, 0.005), steel, 0.24, 0, -0.24 + i*0.06, g);
    for(let i=0;i<4;i++) add(box(0.03, 0.02, 0.56, 0.005), steel, 0.245, -0.18 + i*0.12, 0, g);
    add(box(0.06, 0.06, 0.78, 0.02), bodyD, 0.20, 0.36, 0, g);
    add(box(0.06, 0.06, 0.78, 0.02), bodyD, 0.20, -0.36, 0, g);
    // particle separator / scavenge fairing beneath the inlet
    add(box(0.26, 0.40, 0.40, 0.08), bodyD, 0.02, -0.56, 0, g);
  }
  // oil cooler blower grille on the aft face
  {
    const f = nacFrame(cz, 5.55, PI, 0.0);
    onFrame(box(0.55, 0.06, 0.5, 0.02), bodyD, f);
    for(let i=0;i<7;i++){ const ff = nacFrame(cz, 5.34 + i*0.07, PI, 0.035); onFrame(box(0.03, 0.03, 0.44, 0.005), black, ff); }
  }
  // exhaust louvres on the outboard side
  for(let i=0;i<8;i++){ const ff = nacFrame(cz, 3.25 + i*0.075, out + 0.0, 0.01); onFrame(box(0.035, 0.03, 0.42, 0.005), soot, ff); }
  // IR-suppressed exhaust at the bottom
  add(cyl(0.31, 0.31, 0.04, 24), exhM, NX, 2.545, cz);
  add(cyl(0.05, 0.16, 0.22, 16), soot, NX, 2.47, cz);
  for(let i=0;i<8;i++){ const a = i/8*PI*2; const v = add(box(0.26, 0.10, 0.02, 0.004), exhM, NX + 0.17*Math.cos(a), 2.50, cz + 0.17*Math.sin(a)); v.rotation.y = -a; }
  add(new THREE.TorusGeometry(0.31, 0.03, 6, 24), exhM, NX, 2.56, cz).rotation.x = PI/2;
  add(cyl(0.12, 0.12, 0.25, 12), soot, NX, 2.65, cz + s*0.0); // centre plug hidden fairing joint
  // exhaust deflector lip (directs efflux outboard)
  { const d = add(box(0.5, 0.16, 0.07, 0.02), exhM, NX, 2.55, cz - s*0.33); d.rotation.x = -s*0.5; }
  // nacelle position light and anti-collision strobe
  onFrame(box(0.14, 0.08, 0.14, 0.03), s > 0 ? grnL : redL, nacFrame(cz, 4.3, out, 0.0));
  onFrame(cyl(0.05, 0.06, 0.08, 10), lampW, nacFrame(cz, 3.0, out, 0.0));
  // formation light strips (fore and aft)
  [0, PI].forEach(a => onFrame(box(0.7, 0.02, 0.07, 0.008), slime, nacFrame(cz, 3.9, a + s*0.6, 0.005)));
  // hoisting/tie-down fittings
  [out - 0.9, out + 0.9].forEach(a => onFrame(boltG, steel, nacFrame(cz, 3.35, a, 0.01)));

  // ---------- proprotor ----------
  const HY = 6.18;
  add(new THREE.TorusGeometry(0.60, 0.022, 4, 36), black, NX, 6.02, cz).rotation.x = PI/2;   // spinner gap
  const spin = new THREE.LatheGeometry([[0,5.98],[0.63,5.98],[0.62,6.16],[0.56,6.36],[0.43,6.53],[0.24,6.66],[0,6.73]].map(([r,y]) => new THREE.Vector2(r,y)), 36);
  fixOrient(spin);
  add(spin, body, NX, 0, cz);
  add(new THREE.TorusGeometry(0.585, 0.012, 4, 36), seam, NX, 6.30, cz).rotation.x = PI/2;
  add(cyl(0.07, 0.11, 0.06, 12), steel, NX, 6.71, cz);
  for(let i=0;i<18;i++){ const a = i/18*PI*2; const p = v3(NX + 0.585*Math.cos(a), 6.38, cz + 0.585*Math.sin(a));
    const m = add(rivG, seam, p.x, p.y, p.z); m.quaternion.setFromUnitVectors(UPV, v3(Math.cos(a), 0.35, Math.sin(a)).normalize()); }
  for(let i=0;i<18;i++){ const a = i/18*PI*2 + 0.17; const p = v3(NX + 0.615*Math.cos(a), 6.06, cz + 0.615*Math.sin(a));
    const m = add(rivG, seam, p.x, p.y, p.z); m.quaternion.setFromUnitVectors(UPV, v3(Math.cos(a), 0.05, Math.sin(a)).normalize()); }
  const H = group(NX, HY, cz);
  const dir = s;
  const phis = s > 0 ? [90, 210, 330] : [-90, -210, -330];
  phis.forEach(ph => {
    const bg = group(0, 0, 0, H); bg.rotation.y = -ph*PI/180;
    const cg = group(0, 0, 0, bg); cg.rotation.z = 0.044;
    const secs = bladeSecs.map(([r,c,t,th]) => { const a = th*PI/180, sa = Math.sin(a), ca = Math.cos(a);
      return {le:[r, 0.25*c*sa, dir*0.25*c*ca], cd:[0, -sa, -dir*ca], td:[0, ca, -dir*sa], c, t, s:bsf(r)}; });
    const B = Foil(secs);
    B.solid(bladeM, 12, 40, cg);
    // flexible boot where the cuff leaves the spinner, and the spinner's blade-exit fairing
    { const bt = add(cyl(0.2, 0.22, 0.12, 14), black, 0.58, 0.0, 0, cg); bt.rotation.z = PI/2; }
    { const sf = add(box(0.22, 0.30, 0.46, 0.08), body, 0.50, -0.02, 0, bg); }
    // erosion strips, tip caps, cuff seam, trim tab
    B.patch(bsf(1.6), bsf(5.6), 0, 0.06, 1, 0.004, metal, 10, 2, cg);
    B.patch(bsf(1.6), bsf(5.6), 0, 0.06, -1, 0.004, metal, 10, 2, cg);
    B.patch(bsf(5.55), 1, 0.06, 0.9, 1, 0.003, bodyD, 2, 4, cg);
    B.patch(bsf(5.55), 1, 0.06, 0.9, -1, 0.003, bodyD, 2, 4, cg);
    B.patch(bsf(1.30), bsf(1.36), 0.02, 0.95, 1, 0.005, seam, 1, 6, cg);
    B.patch(bsf(1.30), bsf(1.36), 0.02, 0.95, -1, 0.005, seam, 1, 6, cg);
    { const p = B.pt(bsf(4.2), 1, 1); const tab = add(box(0.18, 0.012, 0.08, 0.004), steel, p.x, p.y, p.z, cg); tab.rotation.x = -dir*0.15; }
    // cuff grip bolts
    [0.65, 0.8, 0.95, 1.1].forEach(r => [0.25, 0.5, 0.72].forEach(u => { const f = B.frame(bsf(r), u, 1, 0.0); onFrame(boltG, steel, f, cg); }));
  });
});

// =====================================================================
// EMPENNAGE (H-tail)
// =====================================================================
const HTY = 3.50;
const stSec = (z, c) => ({le:[-6.55 - Math.abs(z)*0.06, HTY, z], cd:[-1,0,0], td:[0,1,0], c, t:0.12, umax:0.70});
const STAB = Foil([stSec(-2.96, 1.55), stSec(0, 1.80), stSec(2.96, 1.55)]);
STAB.solid(body, 12, 12);
{ const el = z => { const sw = STAB.at((z+2.96)/5.92); const p = sw.le.clone().addScaledVector(sw.cd, 0.685*sw.c); return {le:[p.x, p.y, z], cd:[-1,0,0], td:[0,1,0], c:0.32*sw.c, t:0.12}; };
  Foil([el(-2.75), el(0), el(2.75)]).solid(bodyD, 8, 8); }
[-2.0, -1.0, 1.0, 2.0].forEach(z => { const p = STAB.pt((z+2.96)/5.92, 0.68, -1); add(box(0.35, 0.08, 0.06, 0.02), bodyD, p.x - 0.08, p.y - 0.03, z); });
for(let z=-2.6; z<=2.61; z+=0.26){ if(Math.abs(z) < 0.6) continue; onFrame(rivG, seam, STAB.frame((z+2.96)/5.92, 0.2, 1, 0.004)); onFrame(rivG, seam, STAB.frame((z+2.96)/5.92, 0.6, 1, 0.004)); }
STAB.patch(0.02, 0.98, 0, 0.06, 1, 0.005, walk, 10, 2);
STAB.patch(0.02, 0.98, 0, 0.06, -1, 0.005, walk, 10, 2);
// stabilizer root fairing onto the tail cone
add(box(1.7, 0.12, 0.9, 0.05), body, -7.35, 3.44, 0);

[-1,1].forEach(s => {
  const zf = s*2.96;
  const fSec = (y, x, c) => ({le:[x, y, zf], cd:[-1,0,0], td:[0,0,1], c, t:0.11, umax:0.72});
  const FIN = Foil([fSec(2.70, -6.30, 2.02), fSec(3.50, -6.52, 1.86), fSec(5.38, -7.12, 1.36)]);
  FIN.solid(body, 12, 14);
  const rud = y => { const sw = FIN.at(y < 3.5 ? (y-2.7)/0.8*0.3 : 0.3 + (y-3.5)/1.88*0.7); const p = sw.le.clone().addScaledVector(sw.cd, 0.70*sw.c); return {le:[p.x, y, zf], cd:[-1,0,0], td:[0,0,1], c:0.31*sw.c, t:0.11}; };
  const fsf = y => y < 3.5 ? (y-2.7)/0.8*0.3 : 0.3 + (y-3.5)/1.88*0.7;
  Foil([rud(2.78), rud(4.2), rud(5.30)]).solid(bodyD, 8, 8);
  // team bands on both sides of each fin
  FIN.patch(fsf(4.35), fsf(4.75), 0.10, 0.68, 1, 0.006, team, 3, 6);
  FIN.patch(fsf(4.35), fsf(4.75), 0.10, 0.68, -1, 0.006, team, 3, 6);
  // fin tip cap, lights, dischargers
  const tipLE = FIN.pt(1, 0.0, 1);
  add(box(0.18, 0.08, 0.12, 0.03), lampW, tipLE.x - 0.45, 5.40, zf);
  add(box(0.10, 0.06, 0.10, 0.02), s > 0 ? grnL : redL, tipLE.x - 0.15, 5.38, zf);
  [0.3, 0.6, 0.9].forEach(q => { const p = FIN.pt(fsf(3.6 + q*1.7), 1, 1, -0.0); rod(p, p.clone().add(v3(-0.2, 0.02, 0)), 0.008, black, 4); });
  // rudder hinge fittings
  [3.2, 4.0, 4.8].forEach(y => { [-1,1].forEach(sd => { const p = FIN.pt(fsf(y), 0.70, sd); add(box(0.16, 0.08, 0.05, 0.015), bodyD, p.x, y, p.z + sd*0.015); }); });
  // fasteners on fin spar lines
  [0.18, 0.6].forEach(u => { for(let y=2.9; y<5.25; y+=0.22){ [-1,1].forEach(sd => { const f = FIN.frame(fsf(y), u, sd, 0.004); onFrame(rivG, seam, {p:f.p, n:f.n, tx:v3(1,0,0)}); }); } });
  // leading edge strip
  FIN.patch(0.02, 0.98, 0, 0.05, 1, 0.005, walk, 8, 2);
  FIN.patch(0.02, 0.98, 0, 0.05, -1, 0.005, walk, 8, 2);
  // formation light strip on outer face
  { const f = FIN.frame(fsf(3.9), 0.4, s, 0.006); onFrame(box(0.6, 0.02, 0.08, 0.008), slime, {p:f.p, n:f.n, tx:v3(1,0.3,0).normalize()}); }
});

// =====================================================================
// NOSE: refuelling probe, FLIR turret, pitots, antennas, lights
// =====================================================================
{
  // probe base fairing on the starboard side
  const fb = FUS.frame(5.8, 1.62, 0.0);
  const base = add(box(1.1, 0.26, 0.24, 0.08), body, 5.75, 1.45, 1.33);
  rod(v3(5.4, 1.45, 1.36), v3(7.2, 1.50, 1.26), 0.075, body, 12);
  rod(v3(7.15, 1.50, 1.265), v3(8.4, 1.535, 1.19), 0.06, metal, 12);
  rod(v3(8.35, 1.53, 1.195), v3(8.92, 1.545, 1.16), 0.045, metal, 10);
  add(cyl(0.035, 0.08, 0.10, 12), steel, 8.97, 1.548, 1.157).rotation.z = -PI/2;     // nozzle
  add(new THREE.TorusGeometry(0.075, 0.015, 4, 12), steel, 7.18, 1.50, 1.265).rotation.y = PI/2;
  add(new THREE.TorusGeometry(0.062, 0.012, 4, 12), steel, 8.37, 1.533, 1.195).rotation.y = PI/2;
  // support strut to the nose side
  rod(v3(6.8, 1.49, 1.28), v3(6.8, 1.45, 1.10), 0.035, body, 8);
  onFrame(box(0.18, 0.04, 0.12, 0.02), bodyD, FUS.frame(6.8, 1.82, 0.0));
  // probe light
  onFrame(cyl(0.05, 0.05, 0.04, 10), lampW, FUS.frame(6.3, 1.25, 0.0));
}
{
  // FLIR turret under the chin
  const yb = FUS.raw(7.25, PI).y;
  add(cyl(0.14, 0.17, 0.16, 16), bodyD, 7.25, yb - 0.04, 0);
  add(new THREE.SphereGeometry(0.21, 16, 12), bodyD, 7.25, yb - 0.30, 0);
  add(box(0.06, 0.16, 0.24, 0.02), glass, 7.44, yb - 0.30, 0);
  add(cyl(0.05, 0.05, 0.03, 10), glass, 7.43, yb - 0.24, 0.07).rotation.z = PI/2;
}
[-1,1].forEach(s => {
  // pitot tubes on the nose sides
  const f = FUS.frame(7.85, s*1.25, 0.0);
  const b = add(box(0.16, 0.08, 0.05, 0.02), steel, f.p.x, f.p.y, f.p.z);
  rod(v3(f.p.x, f.p.y, f.p.z + s*0.02), v3(f.p.x + 0.42, f.p.y, f.p.z + s*0.10), 0.014, metal, 6);
  // AoA vane
  onFrame(box(0.08, 0.05, 0.02, 0.005), steel, FUS.frame(7.55, s*1.85, 0.02));
  // nose missile-warning sensor
  onFrame(cyl(0.08, 0.10, 0.08, 10), bodyD, FUS.frame(7.0, s*2.3, 0.0));
  onFrame(new THREE.SphereGeometry(0.07, 10, 6, 0, PI*2, 0, PI/2), glass, FUS.frame(7.0, s*2.3, 0.04));
  // aft missile-warning sensors
  onFrame(cyl(0.08, 0.10, 0.08, 10), bodyD, FUS.frame(-6.6, s*1.75, 0.0));
  onFrame(new THREE.SphereGeometry(0.07, 10, 6, 0, PI*2, 0, PI/2), glass, FUS.frame(-6.6, s*1.75, 0.04));
  // aft fuselage flare dispensers
  { const fd = FUS.frame(-4.6, s*1.85, 0.0); onFrame(box(0.5, 0.1, 0.3, 0.02), bodyD, fd);
    for(let i=0;i<6;i++) for(let j=0;j<3;j++) onFrame(cyl(0.022,0.022,0.03,6), black, FUS.frame(-4.6 + (i-2.5)*0.075, s*(1.85 + (j-1)*0.075), 0.055)); }
  // formation light strips on the nose and tail
  onFrame(box(0.6, 0.02, 0.07, 0.008), slime, FUS.frame(5.9, s*1.0, 0.004));
  onFrame(box(0.6, 0.02, 0.07, 0.008), slime, FUS.frame(-7.3, s*1.0, 0.004));
  // kick-in steps and hand-holds below the cockpit
  [0.95, 1.25].forEach(t => onFrame(box(0.16, 0.02, 0.08, 0.005), black, FUS.frame(5.55, s*(PI - t), 0.004)));
  // static ports
  onFrame(cyl(0.04, 0.04, 0.01, 10), steel, FUS.frame(6.0, s*1.95, 0.004));
});
// landing / taxi lights under the nose
[-0.35, 0.35].forEach(z => { const f = FUS.frame(6.55, PI + z, 0.0); onFrame(cyl(0.09, 0.1, 0.05, 12), steel, f); onFrame(cyl(0.075, 0.075, 0.03, 12), lampW, FUS.frame(6.55, PI + z, 0.03)); });

// ---------- antennas (each on a base) ----------
function blade(x, t, h, c, lean=0.25){
  const f = FUS.frame(x, t, 0.0);
  onFrame(box(c + 0.06, 0.03, 0.08, 0.01), seam, f);
  const g = group(f.p.x, f.p.y, f.p.z);
  g.quaternion.setFromUnitVectors(UPV, f.n);
  const pts = [[-c/2,0],[c/2,0],[c/2 - h*lean, h],[c/2 - h*lean - 0.08, h]];
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const eg = new THREE.ExtrudeGeometry(sh, {depth:0.025, bevelEnabled:false}); eg.translate(0, 0, -0.0125);
  add(eg, frameM, 0, 0, 0, g);
}
blade(5.0, 0, 0.32, 0.30);
blade(3.2, 0.25, 0.22, 0.22);
blade(-3.3, 0, 0.30, 0.30);
blade(-5.2, -0.3, 0.22, 0.2);
blade(4.4, PI, 0.26, 0.26);
blade(0.9, PI, 0.30, 0.30);
blade(-1.6, PI + 0.3, 0.2, 0.2);
// GPS / SATCOM domes
[[2.5, 0], [-6.9, 0]].forEach(([x,t]) => { onFrame(cyl(0.16, 0.19, 0.05, 16), seam, FUS.frame(x, t, 0.0)); onFrame(new THREE.SphereGeometry(0.15, 14, 6, 0, PI*2, 0, PI/2), panelM, FUS.frame(x, t, 0.03)); });
// anti-collision beacons (top and bottom)
onFrame(cyl(0.09, 0.11, 0.06, 12), seam, FUS.frame(-4.0, 0, 0.0));
onFrame(new THREE.SphereGeometry(0.085, 12, 6, 0, PI*2, 0, PI/2), redL, FUS.frame(-4.0, 0, 0.04));
onFrame(cyl(0.09, 0.11, 0.06, 12), seam, FUS.frame(-2.4, PI, 0.0));
onFrame(new THREE.SphereGeometry(0.085, 12, 6, 0, PI*2, 0, PI/2), redL, FUS.frame(-2.4, PI, 0.04));
// whip antenna on the tail cone with base
{ const f = FUS.frame(-6.0, 0.2, 0.0); onFrame(cyl(0.05, 0.06, 0.06, 8), seam, f); const tip = f.p.clone().addScaledVector(f.n, 0.03); rod(tip, tip.clone().add(v3(-0.35, 0.7, 0)), 0.01, black, 4); }
// HF / wire antenna posts above cabin
[[2.0,0.55],[-2.6,0.55]].forEach(([x,t]) => { const f = FUS.frame(x, t, 0.0); onFrame(cyl(0.025, 0.04, 0.16, 6), frameM, f); });

// ---------- rescue hoist above the cabin door ----------
{
  const f = FUS.frame(4.3, 0.70, 0.0);
  const g = group(f.p.x, f.p.y, f.p.z); g.quaternion.setFromUnitVectors(UPV, f.n);
  add(box(0.7, 0.18, 0.28, 0.05), bodyD, 0, 0.08, 0, g);
  add(cyl(0.11, 0.11, 0.5, 12), steel, 0, 0.18, 0, g).rotation.z = PI/2;
  add(box(0.12, 0.10, 0.48, 0.03), steel, 0.1, 0.12, 0.25, g);
  add(cyl(0.06, 0.06, 0.05, 10), steel, 0.1, 0.12, 0.5, g).rotation.x = PI/2;
}
// cabin-side rear-view mirror on the starboard nose
{ const f = FUS.frame(6.05, 1.20, 0.0); const m0 = f.p; rod(m0, m0.clone().add(v3(0.1, 0.05, 0.22)), 0.015, steel, 6); add(box(0.04, 0.12, 0.16, 0.01), steel, m0.x + 0.12, m0.y + 0.06, m0.z + 0.26); }


// =====================================================================
// EXTRA SURFACE DETAIL
// =====================================================================
// more fastener rows along the fuselage
[-1,1].forEach(s => {
  for(let x=5.2; x>-7.6; x-=0.26) onFrame(rivG, seam, FUS.frame(x, s*0.95, 0.003));
  for(let x=5.6; x>-4.2; x-=0.26) onFrame(rivG, seam, FUS.frame(x, s*2.42, 0.003));
  for(let x=-3.1; x>-7.6; x-=0.26) onFrame(rivG, seam, FUS.frame(x, s*2.0, 0.003));
  // tie-down fittings along the lower fuselage
  [4.9, 2.9, -2.6, -3.3].forEach(x => { const f = FUS.frame(x, s*2.62, 0.0); onFrame(cyl(0.06, 0.07, 0.03, 8), steel, f); const r = onFrame(new THREE.TorusGeometry(0.05, 0.013, 4, 8), steel, FUS.frame(x, s*2.62, 0.04)); r.rotateZ(PI/2); });
  // cooling louvres behind the cockpit
  for(let i=0;i<6;i++) onFrame(box(0.04, 0.03, 0.28, 0.005), black, FUS.frame(5.45 - i*0.07, s*0.62, 0.006));
  onFrame(box(0.5, 0.01, 0.36, 0.004), panelM, FUS.frame(5.27, s*0.62, 0.004));
});
spons.forEach((SP, k) => {
  const s = k ? 1 : -1;
  for(let x=1.9; x>-3.4; x-=0.24) onFrame(rivG, seam, SP.frame(x, s*2.05, 0.003));
  for(let x=1.6; x>-3.0; x-=0.24) onFrame(rivG, seam, SP.frame(x, s*2.55, 0.003));
  [1.5, 0.0, -1.6, -2.8].forEach(x => { for(let t=0.4; t<2.8; t+=0.22) onFrame(rivG, seam, SP.frame(x - 0.05, s*t, 0.003)); });
});
// nacelle seam fasteners
[-1,1].forEach(s => {
  const cz = s*NZ;
  [0.6, 1.6, 2.6, 3.6, 4.6, 5.6].forEach(a => [3.3, 3.6, 4.1, 4.35, 5.4, 5.7].forEach(y => onFrame(rivG, seam, nacFrame(cz, y, a + 0.05, 0.003))));
  [3.1, 5.85].forEach(y => { for(let i=0;i<16;i++) onFrame(rivG, seam, nacFrame(cz, y - 0.05, (i+0.5)/16*PI*2, 0.002)); });
});
// wing leading-edge boot fasteners and flaperon rows
for(let z=-6.1; z<=6.11; z+=0.3){ if(Math.abs(z) < 1.2) continue; onFrame(rivG, seam, WING.frame(wsf(z), 0.075, 1, 0.006)); onFrame(rivG, seam, WING.frame(wsf(z), 0.45, 1, 0.004)); }
flaps.forEach(F => { for(let q=0.06; q<0.97; q+=0.1){ onFrame(rivG, seam, F.frame(q, 0.18, 1, 0.003)); onFrame(rivG, seam, F.frame(q, 0.55, 1, 0.003)); } });
// wing fairing: seams, panels, APU exhaust and intakes
[1.6, 0.4, -1.0, -2.3].forEach(x => { WF.patch(x+0.015, x-0.015, -1.4, 1.4, 0.005, seam, 1, 12); for(let t=-1.3; t<=1.31; t+=0.2) onFrame(rivG, seam, WF.frame(x - 0.05, t, 0.003)); });
[-1,1].forEach(s => {
  for(let x=2.0; x>-3.0; x-=0.24) onFrame(rivG, seam, WF.frame(x, s*1.25, 0.003));
  [1.0, -0.3, -1.6].forEach(x => { const f = WF.frame(x, s*1.05, 0.005); onFrame(box(0.45, 0.012, 0.22, 0.004), panelM, f); });
  // ECS ram-air intakes on the fairing shoulders
  { const f = WF.frame(1.95, s*1.0, 0.0); const g = onFrame(box(0.35, 0.12, 0.22, 0.04), bodyD, f); onFrame(box(0.05, 0.08, 0.16, 0.01), black, WF.frame(2.12, s*1.0, 0.04)); }
});
{ // APU exhaust on the aft fairing
  const f = WF.frame(-2.95, 0.0, 0.0);
  onFrame(box(0.5, 0.14, 0.4, 0.05), bodyD, f);
  onFrame(box(0.36, 0.06, 0.28, 0.02), soot, WF.frame(-2.95, 0.0, 0.08));
  for(let i=0;i<4;i++) onFrame(box(0.03, 0.03, 0.28, 0.005), exhM, WF.frame(-2.82 - i*0.08, 0.0, 0.11));
  // APU intake grille ahead of it
  onFrame(box(0.3, 0.02, 0.3, 0.005), black, WF.frame(-2.45, 0.35, 0.004));
  for(let i=0;i<5;i++) onFrame(box(0.025, 0.02, 0.3, 0.004), steel, WF.frame(-2.33 - i*0.06, 0.35, 0.014));
}
// external cargo hooks under the belly
[0.9, -0.7].forEach(x => {
  const yb = FUS.raw(x, PI).y;
  add(box(0.5, 0.05, 0.36, 0.015), steel, x, yb - 0.02, 0);
  add(box(0.18, 0.18, 0.12, 0.03), steel, x, yb - 0.12, 0);
  add(new THREE.TorusGeometry(0.08, 0.025, 6, 12, PI*1.4), dark, x, yb - 0.27, 0);
  add(cyl(0.025, 0.025, 0.1, 6), dark, x, yb - 0.2, 0);
});
// cuff grip bolts and blade root fairings, more inlet screen detail are on the rotors above

// small fittings: dischargers, drains, lights, more fasteners
[-1,1].forEach(s => {
  [0.75, 1.55, 2.35].forEach(q => { const z = s*q; const sw = STAB.at((z+2.96)/5.92); const p = sw.le.clone().addScaledVector(sw.cd, 1.0*sw.c); rod(p.clone().add(v3(0.03,0,0)), p.clone().add(v3(-0.16,0,0)), 0.008, black, 4); });
  { const p = STAB.pt(s > 0 ? 1 : 0, 0.3, 1); add(box(0.25, 0.04, 0.05, 0.01), slime, p.x, p.y, p.z - s*0.08); }
  for(let x=-6.6; x>-8.2; x-=0.2){ onFrame(rivG, seam, FUS.frame(x, s*1.45, 0.003)); onFrame(rivG, seam, FUS.frame(x, s*0.55, 0.003)); }
  for(let x=-3.2; x>-6.3; x-=0.26) onFrame(rivG, seam, FUS.frame(x, s*(PI-1.0), 0.016));
  // nacelle drain masts near the exhaust
  [0.4, -0.4].forEach(dx => { const f = nacFrame(s*NZ, 2.9, PI + dx, -0.02); onFrame(cyl(0.02, 0.03, 0.14, 6), steel, f); });
  // upper fuselage panels
  [4.6, -1.8, -3.9, -5.9].forEach(x => panelF(x, s*0.85, 0.4, 0.22));
});
for(let i=0;i<20;i++){ const t = -PI + (i+0.5)/20*2*PI; onFrame(rivG, seam, FUS.frame(7.56, t, 0.006)); }
[2.0, -1.8, -2.8].forEach(x => { const yb = FUS.raw(x, PI).y; rod(v3(x, yb + 0.02, 0.25), v3(x - 0.08, yb - 0.14, 0.25), 0.018, steel, 6); });
// =====================================================================
// LANDING GEAR (tricycle, all wheels on the ground)
// =====================================================================
function tyre(x, y, z, r, w){
  const prof = [[0, -w/2], [r*0.62, -w/2], [r*0.9, -w/2], [r*0.98, -w*0.38], [r, -w*0.15], [r, w*0.15], [r*0.98, w*0.38], [r*0.9, w/2], [r*0.62, w/2], [0, w/2]];
  const g = new THREE.LatheGeometry(prof.map(([a,b]) => new THREE.Vector2(a,b)), 24); fixOrient(g);
  const t = add(g, rubber, x, y, z); t.rotation.x = PI/2;
  return t;
}
function wheel(x, y, z, r, w, sOut){
  tyre(x, y, z, r, w);
  // tread grooves
  [-0.2, 0.2].forEach(q => add(new THREE.TorusGeometry(r - 0.004, 0.008, 4, 28), black, x, y, z + q*w));
  // hub
  add(cyl(r*0.52, r*0.52, w + 0.03, 16), gearM, x, y, z).rotation.x = PI/2;
  add(cyl(r*0.22, r*0.26, 0.05, 12), steel, x, y, z + sOut*(w/2 + 0.035)).rotation.x = PI/2;
  for(let i=0;i<8;i++){ const a = i/8*PI*2; add(boltG, steel, x + r*0.36*Math.cos(a), y + r*0.36*Math.sin(a), z + sOut*(w/2 + 0.02)).rotation.x = PI/2; }
}
// main gear in the sponsons
[-1,1].forEach(s => {
  const xg = -1.30, zg = s*2.30, R = 0.42, Wd = 0.26;
  [-0.19, 0.19].forEach(dz => wheel(xg, R, zg + dz, R, Wd, Math.sign(dz)));
  add(cyl(0.065, 0.065, 0.72, 10), steel, xg, R, zg).rotation.x = PI/2;               // axle
  // brakes
  [-0.19, 0.19].forEach(dz => add(cyl(0.16, 0.16, 0.06, 12), steel, xg, R, zg + dz - Math.sign(dz)*0.15).rotation.x = PI/2);
  // trunnion fork and oleo
  add(box(0.22, 0.20, 0.30, 0.05), gearM, xg, R + 0.12, zg);
  add(cyl(0.075, 0.075, 0.30, 12), chrome, xg, R + 0.36, zg);
  add(cyl(0.11, 0.11, 0.40, 12), gearM, xg, R + 0.66, zg);
  add(cyl(0.14, 0.14, 0.06, 12), steel, xg, R + 0.50, zg);
  // torque links
  { const a = add(box(0.24, 0.04, 0.05, 0.01), steel, xg + 0.13, R + 0.30, zg); a.rotation.z = 0.6;
    const b = add(box(0.24, 0.04, 0.05, 0.01), steel, xg + 0.13, R + 0.47, zg); b.rotation.z = -0.6; }
  // drag brace to the sponson
  rod(v3(xg + 0.05, R + 0.55, zg), v3(xg + 0.85, 0.98, zg), 0.045, gearM, 8);
  rod(v3(xg - 0.05, R + 0.55, zg - s*0.05), v3(xg - 0.7, 0.98, zg - s*0.25), 0.04, gearM, 8);
  // brake line
  rod(v3(xg, R + 0.85, zg + s*0.09), v3(xg, R + 0.15, zg + s*0.12), 0.012, black, 4);
  // gear doors hanging below the well
  add(box(1.30, 0.40, 0.03, 0.01), bodyD, xg, 0.72, zg - s*0.48);
  add(box(0.9, 0.06, 0.06, 0.01), steel, xg, 0.92, zg - s*0.48);
  // tie-down lug
  add(new THREE.TorusGeometry(0.05, 0.014, 4, 8), steel, xg + 0.17, R + 0.12, zg);
});
// nose gear
{
  const xn = 5.70, R = 0.30, Wd = 0.18;
  [-0.20, 0.20].forEach(dz => wheel(xn, R, dz, R, Wd, Math.sign(dz)));
  add(cyl(0.05, 0.05, 0.56, 10), steel, xn, R, 0).rotation.x = PI/2;
  add(box(0.18, 0.16, 0.22, 0.04), gearM, xn, R + 0.08, 0);
  add(cyl(0.06, 0.06, 0.18, 12), chrome, xn, R + 0.22, 0);
  add(cyl(0.09, 0.09, 0.34, 12), gearM, xn, R + 0.42, 0);
  add(cyl(0.12, 0.12, 0.06, 12), steel, xn, R + 0.32, 0);                               // steering collar
  { const a = add(box(0.18, 0.03, 0.04, 0.01), steel, xn - 0.1, R + 0.17, 0); a.rotation.z = -0.6;
    const b = add(box(0.18, 0.03, 0.04, 0.01), steel, xn - 0.1, R + 0.29, 0); b.rotation.z = 0.6; }
  rod(v3(xn - 0.02, R + 0.45, 0), v3(xn - 0.7, 0.75, 0), 0.035, gearM, 8);               // drag brace
  add(cyl(0.06, 0.06, 0.06, 10), lampW, xn + 0.1, R + 0.42, 0).rotation.z = PI/2;      // taxi light
  [-1,1].forEach(s => { add(box(1.0, 0.30, 0.03, 0.01), bodyD, xn - 0.1, 0.58, s*0.42); add(box(0.7, 0.05, 0.05, 0.01), steel, xn - 0.1, 0.72, s*0.42); });
  FUS.patch(6.2, 5.1, PI - 0.35, PI + 0.35, 0.003, black, 4, 4);                           // wheel well
}
// tail bumper / skid under the ramp end
{ const yb = FUS.raw(-6.9, PI).y; add(box(0.35, 0.18, 0.22, 0.05), bodyD, -6.9, yb - 0.06, 0); }
}});
