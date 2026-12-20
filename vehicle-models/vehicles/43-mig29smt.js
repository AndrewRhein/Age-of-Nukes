// Mikoyan MiG-29SMT (9.19) "Fulcrum" — parked, gear down, R-77 / R-73 and centreline tank.
// Built from scratch: lofted smooth skins (custom grid surfaces) with a two-tone grey camouflage
// painted per cell through material groups, plus procedural detail.
registerVehicle({ id:'mig29smt', name:'MiG-29SMT Fulcrum', nation:'Russia', role:'Multirole fighter', build(K){
const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
const S = {flatShading:false};
// ---------- materials ----------
const gL = paint(0x7e888e, S);        // light grey (upper base)
const gB = paint(0x515e68, S);        // blue-grey blotches
const gU = paint(0x959da2, S);        // pale underside
const SKIN = [gL, gB, gU];
const gLf = paint(0x7e888e), gUf = paint(0x959da2);
const seam = M(0x4c555b, {roughness:0.8});
const seamS = M(0x4c555b, {roughness:0.8, flatShading:false});
const dk = mats.dark, steel = mats.steel, rub = mats.rubber;
const metal = M(0x6d6a66, {roughness:0.55, metalness:0.35, flatShading:false});
const burnt = M(0x55504a, {roughness:0.6, metalness:0.3, flatShading:false});
const burnt2 = M(0x3e3a36, {roughness:0.6, metalness:0.3});
const hot = M(0x231e1b, {roughness:0.7, flatShading:false});
const radome = paint(0x737c81, S);
const glass = M(0x2f5a70, {roughness:0.12, metalness:0.15, flatShading:false});
const frameM = M(0x4f585e, {roughness:0.6});
const white = M(0xe6e6e0, {roughness:0.6});
const misW = paint(0xd2d4cf, S);
const misG = paint(0x9aa2a6, S);
const tankM = paint(0x98a1a6, S);
const gearM = M(0xa9b0b3, {roughness:0.6});
const gearS = M(0xa9b0b3, {roughness:0.6, flatShading:false});
const bayM = M(0x8d9488, {roughness:0.8});
const chrome = M(0xcfd3d4, {roughness:0.25, metalness:0.6, flatShading:false});
const team = mats.team;
const teamS = M(0x1f5ef0, {roughness:0.6, flatShading:false}); teamS.color = team.color; // shares team colour
const navR = M(0xd6281e, {emissive:0x400000}), navG = M(0x1ec84a, {emissive:0x003000});
const lamp = mats.lamp, red = mats.red;
const dielec = M(0x4a4f4c, {roughness:0.7});

// ---------- camouflage pattern (two-tone grey, wavy blotches) ----------
function camoDark(a, b){
  const f = Math.sin(a*0.62 + 1.4*Math.sin(b*0.83 + 0.4)) + Math.sin(b*0.71 + 1.1*Math.cos(a*0.47 - 0.8)) + 0.35*Math.sin(a*1.7 + b*1.3);
  return f > 0.35;
}
const pickTop = (x,y,z,nx,ny,nz) => ny < -0.35 ? 2 : (camoDark(x, z) ? 1 : 0);
const pickFin = (x,y,z,nx,ny,nz) => camoDark(x*1.1, y*1.6 + 3.0) ? 1 : 0;

// ---------- small vector helpers ----------
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const crs = (u,v) => [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
const dot = (u,v) => u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
const nz = v => { const l = Math.hypot(...v); return l < 1e-12 ? null : v.map(c=>c/l); };
const lerp = (a,b,t) => a + (b-a)*t;
const SIDES = [1, -1];

// ---------- grid surface: rows of closed rings -> smooth mesh with material groups ----------
function surf(rows, mat, pick, o={}){
  const R = rows.length, C = rows[0].length;
  const V = (i,j) => rows[i][(j%C+C)%C];
  const cent = rows.map(r => { const s=[0,0,0]; r.forEach(p=>{s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];}); return s.map(v=>v/r.length); });
  // orientation from ring winding (Newell) vs advance direction
  let sg = 0;
  for(let i=0;i<R;i++){ const r = rows[i], A=[0,0,0];
    for(let j=0;j<C;j++){ const p=r[j], q=r[(j+1)%C]; A[0]+=(p[1]-q[1])*(p[2]+q[2]); A[1]+=(p[2]-q[2])*(p[0]+q[0]); A[2]+=(p[0]-q[0])*(p[1]+q[1]); }
    const D = sub(cent[Math.min(i+1,R-1)], cent[Math.max(i-1,0)]); sg += dot(A, D); }
  const flipAll = sg > 0;
  const N = rows.map((r,i) => r.map((p,j) => {
    const n = nz(crs(sub(V(Math.min(i+1,R-1),j), V(Math.max(i-1,0),j)), sub(V(i,j+1), V(i,j-1))));
    if(n) return flipAll ? n.map(c=>-c) : n;
    const k = i === 0 ? 1 : (i === R-1 ? R-2 : i);
    return nz(sub(rows[i][j], cent[k])) || [0,1,0];
  }));
  const buckets = [];
  const push = (mi, ps, ns) => { (buckets[mi] = buckets[mi] || {p:[], n:[]}); ps.forEach((p,k) => { buckets[mi].p.push(...p); buckets[mi].n.push(...ns[k]); }); };
  const tri = (a,b,c,na,nb,nc,mi) => {
    const fn = crs(sub(b,a), sub(c,a)); if(Math.hypot(...fn) < 1e-14) return;
    const an = [na[0]+nb[0]+nc[0], na[1]+nb[1]+nc[1], na[2]+nb[2]+nc[2]];
    if(dot(fn, an) < 0) push(mi, [a,c,b], [na,nc,nb]); else push(mi, [a,b,c], [na,nb,nc]);
  };
  const multi = Array.isArray(mat);
  for(let i=0;i<R-1;i++) for(let j=0;j<C;j++){
    if(o.open && j === C-1) continue;
    const j1 = (j+1)%C, A=rows[i][j], B=rows[i+1][j], Cc=rows[i+1][j1], D=rows[i][j1];
    const nA=N[i][j], nB=N[i+1][j], nC=N[i+1][j1], nD=N[i][j1];
    const pk = (a,b,c,na,nb,nc) => { if(!(multi && pick)) return 0;
      const n=[na[0]+nb[0]+nc[0],na[1]+nb[1]+nc[1],na[2]+nb[2]+nc[2]], l=Math.hypot(...n)||1;
      return pick((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3,n[0]/l,n[1]/l,n[2]/l); };
    // split each quad along the diagonal that best follows the paint boundary
    tri(A,B,Cc,nA,nB,nC,pk(A,B,Cc,nA,nB,nC)); tri(A,Cc,D,nA,nC,nD,pk(A,Cc,D,nA,nC,nD));
  }
  const cap = (i, k) => {
    const out = nz(sub(cent[i], cent[k])); if(!out) return; const c = cent[i], r = rows[i];
    const T = (a,b,cc) => { const fn = crs(sub(b,a), sub(cc,a)); if(Math.hypot(...fn) < 1e-14) return;
      if(dot(fn,out) < 0) push(o.capMat||0, [a,cc,b], [out,out,out]); else push(o.capMat||0, [a,b,cc], [out,out,out]); };
    if(o.capStrip){ const h = C/2; for(let j=0;j<h-1;j++){ T(r[j], r[j+1], r[C-2-j]); T(r[j], r[C-2-j], r[C-1-j]); } }
    else for(let j=0;j<C;j++) T(c, r[j], r[(j+1)%C]);
  };
  if(o.capStart) cap(0, 1);
  if(o.capEnd) cap(R-1, R-2);
  const g = new THREE.BufferGeometry(), P=[], Nn=[], groups=[];
  buckets.forEach((b,mi) => { if(!b) return; groups.push([P.length/3, b.p.length/3, mi]); P.push(...b.p); Nn.push(...b.n); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  const col = new Float32Array(P.length);
  for(let i=0;i<P.length;i+=3){ const k = 0.84 + 0.16*Math.min(1, Math.max(0, (P[i+1]-0.6)/2.4)); col[i]=col[i+1]=col[i+2]=k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = new Float32Array(P.length/3*2); for(let i=0;i<P.length/3;i++){ uv[i*2]=P[i*3]+P[i*3+2]*0.7; uv[i*2+1]=P[i*3+1]+P[i*3+2]*0.7; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.userData.baked = true;
  if(multi) groups.forEach(([s,c,mi]) => g.addGroup(s, c, mi));
  return add(g, multi ? mat : mat);
}
// superellipse ring in the YZ plane at x
function ring(x, yc, zc, a, bt, bb, n, Nn=36){
  const r = [];
  for(let k=0;k<Nn;k++){ const t = k/Nn*Math.PI*2, c = Math.cos(t), s = Math.sin(t);
    const z = zc + a*Math.sign(c)*Math.pow(Math.abs(c), 2/n), y = yc + (s>=0?bt:bb)*Math.sign(s)*Math.pow(Math.abs(s), 2/n);
    r.push([x, y, z]); }
  return r;
}
// Catmull-Rom on keyframes [x,yc,zc,a,bt,bb,n]
function evalKey(keys, i, t){
  const n = keys.length, P = k => keys[Math.max(0, Math.min(n-1, k))], t2=t*t, t3=t2*t;
  const v = P(i).map((_,q) => { const p0=P(i-1)[q], p1=P(i)[q], p2=P(i+1)[q], p3=P(i+2)[q];
    return 0.5*((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t2 + (-p0+3*p1-3*p2+p3)*t3); });
  v[3] = Math.max(0.002, v[3]); v[4] = Math.max(0.002, v[4]); v[5] = Math.max(0.002, v[5]); v[6] = Math.max(1.6, v[6]);
  return v;
}
function keyAt(keys, x){
  for(let i=0;i<keys.length-1;i++){ const a = keys[i][0], b = keys[i+1][0];
    if((x <= a && x >= b) || (x >= a && x <= b)){ let lo=0, hi=1;
      for(let k=0;k<30;k++){ const m=(lo+hi)/2, xm = evalKey(keys,i,m)[0]; if((xm - x)*(b - a) < 0) lo = m; else hi = m; }
      return evalKey(keys, i, (lo+hi)/2); } }
  return evalKey(keys, x > keys[0][0] === keys[0][0] > keys[keys.length-1][0] ? 0 : keys.length-2, x > keys[0][0] === keys[0][0] > keys[keys.length-1][0] ? 0 : 1);
}
function loft(keys, steps, Nn=36){
  const rows = [], n = keys.length;
  for(let i=0;i<n-1;i++){ const st = i === n-2 ? steps+1 : steps;
    for(let s=0;s<st;s++){ const v = evalKey(keys, i, s/steps); rows.push(ring(v[0], v[1], v[2], v[3], v[4], v[5], v[6], Nn)); } }
  return rows;
}
// conforming band on a lofted body between heights yA..yB on one side (sd=+1 -> +z, -1 -> -z)
function bandY(keys, x0, x1, yA, yB, sd, mat, d=0.006, th=0.014, nr=6, K=6){
  const rows = [];
  for(let i=0;i<=nr;i++){ const x = lerp(x0, x1, i/nr), v = keyAt(keys, x), r = [], inner = [];
    const pt = (y, dd) => { const dy = y - v[1], b = (dy >= 0 ? v[4] : v[5]) + dd, sn = Math.sign(dy)*Math.pow(Math.min(1, Math.abs(dy)/b), v[6]/2);
      const c = Math.sqrt(Math.max(0, 1 - sn*sn)), a = v[3] + dd;
      return [x, v[1] + b*Math.sign(sn)*Math.pow(Math.abs(sn), 2/v[6]), v[2] + sd*a*Math.pow(c, 2/v[6])]; };
    for(let k=0;k<K;k++){ const y = lerp(yA, yB, k/(K-1)); r.push(pt(y, d + th)); inner.unshift(pt(y, d)); }
    rows.push(r.concat(inner)); }
  return surf(rows, mat, null, {capStart:true, capEnd:true, capStrip:true});
}
// conforming band over the top of a body between z extents (arc over the top), used for seams / panels
function bandTop(keys, x0, x1, zA, zB, mat, d=0.004, th=0.01, nr=4, K=8, bottom=false){
  const rows = [];
  for(let i=0;i<=nr;i++){ const x = lerp(x0, x1, i/nr), v = keyAt(keys, x), r = [], inner = [];
    const pt = (z, dd) => { const a = v[3] + dd, dz = (z - v[2]), cn = Math.max(-1, Math.min(1, dz/a)), c = Math.sign(cn)*Math.pow(Math.abs(cn), v[6]/2);
      const s = Math.sqrt(Math.max(0, 1 - c*c)), b = (bottom ? v[5] : v[4]) + dd;
      return [x, v[1] + (bottom?-1:1)*b*Math.pow(s, 2/v[6]), v[2] + a*Math.sign(c)*Math.pow(Math.abs(c), 2/v[6])]; };
    for(let k=0;k<K;k++){ const z = lerp(zA, zB, k/(K-1)); r.push(pt(z, d + th)); inner.unshift(pt(z, d)); }
    rows.push(r.concat(inner)); }
  return surf(rows, mat, null, {capStart:true, capEnd:true, capStrip:true});
}
// airfoil rows; f(s) -> {le, te, t, map(x, off) -> [x,y,z]}
const naca = u => 5*(0.2969*Math.sqrt(Math.max(0,u)) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1015*u*u*u*u);
function foilRows(nRows, f, Nn=26, extra=0){
  const rows = [];
  for(let i=0;i<nRows;i++){ const q = f(i/(nRows-1)), r = [];
    for(let k=0;k<Nn;k++){ const th = k/Nn*Math.PI*2, xi = (1+Math.cos(th))/2, u = 1-xi;
      const x = q.te + (q.le - q.te)*xi, off = (Math.sin(th) >= 0 ? 1 : -1)*(naca(u)*q.t + extra);
      r.push(q.map(x, off)); }
    rows.push(r); }
  return rows;
}
// box from p0 to p1 (length axis), w across, h in the "up" direction
function bar(p0, p1, w, h, mat, up=[0,1,0], bev=0.01){
  const d = sub(p1, p0), L = Math.hypot(...d), X = d.map(c=>c/L);
  let Z = nz(crs(X, up)) || [0,0,1]; const Y = crs(Z, X);
  const m = add(box(L, h, w, bev), mat, (p0[0]+p1[0])/2, (p0[1]+p1[1])/2, (p0[2]+p1[2])/2);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...Y), new THREE.Vector3(...Z)));
  return m;
}
// cylinder from p0 to p1
function rod(p0, p1, r, mat, seg=8, r2){
  const d = sub(p1, p0), L = Math.hypot(...d);
  const m = add(cyl(r2 === undefined ? r : r2, r, L, seg), mat, (p0[0]+p1[0])/2, (p0[1]+p1[1])/2, (p0[2]+p1[2])/2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(...d.map(c=>c/L)));
  return m;
}
// lathe body along +X: profile [[x, r]...], centre (y,z)
function latheX(prof, mat, y, z, seg=16){
  const pts = prof.map(([x, r]) => new THREE.Vector2(Math.max(0.0005, r), -x));
  const g = new THREE.LatheGeometry(pts, seg);
  const m = add(g, mat, 0, y, z); m.rotation.z = Math.PI/2; // local -Y... map: lathe Y -> world -X; we used -x so world x = x
  return m;
}

// =====================================================================
// FUSELAGE: radome, cockpit section, wide flat centre body, tail cone
// keys: x, yc, zc, half-width, top, bottom, squareness
// =====================================================================
const fusKeys = [
  [7.52, 1.97, 0, 0.0,  0.0,  0.0,  2  ],
  [7.25, 1.97, 0, 0.16, 0.16, 0.16, 2  ],
  [6.60, 1.97, 0, 0.36, 0.36, 0.36, 2  ],
  [5.90, 1.98, 0, 0.49, 0.50, 0.49, 2.1],
  [5.20, 2.00, 0, 0.57, 0.59, 0.58, 2.2],
  [4.40, 2.02, 0, 0.62, 0.64, 0.63, 2.5],
  [3.50, 2.04, 0, 0.66, 0.65, 0.66, 2.8],
  [2.50, 2.08, 0, 0.80, 0.62, 0.64, 3.2],
  [1.30, 2.14, 0, 0.98, 0.57, 0.56, 3.8],
  [0.00, 2.20, 0, 1.02, 0.53, 0.46, 4.2],
  [-2.0, 2.22, 0, 0.98, 0.49, 0.44, 4.2],
  [-4.0, 2.20, 0, 0.84, 0.43, 0.40, 3.8],
  [-5.6, 2.12, 0, 0.58, 0.36, 0.37, 3.0],
  [-6.8, 2.04, 0, 0.36, 0.30, 0.30, 2.3],
  [-7.55,2.02, 0, 0.24, 0.22, 0.22, 2  ],
];
const fusRows = loft(fusKeys, 8, 48);
const fus = surf(fusRows, SKIN, pickTop, {capEnd:true}); fus.name = 'fuselage';
const radKeys = [[7.53,1.97,0,0,0,0,2],[7.25,1.97,0,0.163,0.163,0.163,2],[6.6,1.97,0,0.364,0.364,0.364,2],[5.9,1.98,0,0.495,0.505,0.495,2.1],[5.62,1.99,0,0.535,0.55,0.54,2.15]];
surf(loft(radKeys, 6, 40), radome, null, {capEnd:true}).name = 'radome';
// helper: y on the fuselage skin at (x,z)
function fusY(x, z, top=true){ const v = keyAt(fusKeys, x), cn = Math.min(1, Math.abs(z - v[2])/v[3]), c = Math.pow(cn, v[6]/2);
  return v[1] + (top ? v[4] : -v[5])*Math.pow(Math.max(0, 1 - c*c), 1/v[6]); }

// =====================================================================
// ENGINE NACELLES with raked intakes
// =====================================================================
const nacKeys = s => [
  [2.50, 1.62, 1.28*s, 0.44, 0.62, 0.55, 6  ],
  [1.50, 1.58, 1.22*s, 0.46, 0.66, 0.51, 5  ],
  [0.00, 1.56, 1.12*s, 0.47, 0.70, 0.49, 4  ],
  [-2.0, 1.60, 1.03*s, 0.48, 0.66, 0.50, 3.2],
  [-4.0, 1.66, 0.96*s, 0.50, 0.58, 0.50, 2.6],
  [-5.6, 1.70, 0.93*s, 0.50, 0.52, 0.50, 2.2],
  [-7.0, 1.72, 0.93*s, 0.47, 0.47, 0.47, 2  ],
];
SIDES.forEach(s => {
  const nac = surf(loft(nacKeys(s), 8, 40), SKIN, pickTop, {}); nac.name = 'nacelle';
  const zc = 1.28*s;
  // raked intake side walls, hood, lip, closed FOD door with perforations
  [zc - 0.44, zc + 0.44].forEach(zw => {
    extrude([[2.3,1.08],[2.52,1.08],[3.2,2.2],[2.3,2.2]], 0.05, gLf, zw);
    const ed = extrude([[2.5,1.06],[2.56,1.06],[3.24,2.22],[3.18,2.22]], 0.06, metal, zw, undefined, 0.01);
  });
  add(box(0.75, 0.05, 0.92), gLf, 2.85, 2.18, zc);
  add(box(0.1, 0.06, 0.92), metal, 2.52, 1.1, zc);
  extrude([[2.45,1.11],[2.6,1.11],[3.1,2.15],[2.95,2.15]], 0.84, dk, zc, undefined, 0.01);
  // FOD door (grey) on the slant, with a grid of perforations
  const doorAng = Math.atan2(1.04, 0.5);
  const xD = y => 2.625 + (y - 1.11)*0.4808;
  const door = add(box(0.03, 1.06, 0.78, 0.01), seam, xD(1.63), 1.63, zc); door.rotation.z = -(Math.PI/2 - doorAng);
  for(let i=0;i<6;i++) for(let j=0;j<5;j++){
    const t = (i+0.5)/6, y = lerp(1.25, 2.05, t), x = xD(y) + 0.018, z = zc + (j-2)*0.14;
    const h = add(box(0.02, 0.07, 0.07, 0.005), dk, x, y, z); h.rotation.z = door.rotation.z;
  }
  // splitter rod joining intake top to fuselage
  add(box(0.6, 0.06, 0.12), gLf, 2.7, 2.22, (0.82)*s);
});

// =====================================================================
// LERX + WINGS (42 deg sweep, slight anhedral)
// =====================================================================
const lerxLE = z => z < 1.95 ? 0.85 + 4.15*Math.pow((1.95 - z)/1.45, 0.82) : 0.85 - (z - 1.95)*0.9;
const wingTE = z => -3.9 - Math.max(0, z - 1.95)*0.005;
const wingY  = z => z < 1.95 ? 2.28 : 2.28 - (z - 1.95)*0.044;
const wingT  = z => z < 1.95 ? 0.15 : lerp(0.16, 0.055, (z - 1.95)/3.67);
const WT = 5.6;
const wingTop = (x, z, bot=false) => { const le = lerxLE(z), te = wingTE(z), u = Math.max(0, Math.min(1, (le - x)/(le - te)));
  return wingY(z) + (bot ? -1 : 1)*naca(u)*wingT(z); };
SIDES.forEach(s => {
  const rows = foilRows(120, t => {
    const z = 0.48 + (WT - 0.48)*t;
    return { le: lerxLE(z), te: wingTE(z), t: wingT(z), map: (x, off) => [x, wingY(z) + off, z*s] };
  }, 72);
  const w = surf(rows, SKIN, pickTop, {capEnd:true}); w.name = 'wing';
});

// =====================================================================
// TAIL SHELF / BOOMS, FINS, STABILATORS
// =====================================================================
const cant = 0.105, finZ0 = 1.68, finY0 = 2.2, finH = 2.52;
const finMap = (s, x, u, w) => [x, finY0 + u*Math.cos(cant) - w*Math.sin(cant), s*(finZ0 + u*Math.sin(cant) + w*Math.cos(cant))];
const finLE = t => lerp(-3.55, -6.15, t), finTE = t => lerp(-7.05, -7.12, t), finT = t => lerp(0.16, 0.06, t);
const finSurf = (s, x, t, side) => { const le = finLE(t), te = finTE(t), u = Math.max(0, Math.min(1, (le - x)/(le - te))); return finMap(s, x, t*finH, side*naca(u)*finT(t)); };
const stabLE = t => lerp(-5.55, -7.92, t), stabTE = t => lerp(-8.0, -8.62, t), stabZ = t => lerp(1.86, 3.89, t), stabYc = z => 2.06 - (z - 1.86)*0.05;
const stabT = t => lerp(0.11, 0.04, t);
const boomKeys = s => [
  [-2.5, 2.12, 1.45*s, 0.22, 0.10, 0.16, 3],
  [-3.5, 2.12, 1.50*s, 0.38, 0.15, 0.22, 4],
  [-5.6, 2.10, 1.50*s, 0.38, 0.16, 0.22, 4],
  [-7.1, 2.06, 1.52*s, 0.32, 0.13, 0.18, 3.4],
  [-7.6, 2.04, 1.50*s, 0.16, 0.07, 0.1, 2.5],
];
SIDES.forEach(s => {
  surf(loft(boomKeys(s), 6, 32), SKIN, pickTop, {capEnd:true}).name = 'tail-shelf';
  const fin = surf(foilRows(64, t => ({ le: finLE(t), te: finTE(t), t: finT(t), map: (x, off) => finMap(s, x, t*finH, off) }), 52), SKIN, pickFin, {capEnd:true}); fin.name = 'fin';
  surf(foilRows(6, t => { const u = t*0.42 - 0.05;
    return { le: lerp(-2.55, -3.62, t), te: lerp(-4.4, -4.6, t), t: lerp(0.14, 0.12, t), map: (x, off) => finMap(s, x, u, off) }; }, 24), SKIN, pickFin, {capEnd:true});
  const stab = surf(foilRows(56, t => { const z = stabZ(t);
    return { le: stabLE(t), te: stabTE(t), t: stabT(t), map: (x, off) => [x, stabYc(z) + off, z*s] }; }, 48), SKIN, pickTop, {capEnd:true}); stab.name = 'stabilator';
  const pv = add(cyl(0.1, 0.1, 0.16, 14), gLf, -6.55, 2.06, 1.88*s); pv.rotation.x = Math.PI/2;
});

// =====================================================================
// NOZZLES (shroud, outer + inner petals, actuators, flame holder)
// =====================================================================
SIDES.forEach(s => {
  const zc = 0.93*s, yc = 1.72;
  const shroud = new THREE.LatheGeometry([[0.475,0],[0.47,0.25],[0.455,0.55],[0.44,0.8]].map(p => new THREE.Vector2(p[0], p[1])), 32);
  const sh = add(shroud, burnt, -7.0, yc, zc); sh.rotation.z = Math.PI/2;
  const inn = add(cyl(0.37, 0.37, 0.6, 24), hot, -7.95, yc, zc); inn.rotation.z = Math.PI/2;
  const bk = add(cyl(0.36, 0.36, 0.02, 24), hot, -7.7, yc, zc); bk.rotation.z = Math.PI/2;
  const fh = add(new THREE.TorusGeometry(0.22, 0.025, 6, 20), burnt2, -7.72, yc, zc); fh.rotation.y = Math.PI/2;
  const fh2 = add(new THREE.TorusGeometry(0.12, 0.02, 6, 16), burnt2, -7.72, yc, zc); fh2.rotation.y = Math.PI/2;
  const cone = add(cyl(0.02, 0.1, 0.25, 12), burnt2, -7.6, yc, zc); cone.rotation.z = Math.PI/2;
  const NP = 28;
  for(let k=0;k<NP;k++){ const a = k/NP*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a);
    // outer petal: from shroud end (r .44 at x -7.8) tapering to r .40 at x -8.2
    const p0 = [-7.78, yc + 0.435*sa, zc + 0.435*ca], p1 = [-8.22, yc + 0.392*sa, zc + 0.392*ca];
    bar(p0, p1, 0.092, 0.018, burnt2, [0, sa, ca], 0.004);
    const q0 = [-7.9, yc + 0.37*sa, zc + 0.37*ca], q1 = [-8.18, yc + 0.355*sa, zc + 0.355*ca];
    bar(q0, q1, 0.08, 0.014, hot, [0, sa, ca], 0.003);
    if(k % 2 === 0){ rod([-7.35, yc + 0.485*sa, zc + 0.485*ca], [-7.82, yc + 0.452*sa, zc + 0.452*ca], 0.016, metal, 6); }
  }
  const rim = add(new THREE.TorusGeometry(0.455, 0.022, 6, 32), metal, -7.3, yc, zc); rim.rotation.y = Math.PI/2;
});

// =====================================================================
// CANOPY and DORSAL HUMP (SMT fuel spine)
// =====================================================================
const canKeys = [
  [4.95, 2.50, 0, 0.30, 0.05, 0.10, 2.2],
  [4.55, 2.50, 0, 0.41, 0.33, 0.12, 2.3],
  [4.00, 2.50, 0, 0.45, 0.56, 0.12, 2.3],
  [3.30, 2.50, 0, 0.46, 0.62, 0.12, 2.3],
  [2.60, 2.50, 0, 0.43, 0.54, 0.12, 2.3],
  [2.00, 2.50, 0, 0.34, 0.36, 0.12, 2.3],
  [1.60, 2.50, 0, 0.22, 0.18, 0.10, 2.3],
];
const canopy = surf(loft(canKeys, 6, 40), glass, null, {capStart:true, capEnd:true}); canopy.name = 'canopy';
const humpKeys = [
  [2.80, 2.50, 0, 0.30, 0.20, 0.10, 2.4],
  [1.80, 2.52, 0, 0.42, 0.44, 0.10, 2.6],
  [0.60, 2.54, 0, 0.50, 0.48, 0.10, 2.8],
  [-1.2, 2.52, 0, 0.52, 0.45, 0.10, 2.8],
  [-2.8, 2.48, 0, 0.48, 0.40, 0.10, 2.7],
  [-4.2, 2.44, 0, 0.38, 0.32, 0.10, 2.5],
  [-5.4, 2.36, 0, 0.24, 0.18, 0.10, 2.3],
  [-6.0, 2.30, 0, 0.10, 0.06, 0.08, 2.2],
];
surf(loft(humpKeys, 7, 36), SKIN, pickTop, {capStart:true, capEnd:true}).name = 'hump';

// =====================================================================
// LANDING GEAR
// =====================================================================
function wheel(x, y, z, R, w, hubR, treads, bolts){
  const tube = w*0.42;
  add(new THREE.TorusGeometry(R - tube, tube, 10, 28), rub, x, y, z);
  const fill = add(cyl(R - tube*1.1, R - tube*1.1, w*0.8, 20), rub, x, y, z); fill.rotation.x = Math.PI/2;
  const hub = add(cyl(hubR, hubR, w*0.9, 18), gearS, x, y, z); hub.rotation.x = Math.PI/2;
  const cap = add(cyl(hubR*0.45, hubR*0.5, w*0.98, 12), steel, x, y, z); cap.rotation.x = Math.PI/2;
  for(let k=0;k<treads;k++){ const a = k/treads*Math.PI*2;
    const t = add(box(0.05, 0.025, w*0.62, 0.006), M(0x141414), x + (R-0.006)*Math.cos(a), y + (R-0.006)*Math.sin(a), z); t.rotation.z = a; }
  [1, -1].forEach(f => { for(let k=0;k<bolts;k++){ const a = k/bolts*Math.PI*2;
    const b = add(cyl(0.016, 0.016, 0.03, 6), steel, x + hubR*0.72*Math.cos(a), y + hubR*0.72*Math.sin(a), z + f*w*0.45); b.rotation.x = Math.PI/2; } });
}
// nose gear (twin wheels, mudguard) at x = 2.45
{
  const gx = 2.45, top = fusY(gx, 0, false) + 0.05;
  rod([gx, top, 0], [gx, 0.72, 0], 0.07, gearS, 12).name = 'nose-leg';
  rod([gx, 0.78, 0], [gx, 0.3, 0], 0.05, chrome, 12);
  add(cyl(0.085, 0.085, 0.1, 12), gearS, gx, 0.78, 0);                                  // steering collar
  const ax = add(cyl(0.035, 0.035, 0.44, 10), steel, gx, 0.285, 0); ax.rotation.x = Math.PI/2;
  add(box(0.14, 0.12, 0.12), gearM, gx, 0.32, 0);                                       // axle block
  SIDES.forEach(s => wheel(gx, 0.285, 0.17*s, 0.285, 0.14, 0.15, 26, 6));
  // torque links
  bar([gx+0.06, 0.74, 0], [gx+0.16, 0.56, 0], 0.03, 0.03, steel); bar([gx+0.16, 0.56, 0], [gx+0.05, 0.38, 0], 0.03, 0.03, steel);
  // mudguard (curved shield behind and over the wheels) on an arm
  const mg = new THREE.CylinderGeometry(0.36, 0.36, 0.58, 18, 1, true, Math.PI*0.8, Math.PI*0.75);
  const mud = add(mg, M(0x9aa1a4, {side:THREE.DoubleSide}), gx, 0.285, 0); mud.rotation.x = Math.PI/2;
  bar([gx, 0.62, 0], [gx-0.2, 0.62, 0], 0.06, 0.05, gearM); // arm to guard top-rear
  // drag brace forward to fuselage, landing + taxi lights
  rod([gx, 1.05, 0], [gx+0.75, fusY(gx+0.75, 0, false)+0.03, 0], 0.035, gearS, 8);
  rod([gx, 0.95, 0.06], [gx+0.75, fusY(gx+0.75, 0.06, false)+0.03, 0.06], 0.012, steel, 5);
  [0.95, 1.1].forEach((y,i) => { add(box(0.1, 0.1, 0.12), gearM, gx+0.09, y, 0);
    const l = add(cyl(0.045, 0.045, 0.03, 10), lamp, gx+0.15, y, 0); l.rotation.z = Math.PI/2; });
  // bay and doors
  const bt = fusY(gx, 0, false);
  add(box(1.3, 0.04, 0.5), dk, gx - 0.15, bt + 0.01, 0);
  SIDES.forEach(s => {
    const dr = add(box(1.2, 0.5, 0.025), gLf, gx - 0.15, bt - 0.22, 0.29*s);
    for(const hx of [gx-0.55, gx+0.25]) add(box(0.08, 0.06, 0.06), steel, hx, bt - 0.01, 0.29*s);
  });
}
// main gear at x = -1.2, track 3.09 m
SIDES.forEach(s => {
  const gx = -1.2, wz = 1.6*s, lz = 1.86*s;
  const wtop = wingTop(gx, 1.86, true) + 0.04;
  rod([gx, wtop, lz], [gx, 0.75, lz], 0.08, gearS, 12).name = 'main-leg';
  rod([gx, 0.8, lz], [gx, 0.42, lz], 0.06, chrome, 12);
  add(cyl(0.1, 0.1, 0.12, 12), gearS, gx, 0.8, lz);
  const ax = add(cyl(0.05, 0.05, 0.36, 10), steel, gx, 0.42, (1.6+0.16)*s); ax.rotation.x = Math.PI/2;
  add(box(0.18, 0.16, 0.12), gearM, gx, 0.44, lz);
  wheel(gx, 0.42, wz, 0.42, 0.34, 0.21, 40, 8);
  const brake = add(cyl(0.24, 0.24, 0.06, 16), steel, gx, 0.42, wz + 0.19*s); brake.rotation.x = Math.PI/2;
  // torque links, side brace, retract actuator
  bar([gx+0.07, 0.78, lz], [gx+0.2, 0.6, lz], 0.035, 0.035, steel, [0,0,1]); bar([gx+0.2, 0.6, lz], [gx+0.07, 0.46, lz], 0.035, 0.035, steel, [0,0,1]);
  rod([gx, 1.35, lz], [gx+0.65, wingTop(gx+0.65, 1.62, true)+0.03, 1.62*s], 0.04, gearS, 8);
  rod([gx, 1.6, lz], [gx-0.7, wingTop(gx-0.7, 1.74, true)+0.03, 1.74*s], 0.045, gearS, 8);
  rod([gx-0.02, 1.3, lz + 0.06*s], [gx-0.02, 0.5, lz + 0.06*s], 0.012, steel, 5);         // brake line
  // main door fixed to the leg (outboard)
  const md = add(box(1.05, 1.15, 0.03), gLf, gx + 0.08, 1.45, lz + 0.11*s);
  add(box(0.12, 0.1, 0.06), steel, gx, 1.2, lz + 0.075*s); add(box(0.12, 0.1, 0.06), steel, gx, 1.75, lz + 0.075*s);
  // gear bay under wing root
  add(box(1.2, 0.03, 0.45), bayM, gx + 0.35, wingTop(gx + 0.35, 1.7, true) - 0.005, 1.7*s);
});

// =====================================================================
// NOSE: pitot boom, side probes, IRST ball, IFR probe fairing, gun
// =====================================================================
rod([7.4, 1.97, 0], [8.0, 1.97, 0], 0.04, metal, 10, 0.03);
rod([8.0, 1.97, 0], [8.66, 1.97, 0], 0.028, metal, 10, 0.012);
add(cyl(0.045, 0.045, 0.05, 10), steel, 8.0, 1.97, 0).rotation.z = Math.PI/2;
SIDES.forEach(s => {
  add(box(0.08, 0.012, 0.05, 0.003), steel, 8.25, 1.97, 0.04*s);           // AoA / sideslip vanes
  add(box(0.06, 0.05, 0.012, 0.003), steel, 8.25, 2.01, 0);
  // side pitot probes forward of the windscreen
  const y = 2.12, zf = keyAt(fusKeys, 6.3)[3]*0.93;
  rod([6.3, y, zf*s], [6.3, y, (zf+0.1)*s], 0.012, metal, 6);
  rod([6.3, y, (zf+0.09)*s], [6.6, y, (zf+0.09)*s], 0.012, metal, 6, 0.006);
  // AoA vane bases low on the nose
  add(box(0.08, 0.06, 0.03), steel, 5.95, 1.78, (keyAt(fusKeys, 5.95)[3]*0.82)*s);
});
// IRST ball (offset to starboard) in a small fairing ahead of the windscreen
{
  const ix = 5.1, iz = 0.16, iy = fusY(ix, iz);
  add(cyl(0.15, 0.17, 0.1, 16), gLf, ix, iy + 0.01, iz);
  add(new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI*2, 0, Math.PI*0.6), glass, ix, iy + 0.06, iz);
  add(new THREE.TorusGeometry(0.13, 0.015, 6, 18), frameM, ix, iy + 0.065, iz).rotation.x = Math.PI/2;
  rod([ix - 0.12, iy + 0.06, iz], [ix - 0.12, iy + 0.18, iz], 0.012, frameM, 6);
}
// retractable refuelling probe fairing (port side)
{
  const pz = -0.6, py = 2.32;
  latheX([[5.62,0.0],[5.55,0.05],[5.3,0.08],[4.2,0.085],[3.7,0.06],[3.5,0.01]], gLf, py, pz, 14);
  latheX([[5.95,0.0],[5.9,0.03],[5.7,0.04],[5.56,0.045]], metal, py, pz, 10);
  add(box(1.0, 0.012, 0.02), seam, 4.6, py + 0.08, pz);
}
// GSh-30-1 cannon in the port LERX root
{
  const gz = -0.95, gy = 2.27;
  rod([3.4, gy, gz], [4.0, gy, gz], 0.04, dk, 10);
  add(cyl(0.055, 0.055, 0.04, 10), steel, 3.98, gy, gz).rotation.z = Math.PI/2;
  add(box(0.8, 0.012, 0.22, 0.004), metal, 3.3, wingTop(3.3, 0.95) + 0.004, gz);
  for(let k=0;k<4;k++) add(box(0.05, 0.012, 0.16, 0.003), dk, 2.95 + k*0.1, wingTop(2.95 + k*0.1, 0.95) + 0.008, gz);
}

// =====================================================================
// COCKPIT: windscreen arch, side frames, sill rails, mirrors
// =====================================================================
{
  bandTop(canKeys, 4.6, 4.5, -0.4, 0.4, frameM, 0.0, 0.03, 2, 12);
  bandTop(canKeys, 2.1, 2.0, -0.33, 0.33, frameM, 0.0, 0.025, 2, 12);
  SIDES.forEach(s => {
    rod([4.93, 2.53, 0.16*s], [4.55, 2.82, 0.22*s], 0.014, frameM, 6);
    bandY(canKeys, 4.92, 1.72, 2.49, 2.56, s, frameM, 0.0, 0.025, 10, 4);
    add(box(0.08, 0.04, 0.03), frameM, 4.0, 2.56, 0.45*s);
    add(box(0.08, 0.04, 0.03), frameM, 3.0, 2.56, 0.46*s);
  });
  [-0.18, 0, 0.18].forEach(z => { const v = keyAt(canKeys, 4.55), y = v[1] + v[4]*Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z)/v[3], v[6])), 1/v[6]);
    add(box(0.03, 0.05, 0.03), frameM, 4.5, y + 0.03, z); add(box(0.02, 0.05, 0.09), chrome, 4.5, y + 0.08, z); });
  add(box(0.25, 0.08, 0.14), frameM, 1.8, 2.6, 0);
}

// =====================================================================
// FUSELAGE PANEL SEAMS, ACCESS PANELS, SCOOPS, ANTENNAS, LIGHTS
// =====================================================================
[4.98, 3.7, 1.2, -0.8, -3.0, -5.0, -6.4].forEach(x => {
  const a = keyAt(fusKeys, x)[3];
  bandTop(fusKeys, x + 0.012, x - 0.012, -a*0.97, a*0.97, seamS, 0.0, 0.006, 1, 14);
});
const nacSideZ = (s, x, y) => { const v = keyAt(nacKeys(s), x), dy = y - v[1], sn = Math.pow(Math.min(1, Math.abs(dy)/(dy >= 0 ? v[4] : v[5])), v[6]/2);
  return Math.abs(v[2]) + v[3]*Math.pow(Math.sqrt(Math.max(0, 1 - sn*sn)), 2/v[6]); };
const fusSideZ = (x, y) => { const v = keyAt(fusKeys, x), dy = y - v[1], sn = Math.pow(Math.min(1, Math.abs(dy)/(dy >= 0 ? v[4] : v[5])), v[6]/2);
  return v[3]*Math.pow(Math.sqrt(Math.max(0, 1 - sn*sn)), 2/v[6]); };
SIDES.forEach(s => {
  bandTop(fusKeys, 1.0, -5.6, 0.68*s - 0.012, 0.68*s + 0.012, seamS, 0.0, 0.006, 14, 3);
  [[4.3, 3.8], [3.6, 3.05]].forEach(([x0, x1]) => {
    bandY(fusKeys, x0, x1, 2.12, 2.38, s, gLf, 0.0, 0.01, 3, 5);
    [[x0-0.04, 2.15],[x0-0.04, 2.35],[x1+0.04, 2.15],[x1+0.04, 2.35]].forEach(([fx, fy]) => add(box(0.025, 0.025, 0.03, 0.005), seam, fx, fy, (fusSideZ(fx, fy) + 0.01)*s));
  });
  [[0.6, 1.62], [-1.9, 1.75], [-3.6, 1.82], [-5.0, 1.78]].forEach(([x, y]) => {
    const zz = nacSideZ(s, x, y);
    add(box(0.32, 0.1, 0.07, 0.01), gLf, x, y, zz*s);
    add(box(0.04, 0.07, 0.05, 0.005), dk, x + 0.15, y, (zz + 0.012)*s);
  });
  for(let k=0;k<6;k++){ const x = -2.6 - k*0.09, y = 1.33; add(box(0.035, 0.12, 0.03, 0.005), dk, x, y, (nacSideZ(s, x, y) - 0.005)*s); }
  [[1.0, -0.6], [-0.9, -2.6], [-2.9, -4.6]].forEach(([x0, x1]) => {
    const zc = keyAt(nacKeys(s), (x0+x1)/2)[2];
    bandTop(nacKeys(s), x0, x1, zc - 0.25, zc + 0.25, gUf, 0.0, 0.008, 3, 6, true);
    for(let k=0;k<5;k++){ const fx = lerp(x0 - 0.05, x1 + 0.05, k/4);
      [-0.27, 0.27].forEach(dz => { const kk = keyAt(nacKeys(s), fx), cn = Math.min(1, Math.abs(dz)/kk[3]), c = Math.pow(cn, kk[6]/2), yy = kk[1] - kk[5]*Math.pow(Math.max(0, 1 - c*c), 1/kk[6]);
        add(box(0.025, 0.02, 0.025, 0.004), seam, fx, yy - 0.003, kk[2] + dz); }); }
  });
  const kd = keyAt(nacKeys(s), -4.0);
  rod([-4.0, kd[1] - kd[5] + 0.02, kd[2]], [-4.15, kd[1] - kd[5] - 0.12, kd[2]], 0.012, steel, 5);
});
function blade(x, y, z, h, c, mat=dielec, flip=false){
  const g = group(x, y, z); if(flip) g.rotation.x = Math.PI;
  add(box(c*1.15, 0.02, 0.07, 0.005), steel, -c*0.45, 0, 0, g);
  extrude([[0.0,0],[-c,0],[-c*0.85,h],[-c*0.55,h]], 0.025, mat, 0, g, 0.006);
  return g;
}
const humpY = (x, z=0) => { const v = keyAt(humpKeys, x), cn = Math.min(1, Math.abs(z)/v[3]), c = Math.pow(cn, v[6]/2); return v[1] + v[4]*Math.pow(Math.max(0, 1 - c*c), 1/v[6]); };
blade(0.45, humpY(0.3), 0, 0.28, 0.35);
blade(-2.85, humpY(-3.0), 0, 0.22, 0.3);
add(new THREE.SphereGeometry(0.055, 10, 6, 0, Math.PI*2, 0, Math.PI/2), red, -1.4, humpY(-1.4) - 0.005, 0);
add(cyl(0.07, 0.07, 0.02, 12), steel, -1.4, humpY(-1.4) - 0.005, 0);
add(cyl(0.07, 0.07, 0.02, 12), seam, -0.4, humpY(-0.4) + 0.002, 0);
SIDES.forEach(s => {
  [1.0, -2.0].forEach(x => { const z = 0.3*s, y = humpY(x, 0.3);
    add(box(0.26, 0.07, 0.09, 0.01), gLf, x, y + 0.02, z); add(box(0.03, 0.05, 0.07, 0.004), dk, x + 0.13, y + 0.03, z); });
  bandTop(humpKeys, 1.6, -5.2, 0.3*s - 0.01, 0.3*s + 0.01, seamS, 0.0, 0.005, 14, 3);
});
blade(4.3, fusY(4.2, 0, false), 0, 0.2, 0.25, dielec, true);
blade(-4.7, fusY(-4.8, 0, false), 0, 0.18, 0.25, dielec, true);
add(new THREE.SphereGeometry(0.05, 10, 6, 0, Math.PI*2, Math.PI/2, Math.PI/2), red, 3.2, fusY(3.2, 0, false) + 0.004, 0);
blade(5.85, fusY(5.75, 0) - 0.005, 0, 0.12, 0.16);

// =====================================================================
// LERX LOUVRES (auxiliary intake doors on top of the LERX)
// =====================================================================
SIDES.forEach(s => {
  const x0 = 1.5, x1 = 2.45, zA = 1.0, zB = 1.42, zm = (zA+zB)/2;
  const fy = x => wingTop(x, zm) + 0.004;
  bar([x1, fy(x1), zm*s], [x0, fy(x0), zm*s], zB - zA + 0.06, 0.012, seam, [0,1,0], 0.003);
  for(let k=0;k<10;k++){ const x = lerp(x1 - 0.06, x0 + 0.06, k/9);
    const sl = add(box(0.035, 0.03, zB - zA - 0.04, 0.004), dk, x, fy(x) + 0.012, zm*s); sl.rotation.z = 0.5; }
});

// =====================================================================
// WINGS: control-surface seams, hinge fairings, tip fairings, dischargers, panels
// =====================================================================
const wPt = (fr, z, s, bot=false, lift=0.004) => { const le = lerxLE(z), te = wingTE(z), x = le - fr*(le - te); return [x, wingTop(x, z, bot) + (bot ? -lift : lift), z*s]; };
SIDES.forEach(s => {
  const segLine = (fr, z0, z1, n, bot=false) => { for(let i=0;i<n;i++){ const za = lerp(z0, z1, i/n), zb = lerp(z0, z1, (i+1)/n);
    bar(wPt(fr, za, s, bot), wPt(fr, zb, s, bot), 0.022, 0.006, seam, [0, bot?-1:1, 0], 0.002); } };
  segLine(0.13, 2.0, 5.45, 7);
  segLine(0.74, 2.05, 3.92, 4);
  segLine(0.74, 3.98, 5.3, 3);
  segLine(0.74, 2.05, 3.92, 4, true); segLine(0.74, 3.98, 5.3, 3, true);
  segLine(0.13, 2.0, 5.45, 7, true);
  [2.05, 3.95, 5.3].forEach(z => bar(wPt(0.74, z, s), wPt(0.995, z, s, false, 0.002), 0.022, 0.006, seam, [0,1,0], 0.002));
  [2.0, 3.7, 5.45].forEach(z => bar(wPt(0.005, z, s, false, 0.0), wPt(0.13, z, s), 0.022, 0.006, seam, [0,1,0], 0.002));
  [0.3, 0.55].forEach(fr => { for(let k=0;k<14;k++){ const z = lerp(2.1, 5.2, k/13), p = wPt(fr, z, s, false, 0.006);
    add(box(0.022, 0.008, 0.022, 0.003), seam, p[0], p[1], p[2]); } });
  [2.5, 3.2, 3.8, 4.4, 5.0].forEach(z => { const te = wingTE(z), x0 = te + 0.85, x1 = te - 0.06;
    const yb = wingTop(te + 0.4, z, true);
    latheX([[x0, 0.0],[x0 - 0.15, 0.04],[te + 0.3, 0.05],[x1 + 0.08, 0.025],[x1, 0.0]], gUf, yb - 0.012, z*s, 10); });
  const tz = WT + 0.02, tle = lerxLE(tz), tte = wingTE(tz), ty = wingY(tz);
  latheX([[tle + 0.25, 0.0],[tle + 0.12, 0.035],[tle - 0.1, 0.048],[tte + 0.1, 0.045],[tte - 0.05, 0.01]], gLf, ty, tz*s, 12);
  latheX([[tle + 0.32, 0.0],[tle + 0.24, 0.03],[tle + 0.18, 0.04]], dielec, ty, tz*s, 10);
  add(new THREE.SphereGeometry(0.035, 8, 6), s > 0 ? navG : navR, tle - 0.15, ty, (tz + 0.04)*s);
  for(let k=0;k<3;k++){ const z = WT - 0.05 - k*0.35, te = wingTE(z), y = wingY(z);
    rod([te + 0.02, y, z*s], [te - 0.16, y, z*s], 0.006, dk, 5); add(box(0.05, 0.015, 0.02, 0.003), steel, te + 0.01, y, z*s); }
  for(let k=0;k<2;k++){ const t = 0.92 - k*0.12, z = stabZ(t), y = stabYc(z), te = stabTE(t);
    rod([te + 0.02, y, z*s], [te - 0.15, y, z*s], 0.006, dk, 5); }
  for(let k=0;k<2;k++){ const t = 0.95 - k*0.13; rod(finMap(s, finTE(t) + 0.02, t*finH, 0), finMap(s, finTE(t) - 0.15, t*finH, 0), 0.006, dk, 5); }
  [[0.35, 2.6, 0.5, 0.3], [0.42, 3.4, 0.45, 0.28], [0.5, 4.3, 0.35, 0.25]].forEach(([fr, z, L, W]) => {
    const c = wPt(fr, z, s, false, 0.004);
    add(box(L, 0.008, W, 0.003), gLf, c[0], c[1], c[2]);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b]) => add(box(0.025, 0.012, 0.025, 0.004), seam, c[0] + a*(L/2 - 0.04), c[1] + 0.004, c[2] + b*(W/2 - 0.04)));
  });
  bar(wPt(0.005, 1.95, s, false, 0.0), wPt(0.5, 1.95, s), 0.02, 0.006, seam, [0,1,0], 0.002);
});

// =====================================================================
// FINS: rudders, tip caps, lights; stabilator seams
// =====================================================================
SIDES.forEach(s => {
  [1, -1].forEach(side => {
    const P = (x, t) => { const p = finSurf(s, x, t, side); p[1] -= side*0.004*Math.sin(cant)*s*0; p[2] += side*0.004*s; return p; };
    for(let i=0;i<4;i++){ const ta = lerp(0.06, 0.78, i/4), tb = lerp(0.06, 0.78, (i+1)/4);
      bar(P(lerp(finLE(ta), finTE(ta), 0.72), ta), P(lerp(finLE(tb), finTE(tb), 0.72), tb), 0.02, 0.006, seam, [0, 0, side*s], 0.002); }
    const t = 0.78; bar(P(lerp(finLE(t), finTE(t), 0.72), t), P(finTE(t) + 0.01, t), 0.02, 0.006, seam, [0,0,side*s], 0.002);
  });
  const tip = foilRows(3, t => { const tt = 0.985 + t*0.015; return { le: finLE(tt) + 0.003, te: finTE(tt) - 0.003, t: finT(tt) + 0.01, map: (x, off) => finMap(s, x, tt*finH, off) }; }, 20);
  surf(tip, dielec, null, {capStart:true, capEnd:true});
  const lp = finMap(s, finTE(0.9) + 0.05, 0.9*finH, 0.03);
  add(box(0.06, 0.04, 0.03), white, lp[0], lp[1], lp[2]);
  const rp = finMap(s, finLE(0.97) - 0.05, 0.97*finH, 0);
  rod([rp[0] + 0.16, rp[1], rp[2]], [rp[0] - 0.12, rp[1], rp[2]], 0.04, dielec, 10, 0.015);
  for(let i=0;i<3;i++){ const ta = 0.05 + i*0.28, tb = ta + 0.28, za = stabZ(ta), zb = stabZ(tb);
    const xa = lerp(stabLE(ta), stabTE(ta), 0.12), xb = lerp(stabLE(tb), stabTE(tb), 0.12);
    const ya = stabYc(za) + naca(0.12)*stabT(ta) + 0.003, yb = stabYc(zb) + naca(0.12)*stabT(tb) + 0.003;
    bar([xa, ya, za*s], [xb, yb, zb*s], 0.02, 0.006, seam, [0,1,0], 0.002); }
});

// =====================================================================
// TAIL CONE: brake-chute housing and airbrakes between the engines
// =====================================================================
latheX([[-7.5, 0.26],[-7.75, 0.25],[-7.95, 0.2],[-8.08, 0.1],[-8.12, 0.0]], gLf, 2.02, 0, 16);
add(new THREE.TorusGeometry(0.255, 0.012, 6, 20), seam, -7.72, 2.02, 0).rotation.y = Math.PI/2;
[1, -1].forEach(v => {
  const y = fusY(-6.6, 0, v > 0);
  add(box(0.9, 0.012, 0.36, 0.004), seam, -6.6, y + v*0.004, 0);
  add(box(0.86, 0.014, 0.32, 0.004), v > 0 ? gLf : gUf, -6.6, y + v*0.01, 0);
});

// =====================================================================
// TEAM MARKINGS: segmented fuselage/nacelle bands, fin bands, side number
// =====================================================================
SIDES.forEach(s => {
  [[5.25, 4.82], [4.72, 4.29], [4.19, 3.76], [3.66, 3.25]].forEach(([a, b]) => bandY(fusKeys, a, b, 1.9, 2.04, s, teamS, 0.004, 0.012, 3, 5));
  for(let k=0;k<9;k++){ const a = 2.2 - k*0.96, b = a - 0.82; bandY(nacKeys(s), a, b, 1.5, 1.64, s, teamS, 0.004, 0.012, 4, 5); }
  const fb = foilRows(4, t => { const tt = lerp(0.56, 0.68, t); return { le: finLE(tt) + 0.004, te: lerp(finLE(tt), finTE(tt), 0.7), t: finT(tt), map: (x, off) => finMap(s, x, tt*finH, off) }; }, 26, 0.008);
  surf(fb, teamS, null, {capStart:true, capEnd:true}).name = 'fin-team-band';
  // two-digit side number on the intake outer wall (7-segment bars, team colour)
  const zw = (1.28 + 0.44 + 0.03)*s, w = 0.13, h = 0.26, y0 = 1.33;
  const SEG = {2:['a','b','g','e','d'], 7:['a','b','c']};
  // seen from starboard the nose is to the right, so the first digit sits aft; mirror for port
  const digits = s > 0 ? [[2, 2.53], [7, 2.73]] : [[2, 2.73], [7, 2.53]];
  digits.forEach(([dgt, dx]) => {
    const L = s > 0 ? -1 : 1;       // +x direction of the viewer's "left"
    const xl = dx + L*w/2, xr = dx - L*w/2;
    const segs = { a:[[xl, y0+h],[xr, y0+h]], b:[[xr, y0+h],[xr, y0+h/2]], c:[[xr, y0+h/2],[xr, y0]], d:[[xl, y0],[xr, y0]],
      e:[[xl, y0+h/2],[xl, y0]], f:[[xl, y0+h],[xl, y0+h/2]], g:[[xl, y0+h/2],[xr, y0+h/2]] };
    SEG[dgt].forEach(k => { const [p, q] = segs[k]; bar([p[0], p[1], zw], [q[0], q[1], zw], 0.012, 0.035, teamS, [0, 0, 1], 0.004); });
  });
});

// =====================================================================
// PYLONS, MISSILES (R-77 x4, R-73 x2) and CENTRELINE TANK
// =====================================================================
function pylon(xc, z, L, h){
  const top = wingY(Math.abs(z)), bot = top - h;
  extrude([[xc + L/2, top + 0.02],[xc - L/2, top + 0.02],[xc - L/2 + 0.12, bot],[xc + L/2 - 0.35, bot],[xc + L/2 - 0.12, bot + 0.08]], 0.11, gLf, z, undefined, 0.02);
  [xc + L*0.25, xc - L*0.25].forEach(x => [1, -1].forEach(sd => add(box(0.035, 0.035, 0.02, 0.005), seam, x, bot + h*0.45, z + sd*0.058)));
  add(box(L*0.5, 0.012, 0.115, 0.003), seam, xc, bot + h*0.75, z);
  return bot;
}
function rail(x0, x1, y, z){
  add(box(x0 - x1, 0.08, 0.13, 0.015), steel, (x0 + x1)/2, y - 0.03, z);
  latheX([[x0 + 0.18, 0.0],[x0 + 0.06, 0.04],[x0, 0.05]], steel, y - 0.03, z, 8);
  add(box(0.06, 0.03, 0.1, 0.005), dk, x1 + 0.03, y - 0.07, z);
  return y - 0.07;
}
function finSet(y, z, roll, profile, thick, mat){
  [0, 1, 2, 3].forEach(k => { const g = group(0, y, z); g.rotation.x = roll + k*Math.PI/2; extrude(profile, thick, mat, 0, g, 0.004); });
}
const rel = (pts, x0) => pts.map(([a, b]) => [x0 + a, b]);
function r77(xn, y, z){
  const r = 0.1, L = 3.6;
  latheX([[xn, 0.0],[xn - 0.08, 0.04],[xn - 0.22, 0.075],[xn - 0.42, 0.096],[xn - 0.55, r]], misW, y, z, 16);
  latheX([[xn - 0.55, r],[xn - L + 0.06, r],[xn - L, 0.075]], misG, y, z, 16);
  [xn - 0.6, xn - 1.6, xn - 3.0].forEach(bx => add(cyl(r + 0.004, r + 0.004, 0.03, 16), seam, bx, y, z).rotation.z = Math.PI/2);
  add(cyl(0.06, 0.06, 0.03, 12), hot, xn - L - 0.005, y, z).rotation.z = Math.PI/2;
  finSet(y, z, Math.PI/4, rel([[0, r - 0.01],[-1.05, r - 0.01],[-1.0, r + 0.065],[-0.12, r + 0.065]], xn - 1.25), 0.012, misG);
  const fx = xn - L + 0.1;
  [0, 1, 2, 3].forEach(k => { const ph = Math.PI/4 + k*Math.PI/2, rd = [0, Math.sin(ph), Math.cos(ph)], tg = [0, Math.cos(ph), -Math.sin(ph)];
    const P = (rr, tt) => [fx, y + rd[1]*rr + tg[1]*tt, z + rd[2]*rr + tg[2]*tt];
    const up = [1, 0, 0], ro = 0.39, ri = r - 0.005, hw = 0.13;
    bar(P(ri, -hw), P(ri, hw), 0.012, 0.075, misG, up, 0.002);
    bar(P(ro, -hw), P(ro, hw), 0.012, 0.075, misG, up, 0.002);
    [-hw, hw].forEach(tt => bar(P(ri, tt), P(ro, tt), 0.012, 0.075, misG, up, 0.002));
    [0.15, 0.2, 0.25, 0.3, 0.35].forEach(rr => bar(P(rr, -hw), P(rr, hw), 0.006, 0.07, misG, up, 0.001));
    [-0.087, -0.043, 0, 0.043, 0.087].forEach(tt => bar(P(ri, tt), P(ro, tt), 0.006, 0.07, misG, up, 0.001));
    bar(P(r - 0.02, 0), P(r + 0.02, 0), 0.04, 0.09, steel, up, 0.004);
  });
  [xn - 1.0, xn - 2.6].forEach(hx => add(box(0.08, 0.06, 0.05, 0.008), steel, hx, y + r + 0.02, z));
}
function r73(xn, y, z){
  const r = 0.085, L = 2.9;
  latheX([[xn, 0.0],[xn - 0.04, 0.045],[xn - 0.09, 0.065]], glass, y, z, 12);
  latheX([[xn - 0.09, 0.065],[xn - 0.25, 0.08],[xn - 0.4, r]], misW, y, z, 14);
  latheX([[xn - 0.4, r],[xn - L + 0.05, r],[xn - L, 0.065]], misW, y, z, 14);
  [xn - 0.4, xn - 1.2, xn - 2.3].forEach(bx => add(cyl(r + 0.004, r + 0.004, 0.025, 14), seam, bx, y, z).rotation.z = Math.PI/2);
  add(cyl(0.05, 0.05, 0.03, 10), hot, xn - L - 0.005, y, z).rotation.z = Math.PI/2;
  finSet(y, z, Math.PI/4, rel([[0, 0.05],[-0.06, 0.05],[-0.05, 0.11],[-0.02, 0.11]], xn - 0.14), 0.008, misW);
  finSet(y, z, Math.PI/4, rel([[0, r - 0.01],[-0.2, r - 0.01],[-0.17, r + 0.09],[-0.08, r + 0.09]], xn - 0.5), 0.01, misW);
  finSet(y, z, Math.PI/4, rel([[0, r - 0.01],[-0.4, r - 0.01],[-0.37, r + 0.17],[-0.25, r + 0.17]], xn - L + 0.45), 0.012, misW);
  finSet(y, z, Math.PI/4, rel([[0, r + 0.11],[-0.1, r + 0.11],[-0.1, r + 0.165],[-0.02, r + 0.165]], xn - L + 0.08), 0.014, seam);
  [xn - 0.8, xn - 2.0].forEach(hx => add(box(0.07, 0.05, 0.045, 0.008), steel, hx, y + r + 0.018, z));
}
SIDES.forEach(s => {
  [[2.55, -1.35], [3.45, -1.95]].forEach(([z, xc]) => {
    const pb = pylon(xc, z*s, 1.7, 0.27), rb = rail(xc + 1.1, xc - 1.4, pb, z*s);
    r77(xc + 1.45, rb - 0.1, z*s);
    [xc + 0.4, xc - 0.7].forEach(bx => [1, -1].forEach(sd => rod([bx, pb - 0.02, z*s + sd*0.05], [bx, rb - 0.03, z*s + sd*0.08], 0.012, steel, 5)));
  });
  { const z = 4.35, xc = -2.35, pb = pylon(xc, z*s, 1.2, 0.2), rb = rail(xc + 0.85, xc - 0.9, pb, z*s);
    r73(xc + 1.25, rb - 0.085, z*s); }
});
{
  const ty = 1.28, tr = 0.32;
  latheX([[1.95, 0.0],[1.75, 0.13],[1.35, 0.26],[0.9, tr],[-2.2, tr],[-2.75, 0.24],[-3.1, 0.08],[-3.15, 0.0]], tankM, ty, 0, 24);
  [0.6, -0.6, -1.9].forEach(x => add(cyl(tr + 0.006, tr + 0.006, 0.03, 24), seam, x, ty, 0).rotation.z = Math.PI/2);
  extrude([[0.9, 1.9],[-1.8, 1.9],[-1.6, ty + tr - 0.02],[0.55, ty + tr - 0.02]], 0.12, gUf, 0, undefined, 0.02);
  add(cyl(0.05, 0.05, 0.03, 10), seam, 0.1, ty + tr + 0.005, 0.12);
  [0.4, -1.3].forEach(bx => [1, -1].forEach(sd => rod([bx, ty + tr + 0.14, sd*0.05], [bx, ty + tr - 0.01, sd*0.17], 0.013, steel, 5)));
}

// =====================================================================
// DETAIL PASS: fasteners along seams, nacelle seams, dispensers, extra gear & store detail
// =====================================================================
const FG = box(0.024, 0.01, 0.024, 0.003);
const fast = (x, y, z, mat=seam) => add(FG, mat, x, y, z);
const humpA = x => (x > 2.8 || x < -6.0) ? 0 : keyAt(humpKeys, x)[3];
const canA = x => (x > 4.95 || x < 1.6) ? 0 : keyAt(canKeys, x)[3];
const underWing = (x, z, y) => { const az = Math.abs(z); if(az < 0.48 || az > WT) return false;
  return x < lerxLE(az) && x > wingTE(az) && y < wingTop(x, az) + 0.01; };
const visFus = (x, z) => { const y = fusY(x, z); if(Math.abs(z) < Math.max(humpA(x), canA(x)) + 0.03) return null;
  if(underWing(x, z, y)) return null; return y; };
// ring seams on the fuselage: fastener rows just forward of each seam
[4.98, 3.7, 1.2, -0.8, -3.0, -5.0, -6.4].forEach(x => { const a = keyAt(fusKeys, x - 0.05)[3];
  for(let k=0;k<=24;k++){ const z = lerp(-a*0.92, a*0.92, k/24), y = visFus(x + 0.05, z); if(y !== null) fast(x + 0.05, y + 0.002, z); } });
// longitudinal rows on the centre body and the hump
SIDES.forEach(s => {
  for(let k=0;k<34;k++){ const x = lerp(0.9, -5.5, k/33), z = (0.68 + 0.05)*s, y = visFus(x, z); if(y !== null) fast(x, y + 0.002, z); }
  for(let k=0;k<30;k++){ const x = lerp(1.5, -5.0, k/29), z = 0.36*s; if(Math.abs(z) < humpA(x)) fast(x, humpY(x, 0.36) + 0.002, z); }
  // forward fuselage side rows (below the LERX line)
  for(let k=0;k<24;k++){ const x = lerp(5.4, 2.8, k/23), y = 1.84, z = fusSideZ(x, y); add(box(0.024, 0.024, 0.012, 0.003), seam, x, y, (z + 0.003)*s); }
  for(let k=0;k<20;k++){ const x = lerp(5.4, 3.0, k/19), y = 2.44, z = fusSideZ(x, y); add(box(0.024, 0.024, 0.012, 0.003), seam, x, y, (z + 0.003)*s); }
});
// nose underside avionics cooling grilles
SIDES.forEach(s => {
  const gx = 4.6, gz = 0.28*s, gy = fusY(gx, 0.28, false);
  add(box(0.5, 0.012, 0.16, 0.004), seam, gx, gy - 0.004, gz);
  for(let k=0;k<8;k++) add(box(0.025, 0.012, 0.13, 0.003), dk, gx - 0.21 + k*0.06, gy - 0.01, gz);
});
// wing fastener rows (upper and lower) and lower access panels
SIDES.forEach(s => {
  [0.17, 0.42, 0.68].forEach(fr => { for(let k=0;k<14;k++){ const z = lerp(2.1, 5.2, k/13), p = wPt(fr, z, s, false, 0.006); fast(p[0], p[1], p[2]); } });
  [0.17, 0.3, 0.55, 0.68].forEach(fr => { for(let k=0;k<14;k++){ const z = lerp(2.1, 5.2, k/13), p = wPt(fr, z, s, true, 0.006); fast(p[0], p[1], p[2]); } });
  [[0.35, 2.9, 0.5, 0.3], [0.45, 3.9, 0.4, 0.26], [0.4, 4.8, 0.3, 0.22]].forEach(([fr, z, L, W]) => {
    const c = wPt(fr, z, s, true, 0.004);
    add(box(L, 0.008, W, 0.003), gUf, c[0], c[1], c[2]);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b]) => add(box(0.025, 0.012, 0.025, 0.004), seam, c[0] + a*(L/2 - 0.04), c[1] - 0.004, c[2] + b*(W/2 - 0.04)));
  });
  // LERX upper fastener rows along the fuselage junction
  for(let k=0;k<12;k++){ const x = lerp(3.6, 1.0, k/11), z = keyAt(fusKeys, x)[3] + 0.12, y = wingTop(x, z) + 0.006; if(z < 1.9) fast(x, y, z*s); }
});
// stabilator and fin fastener rows
SIDES.forEach(s => {
  [0.25, 0.55].forEach(fr => [1, -1].forEach(v => { for(let k=0;k<9;k++){ const t = lerp(0.08, 0.85, k/8), z = stabZ(t), x = lerp(stabLE(t), stabTE(t), fr);
    fast(x, stabYc(z) + v*(naca(fr)*stabT(t) + 0.005), z*s); } }));
  [0.25, 0.5].forEach(fr => [1, -1].forEach(side => { for(let k=0;k<10;k++){ const t = lerp(0.1, 0.88, k/9), x = lerp(finLE(t), finTE(t), fr);
    const p = finSurf(s, x, t, side); p[2] += side*0.005*s;
    const f = add(box(0.024, 0.024, 0.01, 0.003), seam, p[0], p[1], p[2]); f.rotation.x = -cant*s; } }));
});
// nacelle ring seams with fasteners (outer side and belly)
SIDES.forEach(s => {
  [1.4, -0.3, -2.3, -4.2, -5.9].forEach(x => {
    const v = keyAt(nacKeys(s), x);
    bandY(nacKeys(s), x + 0.012, x - 0.012, v[1] - v[5]*0.92, v[1] + v[4]*0.45, s, seamS, 0.0, 0.006, 1, 10);
    for(let k=0;k<7;k++){ const y = lerp(v[1] - v[5]*0.85, v[1] + v[4]*0.4, k/6); add(box(0.024, 0.024, 0.012, 0.003), seam, x - 0.05, y, (nacSideZ(s, x - 0.05, y) + 0.003)*s); }
  });
  // extra belly panel aft
  const zc = keyAt(nacKeys(s), -5.6)[2];
  bandTop(nacKeys(s), -4.9, -6.6, zc - 0.22, zc + 0.22, gUf, 0.0, 0.008, 3, 6, true);
});
// chaff / flare dispensers at the rear of the dorsal hump
SIDES.forEach(s => {
  const x0 = -4.3, x1 = -5.1, zc = 0.22*s;
  const yAt = x => humpY(x, 0.22);
  bar([x0, yAt(x0) + 0.004, zc], [x1, yAt(x1) + 0.004, zc], 0.16, 0.02, seam, [0,1,0], 0.004);
  for(let i=0;i<8;i++) for(let j=0;j<2;j++){ const x = lerp(x0 - 0.06, x1 + 0.06, i/7), z = zc + (j - 0.5)*0.07;
    add(box(0.06, 0.012, 0.05, 0.003), dk, x, yAt(x) + 0.018, z); }
});
// extra intake FOD-door perforation row and ramp hinge line
SIDES.forEach(s => {
  const zc = 1.28*s, rz = -(Math.PI/2 - Math.atan2(1.04, 0.5));
  for(let j=0;j<5;j++){ const z = zc + (j-2)*0.14, h = add(box(0.02, 0.05, 0.05, 0.005), dk, 2.625 + (1.17 - 1.11)*0.4808 + 0.018, 1.17, z); h.rotation.z = rz; }
  add(box(0.04, 0.04, 0.8, 0.008), metal, 3.08, 2.12, zc);
});
// gear extras: hydraulic lines, bolts, door hinges, uplocks
SIDES.forEach(s => {
  const gx = -1.2, lz = 1.86*s;
  [1.0, 1.7].forEach(y => add(new THREE.TorusGeometry(0.085, 0.015, 6, 14), steel, gx, y, lz).rotation.x = Math.PI/2);
  rod([gx + 0.06, 1.9, lz], [gx + 0.06, 0.85, lz], 0.01, steel, 5);
  [0.55, 0.65].forEach(y => { const b = add(cyl(0.018, 0.018, 0.2, 6), steel, gx, y, lz); b.rotation.x = Math.PI/2; });
  for(let k=0;k<3;k++) add(box(0.1, 0.05, 0.05), steel, gx - 0.35 + k*0.35, 2.0, lz + 0.11*s);
  add(box(0.08, 0.12, 0.08), steel, gx + 0.35, wingTop(gx + 0.35, 1.7, true) - 0.05, 1.7*s);
});
{ const gx = 2.45;
  [0.9, 1.25].forEach(y => add(new THREE.TorusGeometry(0.075, 0.013, 6, 14), steel, gx, y, 0).rotation.x = Math.PI/2);
  rod([gx - 0.06, 1.35, 0], [gx - 0.06, 0.8, 0], 0.01, steel, 5);
  [-1, 1].forEach(sd => add(cyl(0.02, 0.02, 0.04, 6), steel, gx, 0.285, 0.26*sd).rotation.x = Math.PI/2);
}
// centreline tank fastener rings and nose cap
{ const ty = 1.28, tr = 0.32;
  [0.6, -0.6, -1.9].forEach(x => { for(let k=0;k<12;k++){ const a = k/12*Math.PI*2;
    add(box(0.02, 0.02, 0.02, 0.004), seam, x + 0.04, ty + (tr + 0.004)*Math.sin(a), (tr + 0.004)*Math.cos(a)); } });
  add(cyl(0.02, 0.06, 0.06, 10), steel, -3.15, ty, 0).rotation.z = Math.PI/2;
}
// missile extras: umbilical fairings, seeker windows, rail end caps
SIDES.forEach(s => {
  [[2.55, -1.35], [3.45, -1.95]].forEach(([z, xc]) => { const pb = wingY(z) - 0.27, y = pb - 0.07 - 0.1;
    add(box(0.5, 0.03, 0.04, 0.006), misG, xc + 0.15, y + 0.105, z*s);
    add(box(0.04, 0.05, 0.13, 0.006), dk, xc + 1.1, pb - 0.03, z*s); });
  { const z = 4.35, xc = -2.35, pb = wingY(z) - 0.2, y = pb - 0.07 - 0.085;
    add(box(0.4, 0.025, 0.035, 0.005), misW, xc + 0.05, y + 0.09, z*s);
    add(box(0.04, 0.05, 0.13, 0.006), dk, xc + 0.85, pb - 0.03, z*s); }
});
// static ports and small aerials on the belly and nose
SIDES.forEach(s => {
  [6.8, 6.5].forEach(x => { const z = fusSideZ(x, 1.97); add(cyl(0.025, 0.025, 0.012, 10), seam, x, 1.97, (z + 0.002)*s).rotation.x = Math.PI/2; });
  rod([-1.0, fusY(-1.0, 0.55, false) + 0.01, 0.55*s], [-1.05, fusY(-1.0, 0.55, false) - 0.14, 0.55*s], 0.01, steel, 5);
});
blade(-3.55, fusY(-3.6, 0, false) + 0.01, 0, 0.14, 0.18, dielec, true);
// ---- further detail: belly fastener rows, pylon bolts, LERX underside, tail shelf, extra aerials ----
SIDES.forEach(s => {
  for(let k=0;k<20;k++){ const x = lerp(5.4, 2.95, k/19), z = 0.25*s; fast(x, fusY(x, 0.25, false) - 0.002, z); }
  for(let k=0;k<34;k++){ const x = lerp(2.0, -6.4, k/33), v = keyAt(nacKeys(s), x); fast(x, v[1] - v[5] - 0.002, v[2]); }
  for(let k=0;k<12;k++){ const x = lerp(3.4, 0.9, k/11), z = 1.6, y = wingTop(x, z, true) - 0.006; if(x < lerxLE(z) - 0.05) fast(x, y, z*s, seam); }
  for(let k=0;k<16;k++){ const x = lerp(-2.9, -7.0, k/15), v = keyAt(boomKeys(s), x), z = Math.abs(v[2]) + v[3]*0.75;
    const cn = 0.75, c = Math.pow(cn, v[6]/2), y = v[1] + v[4]*Math.pow(Math.max(0, 1 - c*c), 1/v[6]); fast(x, y + 0.002, z*s); }
  for(let k=0;k<8;k++){ const x = lerp(-2.7, -3.5, k/7), t = (x - (-2.55))/(-3.62 + 2.55), u = t*0.42 - 0.05;
    const p = finMap(s, x, Math.max(0.02, u*0.5), 0.08); p[2] += 0.0; fast(p[0], p[1], p[2]); }
  // main gear door stiffeners
  [1.15, 1.45, 1.75].forEach(y => add(box(0.95, 0.03, 0.02, 0.004), gearM, -1.12, y, (1.86 + 0.13)*s));
  rod([-0.7, 1.0, (1.86 + 0.13)*s], [-0.7, 1.9, (1.86 + 0.13)*s], 0.012, steel, 5);
  // belly blade aerials under the nacelles
  const v = keyAt(nacKeys(s), -3.0);
  blade(-2.9, v[1] - v[5] + 0.01, v[2] + 0.18*s, 0.12, 0.16, dielec, true);
});
// extra pylon attachment bolts
SIDES.forEach(s => {
  [[2.55, -1.35, 1.7, 0.27], [3.45, -1.95, 1.7, 0.27], [4.35, -2.35, 1.2, 0.2]].forEach(([z, xc, L, h]) => {
    const bot = wingY(z) - h;
    [xc + L*0.1, xc - L*0.4].forEach(x => [1, -1].forEach(sd => add(box(0.03, 0.03, 0.02, 0.005), seam, x, bot + h*0.3, z*s + sd*0.058)));
  });
});
// ---- tail-boom RWR cones, tail lights, intake position lights ----
SIDES.forEach(s => {
  latheX([[-7.55, 0.1],[-7.7, 0.085],[-7.85, 0.04],[-7.9, 0.0]], dielec, 2.04, 1.5*s, 12);
  add(box(0.05, 0.035, 0.035), white, -7.62, 2.12, 1.5*s);
  const lz = (1.28 + 0.44 + 0.03)*s;
  add(new THREE.SphereGeometry(0.03, 8, 6), s > 0 ? navG : navR, 2.4, 2.0, lz);
  add(box(0.08, 0.05, 0.02), steel, 2.4, 2.0, lz - 0.01*s);
});
// ---- canopy sill rivets and intake lip fasteners ----
SIDES.forEach(s => {
  for(let k=0;k<14;k++){ const x = lerp(4.8, 1.9, k/13), v = keyAt(canKeys, x), dy = 0.055;
    const sn = Math.pow(Math.min(1, dy/v[4]), v[6]/2), z = v[3]*Math.pow(Math.sqrt(1 - sn*sn), 2/v[6]);
    add(box(0.02, 0.02, 0.012, 0.003), steel, x, 2.5 + dy, (z + 0.022)*s); }
  const zc = 1.28*s;
  for(let k=0;k<6;k++) add(box(0.025, 0.012, 0.025, 0.004), seam, 2.52, 1.135, zc + (k - 2.5)*0.15);
});
}});
