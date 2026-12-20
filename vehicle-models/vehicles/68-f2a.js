// Mitsubishi F-2A — JASDF maritime strike / support fighter. Built from scratch.
// Axes: +X nose, +Y up, +Z starboard. Metres. Parked, gear down.
registerVehicle({ id:'f2a', name:'Mitsubishi F-2A', nation:'Japan', role:'Maritime strike and support fighter', build(K){
const {THREE, add, box, cyl, group, extrude, plate, paint, camo, M, mats} = K;
const team = mats.team;
const V3 = THREE.Vector3;
const SM = {flatShading:false};

// ---------------- materials ----------------
const upper  = camo(['#4b70aa','#2a4177'], {flatShading:false, scale:0.42, seed:5});
const lower  = paint(0x86a2cb, SM);
const radome = paint(0x56698f, SM);
const blueD  = paint(0x2d4374, SM);
const blueM  = paint(0x4b70aa, SM);
const seam   = M(0x1c2639, {roughness:0.8});
const glass  = M(0x1d3e55, {roughness:0.22, metalness:0.2, flatShading:false});
const frameM = paint(0x33496f, SM);
const metal  = M(0x4e4a46, {roughness:0.45, metalness:0.35, flatShading:false});
const metalD = M(0x3f3c39, {roughness:0.5, metalness:0.3});
const burnt  = M(0x24221f, {roughness:0.7});
const hole   = M(0x0e1013, {roughness:1});
const gearW  = M(0xd9d8d2, {roughness:0.6, flatShading:false});
const gearS  = M(0xb8b8b2, {roughness:0.4, metalness:0.4, flatShading:false});
const chrome = M(0xcfd3d6, {roughness:0.2, metalness:0.7, flatShading:false});
const tyre   = M(0x1a1a1a, {roughness:0.95, flatShading:false});
const wellM  = M(0xc9c8c1, {roughness:0.8});
const msl    = M(0xe6e4dc, {roughness:0.55, flatShading:false});
const mslG   = M(0x9a9c98, {roughness:0.6, flatShading:false});
const seeker = M(0x3a4048, {roughness:0.25, metalness:0.3, flatShading:false});
const yellowB= M(0xc8a23a, {roughness:0.6});
const brownB = M(0x7a5a3a, {roughness:0.7});
const lampW  = M(0xf4f1e8, {roughness:0.2, emissive:new THREE.Color(0x222018)});
const navR   = M(0xc0281e, {roughness:0.3});
const navG   = M(0x2a9a3a, {roughness:0.3});
const black  = M(0x161616);
const white  = M(0xeeeeea, {roughness:0.7});

// ---------------- geometry utilities ----------------
// build an indexed mesh, orienting every triangle so its normal agrees with want(centroid, normal)
function mk(pos, idx, uv, want, mat, smooth=true){
  const P = i => new V3(pos[i*3], pos[i*3+1], pos[i*3+2]);
  const out = [];
  for(let k=0;k<idx.length;k+=3){
    const a=idx[k], b=idx[k+1], c=idx[k+2];
    const A=P(a), B=P(b), C=P(c);
    const n = new V3().subVectors(B,A).cross(new V3().subVectors(C,A));
    if(n.lengthSq() < 1e-16) continue;
    const ctr = A.clone().add(B).add(C).multiplyScalar(1/3);
    if(n.dot(want(ctr, n)) < 0) out.push(a,c,b); else out.push(a,b,c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(out);
  g.computeVertexNormals();
  return add(g, mat);
}
const lerp = (a,b,t) => a + (b-a)*t;
const cr = (p0,p1,p2,p3,t) => 0.5*((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t*t + (-p0+3*p1-3*p2+p3)*t*t*t);
const KEYS = ['x','hw','yt','yb','yc','nt','nb'];
// stations: {x, hw, yt, yb, yc, nt, nb}; sorted by descending x. Smoothly refined.
function refine(S, step=0.12){
  S = S.map(s => Object.assign({nt:2, nb:2, yc:(s.yt+s.yb)/2}, s));
  const R = [];
  for(let i=0;i<S.length-1;i++){
    const p0=S[Math.max(0,i-1)], p1=S[i], p2=S[i+1], p3=S[Math.min(S.length-1,i+2)];
    const k = Math.max(1, Math.ceil(Math.abs(p1.x-p2.x)/step));
    for(let j=0;j<k;j++){ const t=j/k, o={}; KEYS.forEach(q => o[q] = cr(p0[q],p1[q],p2[q],p3[q],t)); R.push(o); }
  }
  R.push(Object.assign({}, S[S.length-1]));
  return R;
}
function sect(st, th){
  const c=Math.cos(th), s=Math.sin(th);
  const n = s>=0 ? st.nt : st.nb;
  const pz = Math.sign(c)*Math.pow(Math.abs(c), 2/n);
  const py = Math.sign(s)*Math.pow(Math.abs(s), 2/n);
  const y = st.yc + (s>=0 ? (st.yt-st.yc) : (st.yc-st.yb))*py;
  return new V3(st.x, y, st.hw*pz);
}
function stAt(S, x){
  if(x >= S[0].x) return S[0];
  for(let i=0;i<S.length-1;i++){
    if(x <= S[i].x && x >= S[i+1].x){
      const t = (S[i].x - x)/Math.max(1e-6, S[i].x - S[i+1].x), o = {};
      KEYS.forEach(q => o[q] = lerp(S[i][q], S[i+1][q], t)); o.x = x; return o;
    }
  }
  return S[S.length-1];
}
const sp = (S,x,th) => sect(stAt(S,x), th);
function frame(S, x, th){
  const p = sp(S,x,th), d=0.02;
  const tx = sp(S,x+d,th).sub(sp(S,x-d,th));
  const tt = sp(S,x,th+d).sub(sp(S,x,th-d));
  const n = new V3().crossVectors(tx, tt).normalize();
  const st = stAt(S,x);
  const outv = new V3(0, p.y-st.yc, p.z);
  if(n.dot(outv) < 0) n.negate();
  return {p, n, tx:tx.normalize(), tt:tt.normalize()};
}
// lofted skin between angles th0..th1 (0 = starboard side, PI/2 = top), offset outward by off
function loft(S, th0, th1, nth, mat, off=0, x0=null, x1=null){
  let SS = S;
  if(x0 !== null){ SS = S.filter(s => s.x < x0 && s.x > x1); SS.unshift(stAt(S,x0)); SS.push(stAt(S,x1)); }
  const pos=[], uv=[], idx=[];
  SS.forEach(st => {
    for(let j=0;j<=nth;j++){
      const th = lerp(th0, th1, j/nth);
      let p = sect(st, th);
      if(off){ const f = frame(S, st.x, th); p = f.p.addScaledVector(f.n, off); }
      pos.push(p.x,p.y,p.z); uv.push(p.x*0.9, p.z*0.9 + p.y*0.5);
    }
  });
  const w = nth+1;
  for(let i=0;i<SS.length-1;i++) for(let j=0;j<nth;j++){
    const a=i*w+j, b=(i+1)*w+j, c=(i+1)*w+j+1, d=i*w+j+1;
    idx.push(a,b,c, a,c,d);
  }
  return mk(pos, idx, uv, (ctr) => { const st = stAt(S, ctr.x); return new V3(0, ctr.y-st.yc, ctr.z); }, mat);
}
// place a mesh on a loft surface: local Y = surface normal, local X = along +x
function stick(S, x, th, geo, mat, lift=0, spin=0){
  const f = frame(S, x, th);
  const Y = f.n, X = f.tx.clone().sub(Y.clone().multiplyScalar(f.tx.dot(Y))).normalize(), Z = new V3().crossVectors(X, Y);
  const m = add(geo, mat, f.p.x + Y.x*lift, f.p.y + Y.y*lift, f.p.z + Y.z*lift);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  if(spin) m.rotateY(spin);
  return m;
}
// NACA-style half thickness at chord fraction u (as fraction of chord, for thickness ratio t)
const ht = (u,t) => 5*t*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
// aerofoil surface through sections [{le:[x,y,z], c, t}], chord along -X, thickness along tdir.
// returns [sideA (+tdir), sideB (-tdir)]; u range lets you cut control-surface strips
function foil(secs, tdir, matA, matB, opts={}){
  const nc = opts.nc || 14, u0 = opts.u0 ?? 0, u1 = opts.u1 ?? 1, sc = opts.scale || 1, caps = opts.caps ?? true;
  const td = new V3(...tdir);
  const us = []; for(let k=0;k<nc;k++){ const q = k/(nc-1); us.push(lerp(u0, u1, u0===0 && u1===1 ? (1-Math.cos(Math.PI*q))/2 : q)); }
  const span = new V3(...secs[secs.length-1].le).sub(new V3(...secs[0].le)).normalize();
  const res = [];
  [1,-1].forEach((sg, si) => {
    const pos=[], uv=[], idx=[];
    secs.forEach(s => us.forEach(u => {
      const h = ht(Math.max(u,1e-4), s.t)*s.c*sc + (opts.lift||0);
      const p = new V3(s.le[0] - u*s.c, s.le[1], s.le[2]).addScaledVector(td, sg*h);
      pos.push(p.x,p.y,p.z); uv.push(p.x*0.9, p.z*0.9 + p.y*0.9);
    }));
    for(let i=0;i<secs.length-1;i++) for(let k=0;k<nc-1;k++){
      const a=i*nc+k, b=(i+1)*nc+k, c=(i+1)*nc+k+1, d=i*nc+k+1; idx.push(a,b,c, a,c,d);
    }
    const base = pos.length/3;
    if(caps && si===0){ // tip cap joins side A and side B at the last section, root cap at first
      [[secs.length-1, 1], [0, -1]].forEach(([i, dir]) => {
        const s = secs[i], b0 = pos.length/3;
        us.forEach(u => { const h = ht(Math.max(u,1e-4), s.t)*s.c*sc + (opts.lift||0); const p = new V3(s.le[0]-u*s.c, s.le[1], s.le[2]).addScaledVector(td, -h); pos.push(p.x,p.y,p.z); uv.push(p.x, p.z); });
        for(let k=0;k<nc-1;k++){ const a=i*nc+k, b=i*nc+k+1, c=b0+k+1, d=b0+k; idx.push(a,b,c, a,c,d); }
      });
    }
    res.push(mk(pos, idx, uv, (ctr, n) => {
      // cap triangles: want along span; skin: want +/- tdir
      if(Math.abs(n.clone().normalize().dot(td)) < 0.35){
        const i = Math.abs(ctr.clone().sub(new V3(...secs[0].le)).dot(span)) < 0.05 ? -1 : 1;
        return span.clone().multiplyScalar(i);
      }
      return td.clone().multiplyScalar(sg);
    }, si===0 ? matA : matB));
  });
  return res;
}
// interpolate a section along a foil (for placing things on wings)
function secAt(secs, f){ const a = secs[0], b = secs[secs.length-1]; return {le:a.le.map((v,i)=>lerp(v,b.le[i],f)), c:lerp(a.c,b.c,f), t:lerp(a.t,b.t,f)}; }

// ================= FUSELAGE =================
const YC = 2.06;
const FUS = refine([
  {x:5.55, hw:0.55, yt:2.57, yb:1.49, yc:2.03},
  {x:5.0,  hw:0.585, yt:2.62, yb:1.46, yc:2.04, nt:2.1, nb:2.3},
  {x:4.3,  hw:0.625, yt:2.67, yb:1.44, yc:YC, nt:2.2, nb:2.6},
  {x:3.5,  hw:0.665, yt:2.70, yb:1.42, yc:YC, nt:2.2, nb:2.8},
  {x:2.5,  hw:0.745, yt:2.72, yb:1.42, yc:YC, nt:2.3, nb:3.0},
  {x:1.6,  hw:0.82,  yt:2.79, yb:1.44, yc:YC, nt:2.1, nb:3.0},
  {x:0.9,  hw:0.865, yt:2.89, yb:1.45, yc:YC, nt:1.95, nb:3.0},
  {x:0.0,  hw:0.90,  yt:2.94, yb:1.46, yc:YC, nt:1.9, nb:3.0},
  {x:-1.2, hw:0.92,  yt:2.93, yb:1.48, yc:YC, nt:1.9, nb:3.0},
  {x:-2.6, hw:0.92,  yt:2.88, yb:1.50, yc:YC, nt:1.9, nb:3.0},
  {x:-4.0, hw:0.88,  yt:2.80, yb:1.55, yc:YC, nt:1.95, nb:2.8},
  {x:-5.5, hw:0.78,  yt:2.60, yb:1.62, yc:YC, nt:2.05, nb:2.5},
  {x:-6.6, hw:0.665, yt:2.42, yb:1.70, yc:2.05, nt:2.05, nb:2.2},
  {x:-7.02,hw:0.625, yt:2.36, yb:1.74, yc:2.05, nt:2.0, nb:2.0},
]);
const NOSE = refine([
  {x:7.76, hw:0.015, yt:2.0, yb:1.97, yc:1.985},
  {x:7.55, hw:0.15, yt:2.14, yb:1.84, yc:1.99},
  {x:7.2,  hw:0.28, yt:2.28, yb:1.72, yc:2.0},
  {x:6.7,  hw:0.40, yt:2.41, yb:1.61, yc:2.01},
  {x:6.15, hw:0.49, yt:2.51, yb:1.53, yc:2.02},
  {x:5.55, hw:0.55, yt:2.57, yb:1.49, yc:2.03},
].map(s => Object.assign(s, {x: 5.55 + (s.x-5.55)*(1.95/2.21)})), 0.08);
loft(FUS, 0, Math.PI, 28, upper);
loft(FUS, Math.PI, Math.PI*2, 28, lower);
loft(NOSE, 0, Math.PI*2, 40, radome);
// radome joint ring
loft(FUS, 0, Math.PI*2, 40, seam, 0.008, 5.56, 5.50);
// pitot boom on the radome tip
{ const pb = add(cyl(0.01,0.025,0.3,8), metal, 7.6, 1.985, 0); pb.rotation.z = Math.PI/2;
  const pc = add(cyl(0.03,0.03,0.05,8), metalD, 7.5, 1.985, 0); pc.rotation.z = Math.PI/2; }



// ================= CANOPY (three-piece, framed) =================
const CAN = refine([
  {x:4.88, hw:0.26, yt:2.60, yb:2.4, yc:2.42},
  {x:4.55, hw:0.42, yt:2.90, yb:2.4, yc:2.42},
  {x:4.1,  hw:0.50, yt:3.09, yb:2.4, yc:2.42},
  {x:3.5,  hw:0.53, yt:3.21, yb:2.4, yc:2.42},
  {x:2.8,  hw:0.53, yt:3.24, yb:2.4, yc:2.42},
  {x:2.1,  hw:0.49, yt:3.16, yb:2.4, yc:2.42},
  {x:1.5,  hw:0.41, yt:3.01, yb:2.4, yc:2.42},
  {x:1.05, hw:0.33, yt:2.88, yb:2.4, yc:2.42},
], 0.08);
loft(CAN, 0, Math.PI, 30, glass);

// ================= INTAKE (chin) =================
const INT = refine([
  {x:2.62, hw:0.56, yt:1.56, yb:0.93, yc:1.30, nt:2.4, nb:2.6},
  {x:2.0,  hw:0.58, yt:1.55, yb:0.93, yc:1.30, nt:2.4, nb:2.6},
  {x:1.0,  hw:0.60, yt:1.55, yb:0.97, yc:1.32, nt:2.4, nb:2.6},
  {x:0.0,  hw:0.62, yt:1.56, yb:1.05, yc:1.36, nt:2.4, nb:2.6},
  {x:-1.0, hw:0.63, yt:1.56, yb:1.18, yc:1.40, nt:2.4, nb:2.6},
  {x:-2.0, hw:0.58, yt:1.58, yb:1.35, yc:1.46, nt:2.4, nb:2.6},
  {x:-2.9, hw:0.45, yt:1.60, yb:1.50, yc:1.54, nt:2.4, nb:2.6},
]);
loft(INT, 0, Math.PI*2, 36, lower);

// ================= NOZZLE =================
const NZ = new V3(-7.02, 2.05, 0);

// ================= WINGS =================
const WY = 2.06;
const wingSecs = sd => [{le:[0.80, WY, sd*0.6], c:4.45, t:0.045}, {le:[-2.22, WY, sd*5.25], c:1.15, t:0.036}];
[-1,1].forEach(sd => foil(wingSecs(sd), [0,1,0], upper, lower));

// ================= HORIZONTAL STABS =================
const stabSecs = sd => [{le:[-4.75, 1.98, sd*0.7], c:2.45, t:0.045}, {le:[-6.68, 1.58, sd*3.05], c:0.80, t:0.04}];
[-1,1].forEach(sd => foil(stabSecs(sd), [0,1,0], upper, lower));

// ================= VERTICAL FIN =================
const finSecs = [{le:[-3.3, 2.35, 0], c:3.6, t:0.05}, {le:[-5.95, 4.96, 0], c:1.05, t:0.045}];
foil(finSecs, [0,0,1], upper, upper);

// ================= helpers for parts =================
function rod(a, b, r0, r1, mat, seg=10){
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A);
  const m = add(cyl(r1, r0, d.length(), seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2);
  m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
  return m;
}
// point on a loft surface at given x and z (top or bottom half)
function surfZ(S, x, z, top){
  const st = stAt(S, x); const az = Math.min(Math.abs(z), st.hw*0.999);
  let lo = top ? 0 : 1.5*Math.PI, hi = top ? 0.5*Math.PI : 2*Math.PI;
  for(let k=0;k<40;k++){ const m=(lo+hi)/2; const zz = sect(st, m).z; if(top ? zz > az : zz < az) lo = m; else hi = m; }
  const th = (lo+hi)/2, p = sect(st, th);
  return {th: z < 0 ? (top ? Math.PI - th : 3*Math.PI - th) : th, y: p.y};
}
const wLE = z => 0.8 - (Math.abs(z)-0.6)*0.6494;
const wC  = z => 4.45 - (Math.abs(z)-0.6)/4.65*3.3;
const wT  = z => 0.045 - (Math.abs(z)-0.6)/4.65*0.009;
function wingY(x, z, side){ const c = wC(z), u = Math.min(1, Math.max(1e-4, (wLE(z)-x)/c)); return WY + side*ht(u, wT(z))*c; }
function blade(pts, innerZ, yMid, tRoot, mTop, mBot){
  [1,-1].forEach(side => {
    const pos=[], uv=[], idx=[];
    pts.forEach(([x,z]) => {
      pos.push(x, yMid + side*tRoot/2, innerZ, x, yMid + side*0.006, z);
      uv.push(x*0.9, innerZ*0.9, x*0.9, z*0.9);
    });
    for(let i=0;i<pts.length-1;i++){ const a=i*2, b=i*2+1, c=i*2+3, d=i*2+2; idx.push(a,b,c, a,c,d); }
    mk(pos, idx, uv, () => new V3(0, side, 0), side>0 ? mTop : mBot);
  });
}

// ================= LERX (leading-edge root extensions) =================
[-1,1].forEach(sd => {
  const pts = [[4.75,0.42],[4.35,0.56],[3.8,0.68],[3.1,0.79],[2.4,0.89],[1.7,0.98],[1.05,1.08],[0.55,1.18],[0.38,1.23],[-0.2,1.3]].map(([x,z]) => [x, sd*z]);
  blade(pts, sd*0.3, WY, 0.12, upper, lower);
});

// ================= NOZZLE (F110 convergent-divergent) =================
{
  const nz = group(NZ.x, NZ.y, 0);
  const sh = add(cyl(0.585, 0.63, 0.32, 36), metal, -0.15, 0, 0, nz); sh.rotation.z = Math.PI/2;
  const sr = add(cyl(0.598, 0.598, 0.035, 36), metalD, -0.31, 0, 0, nz); sr.rotation.z = Math.PI/2;
  for(let i=0;i<16;i++){
    const a = i/16*Math.PI*2, pg = group(-0.32, 0, 0, nz); pg.rotation.x = a;
    const p = add(box(0.5, 0.03, 0.2, 0.008), metal, -0.25, 0.55, 0, pg); p.rotation.z = 0.17;
    const r = add(box(0.46, 0.022, 0.035, 0), metalD, -0.25, 0.567, 0.1, pg); r.rotation.z = 0.17;   // petal seal strip
  }
  const back = add(cyl(0.52, 0.52, 0.03, 28), M(0x1c1b1a), -0.36, 0, 0, nz); back.rotation.z = Math.PI/2;
  const fh = add(new THREE.TorusGeometry(0.3, 0.025, 6, 24), burnt, -0.39, 0, 0, nz); fh.rotation.y = Math.PI/2;
  const fh2 = add(new THREE.TorusGeometry(0.16, 0.02, 6, 18), burnt, -0.39, 0, 0, nz); fh2.rotation.y = Math.PI/2;
  const cone = add(cyl(0.02, 0.12, 0.22, 14), burnt, -0.48, 0, 0, nz); cone.rotation.z = Math.PI/2;
  for(let i=0;i<6;i++){ const sg = group(-0.385, 0, 0, nz); sg.rotation.x = i/6*Math.PI*2; add(box(0.03, 0.34, 0.03, 0), burnt, 0, 0.33, 0, sg); }
}

// ================= SPEED BRAKE HOUSINGS beside the nozzle =================
[-1,1].forEach(sd => {
  const g = group(-6.7, 2.05, sd*0.63);
  add(box(1.3, 0.24, 0.26, 0.06), upper, 0, 0.06, 0, g);
  add(box(1.3, 0.12, 0.25, 0.05), lower, 0, -0.09, 0, g);
  add(box(0.012, 0.25, 0.27, 0), seam, -0.2, 0.0, 0, g);              // panel split
  add(box(0.6, 0.012, 0.27, 0), seam, -0.38, -0.02, 0, g);              // clamshell split line
  add(box(0.08, 0.06, 0.04, 0), metalD, -0.62, 0.0, sd*0.13, g);       // hinge
});

// ================= VENTRAL FINS =================
[-1,1].forEach(sd => {
  const g = group(0, 1.62, sd*0.5); g.rotation.x = sd*0.28;
  extrude([[-4.35,0.08],[-5.75,0.08],[-5.62,-0.5],[-5.05,-0.5]], 0.045, upper, 0, g, 0.01);
  extrude([[-4.6,-0.02],[-5.62,-0.02],[-5.6,-0.06],[-4.68,-0.06]], 0.055, seam, 0, g, 0);
});

// ================= MAIN LANDING GEAR =================
function tread(g, r, w, n, mat){
  for(let i=0;i<n;i++){ const a = i/n*Math.PI*2; const t = add(box(0.06, 0.025, w*0.8, 0), mat, Math.cos(a)*r, Math.sin(a)*r, 0, g); t.rotation.z = a + Math.PI/2; }
}
function wheel2(x, y, z, r, w, nT, sd){
  const g = group(x, y, z);
  const t = add(cyl(r, r, w, 30), tyre, 0, 0, 0, g); t.rotation.x = Math.PI/2;
  [-1,1].forEach(s => { const sw = add(new THREE.TorusGeometry(r*0.86, w*0.16, 6, 28), tyre, 0, 0, s*w*0.42, g); });
  tread(g, r, w, nT, black);
  [-1,1].forEach(s => { const h = add(cyl(r*0.6, r*0.6, 0.03, 22), gearW, 0, 0, s*w/2, g); h.rotation.x = Math.PI/2; });
  const cap = add(cyl(r*0.22, r*0.26, 0.05, 14), gearS, 0, 0, sd*(w/2+0.02), g); cap.rotation.x = Math.PI/2;
  for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; const b = add(cyl(0.012,0.012,0.03,6), metalD, Math.cos(a)*r*0.4, Math.sin(a)*r*0.4, sd*(w/2+0.02), g); b.rotation.x = Math.PI/2; }
  return g;
}
[-1,1].forEach(sd => {
  const fy = surfZ(FUS, -1.68, sd*0.8, false).y;
  const top = [-1.68, fy+0.04, sd*0.80], ax = [-1.75, 0.355, sd*1.08];
  const mid = top.map((v,i) => lerp(v, ax[i], 0.5));
  rod(top, mid, 0.085, 0.075, gearW, 14);                                    // oleo casing
  rod(mid, [ax[0], ax[1]+0.08, ax[2]], 0.055, 0.055, chrome, 12);             // piston
  rod([ax[0], ax[1]+0.09, ax[2]-sd*0.03], [ax[0], ax[1], ax[2]+sd*0.02], 0.07, 0.07, gearW, 10);  // axle housing
  rod([ax[0], ax[1], sd*1.03], [ax[0], ax[1], sd*1.33], 0.035, 0.035, gearS, 8);  // axle
  wheel2(-1.75, 0.355, sd*1.2, 0.355, 0.21, 26, sd);
  const fy2 = surfZ(FUS, -0.95, sd*0.72, false).y;
  rod([-0.95, fy2+0.03, sd*0.72], [mid[0]+0.02, mid[1]+0.05, mid[2]], 0.035, 0.035, gearW, 8);   // drag brace
  const fy3 = surfZ(FUS, -1.72, sd*0.55, false).y;
  rod([-1.72, fy3+0.03, sd*0.55], [mid[0], mid[1]-0.05, mid[2]], 0.03, 0.03, gearW, 8);           // side brace
  // torque links
  const tl = [lerp(mid[0],ax[0],0.3)+0.08, lerp(mid[1],ax[1],0.3), lerp(mid[2],ax[2],0.3)];
  rod([mid[0]+0.05, mid[1]-0.05, mid[2]], tl, 0.016, 0.016, gearS, 6);
  rod(tl, [ax[0]+0.05, ax[1]+0.12, ax[2]], 0.016, 0.016, gearS, 6);
  rod([top[0]-0.06, top[1]-0.1, top[2]], [ax[0]-0.06, ax[1]+0.1, ax[2]], 0.008, 0.008, black, 5);   // brake line
  // wheel well and door
  stick(FUS, -1.62, surfZ(FUS, -1.62, sd*0.74, false).th, box(1.25, 0.03, 0.34, 0.01), hole, -0.005);
  const dy = surfZ(FUS, -1.6, sd*0.95, false).y;
  add(box(1.25, 0.5, 0.025, 0.008), lower, -1.6, dy - 0.22, sd*0.955);
  [-0.4, 0.3].forEach(dx => add(box(0.06, 0.08, 0.04, 0), gearS, -1.6+dx, dy - 0.0, sd*0.955));  // hinges
});

// ================= NOSE LANDING GEAR =================
{
  const iy = surfZ(INT, 1.6, 0.01, false).y;
  rod([1.6, iy+0.06, 0], [1.6, 0.56, 0], 0.058, 0.055, gearW, 14);            // upper strut
  rod([1.6, 0.6, 0], [1.6, 0.42, 0], 0.04, 0.04, chrome, 12);                 // piston
  add(box(0.12, 0.06, 0.26, 0.015), gearW, 1.58, 0.43, 0);                    // fork crown
  [-1,1].forEach(s => {
    add(box(0.09, 0.22, 0.025, 0.006), gearW, 1.55, 0.32, s*0.115);           // fork legs
    const tw = add(box(0.07, 0.05, 0.04, 0), gearS, 1.67, 0.76, s*0.07);      // lamp brackets
    const lp = add(cyl(0.045, 0.045, 0.06, 12), gearW, 1.72, 0.76, s*0.07); lp.rotation.z = Math.PI/2;
    const lf = add(cyl(0.035, 0.035, 0.01, 12), lampW, 1.755, 0.76, s*0.07); lf.rotation.z = Math.PI/2;
  });
  const ng = wheel2(1.55, 0.23, 0, 0.23, 0.16, 18, 1);
  rod([1.55, 0.23, -0.13], [1.55, 0.23, 0.13], 0.025, 0.025, gearS, 8);
  rod([1.6, 0.5, 0.04], [1.68, 0.5, 0.04], 0.012, 0.012, gearS, 6);
  rod([1.6, 0.72, 0], [2.15, surfZ(INT, 2.15, 0.01, false).y + 0.04, 0], 0.025, 0.025, gearW, 8);   // drag brace
  rod([1.62, 0.62, 0.04], [1.66, 0.52, 0.04], 0.012, 0.012, gearS, 6);       // torque links
  rod([1.66, 0.52, 0.04], [1.62, 0.44, 0.04], 0.012, 0.012, gearS, 6);
  // well and doors
  add(box(0.8, 0.03, 0.22, 0.01), hole, 1.75, iy + 0.005, 0);
  [-1,1].forEach(s => {
    const dy = surfZ(INT, 1.75, s*0.15, false).y;
    add(box(0.8, 0.3, 0.022, 0.006), lower, 1.75, dy - 0.13, s*0.16);
  });
}
// ================= STORES =================
// triangular / cropped fin in the XY plane of group g, root along x at radius r0, then rolled by ang
function fin(g, xLE, root, tip, span, sweep, r0, thick, mat, ang){
  const fg = group(0, 0, 0, g); fg.rotation.x = ang;
  const pts = [[xLE, r0], [xLE-root, r0], [xLE-sweep-tip, r0+span], [xLE-sweep, r0+span]];
  if(tip < 0.005) pts.splice(2, 1);
  extrude(pts, thick, mat, 0, fg, 0);
  return fg;
}
function lathe(prof, mat, seg=20){ // prof [[x, r]] along X
  prof = prof.slice().sort((a,b) => a[0]-b[0]);
  const g = new THREE.LatheGeometry(prof.map(([x,r]) => new THREE.Vector2(Math.max(r,0.0005), x)), seg);
  g.rotateZ(-Math.PI/2); // lathe axis Y -> X (y=x)
  return g;
}
// AAM-3 short-range missile, axis along X, centred at origin of g. length 3.0, dia 0.127
function aam3(g, cfg=Math.PI/4){
  const R = 0.0635;
  add(lathe([[1.5,0],[1.49,0.018],[1.46,0.032],[1.42,0.036],[1.15,0.06],[1.1,R],[-1.42,R],[-1.48,0.05],[-1.5,0]], msl, 16), msl, 0,0,0, g);
  const dome = add(new THREE.SphereGeometry(0.036, 12, 8), seeker, 1.43, 0, 0, g);
  [0.55, 0.42].forEach(x => { const b = add(cyl(R+0.003, R+0.003, 0.03, 16), x>0.5?yellowB:brownB, x, 0, 0, g); b.rotation.z = Math.PI/2; });
  const nz = add(cyl(0.04, 0.045, 0.04, 12), burnt, -1.5, 0, 0, g); nz.rotation.z = Math.PI/2;
  for(let i=0;i<4;i++){
    const a = cfg + i*Math.PI/2;
    fin(g, 1.12, 0.22, 0.0, 0.09, 0.14, R*0.9, 0.008, mslG, a);        // canards
    fin(g, 1.24, 0.06, 0.0, 0.035, 0.05, R*0.9, 0.006, mslG, a);       // fixed nose strakes
    fin(g, -1.05, 0.38, 0.12, 0.25, 0.22, R*0.9, 0.009, msl, a);       // tail wings
    fin(g, -1.25, 0.06, 0.04, 0.05, 0.02, R+0.24, 0.012, mslG, a);     // rollerons
  }
  [0.35, -0.55].forEach(x => add(box(0.08, 0.03, 0.03, 0), metalD, x, R+0.012, 0, g));   // launch hangers
  add(box(1.2, 0.012, 0.03, 0), mslG, -0.1, R, 0, g);                                    // wiring tunnel
}
// ASM-2 anti-ship missile: length 4.0, dia 0.35, X-wings, ventral intake
function asm2(g){
  const R = 0.175;
  add(lathe([[2.0,0],[1.99,0.05],[1.96,0.085],[1.9,0.11],[1.7,0.155],[1.5,R],[-1.75,R],[-1.92,0.13],[-1.95,0.1]], msl, 22), msl, 0,0,0, g);
  add(new THREE.SphereGeometry(0.06, 12, 8), seeker, 1.97, 0, 0, g);
  [1.3, 0.2, -1.2].forEach(x => { const b = add(cyl(R+0.004, R+0.004, 0.025, 22), mslG, x, 0, 0, g); b.rotation.z = Math.PI/2; });
  { const b = add(cyl(R+0.005, R+0.005, 0.05, 22), yellowB, 0.85, 0, 0, g); b.rotation.z = Math.PI/2; }
  const nz = add(cyl(0.09, 0.1, 0.08, 14), burnt, -1.97, 0, 0, g); nz.rotation.z = Math.PI/2;
  add(cyl(0.07, 0.07, 0.01, 12), hole, -2.01, 0, 0, g).rotation.z = Math.PI/2;
  for(let i=0;i<4;i++){
    const a = Math.PI/4 + i*Math.PI/2;
    fin(g, 0.05, 0.75, 0.22, 0.4, 0.45, R*0.95, 0.014, msl, a);         // mid-body wings
    fin(g, -1.5, 0.38, 0.14, 0.24, 0.18, R*0.92, 0.012, msl, a);        // tail control fins
  }
  // ventral air intake between the lower wings
  const ig = group(-0.75, -R, 0, g);
  add(box(0.95, 0.13, 0.17, 0.03), msl, 0, -0.03, 0, ig);
  add(box(0.02, 0.08, 0.12, 0), hole, 0.47, -0.04, 0, ig);
  // lugs
  [0.35, -0.45].forEach(x => add(box(0.07, 0.03, 0.05, 0), metalD, x, R+0.008, 0, g));
}
// 600-gal class drop tank, length 4.4, dia 0.66
function tank(g){
  add(lathe([[2.2,0],[2.15,0.07],[2.0,0.17],[1.6,0.28],[1.0,0.33],[-1.0,0.33],[-1.6,0.28],[-2.0,0.16],[-2.2,0.04],[-2.22,0]], lower, 26), lower, 0,0,0, g);
  [1.0, -1.0, 0.0].forEach(x => { const b = add(cyl(0.334, 0.334, 0.02, 26), seam, x, 0, 0, g); b.rotation.z = Math.PI/2; });
  add(cyl(0.035, 0.035, 0.03, 10), metalD, 0.5, 0.33, 0, g);   // filler cap
  add(cyl(0.02, 0.02, 0.04, 8), metalD, 2.16, 0, 0, g).rotation.z = Math.PI/2;
  // small tail fins
  [-1,1].forEach(s => { const fg = fin(g, -1.6, 0.4, 0.15, 0.16, 0.2, 0.26, 0.012, lower, s*Math.PI*0.75); });
}
// pylon under the wing: blade from x0 (front) to x1 (rear), bottom at y=bot
function pylon(x0, x1, z, bot, thick=0.09){
  const top = WY + 0.01;
  extrude([[x0+0.05, top],[x1, top],[x1+0.12, bot],[x0+0.32, bot],[x0+0.05, bot+0.08]], thick, lower, z, K.root, 0.015);
  add(box(x0-x1-0.45, 0.012, thick+0.01, 0), seam, (x0+x1)/2 + 0.08, bot + 0.07, z);        // access panel line
  // sway braces either side
  [x0+0.4, x1+0.35].forEach(x => [-1,1].forEach(s => {
    rod([x, bot+0.05, z+s*thick*0.4], [x, bot-0.03, z+s*0.11], 0.012, 0.012, metalD, 5);
    add(box(0.05, 0.02, 0.04, 0), metalD, x, bot-0.035, z+s*0.11);
  }));
}
function rail(x0, x1, z, y, w=0.07, h=0.08){
  const len = x0-x1;
  add(box(len, h, w, 0.012), lower, (x0+x1)/2, y, z);
  const nf = add(cyl(0.001, w*0.55, 0.22, 10), lower, x0+0.11, y, z); nf.rotation.z = -Math.PI/2; nf.scale.set(1, 1, h/w);
  add(box(len*0.9, 0.012, w*0.55, 0), metalD, (x0+x1)/2, y-h/2, z);       // launcher slot
}

[-1,1].forEach(sd => {
  // wingtip launcher and AAM-3
  { const z = sd*5.305, y = WY;
    rail(-0.85, -3.15, z, y, 0.11, 0.12);
    const g = group(-2.2, y - 0.1, sd*5.36); aam3(g); }
  // outer pylon + AAM-3
  { const z = sd*4.45, bot = 1.84;
    pylon(-1.8, -3.15, z, bot, 0.08);
    rail(-1.45, -3.35, z, bot - 0.03, 0.06, 0.06);
    const g = group(-2.35, bot - 0.06 - 0.072, z); aam3(g); }
  // two ASM-2 stations
  [[2.5, -0.9, -2.65, -1.6], [3.5, -1.4, -3.05, -2.05]].forEach(([zz, x0, x1, xc]) => {
    const z = sd*zz, bot = 1.70;
    pylon(x0, x1, z, bot, 0.1);
    const g = group(xc, bot - 0.175 - 0.008, z); asm2(g);
  });
  // inboard wet station + drop tank
  { const z = sd*1.68, bot = 1.66;
    pylon(-0.55, -2.4, z, bot, 0.11);
    const g = group(-1.35, bot - 0.33 - 0.005, z); tank(g); }
});
// ================= surface-detail helpers =================
const dotM  = M(0x22325a, {roughness:0.7});
const dotL  = M(0x5d7bb0, {roughness:0.7});
const panelU = paint(0x5476b0, SM);
const panelL = paint(0x93acd2, SM);
const YD = new V3(0,1,0), ZD = new V3(0,0,1);
function fPt(secs, td, f, u, side, lift=0){ const s = secAt(secs, f); const h = ht(Math.max(u,1e-4), s.t)*s.c; return new V3(s.le[0]-u*s.c, s.le[1], s.le[2]).addScaledVector(td, side*(h+lift)); }
function fFrame(secs, td, f, u, side){
  const e = 0.004, p = fPt(secs, td, f, u, side);
  const du = fPt(secs, td, f, Math.min(1,u+e), side).sub(fPt(secs, td, f, Math.max(0.002,u-e), side));
  const df = fPt(secs, td, Math.min(1,f+e), u, side).sub(fPt(secs, td, Math.max(0,f-e), u, side));
  const n = new V3().crossVectors(du, df).normalize(); if(n.dot(td)*side < 0) n.negate();
  return {p, n, du:du.normalize().negate()};
}
function fStick(secs, td, f, u, side, geo, mat, lift=0){
  const F = fFrame(secs, td, f, u, side);
  const Y = F.n, X = F.du.clone().sub(Y.clone().multiplyScalar(F.du.dot(Y))).normalize(), Z = new V3().crossVectors(X, Y);
  const m = add(geo, mat, F.p.x + Y.x*lift, F.p.y + Y.y*lift, F.p.z + Y.z*lift);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  return m;
}
function fLine(secs, td, side, pts, w, mat, nPer=10){
  const S = [];
  for(let i=0;i<pts.length-1;i++) for(let k=0;k<(i===pts.length-2?nPer+1:nPer);k++){ const t=k/nPer; S.push([lerp(pts[i][0],pts[i+1][0],t), lerp(pts[i][1],pts[i+1][1],t)]); }
  const P = S.map(([f,u]) => fPt(secs, td, f, u, side, 0.0045));
  const pos=[], uv=[], idx=[];
  P.forEach((p,i) => {
    const t = P[Math.min(P.length-1,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize();
    const n = fFrame(secs, td, S[i][0], S[i][1], side).n;
    const wv = new V3().crossVectors(n, t).normalize().multiplyScalar(w/2);
    const a = p.clone().add(wv), b = p.clone().sub(wv);
    pos.push(a.x,a.y,a.z, b.x,b.y,b.z); uv.push(0,0,0,0);
  });
  for(let i=0;i<P.length-1;i++){ const a=i*2,b=i*2+1,c=i*2+3,d=i*2+2; idx.push(a,b,c, a,c,d); }
  return mk(pos, idx, uv, () => td.clone().multiplyScalar(side), mat);
}
function fDots(secs, td, side, a, b, n, mat, sz=0.028){
  for(let i=0;i<n;i++){ const t = n===1 ? 0.5 : i/(n-1); fStick(secs, td, lerp(a[0],b[0],t), lerp(a[1],b[1],t), side, new THREE.BoxGeometry(sz, 0.008, sz), mat, 0.002); }
}
// fuselage ribbons
const fLong = (S, th, x0, x1, mat=seam, w=0.016) => loft(S, th - w/1.6, th + w/1.6, 1, mat, 0.005, x0, x1);
const fRing = (S, x, th0, th1, mat=seam, w=0.016) => loft(S, th0, th1, 18, mat, 0.005, x + w/2, x - w/2);
function fsDots(S, th, x0, x1, n, mat=dotM, sz=0.026){
  for(let i=0;i<n;i++){ const x = lerp(x0, x1, n===1?0.5:i/(n-1)); stick(S, x, th, new THREE.BoxGeometry(sz, 0.008, sz), mat, 0.004); }
}
function frDots(S, x, th0, th1, n, mat=dotM, sz=0.026){
  for(let i=0;i<n;i++){ const th = lerp(th0, th1, n===1?0.5:i/(n-1)); stick(S, x, th, new THREE.BoxGeometry(sz, 0.008, sz), mat, 0.004); }
}

// ================= CANOPY FRAMES =================
[4.22, 2.36].forEach(x => loft(CAN, 0, Math.PI, 26, frameM, 0.012, x + 0.045, x - 0.045));
loft(CAN, 0, Math.PI, 26, frameM, 0.012, 1.22, 1.05);                         // rear bow
[[0, 0.16], [Math.PI-0.16, Math.PI]].forEach(([a,b]) => loft(CAN, a, b, 2, frameM, 0.012, 4.9, 1.05));   // sill rails
[-1,1].forEach(s => {                                                          // rear-view mirrors on the bow
  const th = s>0 ? 0.55 : Math.PI-0.55;
  stick(CAN, 4.17, th, box(0.03, 0.05, 0.1, 0.006), frameM, 0.02);
  stick(CAN, 4.12, th, box(0.012, 0.045, 0.09, 0), chrome, 0.05);
  stick(CAN, 2.3, th, box(0.05, 0.03, 0.06, 0.006), frameM, 0.015);           // canopy latch fairings
});
stick(CAN, 1.6, Math.PI/2, box(0.25, 0.05, 0.05, 0.01), frameM, 0.0);         // canopy hinge fairing

// ================= INTAKE MOUTH =================
{
  const st = stAt(INT, 2.62), pos=[], uv=[], idx=[], N=36;
  for(let j=0;j<=N;j++){
    const th = j/N*Math.PI*2, o = sect(st, th), c = new V3(st.x, st.yc, 0), i = o.clone().sub(c).multiplyScalar(0.88).add(c);
    pos.push(o.x+0.01, o.y, o.z, i.x+0.01, i.y, i.z); uv.push(0,0,0,0);
  }
  for(let j=0;j<N;j++){ const a=j*2,b=j*2+1,c=j*2+3,d=j*2+2; idx.push(a,b,c,a,c,d); }
  mk(pos, idx, uv, () => new V3(1,0,0), lower);
  // inner duct wall (faces inward) and engine face
  const P=[], U=[], I=[], xs=[2.63, 2.2, 1.7, 1.2];
  xs.forEach(x => { const s2 = stAt(INT, x); for(let j=0;j<=N;j++){ const o = sect(s2, j/N*Math.PI*2), c = new V3(x, s2.yc, 0); const q = o.sub(c).multiplyScalar(0.88).add(c); P.push(q.x,q.y,q.z); U.push(0,0); } });
  for(let i=0;i<xs.length-1;i++) for(let j=0;j<N;j++){ const a=i*(N+1)+j,b=(i+1)*(N+1)+j,c=b+1,d=a+1; I.push(a,b,c,a,c,d); }
  mk(P, I, U, (ctr) => { const s2 = stAt(INT, ctr.x); return new V3(0, s2.yc-ctr.y, -ctr.z); }, M(0x29303b, {flatShading:false}));
  const s3 = stAt(INT, 1.2), shp = new THREE.Shape();
  for(let j=0;j<N;j++){ const o = sect(s3, j/N*Math.PI*2); const q = [o.z*0.9, s3.yc + (o.y-s3.yc)*0.9]; j ? shp.lineTo(q[0], q[1]) : shp.moveTo(q[0], q[1]); }
  const fg = new THREE.ShapeGeometry(shp); fg.rotateY(Math.PI/2);
  add(fg, hole, 1.22, 0, 0);
}

// ================= CONTROL SURFACES & WING DETAIL =================
[-1,1].forEach(sd => {
  const W = wingSecs(sd), Sb = stabSecs(sd);
  [1,-1].forEach(side => {
    fLine(W, YD, side, [[0.07,0.16],[1.0,0.16]], 0.018, seam, 16);                 // LE flap hinge
    fLine(W, YD, side, [[0.08,0.995],[0.08,0.76],[0.62,0.76],[0.62,0.995]], 0.018, seam, 10);   // flaperon
    [0.3, 0.5].forEach(f => fLine(W, YD, side, [[f,0.16],[f,0.76]], 0.012, seam, 6));
    fLine(W, YD, side, [[0.62,0.55],[1.0,0.55]], 0.012, seam, 6);
    fLine(Sb, YD, side, [[0.05,0.2],[0.95,0.2]], 0.012, seam, 8);
    // rivet rows
    [0.22, 0.45, 0.68].forEach(u => fDots(W, YD, side, [0.08,u], [0.97,u], side>0 ? 36 : 26, side>0 ? dotM : dotL));
    [0.3, 0.5, 0.75, 0.9].forEach(f => fDots(W, YD, side, [f,0.2], [f,0.74], side>0 ? 9 : 7, side>0 ? dotM : dotL));
    [0.35, 0.6].forEach(u => fDots(Sb, YD, side, [0.06,u], [0.92,u], 14, side>0 ? dotM : dotL));
  });
  // access panels on top of the wing
  [[0.18,0.35],[0.36,0.33],[0.18,0.58],[0.4,0.6],[0.7,0.38],[0.82,0.5]].forEach(([f,u]) => fStick(W, YD, f, u, 1, box(0.32, 0.01, 0.22, 0.004), panelU, 0.001));
  [[0.2,0.4],[0.45,0.35],[0.25,0.62],[0.7,0.45]].forEach(([f,u]) => fStick(W, YD, f, u, -1, box(0.34, 0.01, 0.24, 0.004), panelL, 0.001));
  // flaperon actuator fairings under the wing
  [0.16, 0.36, 0.56].forEach(f => { const m = fStick(W, YD, f, 0.83, -1, box(0.55, 0.07, 0.07, 0.02), lower, 0.02); });
  // static dischargers on wing, stab
  [0.7, 0.83, 0.96].forEach(f => { const p = fPt(W, YD, f, 1, 1); rod([p.x+0.02, p.y-0.005, p.z], [p.x-0.14, p.y-0.005, p.z], 0.006, 0.003, black, 4); });
  [0.8, 0.95].forEach(f => { const p = fPt(Sb, YD, f, 1, 1); rod([p.x+0.02, p.y-0.004, p.z], [p.x-0.13, p.y-0.004, p.z], 0.006, 0.003, black, 4); });
  // stab pivot fairing
  { const p = fPt(Sb, YD, 0.02, 0.42, 1); add(cyl(0.08, 0.08, 0.14, 12), lower, p.x, p.y - 0.02, sd*0.78).rotation.x = Math.PI/2; }
  // wingtip nav light under the launcher front
  add(box(0.08, 0.04, 0.05, 0.01), sd>0 ? navG : navR, -0.92, WY - 0.075, sd*5.305);
});
// fin: rudder, spar rivets, tip fairing, drag chute housing
[1,-1].forEach(side => {
  fLine(finSecs, ZD, side, [[0.17,0.73],[0.58,0.73],[0.58,0.995]], 0.018, seam, 10);
  fLine(finSecs, ZD, side, [[0.17,0.25],[0.94,0.25]], 0.012, seam, 10);
  fLine(finSecs, ZD, side, [[0.4,0.08],[0.4,0.73]], 0.012, seam, 6);
  fLine(finSecs, ZD, side, [[0.75,0.08],[0.75,0.95]], 0.012, seam, 6);
  [0.18, 0.45, 0.62].forEach(u => fDots(finSecs, ZD, side, [0.2,u], [0.93,u], 20, dotM));
  fStick(finSecs, ZD, 0.55, 0.45, side, box(0.3, 0.01, 0.2, 0.004), panelU, 0.001);
});
{ // fin tip fairing (antenna / light housing)
  const p0 = fPt(finSecs, ZD, 1, 0, 1);
  const tf = add(lathe([[0.0,0.0],[-0.08,0.03],[-0.3,0.045],[-1.15,0.045],[-1.25,0.02]], blueM, 12), blueM, p0.x+0.05, p0.y - 0.05, 0);
  add(box(0.05, 0.04, 0.05, 0.008), lampW, p0.x - 1.2, p0.y - 0.05, 0);
  // rudder static dischargers
  [0.62, 0.8].forEach(f => { const p = fPt(finSecs, ZD, f, 1, 1); rod([p.x+0.02, p.y, 0], [p.x-0.13, p.y, 0], 0.006, 0.003, black, 4); });
  // fin LE antenna strip & nav light
  [0.3, 0.6].forEach(f => { const p = fPt(finSecs, ZD, f, 0.0, 1); add(box(0.08, 0.1, 0.04, 0.01), blueD, p.x - 0.03, p.y, 0); });
  // drag-chute housing at the fin root (F-2 style)
  const DC = refine([{x:-5.6, hw:0.06, yt:2.62, yb:2.35, yc:2.45},{x:-6.1, hw:0.24, yt:2.7, yb:2.3, yc:2.45},{x:-6.9, hw:0.27, yt:2.72, yb:2.3, yc:2.45},{x:-7.32, hw:0.25, yt:2.7, yb:2.3, yc:2.45}]);
  loft(DC, 0, Math.PI, 16, upper);
  const cap = add(new THREE.CircleGeometry(1, 20, 0, Math.PI), blueD, -7.32, 2.45, 0); cap.rotation.y = -Math.PI/2; cap.scale.set(0.25, 0.25, 1);
  fRing(DC, -7.0, 0.05, Math.PI-0.05);
}

// ================= TEAM MARKINGS =================
// segmented band along both fuselage sides
[[0.24, 0.47], [Math.PI-0.47, Math.PI-0.24]].forEach(([a,b]) => {
  const segs = [[5.35,4.35],[4.15,3.15],[2.95,1.95],[1.75,0.75],[0.55,-0.45],[-0.65,-1.65],[-1.85,-2.85],[-3.05,-4.05],[-4.25,-5.25],[-5.45,-6.3]];
  segs.forEach(([x0,x1]) => loft(FUS, a, b, 4, team, 0.009, x0, x1));
});
// band on each side of the fin
foil([secAt(finSecs, 0.62), secAt(finSecs, 0.72)], [0,0,1], team, team, {scale:1.0, lift:0.006, caps:false});
// wingtip launcher bands and small team-colour number plate on the nose sides
[-1,1].forEach(sd => {
  add(box(0.5, 0.125, 0.115, 0.01), team, -1.25, WY, sd*5.305);
  stick(FUS, 4.65, sd>0 ? 0.12 : Math.PI-0.12, box(0.42, 0.01, 0.2, 0.01), team, 0.006);
  [0, 1].forEach(k => stick(FUS, 4.75 - k*0.18, sd>0 ? 0.12 : Math.PI-0.12, box(0.11, 0.012, 0.14, 0), white, 0.011));
});

// ================= FUSELAGE PANELLING =================
const PORT = th => Math.PI - th;
[0.14, PORT(0.14)].forEach(th => { fLong(FUS, th, 5.4, -6.8); fsDots(FUS, th + (th<1?0.035:-0.035), 5.35, -6.7, 60); });
[0.98, PORT(0.98)].forEach(th => { fLong(FUS, th, 0.95, -5.6); fsDots(FUS, th + (th<1.5?-0.04:0.04), 0.9, -5.5, 36); });
[5.22, 4.97, 0.98, -0.3, -1.6, -2.9, -4.2, -5.4, -6.4].forEach(x => {
  fRing(FUS, x, 0.06, Math.PI-0.06);
  frDots(FUS, x - 0.04, 0.1, 1.35, 8); frDots(FUS, x - 0.04, Math.PI-1.35, Math.PI-0.1, 8);
});
[-3.4, -4.6, -5.8].forEach(x => { fRing(FUS, x, Math.PI+0.06, 2*Math.PI-0.06); frDots(FUS, x + 0.04, Math.PI+0.15, 2*Math.PI-0.15, 14, dotL); });
[2.2, 1.0, -0.2, -1.3].forEach(x => { fRing(INT, x, Math.PI+0.05, 2*Math.PI-0.05); frDots(INT, x - 0.04, Math.PI+0.2, 2*Math.PI-0.2, 10, dotL); });
[0.4, 2*Math.PI-0.4].forEach(th => {});
// access panels
[[4.4,0.6],[3.6,0.55],[0.3,0.75],[-1.0,0.7],[-2.2,0.72],[-3.6,0.68],[-4.8,0.62],[-1.0,1.2],[-3.6,1.15]].forEach(([x,th]) => [th, PORT(th)].forEach(t => stick(FUS, x, t, box(0.42, 0.012, 0.26, 0.005), panelU, 0.002)));
[[4.6,-0.25],[3.8,-0.28],[-3.0,-0.3],[-4.0,-0.35],[-5.0,-0.4]].forEach(([x,th]) => [2*Math.PI+th, Math.PI-th].forEach(t => stick(FUS, x, t, box(0.42, 0.012, 0.24, 0.005), panelL, 0.002)));

// ================= GUN (M61, port LERX root) =================
{ const th = PORT(0.2);
  stick(FUS, 3.0, th, box(0.42, 0.03, 0.1, 0.02), hole, 0.0);
  stick(FUS, 3.0, th, box(0.5, 0.012, 0.16, 0.01), metalD, -0.004);
  for(let i=0;i<6;i++) stick(FUS, 2.55 - i*0.085, th + 0.02, box(0.05, 0.012, 0.11, 0), hole, 0.004);
}
// ================= AIR-REFUELLING RECEPTACLE (spine) =================
stick(FUS, -0.25, Math.PI/2, box(0.62, 0.02, 0.34, 0.01), blueD, 0.0);
stick(FUS, -0.25, Math.PI/2, box(0.42, 0.03, 0.16, 0.02), hole, 0.004);
[-1,1].forEach(s => stick(FUS, 0.12, Math.PI/2 + s*0.17, box(0.06, 0.02, 0.04, 0), lampW, 0.006));
stick(FUS, -0.25, Math.PI/2, box(0.66, 0.012, 0.012, 0), seam, 0.012);

// ================= ANTENNAS, PROBES, LIGHTS =================
function antenna(S, x, th, h, len, mat=blueD){
  stick(S, x, th, box(len*1.2, 0.02, 0.09, 0.008), mat, 0.0);
  const m = stick(S, x, th, new THREE.BufferGeometry(), mat, 0.0);
  const sh = new THREE.Shape([[len/2,0],[-len/2,0],[-len/2+0.04,h],[-len/2+0.1,h]].map(p => new THREE.Vector2(...p)));
  m.geometry = new THREE.ExtrudeGeometry(sh, {depth:0.025, bevelEnabled:false}); m.geometry.translate(0,0,-0.0125);
  return m;
}
antenna(FUS, -2.3, Math.PI/2, 0.22, 0.32);          // UHF
antenna(FUS, -1.2, Math.PI/2, 0.12, 0.2);           // VHF/data-link
antenna(INT, 0.4, 1.5*Math.PI, 0.18, 0.26, lower);  // IFF under the intake
antenna(FUS, -3.9, 1.5*Math.PI + 0.35, 0.16, 0.24, lower);
antenna(FUS, -3.9, 1.5*Math.PI - 0.35, 0.16, 0.24, lower);
stick(FUS, 0.4, Math.PI/2, cyl(0.08, 0.09, 0.025, 14), blueD, 0.0);          // GPS patch
[-1,1].forEach(sd => {
  const t = sd>0 ? 0.32 : PORT(0.32), t2 = sd>0 ? 0.62 : PORT(0.62);
  // AOA vane and pitot-static probes on the nose
  stick(FUS, 5.15, t, cyl(0.035, 0.04, 0.02, 10), metalD, 0.0);
  stick(FUS, 5.15, t, cyl(0.008, 0.012, 0.16, 6), metal, 0.08);
  stick(FUS, 5.15, t, box(0.06, 0.03, 0.012, 0), metal, 0.16);
  stick(FUS, 5.35, t2, cyl(0.03, 0.035, 0.02, 10), metalD, 0.0);
  stick(FUS, 5.35, t2, cyl(0.009, 0.014, 0.12, 6), metal, 0.06);
  // RWR antenna bumps
  stick(FUS, 5.0, sd>0 ? -0.05 : PORT(-0.05), box(0.16, 0.05, 0.09, 0.02), blueD, 0.0);
  stick(FUS, -6.75, sd>0 ? 0.1 : PORT(0.1), box(0.2, 0.06, 0.1, 0.02), blueD, 0.0);
  // formation light strips
  [[4.35, 0.05], [0.4, 0.7], [-5.9, 0.2]].forEach(([x,th]) => stick(FUS, x, sd>0 ? th : PORT(th), box(0.36, 0.012, 0.045, 0), M(0xb8d8a0, {roughness:0.4}), 0.006));
  // intake side nav lights
  stick(INT, 1.9, sd>0 ? 0.1 : PORT(0.1), box(0.1, 0.03, 0.06, 0.01), sd>0 ? navG : navR, 0.0);
  // static ports
  [4.1, 3.9].forEach(x => stick(FUS, x, sd>0 ? 0.0 : Math.PI, cyl(0.025, 0.025, 0.01, 10), metal, 0.003));
  // ECS / engine-bay vents and louvres on the lower rear fuselage
  stick(FUS, -3.6, sd>0 ? 2*Math.PI-0.32 : PORT(-0.32), box(0.95, 0.012, 0.2, 0.005), metalD, 0.001);
  for(let i=0;i<10;i++) stick(FUS, -3.2 - i*0.085, sd>0 ? 2*Math.PI-0.32 : PORT(-0.32), box(0.035, 0.02, 0.17, 0), hole, 0.004);
  // chaff / flare dispensers
  const dth = sd>0 ? 2*Math.PI-0.75 : PORT(-0.75);
  stick(FUS, -4.75, dth, box(0.78, 0.02, 0.24, 0.006), metalD, 0.0);
  for(let i=0;i<8;i++) for(let j=0;j<2;j++) stick(FUS, -4.45 - i*0.085, dth + (j-0.5)*0.11, box(0.06, 0.015, 0.06, 0), black, 0.012);
  // LE flap actuator fairings under the wing
  const W = wingSecs(sd);
  [0.2, 0.5, 0.8].forEach(f => fStick(W, YD, f, 0.1, -1, box(0.3, 0.04, 0.05, 0.015), lower, 0.012));
});
stick(INT, -0.4, 1.5*Math.PI, cyl(0.05, 0.06, 0.06, 12), navR, 0.02);     // belly anti-collision beacon
stick(FUS, -3.05, Math.PI/2, box(0.3, 0.12, 0.16, 0.04), blueD, 0.0);      // ram-air scoop at fin root
stick(FUS, -3.05, Math.PI/2, box(0.02, 0.07, 0.1, 0), hole, 0.03).position.x += 0.15;
// arresting hook between the ventral fins
{ const y0 = surfZ(FUS, -5.6, 0.01, false).y;
  rod([-5.0, y0 + 0.02, 0], [-6.4, y0 - 0.05, 0], 0.035, 0.03, M(0x2b2b2b), 8);
  add(box(0.18, 0.08, 0.08, 0.02), yellowB, -6.45, y0 - 0.06, 0);
  add(box(1.5, 0.05, 0.12, 0.01), lower, -5.7, y0 + 0.02, 0);
  add(box(0.12, 0.08, 0.14, 0.02), metalD, -5.0, y0 - 0.01, 0); }

// ================= PYLON & LAUNCHER FASTENERS =================
[-1,1].forEach(sd => {
  [[4.45, -1.9, -3.1, 1.84], [3.5, -1.5, -2.95, 1.70], [2.5, -1.0, -2.55, 1.70], [1.68, -0.65, -2.3, 1.66]].forEach(([zz, x0, x1, bot]) => {
    for(let i=0;i<4;i++) [-1,1].forEach(s => add(box(0.025, 0.025, 0.012, 0), metalD, lerp(x0, x1, i/3) - 0.15, bot + 0.15, sd*zz + s*0.05));
  });
  for(let i=0;i<6;i++) add(box(0.025, 0.012, 0.025, 0), metalD, -1.0 - i*0.4, WY + 0.064, sd*5.305);
});

// ================= GROUND EQUIPMENT: chocks and remove-before-flight tags =================
const chockM = M(0xd8c23a, {roughness:0.8});
function chock(x, z, r, w, dir){
  const d = r*0.55;
  const m = extrude([[0,0],[0.22*dir,0],[0.22*dir, 0.04],[0.06*dir, 0.2]], w, chockM, z, K.root, 0.01);
  m.position.x = x + dir*(Math.sqrt(r*r - (r-0.12)*(r-0.12)) - 0.07);
  return m;
}
[[-1.75, 1.2, 0.355, 0.3], [-1.75, -1.2, 0.355, 0.3], [1.55, 0, 0.23, 0.22]].forEach(([x,z,r,w]) => {
  chock(x, z, r, w, 1); chock(x, z, r, w, -1);
  add(box(r*2.2, 0.025, 0.025, 0), M(0x7a6a3a), x, 0.02, z + w/2 + 0.01);   // rope
});
const rbf = M(0xc8231b, {roughness:0.7});
function tag(x, y, z, len=0.35){ rod([x, y, z], [x - 0.02, y - 0.06, z], 0.004, 0.004, metalD, 4); add(box(0.05, len, 0.006, 0), rbf, x - 0.03, y - 0.06 - len/2, z); }
tag(7.55, 1.975, 0, 0.3);                                 // pitot cover
[-1,1].forEach(sd => {
  tag(-0.82, WY - 0.12, sd*5.36);                         // tip missile seeker cover
  tag(-0.88, 1.84 - 0.13, sd*4.45);
  tag(0.39, 1.70 - 0.183, sd*2.5);  tag(-0.06, 1.70 - 0.183, sd*3.5);
  tag(-1.72, 0.9, sd*1.0, 0.3);                           // main gear pins
});
tag(1.66, 0.8, 0.0, 0.25);


// ================= extra riveting on control surfaces, stabs, fin, ventrals =================
[-1,1].forEach(sd => {
  const W = wingSecs(sd), Sb = stabSecs(sd);
  [1,-1].forEach(side => {
    fDots(W, YD, side, [0.1,0.86], [0.6,0.86], 20, side>0 ? dotM : dotL);
    [0.3, 0.6].forEach(f => fDots(Sb, YD, side, [f,0.22], [f,0.88], 6, side>0 ? dotM : dotL));
  });
  // ventral fin and speed-brake rivets
  const g = group(0, 1.62, sd*0.5); g.rotation.x = sd*0.28;
  for(let i=0;i<8;i++) add(box(0.025, 0.025, 0.06, 0), dotM, -4.55 - i*0.15, 0.0, 0, g);
  for(let i=0;i<8;i++) add(box(0.025, 0.012, 0.025, 0), dotM, -6.1 - i*0.1, 2.05 + 0.18, sd*0.63);
});
[1,-1].forEach(side => [0.4, 0.75].forEach(f => fDots(finSecs, ZD, side, [f,0.1], [f,0.7], 8, dotM)));
//@@STAGE6




}});
