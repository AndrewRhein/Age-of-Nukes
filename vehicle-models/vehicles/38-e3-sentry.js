// Boeing E-3 Sentry (AWACS) — 707-320B airframe with the 9.1 m rotodome on two swept struts.
// Axes: +X nose, +Y up, +Z starboard. Units metres. Parked, gear down.
registerVehicle({ id:'e3-sentry', name:'Boeing E-3 Sentry', nation:'United States', role:'Airborne early warning and control', build(K){
const {THREE, add, box, cyl, paint, M, mats} = K;
const V3 = THREE.Vector3, DS = THREE.DoubleSide;
const PI = Math.PI, D2R = PI/180;
const sm = (o={}) => Object.assign({flatShading:false, side:DS}, o);

// ---------- materials (USAF E-3 overall grey) ----------
const grey   = paint(0x878d93, sm());
const greyF  = paint(0x878d93, {side:DS});
const seam   = paint(0x7c8288, sm());
const seamF  = paint(0x7c8288, {side:DS});
const ctrl   = paint(0x81878d, sm());
const domeM  = paint(0x9a9fa3, sm());
const band   = paint(0x3b3f44, sm());
const noseM  = paint(0x7f858a, sm());
const walk   = paint(0x6f7479, {side:DS});
const metal  = M(0x8a8d90, sm({roughness:0.45, metalness:0.2}));
const lip    = M(0xc4c7ca, sm({roughness:0.35, metalness:0.25}));
const hot    = M(0x5b5650, sm({roughness:0.6, metalness:0.2}));
const black  = M(0x18191b, sm());
const fanM   = M(0x4c4f53, {roughness:0.5, metalness:0.2, side:DS});
const tyre   = M(0x1b1b1c, sm({roughness:0.95}));
const hubM   = M(0x9a9ea3, sm({roughness:0.5}));
const chrome = M(0xc9ccd0, sm({roughness:0.25, metalness:0.35}));
const glass  = M(0x1d3c52, {roughness:0.22, side:DS});
const steel  = mats.steel, team = mats.team, red = mats.red, lamp = mats.lamp;
const green  = M(0x2ca04a, {roughness:0.5});
const white  = M(0xe9e9e6, {side:DS});

// ---------- small math ----------
const v3 = a => new V3(a[0], a[1], a[2]);
function GB(){
  const P = [], I = [];
  return {
    v(p){ P.push(p[0], p[1], p[2]); return P.length/3 - 1; },
    t(a, b, c, h){
      const A = [P[a*3],P[a*3+1],P[a*3+2]], B = [P[b*3],P[b*3+1],P[b*3+2]], C = [P[c*3],P[c*3+1],P[c*3+2]];
      const u = [B[0]-A[0],B[1]-A[1],B[2]-A[2]], w = [C[0]-A[0],C[1]-A[1],C[2]-A[2]];
      const n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
      if(n[0]*h[0] + n[1]*h[1] + n[2]*h[2] < 0) I.push(a, c, b); else I.push(a, b, c);
    },
    q(a, b, c, d, h){ this.t(a, b, c, h); this.t(a, c, d, h); },
    geo(){
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      const uv = []; for(let i=0;i<P.length;i+=3) uv.push((P[i] + P[i+2]*0.7)*0.4, (P[i+1] + P[i+2]*0.7)*0.4);
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(I); g.computeVertexNormals(); return g;
    }
  };
}
const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const mean = pts => { const n = pts.length, c = [0,0,0]; pts.forEach(p => { c[0]+=p[0]/n; c[1]+=p[1]/n; c[2]+=p[2]/n; }); return c; };

// closed loft through rings of equal point count (convex-ish sections)
function loft(rings, mat, cap0 = true, cap1 = true, parent){
  const g = GB(), n = rings[0].length, C = rings.map(mean);
  const id = rings.map(r => r.map(p => g.v(p)));
  for(let i=0;i<rings.length-1;i++) for(let j=0;j<n;j++){
    const k = (j+1)%n;
    const h = sub(mean([rings[i][j], rings[i][k], rings[i+1][j], rings[i+1][k]]), mean([C[i], C[i+1]]));
    g.q(id[i][j], id[i][k], id[i+1][k], id[i+1][j], h);
  }
  const cap = (i, o) => {
    const h = sub(C[i], C[o]); const c = g.v(C[i]); const ids = rings[i].map(p => g.v(p));
    for(let j=0;j<n;j++) g.t(c, ids[j], ids[(j+1)%n], h);
  };
  if(cap0) cap(0, 1);
  if(cap1) cap(rings.length-1, rings.length-2);
  return add(g.geo(), mat, 0, 0, 0, parent);
}
// thin solid from an outer grid and an inner grid [i][j]
function gridSolid(O, In, mat, parent){
  const g = GB(), ni = O.length, nj = O[0].length;
  const io = O.map(r => r.map(p => g.v(p))), ii = In.map(r => r.map(p => g.v(p)));
  for(let i=0;i<ni-1;i++) for(let j=0;j<nj-1;j++){
    const h = sub(O[i][j], In[i][j]);
    g.q(io[i][j], io[i+1][j], io[i+1][j+1], io[i][j+1], h);
    g.q(ii[i][j], ii[i+1][j], ii[i+1][j+1], ii[i][j+1], [-h[0],-h[1],-h[2]]);
  }
  const side = (ptsO, ptsI, h) => {
    const a = ptsO.map(p => g.v(p)), b = ptsI.map(p => g.v(p));
    for(let k=0;k<a.length-1;k++) g.q(a[k], a[k+1], b[k+1], b[k], h);
  };
  const col = (A, j) => A.map(r => r[j]);
  side(O[0], In[0], sub(O[0][0], O[Math.min(1,ni-1)][0]));
  side(O[ni-1], In[ni-1], sub(O[ni-1][0], O[ni-2][0]));
  side(col(O,0), col(In,0), sub(O[0][0], O[0][Math.min(1,nj-1)]));
  side(col(O,nj-1), col(In,nj-1), sub(O[0][nj-1], O[0][nj-2]));
  return add(g.geo(), mat, 0, 0, 0, parent);
}
function orient(m, X, Y){ const x = X.clone().normalize(); const y = Y.clone().sub(x.clone().multiplyScalar(Y.dot(x))).normalize(); const z = x.clone().cross(y); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return m; }
// box between two points; h along 'up'
function bar(p1, p2, w, h, mat, up = [0,1,0], parent){
  const a = v3(p1), b = v3(p2), d = b.clone().sub(a), L = d.length();
  const m = add(box(L, h, w, Math.min(0.03, Math.min(w,h)*0.2)), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
  let U = v3(up); if(Math.abs(U.clone().normalize().dot(d.clone().normalize())) > 0.98) U = new V3(1, 0, 0);
  return orient(m, d, U);
}
// tapered rod between two points
function rod(p1, p2, r1, r2, mat, seg = 10, parent){
  const a = v3(p1), b = v3(p2), d = b.clone().sub(a), L = d.length();
  const m = add(cyl(r2, r1, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
  m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
  return m;
}
function ellipsoid(rx, ry, rz, mat, x, y, z, parent, seg = 18){
  const m = add(new THREE.SphereGeometry(1, seg, Math.max(8, seg*0.6|0)), mat, x, y, z, parent);
  m.scale.set(rx, ry, rz); return m;
}

// ---------- fuselage profile ----------
function herm(keys, x){
  const n = keys.length;
  if(x <= keys[0][0]) return keys[0][1];
  if(x >= keys[n-1][0]) return keys[n-1][1];
  let i = 0; while(keys[i+1][0] < x) i++;
  const m = k => k <= 0 ? (keys[1][1]-keys[0][1])/(keys[1][0]-keys[0][0])
    : k >= n-1 ? (keys[n-1][1]-keys[n-2][1])/(keys[n-1][0]-keys[n-2][0])
    : (keys[k+1][1]-keys[k-1][1])/(keys[k+1][0]-keys[k-1][0]);
  const x0 = keys[i][0], x1 = keys[i+1][0], h = x1-x0, t = (x-x0)/h, t2 = t*t, t3 = t2*t;
  return (2*t3-3*t2+1)*keys[i][1] + (t3-2*t2+t)*h*m(i) + (-2*t3+3*t2)*keys[i+1][1] + (t3-t2)*h*m(i+1);
}
const XN = 23.3, XT = -23.25;
const KYC = [[-23.25,5.30],[-22.6,5.18],[-21.5,5.02],[-20,4.84],[-18,4.60],[-16,4.36],[-14,4.12],[-12,3.92],[-10,3.78],[-8,3.73],[17,3.72],[18.5,3.73],[19.5,3.715],[20.3,3.655],[21.0,3.55],[21.7,3.44],[22.3,3.36],[22.8,3.32],[23.1,3.31],[23.3,3.30]];
const KRY = [[-23.25,0.12],[-22.6,0.38],[-21.5,0.64],[-20,0.92],[-18,1.22],[-16,1.48],[-14,1.70],[-12,1.88],[-10,2.00],[-8,2.06],[17,2.07],[18.5,2.03],[19.5,1.945],[20.3,1.795],[21.0,1.57],[21.7,1.28],[22.3,0.94],[22.8,0.60],[23.1,0.37],[23.24,0.21],[23.3,0.0]];
const KRZ = [[-23.25,0.11],[-22.6,0.35],[-21.5,0.60],[-20,0.86],[-18,1.15],[-16,1.40],[-14,1.60],[-12,1.76],[-10,1.85],[-8,1.88],[17,1.88],[18.5,1.86],[19.5,1.80],[20.3,1.68],[21.0,1.48],[21.7,1.22],[22.3,0.93],[22.8,0.62],[23.1,0.39],[23.24,0.22],[23.3,0.0]];
const fz = x => ({ yc: herm(KYC, x), ry: Math.max(0, herm(KRY, x)), rz: Math.max(0, herm(KRZ, x)) });
const FP = (x, th, off = 0) => {
  const f = fz(x); if(!off) return [x, f.yc + f.ry*Math.sin(th), f.rz*Math.cos(th)];
  const F = fFrame(x, th); return [F.p.x + F.N.x*off, F.p.y + F.N.y*off, F.p.z + F.N.z*off];
};
function fFrame(x, th){
  const e = 0.01;
  const P = v3(FP(x, th));
  const T = v3(FP(x+e, th)).sub(v3(FP(x-e, th))).normalize();
  const A = v3(FP(x, th+e)).sub(v3(FP(x, th-e))).normalize();
  const N = T.clone().cross(A).normalize();
  const Tt = T.clone().sub(N.clone().multiplyScalar(T.dot(N))).normalize();
  return { p: P, N, T: Tt, Z: Tt.clone().cross(N) };
}
function onFuse(m, x, th, off){
  const F = fFrame(x, th);
  m.position.copy(F.p).addScaledVector(F.N, off);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.T, F.N, F.Z));
  return m;
}
function fusePatch(x0, x1, t0, t1, hOut, mat, hIn = -0.03, parent){
  const nx = Math.max(2, Math.ceil(Math.abs(x1-x0)/0.45) + 1), nt = Math.max(2, Math.ceil(Math.abs(t1-t0)/0.07) + 1);
  const O = [], In = [];
  for(let i=0;i<nx;i++){
    const x = x0 + (x1-x0)*i/(nx-1); const ro = [], ri = [];
    for(let j=0;j<nt;j++){
      const t = t0 + (t1-t0)*j/(nt-1); const F = fFrame(x, t);
      ro.push([F.p.x+F.N.x*hOut, F.p.y+F.N.y*hOut, F.p.z+F.N.z*hOut]);
      ri.push([F.p.x+F.N.x*hIn, F.p.y+F.N.y*hIn, F.p.z+F.N.z*hIn]);
    }
    O.push(ro); In.push(ri);
  }
  return gridSolid(O, In, mat, parent);
}

// fuselage skin
{
  const xs = [];
  for(let x = XN; x > 20.0; x -= 0.12) xs.push(x);
  for(let x = 20.0; x > -9.5; x -= 0.9) xs.push(x);
  for(let x = -9.5; x > XT; x -= 0.35) xs.push(x);
  xs.push(XT);
  const N = 48;
  const rings = xs.map(x => { const r = []; for(let j=0;j<N;j++) r.push(FP(x, j/N*2*PI)); return r; });
  rings[0] = rings[0].map(() => [XN, fz(XN).yc, 0]);
  const m = loft(rings, grey, false, true); m.name = 'fuselage';
}
// nose radome cap + tail cone tip
fusePatch(22.55, XN-0.02, -PI/2, 3*PI/2, 0.012, noseM, -0.04).name = 'radome';
rod([XT+0.02, 5.30, 0], [XT-0.18, 5.31, 0], 0.11, 0.06, metal, 10);
add(new THREE.SphereGeometry(0.05, 8, 6), lamp, XT-0.2, 5.31, 0);
// wing-to-body fairing
ellipsoid(7.4, 0.78, 2.05, grey, 1.2, 2.02, 0, undefined, 28).name = 'belly fairing';

// ---------- lifting surfaces ----------
const yt = u => 5*(0.2969*Math.sqrt(Math.max(0,u)) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
function foil(u0, u1, n = 12){
  const us = []; for(let i=0;i<=n;i++){ const t = i/n; us.push(u0 + (u1-u0)*(1-Math.cos(t*PI))/2); }
  const up = us.slice().reverse().map(u => [u, yt(u)]);
  let lo = us.map(u => [u, -yt(u)]); if(u0 <= 1e-6) lo = lo.slice(1);
  return up.concat(lo);
}
// a surface def: at(s) -> {le:[x,y,z], c, th}, thick: 'y' (wings) or 'z' (fins); breaks: s values with kinks
function sPt(def, s, u, v, off = 0){
  const a = def.at(s); const p = [a.le[0] - u*a.c, a.le[1], a.le[2]];
  const d = v*a.th + Math.sign(v||1)*off;
  if(def.thick === 'y') p[1] += d; else p[2] += d;
  return p;
}
function sList(def, s0, s1){
  const L = [s0]; (def.breaks || []).forEach(b => { if((b-s0)*(b-s1) < 0) L.push(b); }); L.push(s1);
  return L.sort((a,b) => s0 < s1 ? a-b : b-a);
}
function surf(def, s0, s1, u0, u1, mat, cap0 = true, cap1 = true){
  const F = foil(u0, u1);
  const rings = sList(def, s0, s1).map(s => F.map(([u, v]) => sPt(def, s, u, v)));
  return loft(rings, mat, cap0, cap1);
}
// thin skin on one face (+1 upper/right, -1 lower/left) of a surface
function skin(def, s0, s1, u0, u1, face, h, mat, hIn = -0.015){
  const ss = sList(def, s0, s1), nu = Math.max(2, Math.ceil((u1-u0)*14) + 1);
  const O = [], In = [];
  ss.forEach(s => {
    const ro = [], ri = [];
    for(let j=0;j<nu;j++){ const u = u0 + (u1-u0)*j/(nu-1); const v = face*yt(u); ro.push(sPt(def, s, u, v, h)); ri.push(sPt(def, s, u, v, hIn)); }
    O.push(ro); In.push(ri);
  });
  return gridSolid(O, In, mat);
}
const lerp = (a, b, t) => a + (b-a)*t;
const TAN36 = Math.tan(36*D2R), TAN7 = Math.tan(7*D2R);

// main wing: straight swept LE, unswept inboard TE out to the kink at 8 m
function wingDef(side){
  return { thick:'y', breaks:[1.7, 8], at(s){
    const le = 6.8 - (s-1.7)*TAN36;
    const te = s <= 8 ? -4.2 - Math.max(0, s-1.7)*0.03 : lerp(-4.39, -10.7, (s-8)/14.2);
    const th = s <= 1.7 ? 1.3 : s <= 8 ? lerp(1.3, 0.86, (s-1.7)/6.3) : lerp(0.86, 0.32, (s-8)/14.2);
    const y = 2.55 + Math.max(0, s-1.7)*TAN7 + (s < 1.7 ? 0 : 0);
    return { le:[le, y, side*s], c: le - te, th };
  }};
}
const WING = { 1: wingDef(1), '-1': wingDef(-1) };
const WTIP = 22.2;
const wingY = (side, s, u, face) => sPt(WING[side], s, u, face*yt(u));

for(const sd of [1, -1]){
  const W = WING[sd];
  surf(W, 0, WTIP, 0, 0.79, grey).name = 'wing';
  // fixed trailing edge at root and tip
  surf(W, 0.2, 2.2, 0.77, 1.0, grey);
  surf(W, 21.15, WTIP, 0.77, 1.0, grey);
  // flaps and ailerons
  const cs = [[2.2,5.0,ctrl],[5.0,7.95,ctrl],[7.95,9.8,ctrl],[9.8,12.7,ctrl],[12.7,15.9,ctrl],[15.9,18.5,ctrl],[18.5,21.15,ctrl]];
  cs.forEach(([a, b, m]) => surf(W, a+0.03, b-0.03, 0.775, 1.0, m));
  cs.forEach(([a, b]) => { for(const t of [0.33, 0.66]){ const z = lerp(a, b, t); skin(W, z, z + 0.035, 0.785, 0.99, 1, 0.007, seam, -0.008); skin(W, z, z + 0.035, 0.785, 0.99, -1, 0.007, seam, -0.008); } });
  // aileron trim tabs
  surf(W, 17.0, 18.2, 0.93, 1.0, seam, true, true);
  surf(W, 19.2, 20.4, 0.93, 1.0, seam, true, true);
  // spoilers (upper surface)
  [[2.7,4.4],[4.5,6.2],[6.3,7.8],[10.0,11.4],[11.5,12.9],[13.0,14.4],[14.5,15.8]].forEach(([a,b]) => skin(W, a, b, 0.62, 0.775, 1, 0.012, ctrl));
  // leading-edge (Krueger) flap seams on the lower surface
  [[2.4,7.0],[8.2,12.4],[13.2,17.8],[18.0,21.0]].forEach(([a,b]) => skin(W, a, b, 0.02, 0.10, -1, 0.008, seam));
  // wing tip cap light + nav light
  const tipLE = W.at(WTIP);
  ellipsoid(0.22, 0.1, 0.06, sd > 0 ? green : red, tipLE.le[0] - 0.55, tipLE.le[1], sd*(WTIP+0.03));
  add(box(0.18, 0.06, 0.05), lamp, tipLE.le[0] - tipLE.c + 0.2, tipLE.le[1], sd*(WTIP+0.02));
  // static dischargers on aileron/tip trailing edge
  for(const s of [17.2, 18.3, 19.4, 20.6, 21.6, 22.0]){
    const a = W.at(s); const p = [a.le[0] - a.c + 0.02, a.le[1], sd*s];
    rod(p, [p[0]-0.35, p[1], p[2]], 0.012, 0.008, black, 5);
  }
  // flap track fairings (canoes) under the trailing edge
  for(const s of [4.6, 10.4, 14.3, 17.8]){
    const a = W.at(s), u = 0.82; const p = wingY(sd, s, u, -1);
    const f = ellipsoid(1.55, 0.26, 0.17, grey, p[0] - 0.2, p[1] - 0.12, p[2], undefined, 14);
    f.rotation.z = 0.05;
  }
  // vortex generators: two rows on the upper surface
  for(const [u, s0, s1, step] of [[0.18, 3.0, 21.0, 0.45], [0.30, 9.0, 20.5, 0.55], [0.45, 14.0, 20.8, 0.6]]){
    let k = 0;
    for(let s = s0; s <= s1; s += step, k++){
      const p = wingY(sd, s, u, 1);
      const vg = add(box(0.2, 0.09, 0.014, 0.004), greyF, p[0], p[1] + 0.035, p[2]);
      vg.rotation.set(sd*TAN7*0.8, (k%2 ? 1 : -1)*0.3, 0);
    }
  }
  // wing panel seams: spanwise lines + rib lines, upper and lower
  for(const face of [1, -1]){
    for(const u of face > 0 ? [0.12, 0.25, 0.42, 0.6] : [0.14, 0.3, 0.5, 0.65]){
      for(let s = 2.4; s < 21.5; s += 1.0){
        const s1 = Math.min(21.5, s + 0.97);
        skin(W, s, s1, u, u + 0.012, face, 0.008, seam, -0.01);
      }
    }
    for(let s = 2.9; s < 21.5; s += 1.0) skin(W, s, s + 0.04, 0.04, 0.76, face, 0.008, seam, -0.01);
  }
  // lower-surface access panels and upper fuel filler caps
  for(let s = 3.4; s < 20.5; s += 1.7) skin(W, s, s + 0.6, 0.36, 0.44, -1, 0.012, seam, -0.01);
  for(const s of [5.5, 10.5, 15.0, 19.0]){ const p = wingY(sd, s, 0.5, 1); add(cyl(0.09, 0.1, 0.03, 12), steel, p[0], p[1] + 0.005, p[2]); }
  // control-surface hinge fairings under the trailing edge
  for(const [a, b] of [[2.2,5.0],[5.0,7.95],[7.95,9.8],[9.8,12.7],[12.7,15.9],[15.9,18.5],[18.5,21.15]]){
    for(const t of [0.25, 0.75]){ const s = lerp(a, b, t); const p = wingY(sd, s, 0.77, -1); bar([p[0] + 0.25, p[1] + 0.04, p[2]], [p[0] - 0.55, p[1] - 0.02, p[2]], 0.07, 0.12, seam); }
  }
  // fuel vent and walkway
  skin(W, 2.2, 4.0, 0.2, 0.55, 1, 0.006, walk, -0.01);
  // wing root team band
  skin(W, 2.25, 2.9, 0.03, 0.76, 1, 0.014, team, -0.012);
  // landing light in the root leading edge
  { const a = W.at(2.6); add(box(0.08, 0.18, 0.42), lamp, a.le[0] + 0.0, a.le[1] - 0.05, sd*2.6); }
}

// ---------- engines (TF33 pods on swept pylons) ----------
function lathe(pts, seg, mat, parent){
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
  g.rotateZ(-PI/2);
  return add(g, mat, 0, 0, 0, parent);
}
function engine(s, sd, drop){
  const W = WING[sd], a = W.at(s);
  const x0 = a.le[0] + 3.6, yc = a.le[1] - drop, zc = sd*s;
  const G = new THREE.Group(); G.position.set(x0, yc, zc); K.root.add(G);
  lathe([[0.54,-0.72],[0.60,-0.25],[0.66,-0.05],[0.72,0.0],[0.79,-0.05],[0.84,-0.3],[0.86,-0.9],[0.855,-1.8],[0.80,-2.55],[0.74,-2.6]], 36, grey, G).name = 'fan cowl';
  lathe([[0.62,-2.2],[0.70,-2.62],[0.69,-3.3],[0.63,-4.15],[0.55,-4.72],[0.47,-4.76]], 32, metal, G);
  lathe([[0.42,-4.55],[0.40,-4.8],[0.30,-5.2],[0.14,-5.5],[0.0,-5.62]], 20, hot, G);
  const r = (x, rad, tube, mat, seg = 32) => { const t = add(new THREE.TorusGeometry(rad, tube, 8, seg), mat, x, 0, 0, G); t.rotation.y = PI/2; return t; };
  r(0.0, 0.72, 0.04, lip, 36);              // polished intake lip
  r(-2.6, 0.72, 0.035, black);              // fan exhaust annulus
  r(-4.75, 0.5, 0.035, hot);                // core nozzle rim
  r(-0.95, 0.858, 0.01, seam); r(-1.85, 0.853, 0.01, seam); r(-3.3, 0.692, 0.01, seam);
  const fan = add(cyl(0.56, 0.56, 0.05, 28), fanM, -0.72, 0, 0, G); fan.rotation.z = PI/2;
  const sp = add(cyl(0.02, 0.2, 0.42, 16), metal, -0.5, 0, 0, G); sp.rotation.z = -PI/2;
  for(let k=0;k<30;k++){
    const f = k/30*2*PI; const b = add(box(0.03, 0.35, 0.13, 0.005), fanM, -0.66, 0, 0, G);
    b.position.y = 0.38*Math.cos(f); b.position.z = 0.38*Math.sin(f); b.rotation.set(f, 0.5, 0);
  }
  for(let k=0;k<10;k++){ const f = k/10*2*PI + 0.3; const gv = add(box(0.16, 0.08, 0.02, 0.004), fanM, -2.58, 0, 0, G); gv.position.y = 0.715*Math.cos(f); gv.position.z = 0.715*Math.sin(f); gv.rotation.x = f; }
  { const td = add(cyl(0.44, 0.44, 0.03, 20), black, -4.6, 0, 0, G); td.rotation.z = PI/2; }
  // thrust-reverser cascade panels on both sides of the fan cowl
  for(const side of [1, -1]) for(let k=0;k<5;k++){
    const f = side*(PI/2 - 0.55 + k*0.27); const c = add(box(0.55, 0.02, 0.16, 0.005), seamF, -2.0, 0, 0, G);
    c.position.y = 0.835*Math.cos(f); c.position.z = 0.835*Math.sin(f); c.rotation.x = f;
  }
  for(let k=0;k<6;k++){ const f = k/6*2*PI + 0.5; const l = add(box(1.6, 0.012, 0.025, 0.004), seamF, -1.5, 0, 0, G); l.position.y = 0.857*Math.cos(f); l.position.z = 0.857*Math.sin(f); l.rotation.x = f; }
  for(let k=0;k<4;k++){ const f = k/4*2*PI + 0.8; const l = add(box(0.5, 0.012, 0.025, 0.004), seamF, -3.0, 0, 0, G); l.position.y = 0.697*Math.cos(f); l.position.z = 0.697*Math.sin(f); l.rotation.set(f, 0, 0); l.rotation.order = 'XYZ'; }
  // latches along the bottom of the fan cowl
  for(const ax of [-0.6, -1.3, -2.0]){ const l = add(box(0.2, 0.03, 0.05, 0.005), steel, ax, -0.855, 0, G); }
  // pylon
  const wy = a.le[1];
  const pyl = { thick:'z', at(y){ const t = (y - (yc+0.55)) / (wy - (yc+0.55));
    return { le:[lerp(x0-0.45, x0-1.5, t), y, zc], c: lerp(4.3, 4.3, t), th: 0.34 }; } };
  surf(pyl, yc+0.55, wy+0.02, 0, 1, grey).name = 'pylon';
  for(const f of [1, -1]){ skin(pyl, yc+0.6, wy-0.1, 0.25, 0.27, f, 0.008, seam); skin(pyl, yc+0.6, wy-0.1, 0.62, 0.64, f, 0.008, seam); }
  // pylon aft heat shield fairing
  bar([x0-4.6, yc+0.5, zc], [x0-5.6, wy-0.3, zc], 0.3, 0.16, hot);
  return { x0, yc, zc };
}
engine(7.2, 1, 1.45); engine(12.8, 1, 1.62); engine(7.2, -1, 1.45); engine(12.8, -1, 1.62);

// ---------- tail ----------
const FIN = { thick:'z', breaks:[6.0], at(y){
  const t = (y-5.4)/7.2;
  return { le:[lerp(-13.6, -19.1, t), y, 0], c: lerp(8.0, 2.9, t), th: lerp(0.66, 0.24, t) };
}};
surf(FIN, 5.2, 12.6, 0, 0.71, grey).name = 'fin';
surf(FIN, 5.85, 9.3, 0.69, 1.0, ctrl).name = 'rudder';
surf(FIN, 9.33, 12.5, 0.69, 1.0, ctrl);
surf(FIN, 7.0, 8.6, 0.92, 1.0, seam);
surf(FIN, 12.5, 12.6, 0.69, 1.0, grey);
for(const y of [6.6, 8.2, 10.0, 11.6]){ for(const f of [1, -1]){ const p = sPt(FIN, y, 0.69, f*yt(0.69), 0.0); bar([p[0] + 0.2, y, p[2]], [p[0] - 0.35, y, p[2] + f*0.02], 0.08, 0.1, seam, [0, 0, 1]); } }
// dorsal fillet
const DORS = { thick:'z', at(y){ const t = (y-5.45)/1.6; return { le:[lerp(-10.4, -14.9, t), y, 0], c: lerp(4.4, 1.0, t), th: lerp(0.48, 0.42, t) }; } };
surf(DORS, 5.45, 7.05, 0, 1, grey);
// HF probe on fin tip
{ const a = FIN.at(12.35); rod([a.le[0]-0.45, 12.35, 0], [a.le[0]+1.6, 12.35, 0], 0.1, 0.035, black, 10); }
// fin tip light + dischargers
for(const y of [12.0, 11.2, 10.4]){ const a = FIN.at(y); const p = [a.le[0]-a.c+0.02, y, 0]; rod(p, [p[0]-0.35, y - 0.05, 0], 0.012, 0.008, black, 5); }
// fin seams + VGs + team bands
for(const f of [1, -1]){
  for(let y = 6.4; y < 12.4; y += 1.2) skin(FIN, y, y+0.04, 0.05, 0.69, f, 0.008, seam, -0.01);
  for(const u of [0.15, 0.3, 0.45, 0.6]) for(let y = 5.8; y < 12.3; y += 1.2) skin(FIN, y, Math.min(12.4, y+1.15), u, u+0.012, f, 0.008, seam, -0.01);
  for(let y = 6.2; y < 11.8; y += 0.5){ const p = sPt(FIN, y, 0.3, f*yt(0.3), 0.04); const vg = add(box(0.18, 0.012, 0.08, 0.004), greyF, p[0], p[1], p[2]); vg.rotation.y = 0.3*f; }
  skin(FIN, 9.55, 10.35, 0.02, 0.97, f, 0.018, team, -0.015).name = 'fin team band';
}
// horizontal stabiliser
function stabDef(side){ return { thick:'y', at(s){ const t = (s-0.4)/6.57;
  return { le:[lerp(-16.4, -21.2, t), 4.95 + Math.max(0, s-0.4)*TAN7, side*s], c: lerp(5.0, 1.7, t), th: lerp(0.52, 0.18, t) }; } }; }
for(const sd of [1, -1]){
  const S = stabDef(sd);
  surf(S, 0.4, 6.97, 0, 0.71, grey).name = 'stab';
  surf(S, 1.3, 3.95, 0.69, 1.0, ctrl); surf(S, 4.0, 6.75, 0.69, 1.0, ctrl);
  surf(S, 6.75, 6.97, 0.69, 1.0, grey);
  surf(S, 2.0, 3.2, 0.92, 1.0, seam);
  for(const s of [5.8, 6.5, 6.95]){ const a = S.at(s); const p = [a.le[0]-a.c+0.02, a.le[1], sd*s]; rod(p, [p[0]-0.3, p[1], p[2]], 0.012, 0.008, black, 5); }
  for(const face of [1, -1]){
    for(let s = 1.4; s < 6.8; s += 0.7) skin(S, s, s+0.04, 0.05, 0.69, face, 0.008, seam, -0.01);
    for(const u of [0.15, 0.32, 0.5]) for(let s = 1.4; s < 6.7; s += 0.7) skin(S, s, Math.min(6.8, s+0.67), u, u+0.012, face, 0.008, seam, -0.01);
  }
}

// ---------- rotodome ----------
const RX = -7.0, RY = 10.05;
{
  const prof = [[0,0.92],[1.2,0.91],[2.4,0.86],[3.4,0.74],[4.05,0.56],[4.42,0.33],[4.55,0.08],[4.55,-0.08],[4.42,-0.33],[4.05,-0.56],[3.4,-0.74],[2.4,-0.86],[1.2,-0.91],[0,-0.92]];
  const dome = add(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 72), domeM, RX, RY, 0); dome.name = 'rotodome';
  // dark rim band in panels
  const rim = [[4.22,0.42],[4.42,0.33],[4.55,0.08],[4.55,-0.08],[4.42,-0.33],[4.22,-0.42]].map(p => new THREE.Vector2(p[0]*1.006, p[1]*1.02));
  const nb = 36;
  for(let k=0;k<nb;k++) add(new THREE.LatheGeometry(rim, 4, k/nb*2*PI + 0.012, 2*PI/nb - 0.024), band, RX, RY, 0);
  // top and bottom panel rings + radial seams
  for(const sgn of [1, -1]){
    for(const rr of [1.3, 2.7]){ const yy = herm(prof.slice(0,7).map(p => [p[0], p[1]]), rr); const t = add(new THREE.TorusGeometry(rr, 0.018, 6, 48), seam, RX, RY + sgn*(yy+0.004), 0); t.rotation.x = PI/2; }
    const rad = prof.slice(1, 6).map(p => new THREE.Vector2(p[0], sgn*(p[1] + 0.012)));
    for(let k=0;k<24;k++){
      const f = k/24*2*PI + (sgn > 0 ? 0 : PI/24);
      add(new THREE.LatheGeometry(rad, 1, f, 0.012), seam, RX, RY, 0);
    }
    const c = add(cyl(0.6, 0.62, 0.05, 24), seam, RX, RY + sgn*0.92, 0);
  }
  // struts: two swept aerofoil pylons in an inverted V
  for(const sd of [1, -1]){
    const ST = { thick:'z', at(y){ const t = (y-5.1)/(9.45-5.1); return { le:[lerp(-4.0, -5.6, t), y, sd*lerp(1.12, 0.62, t)], c: lerp(3.7, 3.2, t), th: lerp(0.48, 0.40, t) }; } };
    surf(ST, 5.1, 9.45, 0, 1, grey).name = 'rotodome strut';
    for(const f of [1, -1]){ skin(ST, 5.9, 9.0, 0.3, 0.315, f, 0.008, seam); skin(ST, 5.9, 9.0, 0.7, 0.715, f, 0.008, seam); }
    // root fillet on the fuselage
    const a = ST.at(5.75); ellipsoid(2.2, 0.35, 0.42, grey, a.le[0] - a.c*0.5, 5.62, a.le[2], undefined, 16);
    // top fairing into the dome
    const b = ST.at(9.2); ellipsoid(1.9, 0.28, 0.32, grey, b.le[0] - b.c*0.5, 9.25, b.le[2], undefined, 16);
    // team band on each strut
    skin(ST, 7.0, 7.5, 0.03, 0.97, sd, 0.016, team, -0.012);
  }
  // cross-brace between the struts and the turntable pedestal
  bar([-6.4, 8.6, 0.78], [-6.4, 8.6, -0.78], 0.6, 0.22, grey);
  add(cyl(1.05, 1.15, 0.3, 28), seam, RX + 0.4, 9.15, 0);
}

// ---------- cockpit, windows, doors ----------
{
  // windscreen: each pane in its own dark frame
  const pane = (x0, x1, a0, a1) => {
    fusePatch(x0 + 0.05, x1 - 0.05, (a0 - 1.6)*D2R, (a1 + 1.6)*D2R, 0.012, black, -0.03);
    fusePatch(x0, x1, a0*D2R, a1*D2R, 0.026, glass, -0.02);
  };
  pane(20.95, 20.42, 40, 87); pane(20.95, 20.42, 93, 140);
  pane(20.35, 19.86, 33, 61); pane(20.35, 19.86, 119, 147);
  pane(19.8, 19.36, 29, 51); pane(19.8, 19.36, 129, 151);
  pane(20.35, 19.86, 67, 79); pane(20.35, 19.86, 101, 113);
  pane(19.8, 19.36, 57, 70); pane(19.8, 19.36, 110, 123);
  // wipers
  for(const a of [80, 100]){ const m = add(box(0.5, 0.025, 0.03, 0.008), steel); onFuse(m, 20.72, a*D2R, 0.035); m.rotateY(0.5*(a < 90 ? 1 : -1)); }
  // cabin windows (sparse on the E-3) and blanked plugs
  for(const sd of [1, -1]){
    const th0 = sd > 0 ? 22*D2R : 158*D2R;
    let k = 0;
    for(let x = 15.6; x > -9.0; x -= 1.016, k++){
      if(x < 2.0 && x > -0.2) continue; // overwing exits
      const lit = (k % 3 !== 2);
      const m = add(box(0.24, 0.03, 0.34, 0.01), lit ? glass : seamF); onFuse(m, x, th0, 0.01);
      const fr = add(new THREE.TorusGeometry(0.17, 0.018, 4, 14), seamF); onFuse(fr, x, th0, 0.012); fr.rotateX(PI/2); fr.scale.set(0.8, 1.05, 1);
    }
  }
  // door outlines
  const door = (x0, x1, a0, a1, mat = seam) => {
    fusePatch(x0, x1, a0, a0 + 0.02, 0.01, mat, -0.02); fusePatch(x0, x1, a1 - 0.02, a1, 0.01, mat, -0.02);
    fusePatch(x0, x0 - 0.04, a0, a1, 0.01, mat, -0.02); fusePatch(x1 + 0.04, x1, a0, a1, 0.01, mat, -0.02);
  };
  door(17.05, 16.1, 145*D2R, 190*D2R);       // L1 entry door
  door(16.6, 15.85, -10*D2R, 30*D2R);        // forward galley door (R)
  door(1.85, 1.15, 10*D2R, 32*D2R); door(0.6, -0.1, 10*D2R, 32*D2R);       // overwing exits R
  door(1.85, 1.15, 148*D2R, 170*D2R); door(0.6, -0.1, 148*D2R, 170*D2R);   // overwing exits L
  door(-11.0, -11.8, 148*D2R, 186*D2R); door(-11.0, -11.8, -6*D2R, 32*D2R);
  // door handles
  for(const [x, a] of [[16.3, 168], [16.05, 8], [-11.6, 166], [-11.6, 14]]){ const h = add(box(0.18, 0.03, 0.05, 0.008), steel); onFuse(h, x, a*D2R, 0.02); }
  // crew entry steps hatch under the nose
  door(16.6, 15.4, -105*D2R, -75*D2R);
}

// ---------- receptacle, antennas, lights, probes ----------
{
  // UARRSI refuelling receptacle on the forward spine with white lead-in lines
  fusePatch(19.0, 17.6, 82*D2R, 98*D2R, 0.07, grey, -0.03);
  fusePatch(18.85, 17.95, 86*D2R, 94*D2R, 0.09, black, 0.0);
  for(const a of [88.5, 91.5]) fusePatch(19.2, 20.32, (a-0.4)*D2R, (a+0.4)*D2R, 0.01, white, -0.02);
  fusePatch(19.1, 19.25, 84*D2R, 96*D2R, 0.012, white, -0.02);
  // blade antennas (top and belly) on bases
  const blade = (x, a, h, len, swept = 0.4) => {
    const base = add(box(len + 0.15, 0.04, 0.16, 0.01), seamF); onFuse(base, x, a, 0.01);
    const sh = new THREE.Shape(); sh.moveTo(-len/2, 0); sh.lineTo(len/2, 0); sh.lineTo(len/2 - swept*h, h); sh.lineTo(len/2 - swept*h - len*0.45, h); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth:0.04, bevelEnabled:false}); g.translate(0, 0, -0.02);
    const m = add(g, greyF); onFuse(m, x, a, 0.02);
  };
  [[14.5,90,0.45,0.5],[12.2,90,0.3,0.35],[9.5,86,0.25,0.3],[6.0,92,0.3,0.4],[-1.5,90,0.25,0.35],[-12.5,90,0.35,0.4],[15.5,-90,0.35,0.4],[13.0,-90,0.55,0.5],[10.5,-82,0.3,0.35],[10.5,-98,0.3,0.35],[8.5,-90,0.3,0.4],[-9.0,-90,0.45,0.5],[-11.5,-90,0.3,0.35],[-14.0,-90,0.25,0.3]]
    .forEach(([x, a, h, l]) => blade(x, a*D2R, h, l));
  // small whip and towel-bar antennas
  for(const [x, a] of [[11.0, 70], [11.0, 110], [-3.0, 75], [-3.0, 105]]){ const b = add(cyl(0.05, 0.07, 0.04, 8), seamF); onFuse(b, x, a*D2R, 0.01); const w = add(cyl(0.008, 0.015, 0.6, 5), black); onFuse(w, x, a*D2R, 0.32); }
  for(const sd of [1, -1]){ const a = sd > 0 ? -45 : -135; const m1 = add(box(0.05, 0.12, 0.04), seamF); onFuse(m1, 5.0, a*D2R, 0.06); const m2 = add(box(0.05, 0.12, 0.04), seamF); onFuse(m2, 4.0, a*D2R, 0.06); bar(FP(5.0, a*D2R, 0.12), FP(4.0, a*D2R, 0.12), 0.04, 0.04, seamF); }
  // anti-collision beacons
  { const b = add(cyl(0.12, 0.15, 0.1, 12), seamF); onFuse(b, 4.5, PI/2, 0.03); const l = add(new THREE.SphereGeometry(0.11, 12, 8), red); onFuse(l, 4.5, PI/2, 0.1); l.scale.y = 0.7; }
  { const b = add(cyl(0.12, 0.15, 0.1, 12), seamF); onFuse(b, 3.0, -PI/2, 0.03); const l = add(new THREE.SphereGeometry(0.11, 12, 8), red); onFuse(l, 3.0, -PI/2, 0.1); l.scale.y = 0.7; }
  // pitot probes and angle-of-attack vanes on the nose
  for(const sd of [1, -1]){
    for(const [x, a] of [[21.4, 8], [21.2, -6]]){
      const th = sd > 0 ? a*D2R : PI - a*D2R; const F = fFrame(x, th);
      const b = add(box(0.12, 0.03, 0.1, 0.008), seamF); onFuse(b, x, th, 0.01);
      const p0 = F.p.clone().addScaledVector(F.N, 0.02), p1 = p0.clone().addScaledVector(F.N, 0.12).add(new V3(0.08, 0, 0));
      rod([p0.x,p0.y,p0.z], [p1.x,p1.y,p1.z], 0.018, 0.018, chrome, 6);
      rod([p1.x,p1.y,p1.z], [p1.x+0.3,p1.y,p1.z], 0.016, 0.01, chrome, 6);
    }
    const th = sd > 0 ? 18*D2R : PI - 18*D2R; const v = add(box(0.16, 0.1, 0.012, 0.004), steel); onFuse(v, 20.6, th, 0.06);
  }
  // static ports and drain mast
  for(const sd of [1, -1]) { const m = add(cyl(0.07, 0.07, 0.02, 10), steel); onFuse(m, 19.0, sd > 0 ? 0 : PI, 0.0); m.rotateX(0); }
  { const d = add(box(0.2, 0.18, 0.04, 0.01), greyF); onFuse(d, 6.5, -PI/2, 0.09); }
}

// ---------- fuselage panel seams ----------
{
  const stations = []; for(let x = 19.2; x > -21.6; x -= 0.85) stations.push(x);
  const longs = [-150, -118, -90, -62, -30, -8, 40, 64, 90, 116, 140, 188].map(a => a*D2R);
  const arcs = [[-30, -8], [-8, 6], [30, 40], [40, 64], [64, 90], [90, 116], [116, 140], [140, 150], [174, 188], [188, 210], [210, 242], [242, 270], [270, 298], [298, 330]].map(([a, b]) => [a*D2R, b*D2R]);
  stations.forEach((x, i) => {
    arcs.forEach(([a, b]) => {
      if(x < 7.8 && x > -5.6 && (b <= -20*D2R + 2*PI && a >= 200*D2R)) return; // belly under the wing fairing
      fusePatch(x + 0.025, x - 0.025, a, b, 0.009, seam, -0.02);
    });
    if(i < stations.length - 1){
      const x1 = stations[i+1];
      longs.forEach(t => {
        if(x < 7.8 && x1 > -5.6 && t < -20*D2R && t > -160*D2R) return;
        fusePatch(x - 0.03, x1 + 0.03, t - 0.007, t + 0.007, 0.009, seam, -0.02);
      });
    }
  });
  // belly access panels
  for(const x of [14.0, 11.5, 9.2, -7.5, -10.0, -13.0]) fusePatch(x, x - 0.9, -100*D2R, -80*D2R, 0.012, seam, -0.02);
}

// ---------- team colour: segmented cheat-line band along both fuselage sides ----------
for(const sd of [1, -1]){
  const a0 = sd > 0 ? 4*D2R : 176*D2R, a1 = sd > 0 ? 12*D2R : 168*D2R;
  for(let x = 16.4; x > -17.5; x -= 2.45){
    const x1 = Math.max(-17.8, x - 2.1);
    fusePatch(x, x1, a0, a1, 0.022, team, -0.02).name = 'team stripe';
  }
}
// team number plate on the nose sides
for(const sd of [1, -1]) fusePatch(18.6, 17.6, (sd > 0 ? 30 : 140)*D2R, (sd > 0 ? 40 : 150)*D2R, 0.018, team, -0.02);

// ---------- landing gear ----------
function wheel(x, y, z, r, w, parent){
  const pr = [[r*0.55,-w/2],[r*0.88,-w/2],[r*0.97,-w*0.4],[r,-w*0.18],[r,w*0.18],[r*0.97,w*0.4],[r*0.88,w/2],[r*0.55,w/2]];
  const g = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(p[0], p[1])), 28); g.rotateX(PI/2);
  add(g, tyre, x, y, z, parent);
  const h = add(cyl(r*0.56, r*0.56, w*0.92, 20), hubM, x, y, z, parent); h.rotation.x = PI/2;
  const so = Math.sign(z) || 1;
  const cap = add(cyl(r*0.2, r*0.26, 0.05, 14), steel, x, y, z + so*(w*0.46 + 0.02), parent); cap.rotation.x = PI/2;
  for(let k=0;k<8;k++){ const f = k/8*2*PI; const b = add(cyl(0.022, 0.022, 0.04, 6), steel, x + Math.cos(f)*r*0.38, y + Math.sin(f)*r*0.38, z + so*(w*0.46 + 0.015), parent); b.rotation.x = PI/2; }
}
// main gear: four-wheel bogies under the wing roots
for(const sd of [1, -1]){
  const gx = -1.0, gz = sd*3.37, R = 0.62, top = wingY(sd, 3.37, 0.67, -1)[1] + 0.25;
  rod([gx, top, gz], [gx, 1.25, gz], 0.15, 0.15, steel, 14).name = 'main oleo';
  rod([gx, 1.35, gz], [gx, 0.72, gz], 0.11, 0.11, chrome, 12);
  add(cyl(0.18, 0.18, 0.18, 14), steel, gx, 1.3, gz);
  bar([gx + 0.86, R, gz], [gx - 0.86, R, gz], 0.2, 0.18, steel).name = 'bogie beam';
  add(box(0.3, 0.22, 0.3), steel, gx, 0.7, gz);
  for(const dx of [0.72, -0.72]){
    rod([gx + dx, R, gz - 0.66], [gx + dx, R, gz + 0.66], 0.08, 0.08, steel, 10).rotation.x = PI/2;
    for(const dz of [0.44, -0.44]){ wheel(gx + dx, R, gz + dz, R, 0.4); }
    // brake housings visible between the wheels
    for(const dz of [0.22, -0.22]){ const b = add(cyl(0.3, 0.3, 0.06, 14), steel, gx + dx, R, gz + dz); b.rotation.x = PI/2; }
  }
  // torque links
  bar([gx + 0.18, 1.25, gz], [gx + 0.32, 1.0, gz], 0.06, 0.08, steel);
  bar([gx + 0.32, 1.0, gz], [gx + 0.16, 0.78, gz], 0.06, 0.08, steel);
  // drag brace to the rear spar and side brace to the wheel well
  rod([gx, 1.6, gz], [gx - 1.6, wingY(sd, 3.6, 0.83, -1)[1] + 0.1, sd*3.6], 0.07, 0.07, steel, 8);
  rod([gx, 1.75, gz], [gx + 0.1, 2.15, sd*1.95], 0.07, 0.06, steel, 8);
  // hydraulic retraction actuator
  rod([gx - 0.1, 2.0, gz], [gx - 0.2, 2.3, sd*2.4], 0.05, 0.05, chrome, 8);
  // strut door on the outboard side
  const dz = gz + sd*0.2;
  bar([gx, wingY(sd, 3.6, 0.67, -1)[1] + 0.05, dz], [gx, 1.35, dz], 0.04, 0.9, grey, [1, 0, 0]);
  bar([gx, 1.7, gz], [gx, 1.7, dz], 0.06, 0.06, steel);
  // taxi light
}
// nose gear
{
  const nx = 17.0, R = 0.5;
  rod([nx, 2.0, 0], [nx, 1.05, 0], 0.11, 0.11, steel, 12).name = 'nose oleo';
  rod([nx, 1.1, 0], [nx, 0.55, 0], 0.08, 0.08, chrome, 10);
  rod([nx, R, -0.45], [nx, R, 0.45], 0.06, 0.06, steel, 8).rotation.x = PI/2;
  add(box(0.22, 0.16, 0.3), steel, nx, 0.58, 0);
  for(const dz of [0.32, -0.32]) wheel(nx, R, dz, R, 0.3);
  bar([nx + 0.12, 1.05, 0], [nx + 0.24, 0.85, 0], 0.05, 0.06, steel);
  bar([nx + 0.24, 0.85, 0], [nx + 0.1, 0.66, 0], 0.05, 0.06, steel);
  rod([nx, 1.5, 0], [nx + 1.1, 1.9, 0], 0.06, 0.06, steel, 8);   // drag strut
  rod([nx - 0.02, 1.35, 0.12], [nx - 0.7, 1.95, 0.25], 0.04, 0.04, chrome, 6); // steering actuator
  add(box(0.12, 0.12, 0.2), lamp, nx + 0.16, 1.25, 0);                        // taxi light
  add(box(0.1, 0.1, 0.12), steel, nx + 0.08, 1.25, 0);
  // open nose gear doors hinged at the fuselage keel
  for(const sd of [1, -1]){
    const zz = sd*0.48, yTop = fz(nx).yc - Math.sqrt(Math.max(0, 1 - (0.48/1.88)**2))*2.07 + 0.08;
    bar([nx + 1.0, yTop - 0.4, zz], [nx - 0.9, yTop - 0.4, zz], 0.04, 0.8, grey, [0, 1, 0]);
    for(const dx of [0.6, -0.5]) bar([nx + dx, yTop + 0.05, zz*0.85], [nx + dx, yTop - 0.15, zz], 0.04, 0.05, steel);
  }
}

// ---------- parked extras: chocks, crew ladder, pitot covers ----------
{
  const chockM = M(0xc9a227, {roughness:0.8});
  const chock = (cx, z, R, dir, w) => {
    const o = Math.sqrt(R*R - (R-0.1)*(R-0.1));
    const pts = [[-0.06,0],[0.3,0],[0.3,0.2],[0.13,0.2]].map(([x, y]) => [cx + dir*(o - 0.085 + 0.06 + x), y]);
    const pp = dir > 0 ? pts : pts.slice().reverse();
    K.extrude(pp.map(([x, y]) => [x, y]), w, chockM, z, undefined, 0.02);
  };
  for(const sd of [1, -1]) for(const dz of [0.44, -0.44]){
    chock(-1.0 + 0.72, sd*3.37 + dz, 0.62, 1, 0.34);
    chock(-1.0 - 0.72, sd*3.37 + dz, 0.62, -1, 0.34);
  }
  chock(17.0, 0, 0.5, 1, 0.9); chock(17.0, 0, 0.5, -1, 0.9);
  // forward crew-entry ladder dropped from the belly hatch
  const yb = fz(16.0).yc - fz(16.0).ry + 0.05;
  for(const z of [0.32, -0.32]) bar([15.45, yb + 0.05, z], [14.35, 0.02, z], 0.05, 0.07, metal, [0, 1, 0]);
  for(let k=1;k<=7;k++){ const t = k/8; const x = lerp(15.45, 14.35, t), y = lerp(yb + 0.05, 0.02, t); add(box(0.08, 0.03, 0.64, 0.008), metal, x, y, 0); }
  bar([16.55, yb - 0.02, 0], [15.5, yb - 0.55, 0], 0.62, 0.04, grey, [0, 0, 1]);       // hatch door hanging open
  add(box(0.06, 0.06, 0.66), steel, 16.52, yb + 0.02, 0);
  // red remove-before-flight streamers on the pitot probes
  for(const sd of [1, -1]) for(const [x, a] of [[21.4, 8], [21.2, -6]]){
    const th = sd > 0 ? a*D2R : PI - a*D2R; const F = fFrame(x, th);
    const p = F.p.clone().addScaledVector(F.N, 0.14).add(new V3(0.3, 0, 0));
    add(box(0.12, 0.05, 0.05, 0.01), red, p.x, p.y, p.z);
    bar([p.x, p.y - 0.02, p.z], [p.x - 0.05, p.y - 0.45, p.z + sd*0.02], 0.004, 0.05, red, [1, 0, 0]);
  }
}
// ---------- E-3 mission fairings and extra antennas ----------
{
  // ESM cheek fairings on the forward fuselage and the tail
  for(const sd of [1, -1]){
    const th = sd > 0 ? -20*D2R : PI + 20*D2R;
    const e = ellipsoid(1.3, 0.2, 0.34, grey, 0, 0, 0, undefined, 18); onFuse(e, 17.9, th, 0.06);
    const e2 = ellipsoid(0.9, 0.16, 0.26, grey, 0, 0, 0, undefined, 16); onFuse(e2, -19.6, sd > 0 ? 0 : PI, 0.06);
    for(const dx of [-0.6, 0, 0.6]){ const f = add(box(0.03, 0.03, 0.45, 0.008), seamF); onFuse(f, 17.9 + dx, th, 0.24); }
  }
  // more belly and spine blades
  const blade2 = (x, a, h, len) => {
    const base = add(box(len + 0.12, 0.035, 0.14, 0.01), seamF); onFuse(base, x, a, 0.01);
    const sh = new THREE.Shape(); sh.moveTo(-len/2, 0); sh.lineTo(len/2, 0); sh.lineTo(len/2 - 0.45*h, h); sh.lineTo(-len/2 + 0.05, h*0.9); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth:0.035, bevelEnabled:false}); g.translate(0, 0, -0.0175);
    onFuse(add(g, greyF), x, a, 0.02);
  };
  [[16.0,-75],[16.0,-105],[14.2,-90],[11.8,-80],[11.8,-100],[9.6,-90],[-6.6,-80],[-6.6,-100],[-8.0,-90],[-10.4,-75],[-10.4,-105],[-12.8,-90],[-15.2,-90],[-16.5,-80],[2.5,90],[-4.2,88],[16.4,96],[-14.4,90]]
    .forEach(([x, a]) => blade2(x, a*D2R, 0.25, 0.3));
  // SATCOM / GPS domes on the spine
  for(const x of [13.4, 8.2, -9.6]){ const d = ellipsoid(0.42, 0.12, 0.3, greyF, 0, 0, 0, undefined, 14); onFuse(d, x, PI/2, 0.02); }
  // main-gear hydraulic lines and pins
  for(const sd of [1, -1]){
    const gz = sd*3.37;
    rod([-0.86, 2.3, gz + sd*0.02], [-0.88, 0.8, gz + sd*0.08], 0.015, 0.015, black, 5);
    rod([-1.14, 2.3, gz - sd*0.02], [-1.12, 0.8, gz + sd*0.08], 0.015, 0.015, black, 5);
    for(const [x, y] of [[-0.82, 1.25], [-0.68, 1.0], [-0.84, 0.78]]){ const pin = add(cyl(0.035, 0.035, 0.12, 8), chrome, x, y, gz); pin.rotation.x = PI/2; }
    add(cyl(0.17, 0.17, 0.06, 14), chrome, -1.0, 1.36, gz);
  }
}
}});
