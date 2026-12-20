// Lockheed Martin F-22A Raptor — stealth air-superiority fighter (United States)
// Built from scratch. +X nose, +Y up, +Z starboard. Metres. Parked, gear down, bays closed.
registerVehicle({ id:'f22-raptor', name:'F-22A Raptor', nation:'United States', role:'Stealth air-superiority fighter', build(K){
const {THREE, add, box, cyl, group, M, mats, extrude, plate} = K;
const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b-a)*t;

// ---------------------------------------------------------------- materials
const shade = y => 0.80 + 0.20*clamp((y-0.9)/2.8, 0, 1);
const skinCache = {};
const skinMat = hex => skinCache[hex] || (skinCache[hex] = M(hex, {map:K.GRAIN, vertexColors:true, side:THREE.DoubleSide, roughness:0.78}));
const LIGHT = [0x72777d, 0x6f747a, 0x74797f, 0x70757b];
const DARK  = [0x62676d, 0x5f646a, 0x64696f, 0x60656b];
const camoNoise = (x,z) => Math.sin(x*0.52+0.7) + Math.sin(Math.abs(z)*0.95 + x*0.31) + 0.7*Math.sin((x-Math.abs(z))*0.37+2.1);
let hashN = 1; const hash = () => (hashN = (hashN*16807) % 2147483647);
const camoHex = c => { const fam = camoNoise(c.x, c.z) > 0.45 ? DARK : LIGHT; return fam[hash() % fam.length]; };
const greyM   = M(0x72777d, {map:K.GRAIN, roughness:0.8});
const greyDM  = M(0x63686e, {roughness:0.8});
const seamM   = M(0x55595e, {roughness:0.85});
const darkM   = mats.dark;
const steelM  = mats.steel;
const rubberM = mats.rubber;
const intakeM = M(0x2b2e31, {side:THREE.DoubleSide});
const burnM   = M(0x3a3836, {roughness:0.6, metalness:0.3});
const nozM    = M(0x5d5f60, {roughness:0.55, metalness:0.35});
const gearM   = M(0xd8d8d4, {roughness:0.6});         // white landing-gear legs
const wheelM  = M(0xc9c9c4, {roughness:0.55});
const chromeM = M(0xb9bcbf, {roughness:0.3, metalness:0.7});
const canopyM = M(0x5a4c25, {roughness:0.2, metalness:0.5, flatShading:false, side:THREE.DoubleSide});
const team    = mats.team;

// ---------------------------------------------------------------- geometry helpers
function finishGeo(g){
  const p = g.attributes.position, n = p.count;
  const uv = new Float32Array(n*2), col = new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv[i*2] = x*0.42 + z*0.11; uv[i*2+1] = z*0.42 + y*0.33;
    const k = shade(y); col[i*3] = col[i*3+1] = col[i*3+2] = k;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function triGeo(pos){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return finishGeo(g);
}
const pushQ = (pos,a,b,c,d) => pos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z, a.x,a.y,a.z, c.x,c.y,c.z, d.x,d.y,d.z);
// patch of a lofted surface: rows i0..i1, ring columns j0..j1 (wraps)
function patchGeo(R, i0, i1, j0, j1){
  const pos = [], N = R[0].length;
  for(let i=i0;i<i1;i++) for(let j=j0;j<j1;j++)
    pushQ(pos, R[i][j%N], R[i][(j+1)%N], R[i+1][(j+1)%N], R[i+1][j%N]);
  return triGeo(pos);
}
function capGeo(ring){
  const c = V3(0,0,0); ring.forEach(p => c.add(p)); c.multiplyScalar(1/ring.length);
  const pos = [];
  for(let j=0;j<ring.length;j++){ const a = ring[j], b = ring[(j+1)%ring.length]; pos.push(c.x,c.y,c.z, a.x,a.y,a.z, b.x,b.y,b.z); }
  return triGeo(pos);
}
// skin a lofted surface in panels; colour picked per panel (two-tone disruptive greys)
const SK = {};
function skin(R, rowCuts, colCuts, colorFn = camoHex, name){
  const out = [];
  for(let a=0;a<rowCuts.length-1;a++) for(let b=0;b<colCuts.length-1;b++){
    const g = patchGeo(R, rowCuts[a], rowCuts[a+1], colCuts[b], colCuts[b+1]);
    g.computeBoundingBox(); const c = V3(); g.boundingBox.getCenter(c);
    const m = add(g, skinMat(colorFn(c, a, b)));
    if(name){ m.name = name; (SK[name] = SK[name] || []).push(m); }
    out.push(m);
  }
  return out;
}
const range = (a,b,s=1) => { const r=[]; for(let i=a;i<=b;i+=s) r.push(i); if(r[r.length-1]!==b) r.push(b); return r; };
// full ring from a right-half outline [[z,y]...] running top-centre → bottom-centre
function ringFromHalf(x, H){
  const R = H.map(([z,y]) => V3(x,y,z));
  for(let i=H.length-2;i>=1;i--) R.push(V3(x, H[i][1], -H[i][0]));
  return R;
}
// subdivide each polyline edge into n pieces (closed ring)
function densify(ring, n){
  const out = [];
  for(let j=0;j<ring.length;j++){ const a = ring[j], b = ring[(j+1)%ring.length]; for(let k=0;k<n;k++) out.push(a.clone().lerp(b, k/n)); }
  return out;
}
// smooth interpolation through key values (Catmull-Rom on non-uniform keys)
function interp(xs, vs, x){
  const n = xs.length, desc = xs[0] > xs[n-1];
  const X = desc ? xs.map(v=>-v) : xs, xx = desc ? -x : x;
  if(xx <= X[0]) return vs[0]; if(xx >= X[n-1]) return vs[n-1];
  let k = 0; while(xx > X[k+1]) k++;
  const h = X[k+1]-X[k], t = (xx-X[k])/h;
  const m = i => i<=0 ? (vs[1]-vs[0])/(X[1]-X[0]) : i>=n-1 ? (vs[n-1]-vs[n-2])/(X[n-1]-X[n-2]) : (vs[i+1]-vs[i-1])/(X[i+1]-X[i-1]);
  const t2=t*t, t3=t2*t;
  return (2*t3-3*t2+1)*vs[k] + (t3-2*t2+t)*h*m(k) + (-2*t3+3*t2)*vs[k+1] + (t3-t2)*h*m(k+1);
}
// oriented thin strip between two points (for seams, edges, sawtooth lines)
const _mx = new THREE.Matrix4();
function strip(p, q, w, t, mat, up = V3(0,1,0), parent){
  const d = q.clone().sub(p), len = d.length(); if(len < 1e-4) return null;
  const xa = d.normalize(), ya = up.clone().sub(xa.clone().multiplyScalar(up.dot(xa))).normalize(), za = xa.clone().cross(ya);
  const m = add(new THREE.BoxGeometry(len, t, w), mat, 0,0,0, parent);
  _mx.makeBasis(xa, ya, za); m.quaternion.setFromRotationMatrix(_mx);
  m.position.copy(p).add(q).multiplyScalar(0.5);
  return m;
}
// cylinder from p to q
function rod(p, q, r, mat, seg=8, r2){
  const d = q.clone().sub(p), len = d.length();
  const m = add(cyl(r2===undefined?r:r2, r, len, seg), mat);
  m.position.copy(p).add(q).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize());
  return m;
}
const sides = [1, -1];

// ================================================================ FOREBODY (radome + cockpit section)
const FX  = [9.45, 9.15, 8.6, 7.9, 7.1, 6.3, 5.5, 4.7, 3.9, 3.1, 2.4];
const FYT = [2.05, 2.19, 2.37, 2.54, 2.65, 2.70, 2.72, 2.73, 2.73, 2.72, 2.70];
const FYC = [2.04, 2.03, 2.01, 1.99, 1.97, 1.95, 1.94, 1.93, 1.92, 1.92, 1.92];
const FZC = [0.01, 0.15, 0.37, 0.57, 0.74, 0.84, 0.88, 0.88, 0.86, 0.80, 0.70];
const FYB = [2.03, 1.91, 1.75, 1.61, 1.51, 1.46, 1.43, 1.41, 1.40, 1.40, 1.40];
function foreHalf(x){
  const yT = interp(FX,FYT,x), yC = interp(FX,FYC,x), zC = interp(FX,FZC,x), yB = interp(FX,FYB,x);
  return [[0,yT],[0.36*zC,yT-0.012],[0.64*zC,yT-0.05],[0.88*zC,yC+0.42*(yT-yC)],[zC,yC],[0.86*zC,yC-0.42*(yC-yB)],[0.5*zC,yB+0.09*(yC-yB)],[0,yB]];
}
const foreStations = [9.45,9.3,9.1,8.85,8.6,8.3,8.0,7.7,7.4,7.1,6.8,6.5,6.2,5.9,5.6,5.3,5.0,4.7,4.4,4.1,3.8,3.5,3.2,2.9,2.6];
const FR = foreStations.map(x => densify(ringFromHalf(x, foreHalf(x)), 2));   // 28-point rings
// radome (front 2.4 m) in one tone, rest panelled
skin(FR, [0,4,7], range(0,28,7), () => 0x6f747a, 'radome');
skin(FR, range(7,24,3), range(0,28,2), camoHex, 'fore');
add(capGeo(FR[0]), greyM);

// ================================================================ CENTRE / AFT FUSELAGE (wide blended body)
const MX  = [4.9, 4.2, 3.6, 2.8, 2.0, 1.0, 0.0, -1.0, -2.0, -3.0, -4.0, -5.0, -6.0, -6.8, -7.45];
const MYT = [2.66,2.79,2.86,2.83,2.79,2.74,2.70,2.66,2.62,2.57,2.51,2.44,2.36,2.28,2.20];
const MZS = [0.25,0.45,0.55,0.60,0.62,0.62,0.62,0.62,0.62,0.62,0.62,0.60,0.56,0.50,0.45];
const MZU = [0.55,1.20,1.50,1.68,1.76,1.80,1.80,1.80,1.78,1.74,1.68,1.60,1.48,1.36,1.25];
const MYU = [2.62,2.55,2.51,2.48,2.44,2.42,2.40,2.38,2.37,2.35,2.32,2.28,2.22,2.16,2.12];
const MZW = [0.66,1.80,1.92,1.98,2.04,2.22,2.28,2.28,2.25,2.18,2.08,1.95,1.75,1.55,1.40];
const MYW = [2.45,2.37,2.37,2.34,2.10,2.02,1.99,1.98,1.98,1.98,1.98,1.98,1.96,1.92,1.90];
const MZL = [0.62,0.88,0.88,0.88,1.52,1.72,1.88,1.88,1.85,1.78,1.68,1.55,1.40,1.28,1.18];
const MYL = [2.00,2.45,2.44,2.41,1.42,1.32,1.28,1.28,1.29,1.32,1.37,1.44,1.52,1.58,1.62];
const MZB = [0.30,0.84,0.84,0.88,1.00,1.05,1.08,1.08,1.06,1.02,0.98,0.92,0.85,0.78,0.72];
const MYB = [1.50,1.42,1.38,1.33,1.28,1.22,1.19,1.18,1.19,1.22,1.28,1.36,1.46,1.55,1.62];
function midHalf(x){
  const f = a => interp(MX, a, x);
  const yT = f(MYT), zS = f(MZS), zU = f(MZU), yU = f(MYU), zW = f(MZW), yW = f(MYW), zL = f(MZL), yL = f(MYL), zB = f(MZB), yB = f(MYB);
  return [[0,yT],[zS,yT-0.06],[zU,yU],[zW,yW],[zL,yL],[zB,yB],[0,yB]];
}
const midStations = range(0, 41).map(i => 4.9 - i*(12.35/41));
const MR = midStations.map(x => densify(ringFromHalf(x, midHalf(x)), 2));   // 24-point rings
skin(MR, range(0,41,2), range(0,24,2), camoHex, 'fuselage');
add(capGeo(MR[MR.length-1]), greyDM);

// surface height helpers on the centre body (upper and lower)
function halfY(H, z, upper){
  let iw = 0; H.forEach((p,i) => { if(p[0] > H[iw][0]) iw = i; });
  const seg = upper ? H.slice(0, iw+1) : H.slice(iw).reverse();
  const az = Math.abs(z);
  for(let i=0;i<seg.length-1;i++){
    const [z0,y0] = seg[i], [z1,y1] = seg[i+1];
    if(az >= Math.min(z0,z1) && az <= Math.max(z0,z1)) return z1===z0 ? Math.max(y0,y1) : y0 + (y1-y0)*(az-z0)/(z1-z0);
  }
  return seg[seg.length-1][1];
}
const topY = (x,z) => halfY(midHalf(x), z, true);
const botY = (x,z) => halfY(midHalf(x), z, false);
const foreTop = (x,z) => halfY(foreHalf(x), z, true);
const foreBot = (x,z) => halfY(foreHalf(x), z, false);

// ================================================================ CARET INTAKES
function intakeRing(x, zo, slant){
  const H = [[0.92,2.52],[zo,2.36],[zo-0.22,1.36],[0.92,1.34]];
  return H.map(([z,y]) => V3(slant ? 4.75 - 0.55*(z-0.92) - 0.45*(2.52-y) : x, y, z));
}
sides.forEach(s => {
  const mir = r => r.map(p => V3(p.x, p.y, p.z*s));
  const rings = [intakeRing(0,1.80,true), intakeRing(3.5,1.88), intakeRing(2.7,1.94), intakeRing(1.9,1.99), intakeRing(1.0,2.03), intakeRing(-0.2,2.05)].map(r => densify(mir(r), 3));
  skin(rings, [0,1,2,3,4,5], range(0,12,1), camoHex, 'intake');
  // dark duct lining set just inside the lip
  const lip = rings[0], c = V3(); lip.forEach(p => c.add(p)); c.multiplyScalar(1/lip.length);
  const inner0 = lip.map(p => p.clone().lerp(c, 0.07).add(V3(-0.04,0,0)));
  const inner1 = inner0.map(p => V3(2.7, p.y*0.93 + c.y*0.07, p.z*0.93 + c.z*0.07));
  add(patchGeo([inner0, inner1], 0, 1, 0, inner0.length), intakeM).name = 'duct';
  add(capGeo(inner1), intakeM).name = 'ductEnd';
  // lip edge strips (sharp painted lips)
  for(let j=0;j<lip.length;j++) strip(lip[j], lip[(j+1)%lip.length], 0.05, 0.03, greyDM, V3(1,0,0));
});

// ================================================================ WINGS (42° LE, -17° TE, slight anhedral)
const AF = [0, .03, .1, .2, .32, .45, .58, .7, .8, .9, 1];
const thick = c => (2.598*Math.sqrt(c)*(1-c)) + 0.02;
function airfoil(xLE, xTE, y, z, th, lowerK = 0.75){
  const up = AF.map(c => V3(lerp(xLE, xTE, c), y + th*thick(c), z));
  const lo = AF.slice(1, -1).reverse().map(c => V3(lerp(xLE, xTE, c), y - th*thick(c)*lowerK, z));
  return up.concat(lo);   // 20 points: 0..10 upper LE→TE, 11..19 lower TE→LE
}
// generic aerofoil loft in an arbitrary plane: span along 'sv', thickness along 'nv'
function wingSet(stations){ return stations.map(st => airfoil(st.xLE, st.xTE, st.y, st.z, st.t)); }
const WING = { zR:1.9, zT:6.78, xLER:2.37, xTER:-5.21, xLET:-2.11, xTET:-3.71, yR:1.99, yT:1.71, tR:0.15, tT:0.035 };
function wingStation(z){
  const t = (z - WING.zR)/(WING.zT - WING.zR);
  return { z, xLE: lerp(WING.xLER, WING.xLET, t), xTE: lerp(WING.xTER, WING.xTET, t), y: lerp(WING.yR, WING.yT, t), t: lerp(WING.tR, WING.tT, t) };
}
const wingZ = [1.9, 2.35, 2.9, 3.45, 4.0, 4.55, 5.1, 5.65, 6.2, 6.78];
const wingCols = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];   // panels split at chord .1/.32/.58/.8
sides.forEach(s => {
  const W = wingZ.map(z => { const st = wingStation(z); return airfoil(st.xLE, st.xTE, st.y, z*s, st.t); });
  skin(W, range(0,9,1), wingCols, camoHex, 'wing');
  add(capGeo(W[W.length-1]), greyM).name = 'wingtip';
});

// ================================================================ TAIL BOOMS, STABILATORS, CANTED FINS
const BX = [-4.4, -5.0, -6.0, -7.0, -7.8, -8.4, -8.8];
const BW = [0.05, 0.16, 0.22, 0.22, 0.20, 0.14, 0.05];
const BT = [2.10, 2.26, 2.29, 2.27, 2.24, 2.17, 2.06];
const BB = [1.95, 1.80, 1.76, 1.76, 1.78, 1.86, 1.98];
sides.forEach(s => {
  const rings = range(0, 12).map(i => {
    const x = -4.4 - i*(4.4/12);
    const w = interp(BX,BW,x), yt = interp(BT.map((v,k)=>BX[k]),BT,x), yb = interp(BX,BB,x), zc = 1.55*s;
    const H = [[0,yt],[w*0.7,yt-0.02],[w,lerp(yt,yb,0.3)],[w,lerp(yt,yb,0.7)],[w*0.7,yb+0.02],[0,yb]];
    return densify(H.map(([z,y]) => V3(x,y,zc+z)).concat(H.slice(1,-1).reverse().map(([z,y]) => V3(x,y,zc-z))), 1);
  });
  skin(rings, range(0,12,2), range(0,10,1), camoHex, 'boom');
  add(capGeo(rings[rings.length-1]), greyDM);
});
// stabilators
const STAB = { zR:1.55, zT:4.43, xLER:-5.5, xTER:-8.75, xLET:-8.05, xTET:-9.45, y:1.98, tR:0.11, tT:0.03 };
const stabZ = [1.55, 2.1, 2.7, 3.3, 3.9, 4.43];
sides.forEach(s => {
  const W = stabZ.map(z => { const t = (z-STAB.zR)/(STAB.zT-STAB.zR); return airfoil(lerp(STAB.xLER,STAB.xLET,t), lerp(STAB.xTER,STAB.xTET,t), STAB.y, z*s, lerp(STAB.tR,STAB.tT,t), 1); });
  skin(W, range(0,5,1), [0,4,8,10,12,16,20], camoHex, 'stab');
  add(capGeo(W[W.length-1]), greyM);
});
// vertical fins, canted 28° outward
const CANT = 28*Math.PI/180;
const FIN = { base: 2.16, len: 3.30, xLER:-4.30, xTER:-8.05, xLET:-5.75, xTET:-7.10, tR:0.13, tT:0.04 };
function finFrame(s){ return { sv: V3(0, Math.cos(CANT), Math.sin(CANT)*s), nv: V3(0, -Math.sin(CANT), Math.cos(CANT)*s), o: V3(0, FIN.base, 1.55*s) }; }
function finRing(s, u){ // u along span 0..1
  const F = finFrame(s), t = u, xL = lerp(FIN.xLER, FIN.xLET, t), xT = lerp(FIN.xTER, FIN.xTET, t), th = lerp(FIN.tR, FIN.tT, t);
  const base = F.o.clone().add(F.sv.clone().multiplyScalar(u*FIN.len));
  const up = AF.map(c => base.clone().add(V3(lerp(xL,xT,c),0,0)).add(F.nv.clone().multiplyScalar(th*thick(c))));
  const lo = AF.slice(1,-1).reverse().map(c => base.clone().add(V3(lerp(xL,xT,c),0,0)).add(F.nv.clone().multiplyScalar(-th*thick(c))));
  return up.concat(lo);
}
const finU = [0, 0.18, 0.36, 0.54, 0.72, 0.88, 1];
sides.forEach(s => {
  const W = finU.map(u => finRing(s, u));
  skin(W, range(0,6,1), [0,4,8,10,12,16,20], camoHex, 'fin');
  add(capGeo(W[W.length-1]), greyM).name = 'fintip';
});

// ================================================================ 2-D THRUST-VECTORING NOZZLES
sides.forEach(s => {
  const zc = 0.62*s;
  const ringAt = (x, hw, y0, y1) => densify([V3(x,y1,zc-hw), V3(x,y1,zc+hw), V3(x,y0,zc+hw), V3(x,y0,zc-hw)], 2);
  const R = [ringAt(-7.3,0.50,1.64,2.16), ringAt(-7.75,0.50,1.66,2.14), ringAt(-8.1,0.49,1.72,2.08), ringAt(-8.38,0.48,1.77,2.03)];
  skin(R, [0,1,2,3], range(0,8,1), (c,a) => a===0 ? 0x6a6e72 : 0x5d6063, 'nozzle');
  const inner = R[3].map(p => V3(-8.2, lerp(p.y, 1.9, 0.12), lerp(p.z, zc, 0.12)));
  add(patchGeo([R[3], inner], 0, 1, 0, 8), burnM);
  add(capGeo(inner), M(0x1d1c1b)).name = 'nozzleThroat';
});
// fairing between the nozzles
{
  const rings = [-7.2,-7.7,-8.15,-8.45].map((x,i) => { const w=[0.16,0.13,0.1,0.04][i], t=[2.1,2.06,2.0,1.94][i], b=[1.7,1.74,1.8,1.86][i];
    return densify([V3(x,t,-w),V3(x,t,w),V3(x,b,w),V3(x,b,-w)], 2); });
  skin(rings, [0,1,2,3], range(0,8,2), () => 0x6c7177, 'tailcone');
  add(capGeo(rings[3]), greyDM);
}

// ================================================================ CANOPY (single-piece, gold-tinted, frameless)
const CX = [7.15, 6.85, 6.5, 6.1, 5.6, 5.0, 4.5, 4.05, 3.7, 3.45];
const CT = [2.66, 2.88, 3.04, 3.17, 3.27, 3.31, 3.27, 3.17, 3.03, 2.90];
const CW = [0.08, 0.30, 0.43, 0.51, 0.55, 0.555, 0.53, 0.47, 0.40, 0.33];
const canopyRings = [];
{
  const stations = range(0, 24).map(i => 7.15 - i*(3.70/24));
  const NS = 14, pos = [], idx = [];
  stations.forEach(x => {
    const sill = interp(FX,FYT,x) - 0.012, top = interp(CX,CT,x), w = interp(CX,CW,x), h = Math.max(0.01, top - sill);
    const ring = [];
    for(let k=0;k<=NS;k++){ const a = Math.PI*k/NS; ring.push(V3(x, sill + h*Math.pow(Math.sin(a),0.8), w*Math.cos(a))); }
    canopyRings.push(ring); ring.forEach(p => pos.push(p.x,p.y,p.z));
  });
  for(let i=0;i<stations.length-1;i++) for(let k=0;k<NS;k++){ const a=i*(NS+1)+k, b=a+1, c=a+NS+1, d=c+1; idx.push(a,c,b, b,c,d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  add(g, canopyM).name = 'canopy';
}

// ================================================================ LANDING GEAR
function tyre(r, w, x, y, z, nTread){
  const pts = [];
  const rr = r*0.62;
  for(let k=0;k<=10;k++){ const a = -Math.PI/2 + Math.PI*k/10; pts.push(new THREE.Vector2(rr + (r-rr)*(0.55+0.45*Math.cos(a)) , (w/2)*Math.sin(a))); }
  const g = new THREE.LatheGeometry(pts, 28); g.rotateX(Math.PI/2);
  const t = add(g, rubberM, x, y, z); t.name = 'tyre';
  const hub = add(cyl(rr*0.98, rr*0.98, w*0.82, 20), wheelM, x, y, z); hub.rotation.x = Math.PI/2;
  const cap = add(cyl(rr*0.45, rr*0.55, w*0.92, 12), steelM, x, y, z); cap.rotation.x = Math.PI/2;
  for(let i=0;i<nTread;i++){
    const a = i/nTread*Math.PI*2;
    const tb = add(box(0.035, 0.018, w*0.7, 0), M(0x141414), x + Math.cos(a)*(r-0.004), y + Math.sin(a)*(r-0.004), z);
    tb.rotation.z = a; tb.name = 'tread';
  }
  return t;
}
// --- main gear (one per side, retracts forward into the lower fuselage)
sides.forEach(s => {
  const gx = -1.55, sz = 1.55*s, wz = 1.73*s, R = 0.47;
  const yTop = botY(gx, 1.55) + 0.02;
  tyre(R, 0.29, gx, R, wz, 30);
  rod(V3(gx, 0.78, sz), V3(gx, yTop, sz), 0.095, gearM, 12);                // oleo cylinder
  rod(V3(gx, R, sz), V3(gx, 0.86, sz), 0.065, chromeM, 10);                 // piston
  rod(V3(gx, R, sz), V3(gx, R, wz), 0.06, steelM, 10);                       // axle
  add(box(0.22, 0.2, 0.16), gearM, gx, R, sz);                               // axle yoke
  rod(V3(gx+0.05, 0.92, sz), V3(gx+1.05, botY(gx+1.05, 1.45)+0.02, 1.45*s), 0.05, gearM, 8);   // drag brace
  rod(V3(gx, 0.98, sz), V3(gx, botY(gx, 1.0)+0.02, 1.0*s), 0.045, gearM, 8); // side brace
  // torque links
  const l1 = add(box(0.26, 0.05, 0.06), gearM, gx+0.12, 0.72, sz); l1.rotation.z = 0.7;
  const l2 = add(box(0.26, 0.05, 0.06), gearM, gx+0.12, 0.58, sz); l2.rotation.z = -0.7;
});
// --- nose gear
{
  const nx = 5.05, R = 0.30, yTop = foreBot(nx, 0) + 0.02;
  tyre(R, 0.19, nx - 0.12, R, 0, 22);
  rod(V3(nx, 0.62, 0), V3(nx, yTop, 0), 0.075, gearM, 12);
  rod(V3(nx, 0.42, 0), V3(nx, 0.70, 0), 0.055, chromeM, 10);
  sides.forEach(s => { const f = add(box(0.34, 0.07, 0.04), gearM, nx-0.06, R+0.06, 0.13*s); f.rotation.z = 0.5; });   // fork arms
  rod(V3(nx-0.12, R, -0.15), V3(nx-0.12, R, 0.15), 0.035, steelM, 8);
  rod(V3(nx, 0.95, 0), V3(nx+0.9, foreBot(nx+0.9,0)+0.02, 0), 0.045, gearM, 8);    // drag brace
}
// ================================================================ SURFACE PLACEMENT (raycasts onto the skin)
K.root.updateMatrixWorld(true);
const RC = new THREE.Raycaster();
const BODY = [].concat(SK.fore, SK.radome, SK.fuselage, SK.intake, SK.boom, SK.tailcone);
const TOPS = BODY.concat(SK.wing, SK.stab);
function hit(o, d, list){
  RC.set(o, d.clone().normalize()); RC.far = 40;
  const h = RC.intersectObjects(list, false)[0]; if(!h) return null;
  const n = h.face.normal.clone(); if(n.dot(RC.ray.direction) > 0) n.negate();
  return {p:h.point.clone(), n};
}
const DOWN = V3(0,-1,0), UP = V3(0,1,0);
const onTop  = (x,z,list=TOPS) => hit(V3(x,9,z), DOWN, list);
const onBot  = (x,z,list=BODY) => hit(V3(x,-2,z), UP, list);
const onSide = (x,y,s,list=BODY) => hit(V3(x,y,9*s), V3(0,0,-s), list);
const fastM  = M(0x54585d, {roughness:0.7});
const lampM  = mats.lamp, navR = M(0xc8281e, {emissive:0x5a0a06}), navG = M(0x2cc04a, {emissive:0x0a4a14});
const formM  = M(0x9ccf8a, {emissive:0x16200f});
// strip lying on the skin between two hits
function seamOn(a, b, w=0.026, t=0.014, mat=seamM){
  if(!a || !b) return null;
  const n = a.n.clone().add(b.n).normalize();
  return strip(a.p.clone().addScaledVector(n, t*0.3), b.p.clone().addScaledVector(n, t*0.3), w, t, mat, n);
}
function edgePts(A, B, saw, tooth){
  const dx = B[0]-A[0], dz = B[1]-A[1], L = Math.hypot(dx,dz), pts = [];
  if(saw){
    const n = Math.max(1, Math.round(L/tooth)), px = -dz/L*tooth*0.42, pz = dx/L*tooth*0.42;
    for(let k=0;k<2*n;k++){ const f = k/(2*n); pts.push([A[0]+dx*f + (k%2?px:0), A[1]+dz*f + (k%2?pz:0)]); }
  } else {
    const n = Math.max(1, Math.round(L/0.45));
    for(let k=0;k<n;k++){ const f = k/n; pts.push([A[0]+dx*f, A[1]+dz*f]); }
  }
  return pts;
}
// access panel / door outline: sawtooth (RCS-treated) edges drawn as seams on the skin, with fastener rows
function sawPanel(poly, get, saw = [true,false,true,false], tooth = 0.36, fasten = 0.15){
  let pts = [];
  poly.forEach((A,i) => { pts = pts.concat(edgePts(A, poly[(i+1)%poly.length], saw===true || (saw && saw[i]), tooth)); });
  const H = pts.map(([x,z]) => get(x,z));
  for(let i=0;i<H.length;i++) seamOn(H[i], H[(i+1)%H.length]);
  if(fasten){
    const cx = poly.reduce((a,p)=>a+p[0],0)/poly.length, cz = poly.reduce((a,p)=>a+p[1],0)/poly.length;
    poly.forEach((A,i) => {
      const B = poly[(i+1)%poly.length], L = Math.hypot(B[0]-A[0], B[1]-A[1]), n = Math.max(1, Math.floor(L/fasten));
      for(let k=1;k<n;k++){
        let x = lerp(A[0],B[0],k/n), z = lerp(A[1],B[1],k/n);
        const d = Math.hypot(cx-x, cz-z); x += (cx-x)/d*0.085; z += (cz-z)/d*0.085;
        const h = get(x,z); if(!h) continue;
        const f = add(cyl(0.02,0.02,0.012,6), fastM); f.position.copy(h.p).addScaledVector(h.n, 0.004);
        f.quaternion.setFromUnitVectors(UP, h.n); f.name = 'fastener';
      }
    });
  }
}
const mirP = (poly, s) => poly.map(([x,z]) => [x, z*s]);

// --- upper access panels and doors (mirrored)
const TOP_PANELS = [
  [[1.65,0.14],[1.65,0.95],[0.25,0.95],[0.25,0.14]],
  [[-0.05,0.14],[-0.05,0.95],[-1.85,0.95],[-1.85,0.14]],
  [[-2.15,0.18],[-2.15,1.05],[-3.85,1.05],[-3.85,0.18]],
  [[-4.25,0.18],[-4.25,0.98],[-5.95,0.98],[-5.95,0.18]],
  [[1.3,1.12],[1.3,1.62],[0.05,1.72],[0.05,1.12]],
  [[-0.25,1.18],[-0.25,1.72],[-2.0,1.72],[-2.0,1.18]],
  [[-0.15,2.75],[-0.85,3.45],[-1.75,3.45],[-1.05,2.75]],
  [[-1.0,3.85],[-1.55,4.4],[-2.3,4.4],[-1.75,3.85]],
  [[-2.55,2.75],[-2.95,3.15],[-3.7,3.15],[-3.3,2.75]],
  [[-6.25,0.18],[-6.25,0.92],[-7.15,0.86],[-7.15,0.18]],
];
sides.forEach(s => TOP_PANELS.forEach(P => sawPanel(mirP(P,s), (x,z) => onTop(x,z))));
// air-refuelling receptacle door on the spine behind the canopy
sawPanel([[3.12,0.22],[3.12,-0.22],[2.5,-0.22],[2.5,0.22]], (x,z) => onTop(x,z), [true,false,true,false], 0.22, 0.12);
{ const h = onTop(2.81, 0); const d = add(box(0.36,0.03,0.2,0.01), greyDM); d.position.copy(h.p).addScaledVector(h.n,0.008); }
// M61A2 gun port door on the right wing root
sawPanel([[1.55,1.82],[1.55,2.12],[0.35,2.2],[0.35,1.86]], (x,z) => onTop(x,z), [true,false,true,false], 0.3, 0.14);

// --- lower doors: main weapons bay (4 doors), side bays in the intake flanks, engine panels
sides.forEach(s => {
  sawPanel(mirP([[1.45,0.04],[1.45,0.97],[-3.05,0.97],[-3.05,0.04]], s), (x,z) => onBot(x,z), [true,false,true,false], 0.4, 0.2);
  sawPanel(mirP([[1.45,0.5],[-3.05,0.5]], s).concat(), (x,z) => onBot(x,z), false, 0.24, 0);
  sawPanel(mirP([[2.35,1.22],[2.35,1.66],[0.65,1.76],[0.65,1.28]], s), (x,z) => onBot(x,z), [true,false,true,false], 0.36, 0.18);
  sawPanel(mirP([[-3.45,0.2],[-3.45,0.92],[-5.45,0.84],[-5.45,0.2]], s), (x,z) => onBot(x,z), [true,false,true,false], 0.36, 0.2);
});

// ================================================================ CONTROL SURFACE HINGE LINES
sides.forEach(s => {
  const P = (z, c, up) => { const st = wingStation(z); return V3(lerp(st.xLE, st.xTE, c), st.y + (up ? 1 : -0.75)*st.t*thick(c) + (up ? 0.005 : -0.005), z*s); };
  const segs = (c, z0, z1, n, up) => { for(let k=0;k<n;k++) strip(P(lerp(z0,z1,k/n),c,up), P(lerp(z0,z1,(k+1)/n),c,up), 0.026, 0.012, seamM, UP); };
  const chord = (z, c0, c1, n, up) => { for(let k=0;k<n;k++) strip(P(z,lerp(c0,c1,k/n),up), P(z,lerp(c0,c1,(k+1)/n),up), 0.026, 0.012, seamM, UP); };
  [true,false].forEach(up => {
    segs(0.12, 2.65, 6.55, 7, up);          // leading-edge flap
    segs(0.80, 2.35, 4.3, 4, up);           // flaperon
    segs(0.80, 4.42, 6.45, 4, up);          // aileron
    chord(2.35, 0.8, 1, 2, up); chord(4.3, 0.8, 1, 2, up); chord(4.42, 0.8, 1, 2, up); chord(6.45, 0.8, 1, 2, up);
    chord(2.65, 0, 0.12, 1, up);
  });
  // rudder outline on both faces of each fin
  const F = finFrame(s);
  [1,-1].forEach(side => {
    const idx = c => side > 0 ? c : 20 - c;
    const fp = (u, ci) => finRing(s, u)[idx(ci)].clone().addScaledVector(F.nv, side*0.006);
    const nrm = F.nv.clone().multiplyScalar(side);
    for(let k=0;k<4;k++){ const u0 = 0.04 + k*0.15, u1 = u0 + 0.15; strip(fp(u0,7), fp(u1,7), 0.026, 0.012, seamM, nrm); }
    strip(fp(0.64,7), fp(0.64,8), 0.026, 0.012, seamM, nrm); strip(fp(0.64,8), fp(0.64,9), 0.026, 0.012, seamM, nrm); strip(fp(0.64,9), fp(0.64,10), 0.026, 0.012, seamM, nrm);
  });
});

// ================================================================ CANOPY FRAME AND SILLS
{
  const NS = canopyRings[0].length - 1;
  const bow = canopyRings[21], cx = bow[0].x, base = interp(FX,FYT,cx);
  for(let k=0;k<NS;k++){
    const a = bow[k], b = bow[k+1], mid = a.clone().add(b).multiplyScalar(0.5), n = V3(0, mid.y - base + 0.05, mid.z).normalize();
    strip(a.clone().addScaledVector(n,0.012), b.clone().addScaledVector(n,0.012), 0.09, 0.045, greyDM, n).name = 'canopyBow';
  }
  sides.forEach(s => {
    const k = s > 0 ? 0 : NS;
    for(let i=0;i<canopyRings.length-1;i++){
      const a = canopyRings[i][k], b = canopyRings[i+1][k];
      strip(a.clone().add(V3(0,0.01,0)), b.clone().add(V3(0,0.01,0)), 0.07, 0.035, greyDM, V3(0,1,0.6*s).normalize()).name = 'canopySill';
    }
  });
  // canopy hinge / actuator fairing behind the bow
  const h = onTop(3.35, 0, BODY); const f = add(box(0.5,0.08,0.3,0.03), greyDM); f.position.copy(h.p).add(V3(0,0.03,0));
}

// ================================================================ NOZZLE DETAIL
sides.forEach(s => {
  const zc = 0.62*s;
  [1,-1].forEach(side => {
    extrude([[-7.25,1.6],[-7.25,2.2],[-8.0,2.2],[-8.3,1.6]], 0.04, nozM, zc + side*0.515).name = 'nozzleWall';
    // actuator fairings on the upper and lower flaps
    const a = add(box(0.8,0.07,0.1,0.02), nozM, -7.65, 2.16, zc + side*0.3); a.rotation.z = 0.045;
    const b = add(box(0.8,0.07,0.1,0.02), nozM, -7.65, 1.64, zc + side*0.3); b.rotation.z = -0.045;
  });
  // serrated trailing edges on the upper and lower flaps
  for(let k=0;k<4;k++){
    const z0 = zc - 0.48 + k*0.24;
    plate([[-8.36,z0],[-8.36,z0+0.24],[-8.52,z0+0.12]], 2.005, 2.035, nozM, undefined, 0.005).name = 'nozzleTooth';
    plate([[-8.36,z0],[-8.36,z0+0.24],[-8.52,z0+0.12]], 1.765, 1.795, nozM, undefined, 0.005).name = 'nozzleTooth';
  }
  // flame-holder / vane ribs inside the throat
  for(let k=0;k<3;k++) add(box(0.08, 0.025, 0.9, 0), M(0x2a2826), -8.15, 1.83 + k*0.07, zc);
});

// ================================================================ GEAR DOORS AND BAYS
const zigY = (x0, x1, yb, n, amp) => { const pts = []; for(let k=0;k<=2*n;k++) pts.push([lerp(x1,x0,k/(2*n)), yb + (k%2 ? -amp : 0)]); return pts; };
sides.forEach(s => {
  const zD = 2.03*s, h = onBot(-1.5, zD), yT = (h ? h.p.y : 1.5) + 0.06;
  extrude([[-0.6,yT],[-2.4,yT]].concat(zigY(-0.6,-2.4,0.82,5,0.12)), 0.045, greyM, zD).name = 'mainGearDoor';
  rod(V3(-1.2, 1.1, zD - 0.03*s), V3(-1.2, botY(-1.2,1.85)+0.02, 1.85*s), 0.025, gearM, 6);
  for(const hx of [-0.9,-1.5,-2.1]){ const hb = add(box(0.1,0.08,0.08,0.01), steelM, hx, yT-0.05, zD - 0.05*s); }
  // dark gear well
  const wy = botY(-1.45, 1.45);
  const well = add(box(1.8, 0.03, 0.72, 0), darkM, -1.45, wy - 0.006, 1.47*s); well.rotation.x = -0.12*s;
});
{
  const yb = foreBot(5.1, 0.29);
  sides.forEach(s => {
    extrude([[4.32,yb+0.05],[5.88,yb+0.05]].concat(zigY(4.32,5.88,1.0,4,0.1)), 0.035, greyM, 0.29*s).name = 'noseGearDoor';
    rod(V3(5.4, 1.12, 0.27*s), V3(5.4, foreBot(5.4,0.15)+0.02, 0.15*s), 0.02, gearM, 6);
  });
  add(box(1.56, 0.03, 0.54, 0), darkM, 5.1, foreBot(5.1,0) - 0.008, 0);
}

// ================================================================ MARKINGS: team-colour bands
function teamBand(segs, getHit, w){
  segs.forEach(([x0,x1]) => {
    const n = 3; let prev = getHit(x0);
    for(let k=1;k<=n;k++){ const cur = getHit(lerp(x0,x1,k/n)); if(prev && cur){ const m = seamOn(prev, cur, w, 0.02, team); if(m) m.name = 'teamBand'; } prev = cur; }
  });
}
sides.forEach(s => {
  teamBand([[8.15,7.55],[7.4,6.8],[6.65,6.05],[5.9,5.3]], x => onSide(x, 2.13, s, SK.fore.concat(SK.radome)), 0.17);
  teamBand([[3.8,3.3],[3.15,2.65],[2.5,2.0]], x => onSide(x, 1.92, s, SK.intake.concat(SK.fuselage)), 0.2);
  teamBand([[-5.75,-6.3],[-6.45,-7.0],[-7.15,-7.7],[-7.85,-8.35]], x => onSide(x, 2.19, s, SK.boom), 0.11);
  // fin bands, both faces of each canted fin
  const F = finFrame(s), r0 = finRing(s, 0.58), r1 = finRing(s, 0.7);
  [1,-1].forEach(side => {
    const sel = j => side > 0 ? j : (20 - j) % 20;
    const R0 = [], R1 = [];
    for(let c=0;c<=10;c++){ R0.push(r0[sel(c)].clone().addScaledVector(F.nv, side*0.012)); R1.push(r1[sel(c)].clone().addScaledVector(F.nv, side*0.012)); }
    const pos = []; for(let c=0;c<10;c++) pushQ(pos, R0[c], R0[c+1], R1[c+1], R1[c]);
    const g = triGeo(pos), p = g.attributes.position, out = F.nv.clone().multiplyScalar(side);
    // make every triangle face outward (team material is single-sided)
    for(let f=0; f<p.count; f+=3){
      const a = V3(p.getX(f),p.getY(f),p.getZ(f)), b = V3(p.getX(f+1),p.getY(f+1),p.getZ(f+1)), c = V3(p.getX(f+2),p.getY(f+2),p.getZ(f+2));
      if(b.clone().sub(a).cross(c.clone().sub(a)).dot(out) < 0){ p.setXYZ(f+1, c.x,c.y,c.z); p.setXYZ(f+2, b.x,b.y,b.z); }
    }
    g.computeVertexNormals();
    add(g, team).name = 'finBand';
  });
});

// ================================================================ INTAKE BYPASS LOUVRES (upper intake shoulders)
const louvM = M(0x2f3236);
sides.forEach(s => {
  sawPanel(mirP([[3.32,0.72],[3.32,1.44],[2.28,1.56],[2.28,0.72]], s), (x,z) => onTop(x,z, BODY), [true,false,true,false], 0.3, 0.15);
  for(let k=0;k<10;k++){
    const x = 3.16 - k*0.09;
    const a = onTop(x, 0.86*s, BODY), b = onTop(x, 1.36*s, BODY);
    if(a && b){ const m = seamOn(a, b, 0.045, 0.012, louvM); if(m) m.name = 'louvre'; }
  }
});

// ================================================================ LEADING-EDGE TREATMENT STRIPS
const edgeM = M(0x5a5f65, {roughness:0.7});
sides.forEach(s => {
  for(let i=0;i<wingZ.length-1;i++){
    const a = wingStation(wingZ[i]), b = wingStation(wingZ[i+1]);
    if(wingZ[i+1] < 2.4) continue;
    strip(V3(a.xLE, a.y, a.z*s), V3(b.xLE, b.y, b.z*s), 0.05, 0.04, edgeM, UP).name = 'leStrip';
  }
  for(let i=0;i<stabZ.length-1;i++){
    const t0 = (stabZ[i]-STAB.zR)/(STAB.zT-STAB.zR), t1 = (stabZ[i+1]-STAB.zR)/(STAB.zT-STAB.zR);
    if(stabZ[i+1] < 2.2) continue;
    strip(V3(lerp(STAB.xLER,STAB.xLET,t0), STAB.y, stabZ[i]*s), V3(lerp(STAB.xLER,STAB.xLET,t1), STAB.y, stabZ[i+1]*s), 0.04, 0.035, edgeM, UP).name = 'leStrip';
  }
  const F = finFrame(s);
  for(let i=0;i<finU.length-1;i++){
    if(finU[i+1] < 0.2) continue;
    strip(finRing(s, finU[i])[0], finRing(s, finU[i+1])[0], 0.045, 0.04, edgeM, F.nv).name = 'leStrip';
  }
});

// ================================================================ STATIC DISCHARGERS
function discharger(p){ const b = add(cyl(0.022,0.022,0.06,6), steelM); b.position.copy(p); b.rotation.z = Math.PI/2; rod(p, p.clone().add(V3(-0.2,0,0)), 0.008, darkM, 5).name = 'discharger'; }
sides.forEach(s => {
  [5.3, 5.8, 6.3, 6.7].forEach(z => { const st = wingStation(z); discharger(V3(st.xTE, st.y, z*s)); });
  [2.6, 3.0, 3.4].forEach(z => { const t = (z-STAB.zR)/(STAB.zT-STAB.zR); discharger(V3(lerp(STAB.xTER,STAB.xTET,t), STAB.y, z*s)); });
  [0.78, 0.92].forEach(u => discharger(finRing(s, u)[10]));
});

// ================================================================ LIGHTS, ANTENNAS, AIR-DATA PORTS
sides.forEach(s => {
  // wingtip navigation lights (red port / green starboard)
  const st = wingStation(6.72), nl = add(box(0.16, 0.05, 0.05, 0.01), s > 0 ? navG : navR, st.xLE - 0.12, st.y + 0.01, 6.72*s);
  nl.name = 'navLight';
  // electroluminescent formation strips: forebody, fin tips, wingtips
  { const a = onSide(6.35, 2.38, s, SK.fore), b = onSide(5.75, 2.38, s, SK.fore); const m = seamOn(a, b, 0.05, 0.012, formM); if(m) m.name = 'formLight'; }
  const F = finFrame(s), fr = finRing(s, 0.88);
  strip(fr[3].clone().addScaledVector(F.nv, 0.008), fr[6].clone().addScaledVector(F.nv, 0.008), 0.06, 0.012, formM, F.nv).name = 'formLight';
  const wa = wingStation(6.5);
  strip(V3(lerp(wa.xLE,wa.xTE,0.3), wa.y + wa.t*thick(0.3) + 0.004, 6.5*s), V3(lerp(wa.xLE,wa.xTE,0.65), wa.y + wa.t*thick(0.65) + 0.004, 6.5*s), 0.06, 0.012, formM, UP).name = 'formLight';
  // flush air-data ports on the radome sides
  [8.95, 8.75, 8.55].forEach((x,i) => {
    const h = onSide(x, 2.06 + i*0.03, s, SK.radome.concat(SK.fore)); if(!h) return;
    const d = add(cyl(0.035,0.035,0.02,8), steelM); d.position.copy(h.p).addScaledVector(h.n, 0.006); d.quaternion.setFromUnitVectors(UP, h.n); d.name = 'airDataPort';
  });
  // boom tail lights and fuel-dump outlets
  const tl = add(box(0.1, 0.06, 0.06, 0.01), lampM, -8.78, 2.02, 1.55*s); tl.name = 'tailLight';
  rod(V3(-8.6, 1.98, 1.55*s), V3(-8.95, 1.98, 1.55*s), 0.025, steelM, 6).name = 'fuelDump';
});
function blade(x, z, h, len, under){
  const hp = under ? onBot(x, z) : onTop(x, z, BODY); if(!hp) return;
  const sgn = under ? -1 : 1;
  const base = add(box(len + 0.1, 0.025, 0.1, 0.008), greyDM); base.position.copy(hp.p).addScaledVector(hp.n, 0.006); base.quaternion.setFromUnitVectors(UP, hp.n);
  const pr = [[len/2, 0],[-len/2, 0],[-len/2 + 0.08, sgn*h],[len/2 - 0.1, sgn*h]];
  const b = extrude(pr, 0.025, greyDM, hp.p.z, undefined, 0.006); b.position.x = hp.p.x; b.position.y = hp.p.y + sgn*0.01; b.name = 'antenna';
}
blade(-0.9, 0, 0.2, 0.36, false); blade(-3.3, 0, 0.16, 0.3, false); blade(1.7, 0, 0.13, 0.26, false);
blade(2.6, 0, 0.22, 0.38, true); blade(-3.6, 0, 0.18, 0.32, true);
{ // anti-collision beacons
  const t = onTop(-4.9, 0, BODY), b = onBot(2.05, 0);
  const l1 = add(cyl(0.05,0.07,0.06,10), navR); l1.position.copy(t.p).add(V3(0,0.025,0)); l1.name = 'beacon';
  const l2 = add(cyl(0.07,0.05,0.06,10), navR); l2.position.copy(b.p).add(V3(0,-0.025,0)); l2.name = 'beacon';
}

// ================================================================ LANDING GEAR DETAIL
const brakeM = M(0x2d2d2d);
sides.forEach(s => {
  const gx = -1.55, sz = 1.55*s, wz = 1.73*s, R = 0.47;
  rod(V3(gx, 1.04, sz), V3(gx - 0.8, botY(gx-0.8, 1.25)+0.02, 1.25*s), 0.04, gearM, 8).name = 'retractActuator';
  rod(V3(gx - 0.1, 0.6, sz + 0.06*s), V3(gx - 0.1, botY(gx,1.6)-0.02, sz + 0.06*s), 0.012, brakeM, 5).name = 'brakeLine';
  add(cyl(0.12, 0.12, 0.05, 8), gearM, gx, 1.0, sz).name = 'strutCollar';
  // hub bolts on the outboard face
  for(let k=0;k<8;k++){ const a = k/8*Math.PI*2; const b = add(cyl(0.018,0.018,0.03,6), steelM, gx + Math.cos(a)*0.17, R + Math.sin(a)*0.17, wz + 0.125*s); b.rotation.x = Math.PI/2; b.name = 'hubBolt'; }
  const brk = add(cyl(0.22, 0.22, 0.04, 14), brakeM, gx, R, wz - 0.13*s); brk.rotation.x = Math.PI/2; brk.name = 'brake';
});
{
  const nx = 5.05;
  const hs = add(box(0.12, 0.1, 0.2, 0.02), gearM, nx + 0.1, 0.92, 0); hs.name = 'lightBracket';
  [-0.055, 0.055].forEach(z => { const l = add(cyl(0.045,0.045,0.03,10), lampM, nx + 0.17, 0.92, z); l.rotation.z = Math.PI/2; l.name = 'landingLight'; });
  add(cyl(0.1,0.1,0.06,10), gearM, nx, 1.08, 0).name = 'steeringCollar';
  rod(V3(nx, 1.1, 0.09), V3(nx - 0.35, foreBot(nx-0.35, 0.1)+0.02, 0.1), 0.025, gearM, 6).name = 'steeringActuator';
  sides.forEach(s => { const n = add(cyl(0.035,0.035,0.03,6), steelM, nx - 0.12, 0.3, 0.155*s); n.rotation.x = Math.PI/2; });
}

// ================================================================ GROUND EQUIPMENT: boarding ladder and wheel chocks
const yellowM = M(0xd9b432, {roughness:0.7}), ladM = M(0xa8adb2, {roughness:0.5, metalness:0.4});
{
  const rails = [5.92, 5.48].map(x => {
    const top = onSide(x, 2.52, -1, SK.fore);
    return { top: top.p.clone().add(V3(0, 0, -0.03)), bot: V3(x, 0.05, -1.5) };
  });
  rails.forEach(r => {
    rod(r.bot, r.top, 0.022, ladM, 8).name = 'ladderRail';
    const hook = add(box(0.06, 0.12, 0.12, 0.01), darkM); hook.position.copy(r.top).add(V3(0, 0.05, 0.04)); hook.name = 'ladderHook';
    add(box(0.12, 0.05, 0.16, 0.01), rubberM, r.bot.x, 0.025, -1.5).name = 'ladderFoot';
  });
  for(let k=1;k<=8;k++){
    const t = k/9, a = rails[0].bot.clone().lerp(rails[0].top, t), b = rails[1].bot.clone().lerp(rails[1].top, t);
    const rung = strip(a, b, 0.09, 0.025, ladM, V3(0, 1, 0)); rung.name = 'ladderRung';
  }
  const pad = rails[0].top.clone().lerp(rails[1].top, 0.5); const pd = add(box(0.5, 0.06, 0.08, 0.02), rubberM); pd.position.copy(pad).add(V3(0,-0.04,0.01)); pd.name = 'ladderPad';
}
function chocks(x, z, r, wHalf){
  const d0 = 0.42*r, d1 = 0.78*r, h = 0.34*r;
  [1,-1].forEach(dir => {
    const prof = dir > 0 ? [[x+d0,0],[x+d0+0.26,0],[x+d0+0.26,h],[x+d1,h]] : [[x-d0,0],[x-d1,h],[x-d0-0.26,h],[x-d0-0.26,0]];
    extrude(prof, wHalf*2 + 0.14, yellowM, z, undefined, 0.01).name = 'chock';
  });
  rod(V3(x - d0 - 0.13, 0.04, z + (wHalf + 0.05)), V3(x + d0 + 0.13, 0.04, z + (wHalf + 0.05)), 0.015, M(0xcfc8b0), 5).name = 'chockRope';
}
sides.forEach(s => chocks(-1.55, 1.73*s, 0.47, 0.145));
chocks(5.05 - 0.12, 0, 0.30, 0.095);

// ================================================================ MORE ACCESS PANELS: wing undersides, stabilators, fins
sides.forEach(s => {
  const WB = (x,z) => onBot(x, z, SK.wing), WT = (x,z) => onTop(x, z, SK.stab);
  [[[0.6,2.6],[-0.3,3.5],[-1.3,3.5],[-0.4,2.6]], [[-1.1,3.9],[-1.75,4.55],[-2.5,4.55],[-1.85,3.9]], [[-2.6,2.7],[-3.0,3.1],[-3.85,3.1],[-3.45,2.7]]]
    .forEach(P => sawPanel(mirP(P, s), WB, [true,false,true,false], 0.32, 0.16));
  sawPanel(mirP([[-6.35,2.0],[-6.75,2.45],[-7.6,2.45],[-7.2,2.0]], s), WT, [true,false,true,false], 0.3, 0.15);
  // fins: two panels on each face
  const F = finFrame(s);
  const finPt = (u, c, side) => {
    const xL = lerp(FIN.xLER, FIN.xLET, u), xT = lerp(FIN.xTER, FIN.xTET, u), th = lerp(FIN.tR, FIN.tT, u);
    const p = F.o.clone().addScaledVector(F.sv, u*FIN.len).add(V3(lerp(xL,xT,c),0,0)).addScaledVector(F.nv, side*(th*thick(c) + 0.003));
    return {p, n: F.nv.clone().multiplyScalar(side)};
  };
  [1,-1].forEach(side => {
    [[0.1,0.3,0.14,0.5],[0.76,0.9,0.18,0.52]].forEach(([u0,u1,c0,c1]) => {
      const poly = [[u0,c0],[u0,c1],[u1,c1],[u1,c0]];
      let pts = [];
      poly.forEach((A,i) => { const B = poly[(i+1)%4], saw = (i%2===1), n = saw ? 4 : 3;
        for(let k=0;k<(saw?2*n:n);k++){ const f = k/(saw?2*n:n); pts.push([lerp(A[0],B[0],f) + (saw && k%2 ? 0.035 : 0), lerp(A[1],B[1],f)]); } });
      const H = pts.map(([u,c]) => finPt(u,c,side));
      for(let i=0;i<H.length;i++) seamOn(H[i], H[(i+1)%H.length]);
      for(let k=1;k<6;k++){ [u0+0.025, u1-0.025].forEach(u => { const h = finPt(u, lerp(c0,c1,k/6), side); const f = add(cyl(0.02,0.02,0.012,6), fastM); f.position.copy(h.p).addScaledVector(h.n,0.004); f.quaternion.setFromUnitVectors(UP, h.n); f.name = 'fastener'; }); }
    });
  });
});
// engine-bay heat exchanger exhaust grilles on the aft deck, inboard of the fins
sides.forEach(s => {
  for(let k=0;k<6;k++){
    const x = -6.45 - k*0.09, a = onTop(x, 0.32*s, BODY), b = onTop(x, 0.62*s, BODY);
    if(a && b){ const m = seamOn(a, b, 0.045, 0.012, louvM); if(m) m.name = 'exhaustGrille'; }
  }
  // stabilator pivot fairing on the boom
  const pv = add(box(0.7, 0.16, 0.08, 0.03), greyM, -6.4, 1.99, 1.78*s); pv.name = 'stabPivot';
});

}});
