// Shenyang J-15 "Flying Shark" — PLA Navy carrier-based Flanker. Built from scratch.
// Axes: +X nose, +Y up, +Z starboard. Metres. Parked, wings spread, gear down.
registerVehicle({ id:'j15', name:'Shenyang J-15 Flying Shark', nation:'China', role:'Carrier-based fighter', build(K){
const {THREE, add, box, cyl, group, paint, M, mats} = K;
const team = mats.team;
const DS = THREE.DoubleSide;
const SM = {flatShading:false, side:DS};
// ---------- materials ----------
const grey   = paint(0x7f868d, SM);           // PLA Navy light grey
const greyD  = paint(0x899097, SM);           // darker panel grey
const greyL  = paint(0x9ba2a8, SM);           // lighter panel grey
const radomeM= paint(0x7b838a, SM);
const dielec = paint(0x7f878d, SM);
const gearM  = M(0xc4c8cb, {flatShading:false, roughness:0.6});
const chrome = M(0xd8dcde, {flatShading:false, roughness:0.25, metalness:0.6});
const metal  = M(0x6d7072, {flatShading:false, roughness:0.5, metalness:0.35});
const nozM   = M(0x56524e, {flatShading:false, roughness:0.55, metalness:0.45, side:DS});
const burnt  = M(0x3b3835, {flatShading:false, roughness:0.7, metalness:0.3, side:DS});
const darkS  = M(0x262626, {flatShading:false, side:DS});
const bayM   = M(0x7d8388, {flatShading:false, side:DS});
const tyreM  = M(0x1c1c1c, {flatShading:false});
const glassM = M(0x2b5873, {flatShading:false, roughness:0.15, metalness:0.2, transparent:true, opacity:0.72, side:DS});
const frameM = paint(0x8d949a, SM);
const white  = M(0xe9e9e4, {flatShading:false, roughness:0.6});
const misBand= M(0x6b5a2c, {flatShading:false});
const lampM  = mats.lamp, red = mats.red, steel = mats.steel, dark = mats.dark;
const greenL = M(0x2f9a4a, {roughness:0.3}), redL = M(0xc0302a, {roughness:0.3});
const R = K.root;

// ---------- small vector helpers ----------
const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const nrm = a => { const l = Math.hypot(a[0],a[1],a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
const lerp = (a,b,t) => a + (b-a)*t;
function spline(xs, ys){
  const n = xs.length;
  const m = ys.map((y,i) => i===0 ? (ys[1]-ys[0])/(xs[1]-xs[0]) : i===n-1 ? (ys[n-1]-ys[n-2])/(xs[n-1]-xs[n-2]) : (ys[i+1]-ys[i-1])/(xs[i+1]-xs[i-1]));
  return x => {
    if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
    let i = 0; while(x > xs[i+1]) i++;
    const h = xs[i+1]-xs[i], t = (x-xs[i])/h, t2 = t*t, t3 = t2*t;
    return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h*m[i+1];
  };
}

// ---------- parametric surface builder: P(u,v) -> [x,y,z] ----------
function surface(P, nu, nv, mat, o={}){
  const pos = [], ind = [], W = nv+1;
  for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++) pos.push(...P(i/nu, j/nv));
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a = i*W+j, b = a+W; ind.push(a,b,a+1, b,b+1,a+1); }
  const caps = []; if(o.cap0) caps.push(0); if(o.cap1) caps.push(nu);
  for(const i of caps){
    const base = pos.length/3; let c = [0,0,0];
    for(let j=0;j<=nv;j++){ const k=(i*W+j)*3; c[0]+=pos[k]; c[1]+=pos[k+1]; c[2]+=pos[k+2]; }
    pos.push(c[0]/W, c[1]/W, c[2]/W);
    for(let j=0;j<=nv;j++){ const k=(i*W+j)*3; pos.push(pos[k], pos[k+1], pos[k+2]); }
    for(let j=0;j<nv;j++){ if(i===0) ind.push(base, base+2+j, base+1+j); else ind.push(base, base+1+j, base+2+j); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ind); g.computeVertexNormals();
  if(o.closed){
    const n = g.attributes.normal;
    for(let i=0;i<=nu;i++){ const a=i*W, b=i*W+nv; const s = nrm([n.getX(a)+n.getX(b), n.getY(a)+n.getY(b), n.getZ(a)+n.getZ(b)]); n.setXYZ(a,...s); n.setXYZ(b,...s); }
  }
  const p = g.attributes.position, uv = new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i)*0.5 + p.getZ(i)*0.35; uv[i*2+1] = p.getY(i)*0.5 + p.getZ(i)*0.35; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mesh = add(g, mat, 0,0,0, o.parent || R);
  if(o.name) mesh.name = o.name;
  return mesh;
}
// conforming patch laid on a surface, offset outward (panels, stripes, frames)
function patch(P, u0,u1, v0,v1, off, mat, nu=4, nv=4){
  const e = 1e-3, cl = t => Math.min(1, Math.max(0, t));
  const ringC = u => { const c=[0,0,0]; for(let k=0;k<16;k++){ const q=P(u,k/16); c[0]+=q[0]; c[1]+=q[1]; c[2]+=q[2]; } return [c[0]/16,c[1]/16,c[2]/16]; };
  const Q = (s,t) => {
    const u = lerp(u0,u1,s), v = lerp(v0,v1,t), p = P(u,v);
    let n = nrm(cross(sub(P(cl(u+e),v), P(cl(u-e),v)), sub(P(u,cl(v+e)), P(u,cl(v-e)))));
    if(dot(n, sub(p, ringC(u))) < 0) n = n.map(q => -q);
    return [p[0]+n[0]*off, p[1]+n[1]*off, p[2]+n[2]*off];
  };
  // keep the winding facing outward (single-sided materials such as the team colour)
  const c = onSurf(P, lerp(u0,u1,0.5), lerp(v0,v1,0.5));
  const g = cross(sub(Q(0.6,0.5), Q(0.4,0.5)), sub(Q(0.5,0.6), Q(0.5,0.4)));
  if(dot(g, c.n) < 0) return surface((s,t) => Q(1-s, t), nu, nv, mat);
  return surface(Q, nu, nv, mat);
}
// point + outward normal on a surface
function onSurf(P, u, v){
  const e = 1e-3, cl = t => Math.min(1, Math.max(0, t)), p = P(u,v);
  let n = nrm(cross(sub(P(cl(u+e),v), P(cl(u-e),v)), sub(P(u,cl(v+e)), P(u,cl(v-e)))));
  const c=[0,0,0]; for(let k=0;k<16;k++){ const q=P(u,k/16); c[0]+=q[0]/16; c[1]+=q[1]/16; c[2]+=q[2]/16; }
  if(dot(n, sub(p, c)) < 0) n = n.map(q => -q);
  return {p, n};
}
// orient an object so its local +Y follows direction n
const UP = new THREE.Vector3(0,1,0);
function alignY(obj, n){ obj.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...n).normalize()); return obj; }
// mesh stood on a surface point (local +Y = surface normal)
function stud(geo, mat, P, u, v, lift=0){
  const {p, n} = onSurf(P, u, v);
  const m = add(geo, mat, p[0]+n[0]*lift, p[1]+n[1]*lift, p[2]+n[2]*lift);
  alignY(m, n); return m;
}
// rod between two points
function rod(a, b, r, mat, seg=10, r2){
  const d = sub(b,a), L = Math.hypot(...d);
  const m = add(cyl(r2===undefined?r:r2, r, L, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
  alignY(m, d); return m;
}

// ---------- airfoil ----------
const halfT = (c, t, blunt=0) => 5*t*(0.2969*Math.sqrt(c) - 0.126*c - 0.3516*c*c + 0.2843*c*c*c - 0.1015*c*c*c*c) + blunt*t*0.5*c;
// sec(u) -> {x (LE), c (chord), y, z, t, blunt}; dir 'y' = wing (thickness up), 'z' = fin (thickness sideways)
function foilP(sec, dir='y'){
  return (u, v) => {
    const s = sec(u), top = v < 0.5, c = (1 + Math.cos(2*Math.PI*v))/2;
    const h = halfT(c, s.t, s.blunt||0) * (top ? 1 : -1);
    const x = s.x - c*s.c;
    return dir === 'y' ? [x, s.y + h + (s.camber||0)*Math.sin(Math.PI*c), s.z] : [x, s.y, s.z + h];
  };
}

// =====================================================================
// FUSELAGE (forebody, dorsal spine and tail stinger) — superellipse sections
// =====================================================================
const FS = [ // x, cy, w, ht, hb, n
  [-10.95, 2.18, 0.10, 0.08, 0.10, 2.0],
  [-10.6,  2.18, 0.26, 0.19, 0.22, 2.2],
  [-9.6,   2.20, 0.36, 0.24, 0.26, 2.4],
  [-8.3,   2.24, 0.44, 0.27, 0.28, 2.6],
  [-6.0,   2.32, 0.56, 0.31, 0.36, 3.0],
  [-3.0,   2.38, 0.70, 0.39, 0.45, 3.0],
  [ 0.0,   2.42, 0.80, 0.50, 0.50, 2.8],
  [ 2.0,   2.42, 0.86, 0.63, 0.56, 2.6],
  [ 2.9,   2.40, 0.88, 0.71, 0.68, 2.5],
  [ 3.8,   2.38, 0.88, 0.79, 0.79, 2.4],
  [ 4.8,   2.36, 0.85, 0.83, 0.81, 2.3],
  [ 5.8,   2.34, 0.80, 0.83, 0.79, 2.2],
  [ 6.8,   2.31, 0.73, 0.78, 0.74, 2.1],
  [ 7.6,   2.26, 0.67, 0.70, 0.66, 2.0],
  [ 8.3,   2.21, 0.60, 0.61, 0.59, 2.0],
  [ 9.0,   2.15, 0.50, 0.50, 0.49, 2.0],
  [ 9.6,   2.10, 0.37, 0.37, 0.37, 2.0],
  [10.05,  2.06, 0.21, 0.21, 0.21, 2.0],
  [10.32,  2.04, 0.05, 0.05, 0.05, 2.0],
];
const fx = FS.map(s => s[0]);
const fCy = spline(fx, FS.map(s=>s[1])), fW = spline(fx, FS.map(s=>s[2])), fHt = spline(fx, FS.map(s=>s[3])), fHb = spline(fx, FS.map(s=>s[4])), fN = spline(fx, FS.map(s=>s[5]));
const sePt = (cy, w, ht, hb, n, th) => {
  const c = Math.cos(th), s = Math.sin(th), e = 2/n;
  return [w*Math.sign(c)*Math.pow(Math.abs(c), e), cy + (s>=0?ht:hb)*Math.sign(s)*Math.pow(Math.abs(s), e)];
};
const FX0 = -10.95, FX1 = 10.32;
const fusP = (u, v) => { const x = lerp(FX0, FX1, u); const [z,y] = sePt(fCy(x), fW(x), fHt(x), fHb(x), fN(x), v*2*Math.PI); return [x, y, z]; };
const fusTop = x => fCy(x) + fHt(x), fusBot = x => fCy(x) - fHb(x);
const uF = x => (x - FX0)/(FX1 - FX0);
// fuselage split at the radome joint so the radome can be its own tone
const XR = 7.65;
surface((u,v) => fusP(lerp(0, uF(XR), u), v), 120, 40, grey, {closed:true, cap0:true, name:'fuselage'});
surface((u,v) => fusP(lerp(uF(XR), 1, u), v), 30, 40, radomeM, {closed:true, cap1:true, name:'radome'});
const thAt = (x, z, top=true) => { // fuselage surface v for a given lateral z (approx by search)
  let best=0, bd=1e9; for(let k=0;k<=200;k++){ const v = top ? k/400 : 0.5 + k/400; const p = fusP(uF(x), v); const d = Math.abs(p[2]-z); if(d<bd){bd=d;best=v;} } return best;
};

// =====================================================================
// CENTRE LIFTING BODY + LERX (blended flat body)  — airfoil sections along z
// =====================================================================
const cbLE = spline([0, 0.55, 0.9, 1.3, 1.75, 2.1, 2.5], [5.7, 5.35, 4.7, 3.65, 2.45, 1.6, 1.0]);
const CB_TE = -7.6, CBZ = 2.5;
const cbSec = s => u => { const z = u*CBZ; const x = cbLE(z); return {x, c: x - CB_TE, y: 2.27, z: s*z, t: lerp(0.56, 0.42, u), blunt: 0.45}; };
const cbR = foilP(cbSec(1)), cbL = foilP(cbSec(-1));
surface(cbR, 16, 48, grey, {cap1:true, name:'centrebody'});
surface(cbL, 16, 48, grey, {cap1:true, name:'centrebody'});

// =====================================================================
// OUTER WINGS (42° LE sweep, slight anhedral), wing fold at z = 3.9
// =====================================================================
const TAN42 = Math.tan(42*Math.PI/180);
const WZ0 = 2.25, WZ1 = 6.92, ZFOLD = 3.95;
const wLE = z => 1.12 - (z - WZ0)*TAN42;
const wTE = z => -5.32 + (z - WZ0)*0.10;
const wY  = z => 2.25 - (z - WZ0)*0.035;
const wT  = z => (wLE(z) - wTE(z)) * lerp(0.05, 0.04, (z-WZ0)/(WZ1-WZ0));
const wingSec = (s, z0, z1) => u => { const z = lerp(z0, z1, u); return {x: wLE(z), c: wLE(z)-wTE(z), y: wY(z), z: s*z, t: wT(z)}; };
// wing surface point by (x, z) top/bottom
const wingY = (x, z, top=true) => { const c = (wLE(z)-x)/(wLE(z)-wTE(z)); return wY(z) + (top?1:-1)*halfT(Math.min(1,Math.max(0,c)), wT(z)); };
const wingU = {}; // parametric wings per side for patches
for(const s of [1,-1]){
  wingU[s] = foilP(wingSec(s, WZ0, WZ1));
  surface(foilP(wingSec(s, WZ0-0.15, ZFOLD)), 10, 48, grey, {name:'wing_in'});
  surface(foilP(wingSec(s, ZFOLD, WZ1)), 14, 48, grey, {cap1:true, name:'wing_out'});
}

// =====================================================================
// ENGINE NACELLES with raked intakes, and nozzles
// =====================================================================
const NZ = 1.28;
const NS = [ // x, cy, w, ht, hb, n
  [-8.25, 1.70, 0.52, 0.52, 0.52, 2.0],
  [-7.6,  1.70, 0.56, 0.52, 0.51, 2.6],
  [-6.5,  1.69, 0.60, 0.53, 0.51, 3.4],
  [-4.0,  1.67, 0.62, 0.54, 0.51, 4.4],
  [ 0.0,  1.66, 0.63, 0.55, 0.51, 5.0],
  [ 2.4,  1.65, 0.62, 0.54, 0.50, 6.0],
  [ 3.1,  1.64, 0.60, 0.53, 0.49, 6.0],
];
const nx = NS.map(s=>s[0]);
const nCy = spline(nx, NS.map(s=>s[1])), nW = spline(nx, NS.map(s=>s[2])), nHt = spline(nx, NS.map(s=>s[3])), nHb = spline(nx, NS.map(s=>s[4])), nN = spline(nx, NS.map(s=>s[5]));
const RAKE = 0.55;
const nacP = (s, scale=1) => (u, v) => {
  const x0 = lerp(-8.25, 3.1, u);
  const [z, y] = sePt(nCy(x0), nW(x0)*scale, nHt(x0)*scale, nHb(x0)*scale, nN(x0), v*2*Math.PI);
  const x = x0 - (u > 0.97 ? (y - nCy(x0))*RAKE*((u-0.97)/0.03) : 0);
  return [x, y, s*NZ + z];
};
const nac = {};
for(const s of [1,-1]){
  nac[s] = nacP(s);
  surface(nac[s], 60, 40, grey, {closed:true, name:'nacelle'});
  // intake lip (annulus between outer shell and inner duct)
  const inner = nacP(s, 0.84);
  surface((u,v) => { const a = nac[s](1, v), b = inner(1, v); return [lerp(a[0],b[0]-0.04,u), lerp(a[1],b[1],u), lerp(a[2],b[2],u)]; }, 2, 40, greyL, {name:'intake_lip'});
  // dark duct going back into the nacelle, closed by a compressor face
  surface((u,v) => { const p = inner(1, v); return [p[0] - 0.04 - u*1.6, p[1], p[2]]; }, 3, 40, darkS, {cap1:true, name:'duct'});
  // nozzle: shroud, petals, dark interior
  const cz = s*NZ, cyN = 1.70;
  const shroud = add(cyl(0.535, 0.52, 0.5, 28), metal, -8.45, cyN, cz); shroud.rotation.z = Math.PI/2;
  const inn = add(cyl(0.44, 0.44, 0.05, 24), darkS, -8.75, cyN, cz); inn.rotation.z = Math.PI/2;
  surface((u,v) => { const a = v*2*Math.PI, r = lerp(0.5, 0.43, u); return [-8.6 - u*0.75, cyN + r*Math.sin(a), cz + r*Math.cos(a)]; }, 4, 32, nozM, {closed:true, name:'nozzle'});
}

// =====================================================================
// TAIL BOOMS, FINS, STABILATORS, VENTRAL FINS
// =====================================================================
const BZ = 2.2;
const boomP = {};
for(const s of [1,-1]){
  boomP[s] = (u,v) => { const x = lerp(-9.95, -3.4, u); const k = Math.min(1, (x+9.95)/0.6, (-3.4-x)/1.8 + 0.25);
    const [z,y] = sePt(2.25 - (1-k)*0.02, 0.26*Math.max(0.25,k), 0.22*Math.max(0.3,k), 0.22*Math.max(0.3,k), 3, v*2*Math.PI); return [x, y, s*BZ + z]; };
  surface(boomP[s], 30, 28, grey, {closed:true, cap0:true, name:'boom'});
}
// fins: vertical, root on boom
const FY0 = 2.36, FY1 = 5.92;
const finLE = y => -4.85 - (y - FY0)*0.80, finTE = y => -8.72 - (y - FY0)*0.09;
const finSec = (s, y0, y1) => u => { const y = lerp(y0, y1, u); const c = finLE(y)-finTE(y); return {x: finLE(y), c, y, z: s*BZ, t: c*0.055}; };
const finP = {};
for(const s of [1,-1]){
  finP[s] = foilP(finSec(s, FY0, FY1), 'z');
  surface(finP[s], 16, 40, grey, {cap1:true, name:'fin'});
}
// stabilators
const SZ0 = 2.3, SZ1 = 4.94;
const stLE = z => -6.95 - (z - SZ0)*0.92, stTE = z => -9.95 - (z - SZ0)*0.07;
const stP = {};
for(const s of [1,-1]){
  stP[s] = foilP(u => { const z = lerp(SZ0, SZ1, u); return {x: stLE(z), c: stLE(z)-stTE(z), y: 2.2 - (z-SZ0)*0.03, z: s*z, t: (stLE(z)-stTE(z))*0.045}; });
  surface(stP[s], 12, 36, grey, {cap1:true, name:'stab'});
}
// ventral fins (canted out 12°)
for(const s of [1,-1]){
  const TC = Math.tan(12*Math.PI/180);
  surface(foilP(u => { const y = lerp(2.08, 1.28, u); const le = -5.55 - (2.08-y)*0.55, te = -7.45 - (2.08-y)*0.15; return {x: le, c: le-te, y, z: s*(BZ + (2.08-y)*TC), t: (le-te)*0.06}; }, 'z'), 8, 28, grey, {cap1:true, name:'ventral'});
}

// =====================================================================
// CANARDS on the LERX
// =====================================================================
const cnLE = z => 4.95 - (z - 0.8)*1.1, cnTE = z => 3.05 - (z - 0.8)*0.54;
const cnP = {};
for(const s of [1,-1]){
  cnP[s] = foilP(u => { const z = lerp(0.8, 3.2, u); return {x: cnLE(z), c: cnLE(z)-cnTE(z), y: 2.5, z: s*z, t: (cnLE(z)-cnTE(z))*0.045}; });
  surface(cnP[s], 10, 32, grey, {cap1:true, name:'canard'});
}

// =====================================================================
// CANOPY
// =====================================================================
const cxs = [2.7, 3.2, 3.8, 4.5, 5.2, 5.9, 6.4, 6.78];
const cW = spline(cxs, [0.06, 0.30, 0.44, 0.50, 0.52, 0.49, 0.38, 0.05]);
const cH = spline(cxs, [0.03, 0.34, 0.58, 0.70, 0.74, 0.64, 0.42, 0.04]);
const CX0 = 2.7, CX1 = 6.78, SINK = 0.32;
const canP = (u, v) => { const x = lerp(CX0, CX1, u); const th = v*Math.PI; const [z, y] = sePt(fusTop(x) - SINK, cW(x), cH(x), 0, 2.2, th); return [x, y, z]; };
surface(canP, 40, 24, glassM, {name:'canopy'});
const uC = x => (x - CX0)/(CX1 - CX0);
// IRST ball ahead of the windscreen, offset to starboard
const irstBase = add(cyl(0.17, 0.2, 0.12, 16), frameM, 6.85, fusTop(6.85) - 0.01, 0.16);
const irst = add(new THREE.SphereGeometry(0.15, 16, 12), M(0x1d3a4c, {flatShading:false, roughness:0.1, metalness:0.3}), 6.85, fusTop(6.85) + 0.1, 0.16);

// =====================================================================
// LANDING GEAR
// =====================================================================
function tyre(r, w, x, y, z){
  const pts = [], rr = r*0.6, k = w*0.22;
  pts.push(new THREE.Vector2(rr, -w/2));
  for(let i=0;i<=6;i++){ const a = -Math.PI/2 + i/6*Math.PI/2; pts.push(new THREE.Vector2(r - k + Math.cos(a)*k, -w/2 + k + Math.sin(a)*k)); }
  for(let i=0;i<=6;i++){ const a = i/6*Math.PI/2; pts.push(new THREE.Vector2(r - k + Math.cos(a)*k, w/2 - k + Math.sin(a)*k)); }
  pts.push(new THREE.Vector2(rr, w/2));
  const g = new THREE.LatheGeometry(pts, 32); g.rotateX(Math.PI/2);
  const m = add(g, tyreM, x, y, z); m.name = 'tyre'; return m;
}
function wheel(r, w, x, y, z, s){
  tyre(r, w, x, y, z);
  const hub = add(cyl(r*0.62, r*0.62, w*0.86, 20), gearM, x, y, z); hub.rotation.x = Math.PI/2;
  const cap = add(cyl(r*0.25, r*0.3, w*0.08, 14), metal, x, y, z + s*w*0.46); cap.rotation.x = Math.PI/2;
  // tread blocks
  const n = Math.round(r*44);
  for(let i=0;i<n;i++){
    const a = i/n*Math.PI*2;
    for(const off of [-1, 1]){
      const t = add(box(0.06, 0.018, w*0.3, 0.004), tyreM, x + Math.cos(a)*(r-0.002), y + Math.sin(a)*(r-0.002), z + off*w*0.2);
      t.rotation.z = a + Math.PI/2 + (off>0?0.25:-0.25)*0;
    }
  }
}
// --- main gear (single wheel each side) ---
const MGX = -1.75, MGR = 0.52, MGZ = 2.22;
for(const s of [1,-1]){
  wheel(MGR, 0.34, MGX, MGR, s*MGZ, s);
  const topP = [-1.15, 2.12, s*1.99], low = [-1.62, 0.78, s*1.99];
  rod(topP, [-1.42, 1.38, s*1.99], 0.085, gearM, 14);            // outer cylinder
  rod([-1.42, 1.38, s*1.99], low, 0.06, chrome, 12);              // oleo piston
  rod([low[0], low[1], s*1.99], [MGX, MGR, s*1.99], 0.065, gearM, 12); // axle yoke
  const ax = add(cyl(0.07, 0.07, 0.34, 12), metal, MGX, MGR, s*2.08); ax.rotation.x = Math.PI/2;
  add(box(0.34, 0.26, 0.2, 0.03), gearM, -1.15, 2.08, s*1.99);  // trunnion block
  rod([-1.3, 1.62, s*1.99], [0.15, 2.05, s*2.0], 0.045, gearM, 10); // drag brace
  rod([-1.45, 1.25, s*2.0], [-1.0, 1.95, s*1.99], 0.03, metal, 8);   // retract actuator
  // torque links
  rod([-1.38, 1.30, s*2.06], [-1.62, 1.02, s*2.08], 0.022, metal, 6);
  rod([-1.62, 1.02, s*2.08], [-1.6, 0.8, s*2.06], 0.022, metal, 6);
  // brake unit
  const br = add(cyl(0.2, 0.2, 0.08, 14), metal, MGX, MGR, s*2.03); br.rotation.x = Math.PI/2;
  // main gear door (outboard, hangs from the wing root)
  const dz = s*2.52;
  const dy0 = wingY(-1.5, 2.52, false);
  add(box(1.9, dy0 - 1.25, 0.04, 0.012), greyD, -1.5, (dy0+1.25)/2 + 0.02, dz);
  // dark wheel well
  patch(wingU[s], (2.32-WZ0)/(WZ1-WZ0), (2.75-WZ0)/(WZ1-WZ0), 0.55, 0.70, 0.004, bayM, 2, 3);
}
// --- nose gear (strengthened twin-wheel) ---
const NGX = 4.25, NGR = 0.33;
for(const s of [1,-1]) wheel(NGR, 0.2, NGX - 0.12, NGR, s*0.2, s);
{
  const top = [NGX, fusBot(NGX) + 0.05, 0];
  rod(top, [NGX, 1.0, 0], 0.085, gearM, 14);
  rod([NGX, 1.0, 0], [NGX - 0.04, 0.55, 0], 0.06, chrome, 12);
  rod([NGX - 0.04, 0.55, 0], [NGX - 0.12, NGR, 0], 0.07, gearM, 12);
  const ax = add(cyl(0.05, 0.05, 0.42, 10), metal, NGX - 0.12, NGR, 0); ax.rotation.x = Math.PI/2;
  add(box(0.24, 0.12, 0.3, 0.03), gearM, NGX - 0.06, 1.08, 0);         // steering collar
  rod([NGX + 0.05, 0.98, 0.06], [NGX + 0.04, 0.6, 0.06], 0.02, metal, 6); // torque links
  rod([NGX + 0.05, 0.98, -0.06], [NGX + 0.04, 0.6, -0.06], 0.02, metal, 6);
  rod([NGX - 0.05, 1.5, 0], [NGX - 0.9, fusBot(NGX - 0.9) + 0.04, 0], 0.045, gearM, 10); // drag strut
  // twin landing / taxi lights
  const lb = add(box(0.1, 0.12, 0.3, 0.02), gearM, NGX + 0.1, 1.25, 0);
  for(const z of [-0.08, 0.08]){ const l = add(cyl(0.05, 0.05, 0.04, 12), lampM, NGX + 0.17, 1.25, z); l.rotation.z = Math.PI/2; }
  // nose gear doors
  for(const s of [1,-1]){
    const dz = 0.36*s, yTop = fCy(NGX) - fHb(NGX)*Math.sqrt(Math.max(0, 1 - (0.36/fW(NGX))**2)) + 0.03;
    add(box(1.3, yTop - 1.12, 0.03, 0.01), greyD, NGX + 0.25, (yTop + 1.12)/2, dz);
  }
  patch(fusP, uF(NGX - 0.9), uF(NGX + 0.95), 0.72, 0.78, 0.004, bayM, 4, 2);
}

// =====================================================================
// CONTROL SURFACES: slats, flaps, flaperons, ailerons, rudders
// =====================================================================
const zU = z => (z - WZ0)/(WZ1 - WZ0);
for(const s of [1,-1]){
  // leading-edge slats (split at the fold line)
  for(const [z0, z1] of [[2.42, 3.9], [4.0, 5.42], [5.47, 6.86]]){
    surface(foilP(u => { const z = lerp(z0, z1, u); return {x: wLE(z) + 0.012, c: 0.62, y: wY(z), z: s*z, t: wT(z)*0.5 + 0.014}; }), 6, 28, greyD, {cap0:true, cap1:true, name:'slat'});
  }
  // trailing-edge flap (inboard), flaperon and aileron (outboard of fold)
  for(const [z0, z1, ch] of [[2.42, 3.88, 1.05], [4.02, 5.5, 0.95], [5.55, 6.72, 0.8]]){
    surface(foilP(u => { const z = lerp(z0, z1, u); return {x: wTE(z) + ch, c: ch + 0.02, y: wY(z) - 0.004, z: s*z, t: wT(z)*0.38 + 0.012}; }), 6, 28, greyD, {cap0:true, cap1:true, name:'flap'});
  }
  // rudder on the fin trailing edge
  surface(foilP(u => { const y = lerp(2.78, 5.4, u); return {x: finTE(y) + 0.82, c: 0.84, y, z: s*BZ, t: (finLE(y)-finTE(y))*0.055*0.4 + 0.012}; }, 'z'), 6, 24, greyD, {cap0:true, cap1:true, name:'rudder'});
  // dielectric fin-tip cap
  surface(foilP(u => { const y = lerp(5.5, 5.95, u); return {x: finLE(y) + 0.01, c: finLE(y)-finTE(y) + 0.02, y, z: s*BZ, t: (finLE(y)-finTE(y))*0.055 + 0.012}; }, 'z'), 3, 28, dielec, {cap1:true, name:'fintip'});
}

// =====================================================================
// WING FOLD LINE (dark seam + hinge knuckles on top, seam below)
// =====================================================================
for(const s of [1,-1]){
  const u0 = zU(ZFOLD - 0.025), u1 = zU(ZFOLD + 0.025);
  patch(wingU[s], u0, u1, 0.03, 0.47, 0.004, darkS, 1, 20);
  patch(wingU[s], u0, u1, 0.53, 0.97, 0.004, darkS, 1, 20);
  for(let i=0;i<5;i++){
    const x = lerp(wLE(ZFOLD) - 0.9, wTE(ZFOLD) + 0.9, i/4);
    const k = add(cyl(0.05, 0.05, 0.34, 10), metal, x, wingY(x, ZFOLD) - 0.01, s*ZFOLD); k.rotation.z = Math.PI/2;
  }
}

// =====================================================================
// MISSILES, PYLONS, LAUNCH RAILS
// =====================================================================
function missileFin(g, le, rootC, tipC, span, sweep, r, ang, th, mat){
  const sg = new THREE.Group(); sg.rotation.x = ang; g.add(sg);
  const sh = new THREE.Shape([new THREE.Vector2(le, r*0.85), new THREE.Vector2(le - rootC, r*0.85), new THREE.Vector2(le - sweep - tipC, r + span), new THREE.Vector2(le - sweep, r + span)]);
  const geo = new THREE.ExtrudeGeometry(sh, {depth: th, bevelEnabled: false}); geo.translate(0, 0, -th/2);
  add(geo, mat, 0, 0, 0, sg);
}
function missile(kind, x, y, z){
  const g = group(x, y, z);
  const pl12 = kind === 'pl12', L = pl12 ? 3.85 : 2.9, r = pl12 ? 0.102 : 0.08, nl = pl12 ? 0.55 : 0.22;
  const body = add(cyl(r, r, L - nl - 0.06, 18), white, -(nl + (L-nl-0.06)/2), 0, 0, g); body.rotation.z = Math.PI/2;
  if(pl12){
    const pts = []; for(let k=0;k<=10;k++){ const t = k/10; pts.push(new THREE.Vector2(r*Math.pow(1-t, 0.6)*0.98 + 0.002, t*nl)); }
    const n = add(new THREE.LatheGeometry(pts, 18), M(0xd6d6cf, {flatShading:false}), -nl, 0, 0, g); n.rotation.z = -Math.PI/2;
  } else {
    const n = add(cyl(r*0.62, r, nl, 18), white, -nl/2 - 0.04, 0, 0, g); n.rotation.z = -Math.PI/2;
    const dome = add(new THREE.SphereGeometry(r*0.62, 14, 8, 0, Math.PI*2, 0, Math.PI/2), M(0x2a3a44, {flatShading:false, roughness:0.15}), -0.04, 0, 0, g); dome.rotation.z = -Math.PI/2;
  }
  // tail nozzle
  const tn = add(cyl(r*0.9, r*0.7, 0.06, 14), darkS, -L + 0.03, 0, 0, g); tn.rotation.z = Math.PI/2;
  // bands
  for(const bx of pl12 ? [-0.75, -1.0] : [-0.45, -0.62]){ const b = add(cyl(r + 0.004, r + 0.004, 0.05, 18), misBand, bx, 0, 0, g); b.rotation.z = Math.PI/2; }
  for(let k=0;k<4;k++){
    const a = Math.PI/4 + k*Math.PI/2;
    if(pl12){
      missileFin(g, -1.35, 0.5, 0.25, 0.12, 0.2, r, a, 0.012, white);       // mid-body strakes
      missileFin(g, -L + 0.4, 0.36, 0.14, 0.2, 0.18, r, a, 0.014, white);     // tail control fins
    } else {
      missileFin(g, -0.3, 0.2, 0.08, 0.1, 0.1, r, a, 0.01, white);           // canards
      missileFin(g, -L + 0.42, 0.36, 0.2, 0.16, 0.14, r, a, 0.012, white);    // tail fins
      const rl = add(cyl(0.035, 0.035, 0.012, 10), metal, 0, 0, 0, g);         // rolleron
      rl.position.set(-L + 0.16, Math.cos(a)*(r + 0.15), Math.sin(a)*(r + 0.15)); rl.rotation.x = a;
    }
  }
  // hanger lugs on the top
  for(const hx of pl12 ? [-1.0, -2.3] : [-0.7, -1.7]) add(box(0.12, 0.05, 0.05, 0.01), metal, hx, r + 0.015, 0, g);
  return g;
}
// launch rail (hangs a missile of length L under yTop at x0 = nose station)
function rail(x0, yTop, z, L, kind){
  const rl = L*0.78, xc = x0 - L*0.52;
  add(box(rl, 0.1, 0.12, 0.02), metal, xc, yTop - 0.05, z);
  const r = kind === 'pl12' ? 0.102 : 0.08;
  missile(kind, x0, yTop - 0.1 - r - 0.02, z);
  // rail end caps / umbilical
  add(box(0.1, 0.06, 0.13, 0.01), dark, xc + rl/2 - 0.05, yTop - 0.11, z);
  add(box(0.18, 0.04, 0.06, 0.01), dark, xc - rl/2 + 0.2, yTop - 0.12, z);
}
// pylon body hanging from a surface: top at yTop, bottom at yBot
function pylon(xc, yTop, yBot, z, ch, w=0.12){
  const h = yTop - yBot;
  const pts = [[xc + ch/2 - 0.12, yTop], [xc - ch/2, yTop], [xc - ch/2 + 0.25, yBot], [xc + ch/2 - 0.4, yBot], [xc + ch/2 - 0.05, yBot + h*0.55]];
  const shp = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const geo = new THREE.ExtrudeGeometry(shp, {depth: w - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1}); geo.translate(0, 0, -(w-0.02)/2);
  const m = add(geo, greyD, 0, 0, z); m.name = 'pylon';
  // sway braces + attachment bolts
  for(const dx of [-ch*0.28, ch*0.12]) add(box(0.05, 0.05, w + 0.06, 0.01), metal, xc + dx, yBot + 0.03, z);
  return m;
}
for(const s of [1,-1]){
  // wing pylons
  for(const [z, kind, ch] of [[3.3, 'pl12', 1.7], [4.75, 'pl12', 1.5], [5.95, 'pl8', 1.2]]){
    const xc = (wLE(z) + wTE(z))/2 + 0.25;
    const yT = wingY(xc, z, false) + 0.04, yB = yT - 0.32;
    pylon(xc, yT, yB, s*z, ch);
    const L = kind === 'pl12' ? 3.85 : 2.9;
    rail(xc + L*0.55, yB + 0.01, s*z, L, kind);
  }
  // wingtip launch rail with PL-8
  {
    const z = WZ1 + 0.06, xc = (wLE(WZ1) + wTE(WZ1))/2 + 0.1;
    add(box(2.1, 0.12, 0.13, 0.03), grey, xc, wY(WZ1), s*z);
    add(box(0.5, 0.08, 0.1, 0.02), grey, xc + 1.1, wY(WZ1), s*z);                // rail nose fairing
    missile('pl8', xc + 1.45, wY(WZ1) - 0.0, s*(z + 0.138));
    add(box(1.6, 0.05, 0.06, 0.01), metal, xc + 0.05, wY(WZ1), s*(z + 0.08));       // shoe
  }
  // under-nacelle pylon + PL-12
  {
    const z = s*NZ, xc = -0.6, yT = nCy(xc) - nHb(xc) + 0.05, yB = yT - 0.3;
    pylon(xc, yT, yB, z, 1.9);
    rail(xc + 2.1, yB + 0.01, z, 3.85, 'pl12');
  }
}
// tandem centreline pylons in the tunnel between the nacelles
for(const xc of [1.4, -3.0]){
  const yT = fusBot(xc) + 0.06, yB = yT - 0.3;
  pylon(xc, yT, yB, 0, 1.9);
  rail(xc + 2.1, yB + 0.01, 0, 3.85, 'pl12');
}

// =====================================================================
// NOZZLE PETALS & AFTERBURNER INTERIOR
// =====================================================================
for(const s of [1,-1]){
  const cz = s*NZ, cyN = 1.70;
  for(let k=0;k<20;k++){
    const a = k/20*Math.PI*2;
    const g = group(-8.6, cyN, cz); g.rotation.x = a;
    const pt = add(box(0.78, 0.02, 0.145, 0.006), nozM, -0.38, 0.475, 0, g); pt.rotation.z = 0.093;
    if(k % 2 === 0){ const rib = add(box(0.7, 0.03, 0.03, 0.006), burnt, -0.38, 0.5, 0, g); rib.rotation.z = 0.093; }
  }
  const ring = add(new THREE.TorusGeometry(0.535, 0.03, 8, 28), metal, -8.22, cyN, cz); ring.rotation.y = Math.PI/2;
  const fh = add(new THREE.TorusGeometry(0.25, 0.025, 6, 20), burnt, -8.8, cyN, cz); fh.rotation.y = Math.PI/2;
  const cone = add(cyl(0.02, 0.16, 0.3, 14), burnt, -8.85, cyN, cz); cone.rotation.z = Math.PI/2;
  for(let k=0;k<8;k++){ const g = group(-8.78, cyN, cz); g.rotation.x = k/8*Math.PI*2; add(box(0.03, 0.4, 0.025, 0.005), burnt, 0, 0.22, 0, g); }
}

// =====================================================================
// CANOPY FRAMES, SEAT, HUD, MIRRORS
// =====================================================================
patch(canP, uC(5.92), uC(6.0), 0.0, 1.0, 0.012, frameM, 1, 20);       // windscreen arch
patch(canP, uC(3.18), uC(3.26), 0.0, 1.0, 0.012, frameM, 1, 16);      // canopy rear bow
for(const v of [0.3, 0.7]) patch(canP, uC(6.0), uC(6.62), v - 0.012, v + 0.012, 0.012, frameM, 6, 1); // windscreen posts
for(const z of [-0.2, 0, 0.2]){
  const m = add(box(0.06, 0.04, 0.1, 0.01), dark, 5.92, canP(uC(5.96), 0.5 - z*0.9)[1] - 0.02, z); m.rotation.z = 0.4;
}
{ // K-36 seat top and HUD visible through the glass
  const sx = 4.55, sy = fusTop(4.55) - 0.2;
  add(box(0.3, 0.55, 0.42, 0.05), M(0x2e3236), sx, sy - 0.05, 0);
  add(box(0.22, 0.26, 0.36, 0.04), M(0x5a5f4a), sx + 0.04, sy + 0.32, 0);      // headrest pad
  for(const z of [-0.12, 0.12]){ const h = add(box(0.04, 0.12, 0.04, 0.01), M(0xd8c235), sx + 0.15, sy + 0.42, z); h.rotation.z = 0.3; }
  add(box(0.35, 0.14, 0.6, 0.03), dark, 5.55, fusTop(5.55) - 0.06, 0);        // coaming
  const hud = add(box(0.02, 0.18, 0.2, 0.005), M(0x6fb08f, {transparent:true, opacity:0.5}), 5.62, fusTop(5.62) + 0.13, 0); hud.rotation.z = 0.35;
  add(box(0.06, 0.1, 0.16, 0.01), dark, 5.65, fusTop(5.65) + 0.03, 0);
}

// =====================================================================
// SPINE AIRBRAKE, PROBE FAIRING, PITOT & AoA VANES, TAILHOOK, STINGER
// =====================================================================
patch(fusP, uF(-0.6), uF(1.9), 0.19, 0.31, 0.01, greyD, 8, 6);              // dorsal airbrake
const pit = rod([10.25, 2.04, 0], [10.95, 2.04, 0], 0.022, metal, 8, 0.014);  // nose pitot
add(cyl(0.035, 0.05, 0.12, 10), metal, 10.27, 2.04, 0).rotation.z = Math.PI/2;
for(const s of [1,-1]){
  const x = 8.6, p = fusP(uF(x), s>0 ? 0.04 : 0.46);
  const vb = add(box(0.06, 0.03, 0.05, 0.01), metal, p[0], p[1], p[2] + s*0.01);
  const vane = add(box(0.14, 0.012, 0.05, 0.003), metal, p[0] - 0.05, p[1] + 0.02, p[2] + s*0.035); vane.rotation.z = -0.3;
}
{ // retractable refuelling probe fairing, port side ahead of the canopy
  const g = add(new THREE.SphereGeometry(1, 18, 10), grey, 6.35, 2.92, -0.47); g.scale.set(0.85, 0.12, 0.12);
  patch(fusP, uF(5.6), uF(7.0), 0.385, 0.395, 0.008, darkS, 6, 1);
}
{ // tailhook stowed under the shortened stinger
  const y0 = fusBot(-8.4) + 0.02;
  add(box(0.5, 0.1, 0.18, 0.03), metal, -8.4, y0, 0);
  rod([-8.4, y0 - 0.02, 0], [-10.45, fusBot(-10.45) - 0.06, 0], 0.045, M(0x33363a), 10);
  add(box(0.28, 0.1, 0.16, 0.03), M(0xc8b63a), -10.55, fusBot(-10.5) - 0.07, 0);           // hook point (yellow/black)
  add(box(0.1, 0.1, 0.165, 0.02), dark, -10.42, fusBot(-10.45) - 0.07, 0);
  patch(fusP, uF(-10.4), uF(-8.6), 0.72, 0.78, 0.006, darkS, 6, 2);        // hook recess
}

// =====================================================================
// PANELLING — panels laid on every skin with small gaps; the darker base skin shows as panel lines
// =====================================================================
let seed = 1234; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
const pMats = [paint(0x8f969d, SM), paint(0x91989f, SM), paint(0x8d949b, SM), paint(0x939aa0, SM)];
const pickM = () => pMats[Math.floor(rnd()*pMats.length)];
// inside tests used to skip panels that would be buried in another part
const inSE = (dz, dy, w, ht, hb, n) => Math.pow(Math.abs(dz)/w, n) + Math.pow(Math.abs(dy)/(dy>=0?ht:hb), n) < 1;
const inside = {
  fus: p => p[0] > FX0 && p[0] < FX1 && inSE(p[2], p[1]-fCy(p[0]), fW(p[0]), fHt(p[0]), fHb(p[0]), fN(p[0])),
  cb: p => { const z = Math.abs(p[2]); if(z > CBZ) return false; const le = cbLE(z), c = (le - p[0])/(le - CB_TE); if(c < 0 || c > 1) return false; return Math.abs(p[1]-2.27) < halfT(c, lerp(0.56, 0.42, z/CBZ), 0.45); },
  wing: p => { const z = Math.abs(p[2]); if(z < WZ0 || z > WZ1) return false; const c = (wLE(z) - p[0])/(wLE(z)-wTE(z)); if(c<0||c>1) return false; return Math.abs(p[1]-wY(z)) < halfT(c, wT(z)); },
  nac: p => { const s = p[2] > 0 ? 1 : -1; return p[0] > -8.25 && p[0] < 3.0 && inSE(p[2]-s*NZ, p[1]-nCy(p[0]), nW(p[0]), nHt(p[0]), nHb(p[0]), nN(p[0])); },
  can: p => { if(p[0] < CX0 || p[0] > CX1) return false; const yb = fusTop(p[0]) - SINK; return p[1] > yb && inSE(p[2], p[1]-yb, cW(p[0]), cH(p[0]), 1, 2.2); },
};
const PANELS = [];
const buried = (p, own) => Object.keys(inside).some(k => k !== own && inside[k](p));
function panels(P, us, vs, gu, gv, own, o={}){
  let n = 0;
  for(let i=0;i<us.length-1;i++) for(let j=0;j<vs.length-1;j++){
    const u0 = us[i]+gu, u1 = us[i+1]-gu, v0 = vs[j]+gv, v1 = vs[j+1]-gv;
    if(u1 <= u0 || v1 <= v0) continue;
    const c = onSurf(P, (u0+u1)/2, (v0+v1)/2), q = [c.p[0]+c.n[0]*0.02, c.p[1]+c.n[1]*0.02, c.p[2]+c.n[2]*0.02];
    if(buried(q, own)) continue;
    if(o.skip && o.skip(c.p)) continue;
    patch(P, u0, u1, v0, v1, o.off || 0.006, o.mat || pickM(), o.nu || 3, o.nv || 3); n++;
    PANELS.push({P, u0, u1, v0, v1});
  }
  return n;
}
const vTop = c => Math.acos(2*c - 1)/(2*Math.PI), vBot = c => 1 - Math.acos(2*c - 1)/(2*Math.PI);
// fuselage (radome stays smooth)
{
  const xs = [-10.55, -9.7, -8.8, -7.9, -7.0, -6.1, -5.2, -4.3, -3.4, -2.5, -1.6, -0.7, 0.2, 1.1, 2.0, 2.85, 3.7, 4.55, 5.4, 6.25, 7.0, 7.6];
  const vs = []; for(let k=0;k<=20;k++) vs.push(k/20);
  panels(fusP, xs.map(uF), vs, 0.018/(FX1-FX0), 0.0035, 'fus', {skip: p => p[0] > -0.7 && p[0] < 1.9 && p[1] > fusTop(p[0]) - 0.25});
}
// centre body / LERX
for(const s of [1,-1]){
  const P = s > 0 ? cbR : cbL;
  const us = [0.84, 1.2, 1.6, 2.0, 2.45].map(z => z/CBZ);
  const ct = [0.995, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.12, 0.05, 0.005];
  panels(P, us, ct.map(vTop), 0.008, 0.0025, 'cb');
  panels(P, us, ct.slice().reverse().map(vBot), 0.008, 0.0025, 'cb');
}
// outer wings (between slats and flaps)
for(const s of [1,-1]){
  const strips = [[2.45, 3.15, 1.05], [3.15, 3.88, 1.05], [4.05, 4.78, 0.95], [4.78, 5.48, 0.95], [5.58, 6.2, 0.8], [6.2, 6.85, 0.8]];
  for(const [z0, z1, ch] of strips){
    const cm = wLE(z1) - wTE(z1), lo = 0.64/cm + 0.01, hi = 1 - (ch + 0.03)/cm;
    const cs = []; const nC = Math.max(2, Math.round((hi - lo)*cm/0.9)); for(let k=0;k<=nC;k++) cs.push(lerp(hi, lo, k/nC));
    panels(wingU[s], [zU(z0), zU(z1)], cs.map(vTop), 0.002, 0.0025, 'wing', {nu: 2});
    panels(wingU[s], [zU(z0), zU(z1)], cs.slice().reverse().map(vBot), 0.002, 0.0025, 'wing', {nu: 2});
  }
}
// nacelles
for(const s of [1,-1]){
  const xs = [-8.1, -7.1, -6.0, -4.9, -3.8, -2.7, -1.6, -0.5, 0.6, 1.7, 2.75];
  const vs = []; for(let k=0;k<=14;k++) vs.push(k/14);
  panels(nac[s], xs.map(x => (x + 8.25)/11.35), vs, 0.0016, 0.004, 'nac');
}
// fins (both faces), booms, stabilators, canards
for(const s of [1,-1]){
  const fu = [2.45, 3.3, 4.15, 5.0, 5.48].map(y => (y - FY0)/(FY1 - FY0));
  const fc = [0.48, 0.27, 0.03];
  panels(finP[s], fu, fc.map(vTop), 0.004, 0.003, 'fin');
  panels(finP[s], fu, fc.slice().reverse().map(vBot), 0.004, 0.003, 'fin');
  const bvs = []; for(let k=0;k<=8;k++) bvs.push(k/8);
  panels(boomP[s], [0.05, 0.25, 0.45, 0.65, 0.85, 0.98], bvs, 0.004, 0.006, 'boom');
  const su = [0.1, 0.4, 0.7, 0.96], sc = [0.92, 0.6, 0.3, 0.04];
  panels(stP[s], su, sc.map(vTop), 0.006, 0.003, 'stab');
  panels(stP[s], su, sc.slice().reverse().map(vBot), 0.006, 0.003, 'stab');
  const cu = [0.12, 0.55, 0.96], cc = [0.92, 0.5, 0.06];
  panels(cnP[s], cu, cc.map(vTop), 0.008, 0.004, 'can');
  panels(cnP[s], cu, cc.slice().reverse().map(vBot), 0.008, 0.004, 'can');
}
patch(fusP, uF(7.62), uF(7.69), 0, 1, 0.005, darkS, 1, 40);   // radome joint seam

// =====================================================================
// TEAM MARKINGS (team colour): segmented fuselage + nacelle bands, fin bands, wingtip caps
// =====================================================================
for(const s of [1,-1]){
  const vc = s > 0 ? 0.0 : 0.5, vb0 = s > 0 ? 0.03 : 0.47 - 0.028, vb1 = vb0 + 0.028;
  // forebody: 7 segments following the curve of the nose
  const segX = [7.3, 6.55, 5.8, 5.05, 4.3, 3.55, 2.8, 2.05];
  for(let i=0;i<segX.length-1;i++){
    const x0 = segX[i+1] + 0.07, x1 = segX[i] - 0.07;
    const m = patch(fusP, uF(x0), uF(x1), vb0, vb1, 0.014, team, 4, 3); m.name = 'team_fus';
  }
  // nacelle outer side: 6 segments
  const nv0 = s > 0 ? 0.985 : 0.485, nv1 = nv0 + 0.03;
  const nX = [2.2, 0.9, -0.4, -1.7, -3.0, -4.3, -5.6];
  for(let i=0;i<nX.length-1;i++){
    const x0 = nX[i+1] + 0.08, x1 = nX[i] - 0.08;
    const P = (u,v) => nac[s](u, v % 1);
    const m = patch(P, (x0+8.25)/11.35, (x1+8.25)/11.35, nv0, nv1, 0.014, team, 4, 3); m.name = 'team_nac';
  }
  // fin bands, both faces of each fin
  const u0 = (4.35 - FY0)/(FY1-FY0), u1 = (4.7 - FY0)/(FY1-FY0);
  patch(finP[s], u0, u1, vTop(0.7), vTop(0.02), 0.016, team, 2, 8).name = 'team_fin';
  patch(finP[s], u0, u1, vBot(0.02), vBot(0.7), 0.016, team, 2, 8).name = 'team_fin';
  patch(finP[s], (5.05 - FY0)/(FY1-FY0), (5.18 - FY0)/(FY1-FY0), vTop(0.55), vTop(0.02), 0.016, team, 2, 8).name = 'team_fin';
  patch(finP[s], (5.05 - FY0)/(FY1-FY0), (5.18 - FY0)/(FY1-FY0), vBot(0.02), vBot(0.55), 0.016, team, 2, 8).name = 'team_fin';
  // wingtip team band on the outer wing panel (top)
  patch(wingU[s], zU(6.45), zU(6.7), vTop(0.88), vTop(0.15), 0.012, team, 2, 8).name = 'team_wing';
}

// =====================================================================
// SMALL DETAIL
// =====================================================================
// static dischargers (wing TE, stabilator tips, fin tips)
function wick(x, y, z){ add(box(0.06, 0.025, 0.025, 0.005), metal, x + 0.02, y, z); rod([x, y, z], [x - 0.22, y, z], 0.007, dark, 5); }
for(const s of [1,-1]){
  for(const z of [6.3, 6.6, 6.85]) wick(wTE(z) - 0.01, wY(z) - 0.005, s*z);
  for(const z of [4.4, 4.75]) wick(stTE(z) - 0.01, 2.2 - (z-SZ0)*0.03, s*z);
  for(const y of [5.2, 5.5]) wick(finTE(y) - 0.01, y, s*BZ);
  wick(finTE(5.85) - 0.0, 5.85, s*BZ);
}
// navigation lights
for(const s of [1,-1]){
  const xc = (wLE(WZ1) + wTE(WZ1))/2 + 0.1;
  add(new THREE.SphereGeometry(0.05, 10, 8), s > 0 ? greenL : redL, xc + 0.95, wY(WZ1) + 0.07, s*(WZ1 + 0.06));
  add(box(0.12, 0.05, 0.06, 0.01), lampM, finTE(5.7) + 0.05, 5.7, s*(BZ + 0.035));
  add(box(0.2, 0.04, 0.03, 0.01), M(0xbfe8b0), -6.5, 2.35, s*(BZ + 0.255));          // formation light strip on boom
}
add(new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI*2, 0, Math.PI/2), redL, -1.2, fusTop(-1.2) - 0.01, 0);  // spine beacon
add(new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI*2, Math.PI/2, Math.PI/2), redL, -4.0, fusBot(-4.0) + 0.01, 0); // belly beacon
// blade antennas on the fuselage
function blade(x, v, h, len, mat=dielec){
  const {p, n} = onSurf(fusP, uF(x), v);
  const base = add(box(len*1.2, 0.03, 0.07, 0.01), metal, p[0], p[1], p[2]); alignY(base, n);
  const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); alignY(g, n); R.add(g);
  const sh = new THREE.Shape([new THREE.Vector2(len*0.5, 0), new THREE.Vector2(-len*0.5, 0), new THREE.Vector2(-len*0.5 - h*0.5, h), new THREE.Vector2(-len*0.5 - h*0.2, h)]);
  const geo = new THREE.ExtrudeGeometry(sh, {depth: 0.025, bevelEnabled:false}); geo.translate(0, 0, -0.0125);
  add(geo, mat, 0, 0, 0, g);
}
blade(-2.3, 0.25, 0.22, 0.3); blade(-4.6, 0.25, 0.18, 0.26); blade(7.1, 0.25, 0.12, 0.16); blade(-6.2, 0.25, 0.16, 0.22);
blade(-5.6, 0.75, 0.2, 0.28); blade(-7.2, 0.75, 0.16, 0.22); blade(6.0, 0.75, 0.14, 0.2); blade(7.2, 0.75, 0.12, 0.18);
blade(6.95, 0.18, 0.09, 0.12, metal); blade(6.95, 0.32, 0.09, 0.12, metal);
// GSh-30-1 cannon in the starboard LERX root: muzzle, port fairing and cooling louvres
{
  const z = 1.02, y = 2.2;
  const port = add(new THREE.SphereGeometry(1, 14, 8), grey, 4.05, y, z); port.scale.set(0.7, 0.09, 0.11);
  const mz = rod([4.0, y, z], [4.75, y, z], 0.045, dark, 10); 
  add(cyl(0.06, 0.06, 0.06, 10), metal, 4.62, y, z).rotation.z = Math.PI/2;
  for(let i=0;i<6;i++){ const x = 3.2 + i*0.12; add(box(0.05, 0.02, 0.22, 0.005), darkS, x, cbR(z/CBZ, vTop((cbLE(z) - x)/(cbLE(z) - CB_TE)))[1] + 0.005, z + 0.05); }
}
// intake FOD grilles and nacelle auxiliary louvres
for(const s of [1,-1]){
  const cy = nCy(3.0), cz = s*NZ;
  for(let k=-2;k<=2;k++){ const y = cy + k*0.16; add(box(0.03, 0.03, 1.02, 0.008), steel, 2.55 - (y-cy)*RAKE, y, cz); }
  for(const dz of [-0.26, 0, 0.26]){ const b = add(box(0.03, 0.88, 0.03, 0.008), steel, 2.55, cy, cz + dz); b.rotation.z = Math.atan(RAKE); }
  for(let i=0;i<7;i++){
    const x = 2.0 - i*0.13, yb = nCy(x) - nHb(x);
    const l = add(box(0.09, 0.025, 0.42, 0.006), darkS, x, yb + 0.004, cz); l.rotation.z = 0.35;
  }
  add(box(1.0, 0.012, 0.5, 0.003), greyD, 1.6, nCy(1.6) - nHb(1.6) - 0.002, cz);
  // engine bay cooling scoops on the outer nacelle side
  for(const x of [-2.2, -4.0, -5.8]){
    const y = nCy(x) + 0.12, zz = s*(NZ + nW(x) - 0.01);
    add(box(0.32, 0.12, 0.07, 0.02), grey, x, y, zz);
    add(box(0.04, 0.08, 0.06, 0.005), darkS, x + 0.15, y, zz + s*0.01);
  }
}
// kick-in boarding steps, port side
for(const [x, y] of [[3.9, 1.95], [4.6, 2.45], [5.0, 2.85]]){ const v = thAt(x, -fW(x), true); const P = fusP; const vv = 0.5 - (y - fCy(x))/(fHt(x))*0.2; patch(P, uF(x-0.1), uF(x+0.1), vv - 0.008, vv + 0.008, 0.012, darkS, 1, 1); }
// chaff / flare dispensers on top of the tail stinger
for(const s of [1,-1]){
  const x0 = -9.0, y = fusTop(-9.4);
  const bx = add(box(1.1, 0.08, 0.16, 0.02), greyD, x0 - 0.55, y - 0.01, s*0.13);
  for(let i=0;i<8;i++) for(let j=0;j<2;j++) add(cyl(0.025, 0.025, 0.02, 8), darkS, x0 - 0.12 - i*0.125, y + 0.035, s*(0.09 + j*0.075));
}
// wheel hub bolts
for(const [x, r, z, w] of [[MGX, MGR, MGZ, 0.34], [MGX, MGR, -MGZ, 0.34], [NGX-0.12, NGR, 0.2, 0.2], [NGX-0.12, NGR, -0.2, 0.2]]){
  const s = Math.sign(z);
  for(let i=0;i<8;i++){ const a = i/8*Math.PI*2, rr = r*0.42; const b = add(cyl(0.018, 0.018, 0.03, 6), metal, x + Math.cos(a)*rr, r + Math.sin(a)*rr, z + s*w*0.44); b.rotation.x = Math.PI/2; }
}
// gear: brake lines, door actuators, nose steering rams
for(const s of [1,-1]){
  rod([-1.2, 2.0, s*2.06], [-1.68, 0.62, s*2.07], 0.012, dark, 5);
  rod([-1.0, 1.4, s*2.5], [-0.6, wingY(-0.6, 2.4, false) + 0.02, s*2.4], 0.02, metal, 6);
  rod([NGX + 0.02, 1.25, s*0.1], [NGX + 0.3, fusBot(NGX + 0.3) + 0.03, s*0.12], 0.018, metal, 6);
}
add(box(0.12, 0.08, 0.1, 0.02), metal, NGX - 0.22, 0.45, 0);    // tow lug

// =====================================================================
// MORE DETAIL: inner nozzle flaps, warning markings, walkways, missile umbilicals, fastener rows
// =====================================================================
for(const s of [1,-1]){
  const cz = s*NZ, cyN = 1.70;
  for(let k=0;k<20;k++){
    const a = (k + 0.5)/20*Math.PI*2;
    const g = group(-8.6, cyN, cz); g.rotation.x = a;
    const pt = add(box(0.6, 0.015, 0.12, 0.005), burnt, -0.42, 0.425, 0, g); pt.rotation.z = 0.08;
  }
}
const warnRed = M(0xb4302a, {roughness:0.6}), warnYel = M(0xd9b934, {roughness:0.6});
for(const s of [1,-1]){
  // ejection-seat warning triangle under the cockpit
  const tri = new THREE.Shape([new THREE.Vector2(0, 0.12), new THREE.Vector2(-0.1, -0.06), new THREE.Vector2(0.1, -0.06)]);
  const tg = new THREE.ExtrudeGeometry(tri, {depth: 0.008, bevelEnabled:false});
  const p = fusP(uF(4.0), s > 0 ? 0.07 : 0.43);
  const t = add(tg, warnRed, p[0], p[1], p[2] + s*0.0); t.rotation.y = s > 0 ? 0 : Math.PI;
  t.position.z += s*0.004;
  // red intake danger chevrons on the nacelle outer side, just behind the lip
  for(let i=0;i<2;i++){
    const x = 2.55 - i*0.18;
    const m = patch((u,v) => nac[s](u, v % 1), (x - 0.06 + 8.25)/11.35, (x + 0.06 + 8.25)/11.35, s > 0 ? 0.04 : 0.54, s > 0 ? 0.07 : 0.57, 0.012, warnRed, 1, 2);
  }
  // walkway outline on the centre body (dark strips)
  const P = s > 0 ? cbR : cbL;
  for(const z of [1.0, 1.75]) patch(P, z/CBZ, (z + 0.03)/CBZ, vTop(0.62), vTop(0.35), 0.009, darkS, 1, 6);
  patch(P, 1.0/CBZ, 1.78/CBZ, vTop(0.355), vTop(0.35), 0.009, darkS, 4, 1);
  patch(P, 1.0/CBZ, 1.78/CBZ, vTop(0.62), vTop(0.615), 0.009, darkS, 4, 1);
}
// fastener rows along the forward edge of every panel
const fastM = paint(0x81888f, {flatShading:false});
const fastG = cyl(0.016, 0.016, 0.012, 6);
const SPACING = 0.27;
for(const pn of PANELS){
  const {P, u0, u1, v0, v1} = pn;
  const a = P(u0, v0), b = P(u0, v1), L = Math.hypot(...sub(b, a));
  const du = 0.035/Math.max(0.05, Math.hypot(...sub(P(u1, v0), a)))*(u1-u0);
  const k = Math.max(1, Math.round(L/SPACING));
  for(let i=0;i<k;i++){
    const v = lerp(v0, v1, (i + 0.5)/k);
    stud(fastG, fastM, P, u0 + du, v, 0.008);
  }
}

}});
