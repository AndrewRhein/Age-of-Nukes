registerVehicle({ id:'tu160', name:'Tupolev Tu-160 "Blackjack"', nation:'Russia', role:'Supersonic swing-wing strategic bomber', build(K){
const {THREE, add, box, cyl, paint, M, mats} = K;
const V3 = THREE.Vector3, PI = Math.PI;
const team = mats.team;
const SM = {flatShading:false};
// ---------------- materials: white anti-flash finish ----------------
const white  = paint(0xedede8, SM);
const white2 = paint(0xdfe0da, SM);          // access panels, slightly greyer
const seam   = M(0xcdcec8, SM);               // panel lines
const seamD  = M(0x8f918d, SM);               // hinge / door lines
const radomeM= M(0x3a3e42, {flatShading:false, roughness:0.55});
const dielec = M(0x5b6064, SM);
const duct   = M(0x1c1d1e);
const metal  = M(0x7a766e, {flatShading:false, roughness:0.5});
const metalD = M(0x4a4641, {flatShading:false, roughness:0.6});
const soot   = M(0x2b2826, SM);
const heat   = M(0x8f6f52, SM);
const gearW  = paint(0xd4d5cf, SM);
const hubG   = M(0x56714d, SM);
const tyre   = M(0x1b1b1b, SM);
const chrome = M(0xc0c4c7, {flatShading:false, roughness:0.3});
const glass  = M(0x1e3e55, {flatShading:false, roughness:0.2});
const frame  = M(0x9a9c98, SM);
const lampM  = mats.lamp, red = M(0xd2281e, SM), green = M(0x1fa64a, SM);

// ---------------- small maths ----------------
const lerp = (a,b,t) => a + (b-a)*t;
const sp = (v,e) => Math.sign(v)*Math.pow(Math.abs(v), e);
let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
function interp(xs, ys){            // monotone cubic through (xs increasing)
  const n = xs.length, d = [], m = new Array(n);
  for(let i=0;i<n-1;i++) d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
  m[0] = d[0]; m[n-1] = d[n-2];
  for(let i=1;i<n-1;i++) m[i] = d[i-1]*d[i] <= 0 ? 0 : (d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){
    if(d[i] === 0){ m[i] = m[i+1] = 0; continue; }
    const a = m[i]/d[i], b = m[i+1]/d[i], h = a*a + b*b;
    if(h > 9){ const t = 3/Math.sqrt(h); m[i] = t*a*d[i]; m[i+1] = t*b*d[i]; }
  }
  return x => {
    if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
    let i = 0; while(x > xs[i+1]) i++;
    const h = xs[i+1]-xs[i], t = (x-xs[i])/h, t2 = t*t, t3 = t2*t;
    return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h*m[i+1];
  };
}
// orient a mesh: local X along t, local Y along n
function orient(m, t, n){
  const Y = n.clone().normalize();
  const X = t.clone().sub(Y.clone().multiplyScalar(t.dot(Y))).normalize();
  const Z = new V3().crossVectors(X, Y);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  return m;
}
function rod(a, b, r, mat, seg=10, r2){
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
  const m = add(cyl(r2 === undefined ? r : r2, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2);
  m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
  return m;
}
// loft through rings of points (same count), outward-facing, smooth
function loft(rings, mat, caps=[true,true]){
  const n = rings[0].length, P = [], I = [];
  const cen = r => { const c = [0,0,0]; r.forEach(p => { c[0]+=p[0]; c[1]+=p[1]; c[2]+=p[2]; }); return c.map(v => v/r.length); };
  rings.forEach(r => r.forEach(p => P.push(p[0], p[1], p[2])));
  const C = rings.map(cen);
  const Vt = i => [P[i*3], P[i*3+1], P[i*3+2]];
  function tri(a, b, c, ref){
    const A = Vt(a), B = Vt(b), D = Vt(c);
    const u = [B[0]-A[0], B[1]-A[1], B[2]-A[2]], v = [D[0]-A[0], D[1]-A[1], D[2]-A[2]];
    const nx = u[1]*v[2]-u[2]*v[1], ny = u[2]*v[0]-u[0]*v[2], nz = u[0]*v[1]-u[1]*v[0];
    const mx = (A[0]+B[0]+D[0])/3-ref[0], my = (A[1]+B[1]+D[1])/3-ref[1], mz = (A[2]+B[2]+D[2])/3-ref[2];
    if(nx*mx + ny*my + nz*mz < 0) I.push(a, c, b); else I.push(a, b, c);
  }
  for(let i=0;i<rings.length-1;i++){
    const ref = [(C[i][0]+C[i+1][0])/2, (C[i][1]+C[i+1][1])/2, (C[i][2]+C[i+1][2])/2];
    for(let j=0;j<n;j++){
      const a = i*n+j, b = i*n+(j+1)%n, c = (i+1)*n+(j+1)%n, d = (i+1)*n+j;
      tri(a, b, c, ref); tri(a, c, d, ref);
    }
  }
  const cap = (ri, nb) => {
    const r = rings[ri], base = P.length/3; P.push(...C[ri]); r.forEach(p => P.push(...p));
    for(let j=0;j<n;j++) tri(base, base+1+j, base+1+(j+1)%n, C[nb]);
  };
  if(caps[0]) cap(0, 1);
  if(caps[1]) cap(rings.length-1, rings.length-2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I); g.computeVertexNormals();
  return add(g, mat);
}
// surface grid patch (team bands, glazing, bay openings)
function grid(ni, nj, fn, mat){
  const P = [], I = [], Nm = [];
  for(let i=0;i<=ni;i++) for(let j=0;j<=nj;j++){ const s = fn(i/ni, j/nj); P.push(s.p.x, s.p.y, s.p.z); Nm.push(s.n); }
  const mi = Math.floor(ni/2), mj = Math.floor(nj/2);
  const a0 = mi*(nj+1)+mj, pA = new V3(P[a0*3],P[a0*3+1],P[a0*3+2]), pB = new V3(P[(a0+1)*3],P[(a0+1)*3+1],P[(a0+1)*3+2]), pC = new V3(P[(a0+nj+1)*3],P[(a0+nj+1)*3+1],P[(a0+nj+1)*3+2]);
  const flip = new V3().crossVectors(pB.clone().sub(pA), pC.clone().sub(pA)).dot(Nm[a0]) > 0;
  for(let i=0;i<ni;i++) for(let j=0;j<nj;j++){
    const a = i*(nj+1)+j, b = a+1, c = a+nj+2, d = a+nj+1;
    if(flip) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I); g.computeVertexNormals();
  return add(g, mat);
}

// ================= FUSELAGE =================
// x, top y, bottom y, half width   (nose tip x=+27.05, tail x=-27.05 → 54.1 m)
const FS = [
 [27.05,4.42,4.34,0.02],[26.7,4.6,4.14,0.2],[26.2,4.8,3.93,0.38],[25.4,5.04,3.66,0.6],[24.4,5.3,3.42,0.83],
 [23.3,5.54,3.22,1.04],[22.2,5.76,3.07,1.22],[21.2,5.98,2.97,1.36],[20.5,6.28,2.92,1.45],[19.8,6.55,2.88,1.52],
 [19.0,6.68,2.85,1.58],[17.5,6.72,2.82,1.66],[15,6.66,2.78,1.75],[11,6.55,2.74,1.85],[6,6.46,2.71,1.94],
 [0,6.4,2.71,1.98],[-5,6.36,2.76,1.94],[-9,6.3,2.9,1.84],[-13,6.2,3.14,1.66],[-17,6.06,3.52,1.4],
 [-20.5,5.9,3.95,1.1],[-23.5,5.72,4.36,0.8],[-25.5,5.54,4.72,0.52],[-26.6,5.38,4.98,0.27],[-27.05,5.25,5.12,0.03]];
const FX = [], FT = [], FB = [], FW = [];
FS.slice().reverse().forEach(r => { FX.push(r[0]); FT.push(r[1]); FB.push(r[2]); FW.push(r[3]); });
const fT = interp(FX, FT), fB = interp(FX, FB), fW = interp(FX, FW);
const EU = 2.3, EL = 2.9;
function fraw(x, th){
  const t = fT(x), b = fB(x), w = fW(x), cy = (t+b)/2, ry = (t-b)/2, s = Math.sin(th), c = Math.cos(th);
  const e = s >= 0 ? 2/EU : 2/EL;
  return new V3(x, cy + ry*sp(s, e), w*sp(c, e));
}
function fpt(x, th, off=0){
  const p = fraw(x, th), p1 = fraw(x, th+1e-3), p2 = fraw(x+1e-3, th);
  const n = new V3().crossVectors(p1.clone().sub(p), p2.clone().sub(p)).normalize();
  const cy = (fT(x)+fB(x))/2;
  if(n.dot(new V3(0, p.y-cy, p.z)) < 0) n.negate();
  if(!isFinite(n.x)) n.set(1,0,0);
  return {p: p.add(n.clone().multiplyScalar(off)), n};
}
function insideFuse(q){
  if(q.x > 27 || q.x < -27) return false;
  const t = fT(q.x), b = fB(q.x), w = fW(q.x), cy = (t+b)/2, ry = (t-b)/2, dy = q.y - cy, e = dy >= 0 ? EU : EL;
  return Math.pow(Math.abs(q.z)/w, e) + Math.pow(Math.abs(dy)/ry, e) < 1;
}
const NR = 56;
const fring = (x, off=0) => { const r = []; for(let j=0;j<NR;j++){ const p = fpt(x, j/NR*2*PI, off).p; r.push([p.x, p.y, p.z]); } return r; };
{ // main fuselage
  const xs = []; for(let x=23.3; x>-25.5; x-=0.45) xs.push(x); xs.push(-25.5);
  loft(xs.map(x => fring(x)), white).name = 'fuselage';
  // dark radome
  loft([27.05,27.0,26.9,26.7,26.4,26.0,25.5,24.9,24.2,23.6,23.15].map(x => fring(x, 0.006)), radomeM).name = 'radome';
  // dielectric tail cone (tail warning / ECM)
  loft([-25.35,-25.8,-26.2,-26.6,-26.9,-27.05].map(x => fring(x, 0.006)), dielec).name = 'tailcone';
}

// ================= WINGS (generic lofted airfoils) =================
// section: u = span coordinate (z for wings, y for fins), x = leading edge x, v = other coordinate, ch = chord, th = thickness
const hf = (c, th, a=0.5) => th/2*Math.pow(Math.max(0,c), a)*(1-c)/(Math.pow(a, a)/Math.pow(1+a, 1+a)) + 0.006*c;
function wsec(W, u){
  const s = W.secs; if(u <= s[0].u) return s[0]; if(u >= s[s.length-1].u) return s[s.length-1];
  let i = 0; while(u > s[i+1].u) i++;
  const t = (u - s[i].u)/(s[i+1].u - s[i].u), A = s[i], B = s[i+1];
  return {u, x:lerp(A.x,B.x,t), v:lerp(A.v,B.v,t), ch:lerp(A.ch,B.ch,t), th:lerp(A.th,B.th,t)};
}
function wraw(W, u, c, side, k=1){
  const s = wsec(W, u), t = side*hf(c, s.th, W.le)*k, x = s.x - c*s.ch;
  return W.axis === 'z' ? new V3(x, s.v + t, u) : new V3(x, u, s.v + t);
}
function wpt(W, u, c, side, off=0){
  const cc = Math.min(0.998, Math.max(0.003, c));
  const p = wraw(W, u, cc, side), pc = wraw(W, u, cc+1e-3, side), pu = wraw(W, u+1e-3, cc, side);
  const n = new V3().crossVectors(pc.clone().sub(p), pu.clone().sub(p)).normalize();
  const up = W.axis === 'z' ? new V3(0, side, 0) : new V3(0, 0, side);
  if(n.dot(up) < 0) n.negate();
  const p0 = wraw(W, u, c, side);
  return {p: p0.add(n.clone().multiplyScalar(off)), n};
}
function insideW(W, q){
  const u = W.axis === 'z' ? q.z : q.y, s0 = W.secs[0].u, s1 = W.secs[W.secs.length-1].u;
  if(u < s0 || u > s1) return false;
  const s = wsec(W, u), c = (s.x - q.x)/s.ch; if(c < 0 || c > 1) return false;
  const v = W.axis === 'z' ? q.y : q.z;
  return Math.abs(v - s.v) < hf(c, s.th, W.le);
}
function wpart(W, u0, u1, c0, c1, mat, nU=1, k=1, nC=12){
  const rings = [];
  for(let i=0;i<=nU;i++){
    const u = lerp(u0, u1, i/nU), r = [];
    const cs = []; for(let j=0;j<=nC;j++) cs.push(lerp(c0, c1, (1-Math.cos(PI*j/nC))/2));
    cs.forEach(c => { const p = wraw(W, u, c, 1, k); r.push([p.x, p.y, p.z]); });
    for(let j=nC;j>=0;j--){ if((j === 0 && c0 === 0)) continue; const p = wraw(W, u, cs[j], -1, k); r.push([p.x, p.y, p.z]); }
    rings.push(r);
  }
  return loft(rings, mat);
}
function wpatch(W, u0, u1, c0, c1, side, off, mat, ni=4, nj=8){
  return grid(ni, nj, (a, b) => wpt(W, lerp(u0, u1, a), lerp(c0, c1, b), side, off), mat);
}
function fpatch(x0, x1, t0, t1, off, mat, ni=6, nj=6){
  return grid(ni, nj, (a, b) => fpt(lerp(x0, x1, a), lerp(t0, t1, b), off), mat);
}
const mirror = W => ({axis:W.axis, le:W.le, secs:W.secs.map(s => Object.assign({}, s, {u:-s.u})).reverse()});

// wing glove (fixed, blended into the fuselage)
const GLR = {axis:'z', le:0.75, secs:[
  {u:1.4,  x:14.6, v:4.72, ch:29.2, th:1.55},
  {u:2.6,  x:10.4, v:4.74, ch:24.5, th:1.3},
  {u:4.2,  x:6.2,  v:4.78, ch:19.6, th:1.25},
  {u:6.6,  x:2.4,  v:4.82, ch:15.0, th:0.95},
  {u:8.6,  x:-0.3, v:4.86, ch:11.5, th:0.72},
  {u:10.35,x:-2.6, v:4.9,  ch:8.4,  th:0.6}]};
const GLL = mirror(GLR);
// outer wing panels, spread at 20 deg
const OWR = {axis:'z', secs:[{u:9.9, x:-2.0, v:4.92, ch:8.3, th:0.5},{u:27.85, x:-8.53, v:5.02, ch:2.5, th:0.2}]};
const OWL = mirror(OWR);
// vertical fin: fixed lower part, all-moving upper part
const finLE = y => -10.2 - (y-5.6)*1.2933, finTE = y => -24.2 - (y-5.6)*0.04, finTh = y => 1.0 - (y-5.6)*0.096;
const fsec = (y, k=1) => ({u:y, x:finLE(y), v:0, ch:finLE(y)-finTE(y), th:finTh(y)*k});
const FIN  = {axis:'y', secs:[fsec(5.6), fsec(8.72)]};
const FINU = {axis:'y', secs:[fsec(8.78), fsec(13.1)]};
const FGAP = {axis:'y', secs:[fsec(8.68, 0.95), fsec(8.82, 0.95)]};
const DORS = {axis:'y', secs:[{u:6.05, x:-3.2, v:0, ch:9.0, th:0.55},{u:7.3, x:-12.7, v:0, ch:3.0, th:0.5}]};
// all-moving tailplane, mounted on the fin
const TP = {axis:'z', secs:[{u:-6.62, x:-20.65, v:8.25, ch:2.6, th:0.2},{u:0, x:-14.9, v:8.25, ch:7.3, th:0.6},{u:6.62, x:-20.65, v:8.25, ch:2.6, th:0.2}]};

wpart(GLR, 1.4, 10.35, 0, 1, white, 5, 1, 16).name = 'glove R';
wpart(GLL, -10.35, -1.4, 0, 1, white, 5, 1, 16).name = 'glove L';
wpart(FIN, 5.6, 8.72, 0, 1, white, 1).name = 'fin';
wpart(FGAP, 8.68, 8.82, 0, 1, seamD, 1);
wpart(FINU, 8.78, 12.75, 0, 1, white, 1).name = 'fin moving';
wpart(FINU, 12.75, 13.1, 0, 1, dielec, 1);
wpart(DORS, 6.05, 7.3, 0, 1, white, 1);
wpart(TP, -6.62, 6.62, 0, 1, white, 2).name = 'tailplane';

// outer wings: main box, 4 slats, 3 flaps + flaperon
const SLAT = [10.3, 14.7, 19.1, 23.5, 27.85], FLAP = [10.3, 14.4, 18.5, 22.6, 27.85];
for(const [W, sg] of [[OWR, 1], [OWL, -1]]){
  const U = a => sg > 0 ? a : -a;
  const span = (a, b) => sg > 0 ? [a, b] : [-b, -a];
  wpart(W, ...span(9.9, 27.85), 0.138, 0.718, white, 1).name = 'outer wing';
  for(let i=0;i<4;i++) wpart(W, ...span(SLAT[i], SLAT[i+1]), 0, 0.142, white, 1, 1, 6);
  for(let i=0;i<4;i++) wpart(W, ...span(FLAP[i], FLAP[i+1]), 0.714, 1, i === 3 ? white2 : white, 1, 1, 6);
}

// ================= ENGINE NACELLES (2 x paired NK-32) =================
const NZ = 5.2, NW = 3.7;
function nring(x, w, y0, y1, zc, rake=0){
  const e = 5, N = 40, r = [];
  for(let j=0;j<N;j++){
    const a = j/N*2*PI, c = Math.cos(a), s = Math.sin(a);
    const z = zc + w/2*sp(c, 2/e), y = (y0+y1)/2 + (y1-y0)/2*sp(s, 2/e);
    r.push([x + rake*(y-y0)/(y1-y0), y, z]);
  }
  return r;
}
const insideNac = q => q.x < 3.5 && q.x > -12.9 && q.y > 1.93 && q.y < 4.6 && Math.abs(Math.abs(q.z) - NZ) < 1.8;
const faceX = y => 3.3 + (y-1.9)/2.55;     // raked intake face
const RAKE = Math.atan(1/2.55);
for(const sg of [1, -1]){
  const zc = sg*NZ;
  loft([nring(3.3, NW, 1.9, 4.45, zc, 1.0), nring(2.6, NW, 1.9, 4.45, zc), nring(-3, NW, 1.9, 4.5, zc), nring(-7, NW, 1.9, 4.56, zc),
        nring(-10.5, 3.55, 2.0, 4.75, zc), nring(-12.3, 3.35, 2.15, 4.8, zc), nring(-13.1, 3.2, 2.3, 4.0, zc)], white).name = 'nacelle';
  // two intake mouths with splitter and ramp edges
  for(const dz of [-0.86, 0.86]){
    const z = zc + dz, yc = 3.17, n = new V3(1, -Math.tan(RAKE), 0).normalize();
    const c = new V3(faceX(yc), yc, z).sub(n.clone().multiplyScalar(0.12));
    const mth = add(box(0.3, 2.05, 1.5, 0.02), duct, c.x, c.y, c.z); mth.rotation.z = -RAKE;
    const rp = new V3(faceX(yc), yc, z - Math.sign(dz)*0.55).add(n.clone().multiplyScalar(0.035));
    const ramp = add(box(0.05, 1.95, 0.3, 0), metalD, rp.x, rp.y, rp.z); ramp.rotation.z = -RAKE;
    // lips
    for(const yy of [2.1, 4.24]){ const lp = new V3(faceX(yy), yy, z).add(n.clone().multiplyScalar(0.03)); const l = add(box(0.1, 0.12, 1.62, 0.02), white, lp.x, lp.y, lp.z); l.rotation.z = -RAKE; }
    const sp2 = new V3(faceX(yc), yc, z + Math.sign(dz)*0.8).add(n.clone().multiplyScalar(0.03));
    const sl = add(box(0.1, 2.2, 0.1, 0.02), white, sp2.x, sp2.y, sp2.z); sl.rotation.z = -RAKE;
  }
  const spl = new V3(faceX(3.17), 3.17, zc).add(new V3(0.25, 0, 0));
  const sl = add(box(0.75, 2.3, 0.08, 0.02), white, spl.x - 0.1, spl.y, spl.z); sl.rotation.z = -RAKE;
}

// ================= ENGINE NOZZLES =================
function lathe(pts, mat, x, y, z, segs=24){      // profile [r, h], axis runs aft (-x) from x
  const g = new THREE.LatheGeometry(pts.map(([r,h]) => new THREE.Vector2(r, h)), segs);
  g.rotateZ(PI/2);
  return add(g, mat, x, y, z);
}
const metal2 = metal.clone(); metal2.side = THREE.DoubleSide;
const NY = 3.15;
for(const sg of [1, -1]) for(const dz of [-0.82, 0.82]){
  const zc = sg*NZ + dz;
  lathe([[0.77,0],[0.77,0.5],[0.75,1.1],[0.735,1.3]], metal2, -12.7, NY, zc).name = 'nozzle shroud';
  const nP = 16;
  for(let k=0;k<nP;k++){
    const a = (k+0.5)/nP*2*PI, rd = new V3(0, Math.cos(a), Math.sin(a));
    const r0 = 0.725, r1 = 0.615, x0 = -13.95, x1 = -15.05;
    const mid = new V3((x0+x1)/2, NY, zc).add(rd.clone().multiplyScalar((r0+r1)/2));
    const t = new V3(x1-x0, 0, 0).add(rd.clone().multiplyScalar(r1-r0));
    orient(add(box(1.12, 0.035, 2*PI*0.68/nP*0.98, 0), k % 2 ? metalD : metal, mid.x, mid.y, mid.z), t, rd);
    if(k % 2 === 0){ const am = new V3(-13.55, NY, zc).add(rd.clone().multiplyScalar(0.775)); orient(add(box(0.55, 0.05, 0.09, 0), metalD, am.x, am.y, am.z), new V3(1,0,0), rd); }
  }
  const sd = add(cyl(0.68, 0.68, 0.08, 20), soot, -14.3, NY, zc); sd.rotation.z = PI/2;
  const tr = add(new THREE.TorusGeometry(0.44, 0.045, 6, 20), heat, -14.25, NY, zc); tr.rotation.y = PI/2;
  const tr2 = add(new THREE.TorusGeometry(0.25, 0.035, 6, 16), heat, -14.25, NY, zc); tr2.rotation.y = PI/2;
  const cone = add(new THREE.ConeGeometry(0.17, 0.5, 14), metalD, -14.55, NY, zc); cone.rotation.z = PI/2;
  for(let k=0;k<6;k++){ const a = k/6*2*PI; rod([-14.24, NY+0.25*Math.cos(a), zc+0.25*Math.sin(a)], [-14.24, NY+0.44*Math.cos(a), zc+0.44*Math.sin(a)], 0.025, heat, 5); }
}

// ================= LANDING GEAR =================
function wheel(x, y, z, r, w, outer){
  const pts = [[0.6,-0.5],[0.86,-0.5],[0.96,-0.42],[1,-0.24],[1,0.24],[0.96,0.42],[0.86,0.5],[0.6,0.5]].map(([a,b]) => new THREE.Vector2(a*r, b*w));
  const g = new THREE.LatheGeometry(pts, 22); g.rotateX(PI/2);
  add(g, tyre, x, y, z).name = 'tyre';
  const h = add(cyl(r*0.62, r*0.62, w*0.9, 16), hubG, x, y, z); h.rotation.x = PI/2;
  const cp = add(cyl(r*0.28, r*0.33, w*1.04, 12), gearW, x, y, z); cp.rotation.x = PI/2;
  for(let k=0;k<6;k++){ const a = k/6*2*PI; const b = add(cyl(0.035, 0.035, 0.05, 6), metalD, x + Math.cos(a)*r*0.45, y + Math.sin(a)*r*0.45, z + outer*w*0.47); b.rotation.x = PI/2; }
}
// nose gear: twin wheels, leg retracts aft
{
  const xg = 15.4, r = 0.54, w = 0.38;
  rod([xg, 3.0, 0], [xg, 1.2, 0], 0.14, gearW);
  rod([xg, 1.3, 0], [xg, 0.62, 0], 0.095, chrome);
  rod([xg, r, -0.55], [xg, r, 0.55], 0.06, metalD);
  add(box(0.32, 0.26, 0.3), gearW, xg, 0.64, 0);
  rod([xg+0.12, 1.25, 0], [xg+0.32, 0.97, 0], 0.035, metalD, 6); rod([xg+0.32, 0.97, 0], [xg+0.12, 0.72, 0], 0.035, metalD, 6);
  rod([xg, 2.0, 0], [xg-1.7, 2.95, 0], 0.07, gearW);
  rod([xg-0.05, 1.45, 0], [xg-1.0, 2.95, 0], 0.05, metalD);
  for(const z of [-0.16, 0.16]){ rod([xg+0.05, 2.6, z], [xg+0.05, 2.0, z*1.1], 0.045, metalD, 6); }
  add(box(0.22, 0.34, 0.5), gearW, xg+0.2, 1.75, 0);
  for(const z of [-0.13, 0.13]){ const l = add(cyl(0.1, 0.1, 0.05, 12), lampM, xg+0.32, 1.75, z); l.rotation.z = PI/2; }
  for(const z of [-0.32, 0.32]) wheel(xg, r, z, r, w, Math.sign(z));
  for(const sg of [1, -1]){
    add(box(3.7, 0.7, 0.05), white, 15.35, 2.55, sg*0.6);
    add(box(3.6, 0.04, 0.06), seamD, 15.35, 2.25, sg*0.6);
  }
  fpatch(13.5, 17.2, 1.5*PI-0.26, 1.5*PI+0.26, 0.012, duct, 4, 4);
}
// main gear: two six-wheel bogies
for(const sg of [1, -1]){
  const xg = -2.5, zc = sg*2.7, r = 0.63, w = 0.42;
  rod([xg, 4.22, zc], [xg, 1.7, zc], 0.21, gearW).name = 'main leg';
  rod([xg, 1.8, zc], [xg, 0.74, zc], 0.13, chrome);
  add(box(0.42, 0.3, 0.34), gearW, xg, 0.82, zc);
  add(box(3.3, 0.26, 0.24), gearW, xg, r, zc);
  for(const dx of [-1.45, 0, 1.45]){
    rod([xg+dx, r, zc-0.62], [xg+dx, r, zc+0.62], 0.075, metalD);
    for(const dz of [-0.44, 0.44]) wheel(xg+dx, r, zc+dz, r, w, Math.sign(dz));
  }
  rod([xg+0.2, 1.65, zc], [xg+1.1, 0.72, zc], 0.06, metalD);
  rod([xg+0.16, 1.75, zc], [xg+0.36, 1.3, zc], 0.04, metalD, 6); rod([xg+0.36, 1.3, zc], [xg+0.12, 0.9, zc], 0.04, metalD, 6);
  rod([xg, 2.8, zc], [xg, 3.6, sg*1.7], 0.08, gearW);
  rod([xg, 2.5, zc], [xg+2.2, 4.15, zc], 0.085, gearW);
  rod([xg, 3.3, zc], [xg-1.8, 4.25, zc], 0.06, metalD);
  add(box(4.6, 1.35, 0.05), white, -2.6, 3.62, sg*1.9);
  add(box(4.5, 0.04, 0.06), seamD, -2.6, 2.95, sg*1.9);
  add(box(4.2, 1.6, 0.05), white, -2.6, 3.3, sg*3.32);
  wpatch(sg > 0 ? GLR : GLL, sg > 0 ? 1.95 : -3.25, sg > 0 ? 3.25 : -1.95, 0.43, 0.63, -1, 0.012, duct, 3, 4);
}

// ================= COCKPIT =================
function hidden(p, n){
  const q = p.clone().add(n.clone().multiplyScalar(0.05));
  return insideFuse(q) || insideW(GLR, q) || insideW(GLL, q) || insideW(OWR, q) || insideW(OWL, q) || insideNac(q) ||
         insideW(FIN, q) || insideW(FINU, q) || insideW(DORS, q) || insideW(TP, q);
}
function seg(A, B, mat, wd=0.04, th=0.02, force=false){
  const d = B.p.clone().sub(A.p), L = d.length(); if(L < 0.02) return null;
  const n = A.n.clone().add(B.n).normalize(), mid = A.p.clone().add(B.p).multiplyScalar(0.5);
  const phi = A.n.angleTo(B.n); if(phi > 1e-4){ const R = L/(2*Math.sin(phi/2)); mid.add(n.clone().multiplyScalar(0.6*R*(1-Math.cos(phi/2)))); }
  if(!force && hidden(mid, n)) return null;
  return orient(add(box(L+0.01, th, wd, 0), mat, mid.x, mid.y, mid.z), d, n);
}
function fseg(x0, t0, x1, t1, mat, wd=0.045, th=0.024, off=0){ return seg(fpt(x0, t0, off), fpt(x1, t1, off), mat, wd, th, true); }
fpatch(19.3, 20.95, PI/2-0.78, PI/2+0.78, 0.02, glass, 6, 12).name = 'windscreen';
for(let k=-2;k<=2;k++){ const t = PI/2 + k*0.39; for(let i=0;i<3;i++) fseg(lerp(19.3, 20.95, i/3), t, lerp(19.3, 20.95, (i+1)/3), t, frame, 0.08, 0.05, 0.02); }
for(const x of [19.3, 20.95]) for(let i=0;i<8;i++) fseg(x, PI/2-0.78+i*0.195, x, PI/2-0.78+(i+1)*0.195, frame, 0.08, 0.05, 0.02);
for(const sg of [1, -1]){
  for(const [x0, x1] of [[18.0, 18.8], [17.0, 17.8]]){
    const t0 = sg > 0 ? PI/2-1.12 : PI/2+0.92, t1 = sg > 0 ? PI/2-0.92 : PI/2+1.12;
    fpatch(x0, x1, t0, t1, 0.018, glass, 2, 2);
    fseg(x0, t0, x1, t0, frame, 0.06, 0.04, 0.018); fseg(x0, t1, x1, t1, frame, 0.06, 0.04, 0.018);
    fseg(x0, t0, x0, t1, frame, 0.06, 0.04, 0.018); fseg(x1, t0, x1, t1, frame, 0.06, 0.04, 0.018);
  }
}
for(const xc of [18.3, 16.7]) for(const sg of [1, -1]){
  const x0 = xc-0.62, x1 = xc+0.62, t0 = PI/2 + sg*0.1, t1 = PI/2 + sg*0.52;
  fpatch(x0, x1, Math.min(t0,t1), Math.max(t0,t1), 0.01, white2, 2, 3);
  fseg(x0, t0, x1, t0, seamD, 0.05); fseg(x0, t1, x1, t1, seamD, 0.05);
  fseg(x0, t0, x0, t1, seamD, 0.05); fseg(x1, t0, x1, t1, seamD, 0.05);
  const hp = fpt(xc+0.3, PI/2 + sg*0.31, 0.02); orient(add(box(0.22, 0.04, 0.08, 0), seamD, hp.p.x, hp.p.y, hp.p.z), new V3(1,0,0), hp.n);
}
{ // refuelling probe, extended
  const ang = Math.atan2(5.54-5.98, 23.3-21.2);
  const f = add(box(2.8, 0.34, 0.42, 0.1), white, 22.35, 5.86, 0); f.rotation.z = ang;
  rod([21.3, 6.08, 0], [25.2, 5.89, 0], 0.075, white, 10);
  rod([25.15, 5.892, 0], [25.55, 5.875, 0], 0.11, metalD, 10, 0.07);
  add(box(2.6, 0.03, 0.05, 0), seamD, 22.35, 6.04, 0).rotation.z = ang;
}
for(const sg of [1, -1]){ // pitots and AoA vanes
  const b = fpt(22.6, sg > 0 ? 0.15 : PI-0.15);
  orient(add(box(0.3, 0.06, 0.14, 0), seamD, b.p.x, b.p.y, b.p.z), new V3(1,0,0), b.n);
  const tip = b.p.clone().add(b.n.clone().multiplyScalar(0.28));
  rod([b.p.x, b.p.y, b.p.z], [tip.x, tip.y, tip.z], 0.03, chrome, 6);
  rod([tip.x-0.05, tip.y, tip.z], [tip.x+0.85, tip.y, tip.z], 0.03, chrome, 6);
  const v = fpt(21.6, sg > 0 ? 0.35 : PI-0.35);
  orient(add(box(0.25, 0.18, 0.03, 0), metalD, v.p.x, v.p.y, v.p.z), new V3(1,0,0), v.n);
}
{ const p = fpt(21.9, 1.5*PI); add(box(1.1, 0.26, 0.6, 0.08), frame, p.p.x, p.p.y+0.05, 0); add(box(0.9, 0.08, 0.48, 0.03), glass, p.p.x, p.p.y-0.06, 0); }
// ================= FUSELAGE PANEL DETAIL =================
const inBand = t => { const a = ((t % (2*PI)) + 2*PI) % (2*PI); return (a > 0.5 && a < 0.94) || (a > PI-0.94 && a < PI-0.5); };
const inGlass = (x, t) => x > 16.8 && x < 21.1 && Math.sin(t) > 0.3;
// frame joints (circumferential panel lines)
const FRAMES = []; for(let x=22.8; x>-25.6; x-=1.3) if(x < 16.6 || x > 21.3) FRAMES.push(x);
const NT = 30;
for(const x of FRAMES) for(let k=0;k<NT;k++){
  const t0 = k/NT*2*PI, t1 = (k+1)/NT*2*PI;
  if(inBand((t0+t1)/2)) continue;
  seg(fpt(x, t0), fpt(x, t1), seam);
}
// stringer joints (longitudinal panel lines)
const LONG = [0.18, 1.12, 1.42, PI-1.42, PI-1.12, PI-0.18, 1.5*PI-0.95, 1.5*PI-0.5, 1.5*PI+0.5, 1.5*PI+0.95, PI+0.35, 2*PI-0.35];
for(const t of LONG) for(let i=0;i<FRAMES.length-1;i++){
  const x0 = FRAMES[i], x1 = FRAMES[i+1];
  if(x0 - x1 > 2) continue;
  if(inGlass((x0+x1)/2, t)) continue;
  seg(fpt(x0, t), fpt(x1, t), seam);
}
// access panels
for(let i=0;i<230;i++){
  const x = lerp(-24.5, 22.5, rnd()), t = rnd()*2*PI, L = 0.35 + rnd()*0.8, Wd = 0.25 + rnd()*0.45;
  if(inBand(t) || inBand(t+0.13) || inBand(t-0.13) || inGlass(x, t)) continue;
  const f = fpt(x, t, 0.004);
  if(hidden(f.p, f.n)) continue;
  const tg = fpt(x+0.01, t).p.sub(fpt(x, t).p);
  const rr = Math.max(0.3, (fT(x)-fB(x))/2), dth = Wd/rr/2;
  fpatch(x-L/2, x+L/2, t-dth, t+dth, 0.008, white2, 1, 3);
  if(rnd() < 0.35){ const q = f.p.clone().add(tg.clone().normalize().multiplyScalar(L*0.32)); orient(add(box(0.08, 0.035, 0.05, 0), seamD, q.x, q.y, q.z), tg, f.n); }
}
// weapon bay doors (two tandem bays) on the belly
for(const [xa, xb] of [[12.0, 1.6], [-0.6, -11.2]]){
  const dt = 0.31, B = 1.5*PI, n = Math.ceil((xa-xb)/1.0);
  for(let i=0;i<n;i++){
    const x0 = lerp(xa, xb, i/n), x1 = lerp(xa, xb, (i+1)/n);
    for(const t of [B-dt, B, B+dt]) fseg(x0, t, x1, t, seamD, t === B ? 0.05 : 0.06, 0.026);
    for(const t of [B-dt*0.55, B+dt*0.55]){ const h = fpt((x0+x1)/2, t, 0.004); orient(add(box(0.18, 0.04, 0.07, 0), seamD, h.p.x, h.p.y, h.p.z), new V3(1,0,0), h.n); }
  }
  for(const x of [xa, xb]) for(let k=0;k<4;k++) fseg(x, B-dt+k*dt/2, x, B-dt+(k+1)*dt/2, seamD, 0.06, 0.026);
}
// blade antennas on spine and belly
function blade(x, t, h, col=white2){
  const f = fpt(x, t), tg = new V3(1, 0, 0);
  orient(add(box(0.6, 0.05, 0.18, 0.01), seamD, f.p.x, f.p.y, f.p.z), tg, f.n);
  const c = f.p.clone().add(f.n.clone().multiplyScalar(h/2 - 0.02)).add(new V3(-h*0.18, 0, 0));
  const b = orient(add(box(0.42, h, 0.04, 0.01), col, c.x, c.y, c.z), tg, f.n); b.rotateZ(0.35);
}
[[14.2, 0.5], [10.6, 0.35], [5.2, 0.45], [-0.8, 0.3]].forEach(([x, h]) => blade(x, PI/2, h));
[[-7.5, 0.35], [-9.5, 0.3]].forEach(([x, h]) => { blade(x, PI/2-0.42, h); blade(x, PI/2+0.42, h); });
[[19.6, 0.4], [12.8, 0.3], [-12.6, 0.45], [-15.2, 0.35], [-18.4, 0.3]].forEach(([x, h]) => blade(x, 1.5*PI, h));
[[7.0, 0.3], [-4.2, 0.3], [-17.0, 0.3]].forEach(([x, h]) => { blade(x, 1.5*PI-0.6, h); blade(x, 1.5*PI+0.6, h); });
// anti-collision beacons
function beacon(x, t){
  const f = fpt(x, t), up = f.n;
  const b = add(cyl(0.16, 0.18, 0.08, 14), metalD, f.p.x, f.p.y, f.p.z); b.quaternion.setFromUnitVectors(new V3(0,1,0), up);
  const d = add(new THREE.SphereGeometry(0.13, 12, 8, 0, 2*PI, 0, PI/2), red, f.p.x+up.x*0.04, f.p.y+up.y*0.04, f.p.z+up.z*0.04); d.quaternion.setFromUnitVectors(new V3(0,1,0), up);
}
beacon(8.0, PI/2); beacon(-13.8, 1.5*PI);
// tail cone: ECM fairings and tail light
for(const sg of [1, -1]){ const f = fpt(-25.0, sg > 0 ? 0.2 : PI-0.2); orient(add(box(1.4, 0.12, 0.3, 0.05), dielec, f.p.x, f.p.y, f.p.z), new V3(1,0,0), f.n); }
{ const f = fpt(-24.2, PI/2+0.0); orient(add(box(1.8, 0.16, 0.36, 0.06), white2, f.p.x, f.p.y, f.p.z), new V3(1,0,0), f.n); }
add(box(0.14, 0.12, 0.12, 0.02), lampM, -26.98, 5.2, 0);
// cockpit-side steps and grab points under the nose
for(const sg of [1, -1]) for(const x of [14.2, 13.4]){ const f = fpt(x, sg > 0 ? -0.55 : PI+0.55, 0.01); orient(add(box(0.3, 0.05, 0.16, 0), seamD, f.p.x, f.p.y, f.p.z), new V3(1,0,0), f.n); }
// radome joint
for(let k=0;k<NT;k++) seg(fpt(23.18, k/NT*2*PI, 0.008), fpt(23.18, (k+1)/NT*2*PI, 0.008), seamD, 0.06, 0.03);

// ================= TEAM MARKINGS =================
// segmented band along both fuselage sides, following the curve
for(let x=16.6; x>-23.2; x-=2.75){
  const x1 = Math.max(x-2.25, -23.4);
  fpatch(x1, x, 0.56, 0.88, 0.012, team, 4, 3).name = 'team band R';
  fpatch(x1, x, PI-0.88, PI-0.56, 0.012, team, 4, 3).name = 'team band L';
}
// bands on both sides of the fin (all-moving section) plus a thin pinstripe
for(const sd of [1, -1]){
  wpatch(FINU, 10.1, 10.85, 0.02, 0.98, sd, 0.014, team, 2, 10).name = 'fin band';
  wpatch(FINU, 11.05, 11.25, 0.03, 0.97, sd, 0.014, team, 1, 10);
}
// wingtip bands, top and bottom
for(const [W, sg] of [[OWR, 1], [OWL, -1]]) for(const sd of [1, -1]){
  const a = sg > 0 ? [25.6, 26.6] : [-26.6, -25.6];
  wpatch(W, a[0], a[1], 0.0, 1.0, sd, 0.016, team, 2, 10);
}

// ================= WING, TAIL AND GLOVE DETAIL =================
const wseg = (W, u0, c0, u1, c1, side, mat=seam, wd=0.045, off=0) => seg(wpt(W, u0, c0, side, off), wpt(W, u1, c1, side, off), mat, wd);
function wbox(W, u, c, side, L, Wd, h, mat, off=0){
  const a = wpt(W, u, c, side, off);
  if(hidden(a.p, a.n)) return null;
  const dc = L/2/wsec(W, u).ch;
  return wpatch(W, u - Wd/2, u + Wd/2, Math.max(0.02, c - dc), Math.min(0.98, c + dc), side, 0.008, mat, 1, 3);
}
for(const [W, sg] of [[OWR, 1], [OWL, -1]]){
  const U = a => sg*a;
  for(const sd of [1, -1]){
    // slat and flap hinge lines
    for(let i=0;i<4;i++){
      const n = 4;
      for(let j=0;j<n;j++){
        wseg(W, U(lerp(SLAT[i], SLAT[i+1], j/n)), 0.14, U(lerp(SLAT[i], SLAT[i+1], (j+1)/n)), 0.14, sd, seamD, 0.05, 0.003);
        wseg(W, U(lerp(FLAP[i], FLAP[i+1], j/n)), 0.716, U(lerp(FLAP[i], FLAP[i+1], (j+1)/n)), 0.716, sd, seamD, 0.05, 0.003);
      }
      wseg(W, U(SLAT[i+1]), 0.005, U(SLAT[i+1]), 0.14, sd, seamD, 0.05, 0.003);
      wseg(W, U(FLAP[i+1]), 0.716, U(FLAP[i+1]), 0.995, sd, seamD, 0.05, 0.003);
    }
    // ribs and spars
    const US = []; for(let u=11.0; u<27.6; u+=1.2) US.push(u);
    for(const u of US){ const cs = [0.16, 0.3, 0.45, 0.58, 0.7]; for(let j=0;j<cs.length-1;j++){ if(sd > 0 && cs[j] >= 0.58 && u < 23) continue; wseg(W, U(u), cs[j], U(u), cs[j+1], sd); } }
    for(const c of [0.3, 0.45]) for(let i=0;i<US.length-1;i++) wseg(W, U(US[i]), c, U(US[i+1]), c, sd);
    // inspection panels
    for(let i=0;i<16;i++){ const u = lerp(11, 27, rnd()), c = lerp(0.2, 0.55, rnd()); wbox(W, U(u), c, sd, 0.5 + rnd()*0.4, 0.3 + rnd()*0.3, 0.02, white2, 0.003); }
  }
  // spoilers (5) ahead of the flaps
  const SP = [10.8, 13.2, 15.6, 18.0, 20.4, 22.8];
  for(let i=0;i<5;i++){
    const a = U(SP[i]+0.05), b = U(SP[i+1]-0.05);
    wpatch(W, Math.min(a,b), Math.max(a,b), 0.585, 0.7, 1, 0.008, white2, 2, 2);
    wseg(W, a, 0.585, b, 0.585, 1, seamD, 0.04, 0.01); wseg(W, a, 0.585, a, 0.7, 1, seamD, 0.04, 0.01); wseg(W, b, 0.585, b, 0.7, 1, seamD, 0.04, 0.01);
  }
  // flap track fairings under the wing
  for(const u of [12.4, 16.5, 20.6, 24.6]){
    const s = wsec(W, U(u)), x0 = s.x - 0.5*s.ch, L = 0.66*s.ch;
    const p = wpt(W, U(u), 0.8, -1);
    const pod = lathe([[0.02,0],[0.16,0.25*L],[0.22,0.55*L],[0.18,0.85*L],[0.04,L]], white, x0, p.p.y - 0.08, U(u), 14);
    pod.scale.set(1, 1, 1);
    const tipP = wpt(W, U(u), 0.99, -1);
    rod([tipP.p.x+0.2, tipP.p.y-0.05, U(u)], [tipP.p.x-0.15, p.p.y-0.12, U(u)], 0.05, metalD, 6);
  }
  // nav light, static dischargers
  { const s = wsec(W, U(27.85)); add(box(0.5, 0.1, 0.1, 0.02), sg > 0 ? green : red, s.x - 0.35, s.v, U(27.81));
    add(box(0.3, 0.08, 0.09, 0.02), lampM, s.x - s.ch + 0.25, s.v, U(27.81)); }
  for(const u of [24.0, 25.2, 26.4, 27.5]){ const s = wsec(W, U(u)); rod([s.x - s.ch + 0.05, s.v, U(u)], [s.x - s.ch - 0.32, s.v, U(u)], 0.016, seamD, 5); }
}
// glove panel lines (top and bottom)
for(const [W, sg] of [[GLR, 1], [GLL, -1]]){
  const U = a => sg*a;
  const GU = [2.4, 3.6, 4.8, 6.0, 7.2, 8.4, 9.6];
  for(const sd of [1, -1]){
    for(const u of GU) for(let j=0;j<8;j++) wseg(W, U(u), 0.1 + j*0.1, U(u), 0.2 + j*0.1, sd);
    for(const c of [0.12, 0.24, 0.36, 0.5, 0.64, 0.78, 0.9]) for(let i=0;i<GU.length-1;i++) wseg(W, U(GU[i]), c, U(GU[i+1]), c, sd);
    for(let i=0;i<20;i++){ const u = lerp(2.4, 9.8, rnd()), c = lerp(0.1, 0.85, rnd()); wbox(W, U(u), c, sd, 0.5 + rnd()*0.5, 0.3 + rnd()*0.4, 0.02, white2, 0.003); }
  }
  // wing pivot / outer wing junction seam
  for(let j=0;j<6;j++) for(const sd of [1, -1]) wseg(W, U(10.3), j/6*0.95, U(10.3), (j+1)/6*0.95, sd, seamD, 0.05, 0.004);
  // glove trailing-edge sections (fold into fences when the wing sweeps)
  for(const sd of [1, -1]){ for(let i=0;i<4;i++) wseg(W, U(lerp(4.4, 10.2, i/4)), 0.9, U(lerp(4.4, 10.2, (i+1)/4)), 0.9, sd, seamD, 0.05, 0.004); for(const u of [4.4, 7.3, 10.2]) wseg(W, U(u), 0.9, U(u), 0.995, sd, seamD, 0.05, 0.004); }
}
// fin panel lines, static dischargers, pivot fairing
for(const sd of [1, -1]){
  for(const [W, us] of [[FIN, [6.6, 7.6, 8.5]], [FINU, [9.4, 11.7, 12.4]]]){
    for(const u of us) for(let j=0;j<6;j++) wseg(W, u, 0.04 + j*0.15, u, 0.19 + j*0.15, sd);
    for(const c of [0.2, 0.45, 0.7]) for(let i=0;i<us.length-1;i++) wseg(W, us[i], c, us[i+1], c, sd);
  }
  for(let j=0;j<8;j++) wseg(FINU, 8.85, j/8*0.98, 8.85, (j+1)/8*0.98, sd, seamD, 0.05, 0.004);
  for(let i=0;i<10;i++){ const u = lerp(6.2, 12.3, rnd()), c = lerp(0.1, 0.8, rnd()); if(u > 9.9 && u < 11.4) continue; wbox(u < 8.7 ? FIN : FINU, u, c, sd, 0.5, 0.35, 0.02, white2, 0.003); }
}
for(const u of [9.8, 11.0, 12.2]){ const s = wsec(FINU, u); rod([s.x - s.ch + 0.05, u, 0], [s.x - s.ch - 0.3, u, 0], 0.016, seamD, 5); }
lathe([[0.02,0],[0.32,0.6],[0.42,1.6],[0.42,8.6],[0.3,10.0],[0.05,10.6]], white, -13.9, 8.25, 0, 18).name = 'tailplane pivot fairing';
add(box(0.3, 0.12, 0.12, 0.02), lampM, -24.65, 8.25, 0);
// tailplane panel lines and dischargers
for(const sd of [1, -1]){
  for(const u of [-5.6, -4.4, -3.2, -2.0, 2.0, 3.2, 4.4, 5.6]) for(let j=0;j<5;j++) wseg(TP, u, 0.05 + j*0.18, u, 0.23 + j*0.18, sd);
  for(const c of [0.25, 0.6]){ for(const [a, b] of [[-6.2, -0.6], [0.6, 6.2]]) for(let i=0;i<4;i++) wseg(TP, lerp(a, b, i/4), c, lerp(a, b, (i+1)/4), c, sd); }
}
for(const u of [-6.3, -5.2, 5.2, 6.3]){ const s = wsec(TP, u); rod([s.x - s.ch + 0.05, s.v, u], [s.x - s.ch - 0.3, s.v, u], 0.016, seamD, 5); }

// ================= NACELLE DETAIL =================
for(const sg of [1, -1]){
  const zc = sg*NZ;
  for(const zs of [zc + NW/2, zc - NW/2]){
    const out = Math.sign(zs - zc);
    // auxiliary (suction relief) intake doors
    for(const x of [2.0, 1.15, 0.3]) for(const y of [3.65, 2.8]){
      add(box(0.74, 0.68, 0.03, 0), seamD, x, y, zs + out*0.006);
      add(box(0.64, 0.58, 0.04, 0.01), white2, x, y, zs + out*0.012);
    }
    // vertical panel joints and a horizontal one
    for(const x of [-0.7, -2.2, -3.7, -5.2, -6.7, -8.2]) add(box(0.04, 1.75, 0.03, 0), seam, x, 3.2, zs + out*0.004);
    for(let i=0;i<6;i++) add(box(1.46, 0.04, 0.03, 0), seam, -0.7 - 1.5*i - 0.75, 3.75, zs + out*0.004);
    for(let i=0;i<3;i++) add(box(0.6, 0.35, 0.035, 0.01), white2, -1.5 - 2.6*i, 2.55, zs + out*0.008);
  }
  // bottom panel joints and drains
  for(const x of [2.0, 0.5, -1.0, -2.5, -4.0, -5.5, -7.0]) add(box(0.04, 0.03, NW*0.78, 0), seam, x, 1.9, zc);
  for(const dz of [-0.85, 0.85]) for(let i=0;i<6;i++) add(box(1.44, 0.03, 0.04, 0), seam, 1.25 - 1.5*i, 1.9, zc + dz);
  for(const x of [-3.2, -6.4]) add(box(0.3, 0.12, 0.12, 0.02), metalD, x, 1.9, zc);
}


}});
