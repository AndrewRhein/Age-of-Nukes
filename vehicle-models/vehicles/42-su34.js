// Sukhoi Su-34 "Fullback" — two-seat strike bomber (Russia). Built from scratch for the RTS kit.
// Axes: +X nose, +Y up, +Z starboard. Units metres. Length 23.34, span 14.7, height 6.09.
registerVehicle({ id:'su34', name:'Sukhoi Su-34 Fullback', nation:'Russia', role:'Two-seat strike bomber', build(K){
const {THREE, add, box, cyl, group, paint, camo, M, mats} = K;
const team = mats.team;
const PI = Math.PI;
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const SM = {flatShading:false};

// ---------------- materials ----------------
const upper  = camo(['#67849a','#4c687e','#86a1b2'], {scale:0.5, seed:11, flatShading:false});
const lower  = paint(0xa9bcc8, SM);
const blueP  = paint(0x67849a, SM);        // plain upper blue-grey for small painted parts
const lightP = paint(0xa9bcc8, SM);        // plain under-surface light blue
const radomeM= paint(0x8a9ea9, SM);
const dielec = M(0x7e8b92, {flatShading:false, roughness:0.8});
const seamU  = M(0x41576a, {roughness:0.95});
const seamL  = M(0x7b8d99, {roughness:0.95});
const panelU = paint(0x5b778c, SM);
const panelL = paint(0x9aaebb, SM);
const glass  = M(0x1d4560, {roughness:0.25, flatShading:false});
const frameM = paint(0x5d788c, SM);
const metal  = M(0x6a6f73, {roughness:0.45, metalness:0.3, flatShading:false});
const steel  = M(0x3b3f42, {roughness:0.6, flatShading:false});
const darkM  = M(0x1e2124, {roughness:0.9});
const nozM   = M(0x5a554e, {roughness:0.6, metalness:0.35, flatShading:false, side:THREE.DoubleSide});
const nozD   = M(0x3a3632, {roughness:0.6, metalness:0.3, flatShading:false, side:THREE.DoubleSide});
const hotM   = M(0x26221f, {roughness:0.9, side:THREE.DoubleSide});
const gearP  = paint(0xb9c1c4, SM);
const chrome = M(0xc9ced1, {roughness:0.2, metalness:0.7, flatShading:false});
const hubG   = M(0x5c8a4f, {roughness:0.7, flatShading:false});   // Russian green wheel hubs
const tyreM  = M(0x1b1b1b, {roughness:0.95, flatShading:false});
const lampM  = mats.lamp;
const redL   = M(0xc8261e, {roughness:0.4});
const grnL   = M(0x23a446, {roughness:0.4});
const yellow = M(0xd2b43a, {roughness:0.7});
const redM   = M(0xa3241b, {roughness:0.7});

// ---------------- math helpers ----------------
const lerp = (a,b,t) => a+(b-a)*t;
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const spow = (v,e) => Math.sign(v)*Math.pow(Math.abs(v), e);
function mono(pts){ // monotone cubic interpolation of [[x,y],...]
  pts = pts.slice().sort((p,q) => p[0]-q[0]);
  const n = pts.length, xs = pts.map(p=>p[0]), ys = pts.map(p=>p[1]), d = [], m = new Array(n);
  for(let i=0;i<n-1;i++) d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
  m[0] = d[0]; m[n-1] = d[n-2];
  for(let i=1;i<n-1;i++) m[i] = (d[i-1]*d[i] <= 0) ? 0 : (d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){
    if(d[i] === 0){ m[i] = m[i+1] = 0; continue; }
    const a = m[i]/d[i], b = m[i+1]/d[i], s = a*a+b*b;
    if(s > 9){ const t = 3/Math.sqrt(s); m[i] = t*a*d[i]; m[i+1] = t*b*d[i]; }
  }
  return x => {
    if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
    let i = 0; while(x > xs[i+1]) i++;
    const h = xs[i+1]-xs[i], t = (x-xs[i])/h, t2 = t*t, t3 = t2*t;
    return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h*m[i+1];
  };
}
function table(rows, keys){ const o = {}; keys.forEach((k,j) => { if(j) o[k] = mono(rows.map(r => [r[0], r[j]])); }); return o; }
function naca(xf){ xf = clamp(xf,0,1); return 5*(0.2969*Math.sqrt(xf) - 0.126*xf - 0.3516*xf*xf + 0.2843*xf*xf*xf - 0.1036*xf*xf*xf*xf); }
function foil(a){ const s = a < 0.5 ? 1 : -1, t = a < 0.5 ? 1-2*a : 2*a-1; return [(1-Math.cos(PI*t))/2, s]; }

// orient a mesh: local Y along n, local X along hint (projected)
function orient(m, n, hint){
  const Y = n.clone().normalize();
  let X = hint.clone().sub(Y.clone().multiplyScalar(hint.dot(Y)));
  if(X.lengthSq() < 1e-6){ X = V(0,0,1).sub(Y.clone().multiplyScalar(Y.z)); }
  X.normalize();
  const Z = X.clone().cross(Y);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  return m;
}

// parametric surface: fn(a,b) -> Vector3, a in [0,1] (around), b in [0,1] (along)
function surf(fn, na, nb, mat, o = {}){
  const ca = !!o.closedA, NA = ca ? na : na+1, pos = [], uv = [], idx = [];
  for(let j=0;j<=nb;j++) for(let i=0;i<NA;i++){ const p = fn(i/na, j/nb); pos.push(p.x,p.y,p.z); uv.push(p.x+0.3*p.y, p.z+0.6*p.y); }
  for(let j=0;j<nb;j++) for(let i=0;i<na;i++){
    const i1 = ca ? (i+1)%na : i+1;
    const a = j*NA+i, b = j*NA+i1, c = (j+1)*NA+i, d = (j+1)*NA+i1;
    idx.push(a,b,c, b,d,c);
  }
  const [ea, eb, en] = o.expect;
  const P0 = fn(ea,eb), Pa = fn(ea+0.01,eb), Pb = fn(ea,eb+0.01);
  const sgn = Pa.clone().sub(P0).cross(Pb.clone().sub(P0)).dot(V(...en)) < 0 ? -1 : 1;
  if(sgn < 0) for(let k=0;k<idx.length;k+=3){ const t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx); g.computeVertexNormals();
  const S = { fn, sgn, mesh: mat ? add(g, mat) : null };
  S.at = (a,b) => {
    const e = 1e-3, p = fn(a,b);
    const sa = a+e <= 1 ? 1 : -1, sb = b+e <= 1 ? 1 : -1;
    const ta = fn(a+sa*e, b).sub(p).multiplyScalar(sa/e), tb = fn(a, b+sb*e).sub(p).multiplyScalar(sb/e);
    const n = ta.clone().cross(tb).normalize().multiplyScalar(sgn);
    return { p, n, la: ta.length(), lb: tb.length(), ta: ta.normalize(), tb: tb.normalize() };
  };
  // conforming patch offset along the normal
  S.decal = (a0,a1,b0,b1, m, off = 0.012) => {
    if(a0 > a1) [a0,a1] = [a1,a0]; if(b0 > b1) [b0,b1] = [b1,b0];
    const q = S.at((a0+a1)/2, (b0+b1)/2);
    const na2 = clamp(Math.ceil(q.la*(a1-a0)/0.12), 1, 60), nb2 = clamp(Math.ceil(q.lb*(b1-b0)/0.12), 1, 120);
    const P = [], I = [], U = [];
    for(let j=0;j<=nb2;j++) for(let i=0;i<=na2;i++){
      const r = S.at(lerp(a0,a1,i/na2), lerp(b0,b1,j/nb2));
      const p = r.p.addScaledVector(r.n, off); P.push(p.x,p.y,p.z); U.push(p.x+0.3*p.y, p.z+0.6*p.y);
    }
    for(let j=0;j<nb2;j++) for(let i=0;i<na2;i++){
      const a = j*(na2+1)+i, b = a+1, c = a+na2+1, d = c+1;
      if(sgn > 0) I.push(a,b,c, b,d,c); else I.push(a,c,b, b,c,d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P,3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2));
    g.setIndex(I); g.computeVertexNormals();
    return add(g, m);
  };
  // thin line at constant b across a0..a1 (w metres wide), and at constant a along b0..b1
  S.lineA = (b, a0, a1, w, m, off = 0.012) => { const q = S.at((a0+a1)/2, b); const db = w/q.lb/2; return S.decal(a0, a1, b-db, b+db, m, off); };
  S.lineB = (a, b0, b1, w, m, off = 0.012) => { const q = S.at(a, (b0+b1)/2); const da = w/q.la/2; return S.decal(a-da, a+da, b0, b1, m, off); };
  // stick a mesh onto the surface
  S.stick = (a, b, geo, m, off = 0, hint = V(1,0,0), rot = 0) => {
    const q = S.at(a,b), mesh = add(geo, m);
    mesh.position.copy(q.p).addScaledVector(q.n, off);
    orient(mesh, q.n, hint); if(rot) mesh.rotateY(rot);
    return mesh;
  };
  return S;
}
// orient a mesh so its local +Y runs from p0 to p1 (for struts/rods)
function rod(geo, m, p0, p1, parent){
  const mesh = add(geo, m, 0,0,0, parent);
  const d = p1.clone().sub(p0), L = d.length();
  mesh.position.copy(p0).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
  return mesh;
}
const strut = (r, p0, p1, m, parent, seg=10) => rod(cyl(r, r, p0.distanceTo(p1), seg), m, p0, p1, parent);
// lathe around the X axis: profile [[r, x], ...]
function lathe(prof, seg, m, x=0, y=0, z=0, parent){
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(p[0], 0.0005), p[1])), seg);
  const mesh = add(g, m, x, y, z, parent); mesh.rotation.z = -PI/2; return mesh;
}
const bx = (w,h,d) => new THREE.BoxGeometry(w,h,d);

// =====================================================================
// FUSELAGE (central body with the flattened "platypus" nose and long tail stinger)
// =====================================================================
const FR = [
//  x       w     yc    ht    hb    bt    bb
 [ 11.64, 0.03, 2.56, 0.02, 0.02, 0.6,  0.6 ],
 [ 11.58, 0.30, 2.54, 0.07, 0.06, 0.62, 0.6 ],
 [ 11.32, 0.60, 2.52, 0.16, 0.12, 0.66, 0.6 ],
 [ 10.80, 0.82, 2.50, 0.28, 0.21, 0.68, 0.58],
 [ 10.10, 0.93, 2.47, 0.43, 0.32, 0.68, 0.56],
 [  9.40, 1.01, 2.45, 0.56, 0.41, 0.68, 0.54],
 [  8.50, 1.11, 2.43, 0.70, 0.51, 0.64, 0.5 ],
 [  7.60, 1.17, 2.43, 0.83, 0.58, 0.55, 0.45],
 [  6.60, 1.19, 2.44, 0.92, 0.62, 0.42, 0.42],
 [  5.40, 1.19, 2.46, 0.97, 0.63, 0.4,  0.42],
 [  4.30, 1.17, 2.48, 1.28, 0.60, 0.45, 0.45],
 [  3.40, 1.14, 2.50, 1.52, 0.56, 0.5,  0.45],
 [  1.80, 1.08, 2.50, 1.38, 0.50, 0.5,  0.45],
 [  0.00, 1.02, 2.50, 1.18, 0.46, 0.5,  0.45],
 [ -2.00, 0.95, 2.50, 0.98, 0.44, 0.5,  0.45],
 [ -4.00, 0.86, 2.48, 0.80, 0.42, 0.5,  0.45],
 [ -5.80, 0.72, 2.42, 0.64, 0.42, 0.5,  0.45],
 [ -7.20, 0.62, 2.34, 0.54, 0.44, 0.5,  0.5 ],
 [ -9.00, 0.56, 2.30, 0.48, 0.44, 0.5,  0.5 ],
 [-10.90, 0.50, 2.28, 0.43, 0.41, 0.5,  0.5 ],
 [-11.45, 0.40, 2.28, 0.33, 0.31, 0.5,  0.5 ],
 [-11.66, 0.16, 2.28, 0.13, 0.12, 0.5,  0.5 ],
 [-11.70, 0.02, 2.28, 0.015,0.015,0.5,  0.5 ],
];
const F = table(FR, ['x','w','yc','ht','hb','bt','bb']);
const XN = 11.64, XT = -11.70, XR = 9.3;     // nose tip, tail tip, radome joint
const fuseTopY = (x, z) => { const c = clamp(z/F.w(x), -1, 1); return F.yc(x) + F.ht(x)*Math.pow(Math.max(0,1-c*c), F.bt(x)); };
const fuseBotY = (x, z) => { const c = clamp(z/F.w(x), -1, 1); return F.yc(x) - F.hb(x)*Math.pow(Math.max(0,1-c*c), F.bb(x)); };
const ftFn = (x0,x1) => (a,b) => { const x = lerp(x0,x1,b), c = Math.cos(PI*a); return V(x, fuseTopY(x, c*F.w(x)), c*F.w(x)); };
const fbFn = (x0,x1) => (a,b) => { const x = lerp(x0,x1,b), c = Math.cos(PI*a); return V(x, fuseBotY(x, c*F.w(x)), c*F.w(x)); };
const radTop = surf(ftFn(XN, XR), 28, 30, radomeM, {expect:[0.5,0.5,[0,1,0]]});
const radBot = surf(fbFn(XN, XR), 28, 30, radomeM, {expect:[0.5,0.5,[0,-1,0]]});
const fTop = surf(ftFn(XR, XT), 36, 170, upper, {expect:[0.5,0.5,[0,1,0]]});
const fBot = surf(fbFn(XR, XT), 36, 170, lower, {expect:[0.5,0.5,[0,-1,0]]});
const fb = x => (XR - x)/(XR - XT);            // fuselage b-parameter for a given x
const rb = x => (XN - x)/(XN - XR);            // radome b-parameter
const fa = (x, z) => Math.acos(clamp(z/F.w(x), -1, 1))/PI;   // a-parameter for a given z

// =====================================================================
// BLENDED CENTRE BODY + LERX (the wide flat Flanker "lifting body")
// =====================================================================
const BR = [
//  x      W     Tt    Tb
 [ 6.95, 0.90, 0.04, 0.03],
 [ 6.20, 1.25, 0.12, 0.07],
 [ 5.00, 1.60, 0.26, 0.14],
 [ 3.80, 1.98, 0.40, 0.20],
 [ 2.50, 2.20, 0.52, 0.25],
 [ 1.00, 2.38, 0.60, 0.27],
 [-1.00, 2.40, 0.62, 0.27],
 [-4.40, 2.40, 0.56, 0.26],
 [-5.30, 2.10, 0.48, 0.24],
 [-6.30, 1.50, 0.38, 0.22],
 [-7.10, 0.95, 0.27, 0.18],
 [-7.80, 0.52, 0.18, 0.14],
];
const B = table(BR, ['x','W','Tt','Tb']);
const BYC = 2.46;
const bodyTopY = (x, z) => { const c = clamp(z/B.W(x), -1, 1); return BYC + B.Tt(x)*Math.pow(Math.max(0,1-c*c), 0.75); };
const bodyBotY = (x, z) => { const c = clamp(z/B.W(x), -1, 1); return BYC - B.Tb(x)*Math.pow(Math.max(0,1-c*c), 0.75); };
const BX0 = 6.95, BX1 = -7.8;
const bTop = surf((a,b) => { const x = lerp(BX0,BX1,b), z = Math.cos(PI*a)*B.W(x); return V(x, bodyTopY(x,z), z); }, 40, 110, upper, {expect:[0.5,0.5,[0,1,0]]});
const bBot = surf((a,b) => { const x = lerp(BX0,BX1,b), z = Math.cos(PI*a)*B.W(x); return V(x, bodyBotY(x,z), z); }, 40, 110, lower, {expect:[0.5,0.5,[0,-1,0]]});
const bbp = x => (BX0 - x)/(BX0 - BX1);
const bap = (x, z) => Math.acos(clamp(z/B.W(x), -1, 1))/PI;

// =====================================================================
// ENGINE NACELLES with raked rectangular intakes
// =====================================================================
const NR = [
//  x       zc    yc    hw    hh    p
 [ 3.75, 1.55, 1.66, 0.50, 0.64, 4.6],
 [ 2.60, 1.56, 1.67, 0.55, 0.67, 4.2],
 [ 0.50, 1.52, 1.70, 0.61, 0.68, 3.6],
 [-2.00, 1.44, 1.74, 0.64, 0.66, 3.0],
 [-4.50, 1.31, 1.82, 0.65, 0.63, 2.5],
 [-6.20, 1.18, 1.92, 0.62, 0.60, 2.1],
 [-7.45, 1.10, 1.98, 0.58, 0.58, 2.0],
];
const N = table(NR, ['x','zc','yc','hw','hh','p']);
const NX0 = 3.75, NX1 = -7.45;
const nacFn = side => (a,b) => {
  const x0 = lerp(NX0, NX1, b), th = 2*PI*a, cs = Math.cos(th), sn = Math.sin(th);
  const e = 2/N.p(x0), sy = spow(sn, e);
  const x = x0 - 0.30*sy*(1 - clamp(b/0.13, 0, 1));          // raked intake mouth
  return V(x, N.yc(x0) + N.hh(x0)*sy, side*N.zc(x0) + N.hw(x0)*spow(cs, e));
};
const nac = [1,-1].map(s => surf(nacFn(s), 44, 90, upper, {closedA:true, expect:[0.25,0.5,[0,1,0]]}));
const nb_ = x => (NX0 - x)/(NX0 - NX1);
// nacelle a-parameter for the outboard side (cos>0 is +z) -> for side s, a of outboard = s>0 ? 0 : 0.5
const nacOut = s => s > 0 ? 0 : 0.5;

// =====================================================================
// WINGS
// =====================================================================
const wLE = z => 1.0 - (z-2.35)*0.90;
const wTE = z => -4.55 - (z-2.35)*0.064;
const wYC = z => 2.47 - (z-2.35)*0.035;
const wT  = z => 0.33 - (z-2.0)*0.042;
const WZ0 = 2.0, WZ1 = 7.05;
function liftFn(S0, S1, le, te, T, put){
  return (a,b) => {
    const s = lerp(S0,S1,b), [xf, sg] = foil(a); let th = T(s);
    if(b > 0.975) th *= Math.max(0.05, (1-b)/0.025);
    const L = le(s), Tr = te(s);
    return put(L - (L-Tr)*xf, s, sg*th*naca(xf));
  };
}
const wing = [1,-1].map(sd => surf(liftFn(WZ0, WZ1, wLE, wTE, wT, (x,s,d) => V(x, wYC(s)+d, sd*s)), 40, 60, upper, {expect:[0.25,0.5,[0,1,0]]}));
// wing under-surface y at (x, |z|)
const wingBotY = (x, zz) => { const L = wLE(zz), Tr = wTE(zz), xf = clamp((L-x)/(L-Tr), 0, 1); return wYC(zz) - wT(zz)*naca(xf); };
const wingTopY = (x, zz) => { const L = wLE(zz), Tr = wTE(zz), xf = clamp((L-x)/(L-Tr), 0, 1); return wYC(zz) + wT(zz)*naca(xf); };
// paint the wing under-surface light: overlay a light decal on the bottom half
const wingWB = (zz) => (zz-WZ0)/(WZ1-WZ0);
wing.forEach(W => W.decal(0.5, 0.995, 0.0, 0.975, lower, 0.004));

// =====================================================================
// TAIL BOOMS, FINS, STABILATORS, VENTRAL FINS
// =====================================================================
const TBR = [
//  x      yc    hw    hh
 [-2.40, 2.40, 0.10, 0.10],
 [-3.20, 2.32, 0.25, 0.27],
 [-5.00, 2.27, 0.30, 0.32],
 [-7.50, 2.25, 0.28, 0.30],
 [-8.40, 2.24, 0.20, 0.22],
 [-8.95, 2.24, 0.03, 0.04],
];
const TB = table(TBR, ['x','yc','hw','hh']);
const BZ = 2.12, TX0 = -2.4, TX1 = -8.95;
const boom = [1,-1].map(s => surf((a,b) => {
  const x = lerp(TX0, TX1, b), th = 2*PI*a, e = 2/2.6;
  return V(x, TB.yc(x) + TB.hh(x)*spow(Math.sin(th), e), s*BZ + TB.hw(x)*spow(Math.cos(th), e));
}, 28, 50, upper, {closedA:true, expect:[0.25,0.5,[0,1,0]]}));

// vertical fins (Flanker fins sit straight up on the booms)
const fLE = y => -4.25 - (y-2.48)*(2.6/3.5);
const fTE = y => -8.15 - (y-2.48)*(0.1/3.5);
const fT  = y => 0.24 - (y-2.48)*(0.15/3.5);
const FY0 = 2.48, FY1 = 5.98;
const fin = [1,-1].map(sd => surf(liftFn(FY0, FY1, fLE, fTE, fT, (x,s,d) => V(x, s, sd*BZ + d)), 36, 44, upper, {expect:[0.25,0.5,[0,0,1]]}));

// all-moving stabilators
const sLE = z => -6.05 - (z-2.25)*(2.25/2.69);
const sTE = z => -8.95 - (z-2.25)*(0.40/2.69);
const sT  = z => 0.20 - (z-2.25)*(0.12/2.69);
const sYC = z => 2.21 - (z-2.25)*0.02;
const SZ0 = 2.25, SZ1 = 4.94;
const stab = [1,-1].map(sd => surf(liftFn(SZ0, SZ1, sLE, sTE, sT, (x,s,d) => V(x, sYC(s)+d, sd*s)), 32, 30, upper, {expect:[0.25,0.5,[0,1,0]]}));
stab.forEach(S => S.decal(0.5, 0.995, 0.0, 0.975, lower, 0.004));

// ventral fins under the booms
[1,-1].forEach(sd => {
  const vf = add(new THREE.ExtrudeGeometry(new THREE.Shape([[-4.9,2.05],[-5.5,1.35],[-6.9,1.2],[-7.05,1.3],[-6.95,2.05]].map(p=>new THREE.Vector2(p[0],p[1]))), {depth:0.06, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.02, bevelSegments:1}), lightP, 0,0, sd*BZ - 0.03);
});

// canards on the LERX
const cLE = z => 5.75 - (z-1.35)*(1.35/1.75);
const cTE = z => 4.35 - (z-1.35)*(0.40/1.75);
const cT  = z => 0.11 - (z-1.35)*(0.07/1.75);
const canard = [1,-1].map(sd => surf(liftFn(1.35, 3.1, cLE, cTE, cT, (x,s,d) => V(x, 2.56 + d, sd*s)), 24, 16, upper, {expect:[0.25,0.5,[0,1,0]]}));

// =====================================================================
// CANOPY (wide side-by-side cockpit glazing blending into the dorsal hump)
// =====================================================================
const CYT = mono([[7.85,3.22],[7.4,3.68],[6.8,3.98],[6.0,4.16],[5.1,4.19],[4.4,4.1],[3.95,4.03],[3.55,3.98]]);
const CW  = mono([[7.85,0.86],[7.3,0.98],[6.5,1.03],[5.3,1.03],[4.3,0.98],[3.55,0.93]]);
const CX0 = 7.85, CX1 = 3.6;
const canFn = (a,b) => {
  const x = lerp(CX0, CX1, b), c = Math.cos(PI*a), z = c*CW(x);
  const base = fuseTopY(x, z) - 0.015, L = Math.max(0, CYT(x) - fuseTopY(x, 0));
  return V(x, base + L*Math.pow(Math.max(0, 1-c*c), 0.3), z);
};
const canopy = surf(canFn, 32, 40, glass, {expect:[0.5,0.5,[0,1,0]]});
const cbp = x => (CX0 - x)/(CX0 - CX1);

// nacelle under-surfaces in the light colour, dark intake ducts, ramps and splitters
nac.forEach((S, k) => {
  const sd = k ? -1 : 1;
  S.decal(0.56, 0.94, 0.0, 1.0, lower, 0.004);
  const zc = sd*N.zc(3.3), hw = N.hw(3.3), hh = N.hh(3.3), yc = N.yc(3.3);
  add(bx(0.8, 2*hh-0.2, 2*hw-0.18), darkM, 2.95, yc, zc);                 // duct interior
  const rp = add(bx(0.9, 0.05, 2*hw-0.08), steel, 3.15, yc+hh-0.2, zc); rp.rotation.z = 0.32;   // compression ramp
  add(bx(0.7, 0.03, 2*hw-0.1), metal, 3.0, yc-0.05, zc);                        // FOD screen frame
  for(let i=0;i<5;i++) add(bx(0.04, 2*hh-0.12, 0.025), steel, 3.25, yc, zc - hw + 0.18 + i*(2*hw-0.36)/4);  // screen bars
});

// =====================================================================
// ENGINE NOZZLES
// =====================================================================
[1,-1].forEach(sd => {
  const z = sd*1.10, y = 1.98;
  lathe([[0.592,-7.35],[0.59,-7.62],[0.575,-7.66]], 28, nozD, 0, y, z);
  lathe([[0.575,-7.62],[0.56,-7.95],[0.53,-8.3],[0.505,-8.56],[0.48,-8.56],[0.49,-8.2],[0.5,-7.9]], 28, nozM, 0, y, z);
  lathe([[0.47,-8.4],[0.45,-8.0],[0.30,-7.95],[0.12,-7.85],[0.001,-7.8]], 20, hotM, 0, y, z);   // turbine face / flame holder
  lathe([[0.001,-7.95],[0.1,-8.05],[0.001,-8.35]], 12, nozD, 0, y, z);                         // exhaust cone
});
// stinger tail cone (rear radar/ECM dielectric) and the end fairing
fTop.decal(0.0, 1.0, fb(-11.05), 0.9995, dielec, 0.012);
fBot.decal(0.0, 1.0, fb(-11.05), 0.9995, dielec, 0.012);

// =====================================================================
// LANDING GEAR
// =====================================================================
function wheel(R, W, x, y, z, nb){
  const g = group(x, y, z);
  const prof = [[R*0.6,-W/2],[R*0.86,-W/2],[R*0.96,-W*0.43],[R,-W*0.22],[R,W*0.22],[R*0.96,W*0.43],[R*0.86,W/2],[R*0.6,W/2]];
  const t = add(new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])), 32), tyreM, 0,0,0, g); t.rotation.x = PI/2;
  const h = add(cyl(R*0.62, R*0.62, W*0.92, 24), hubG, 0,0,0, g); h.rotation.x = PI/2;
  [1,-1].forEach(f => {
    const c = add(cyl(R*0.26, R*0.3, 0.05, 16), hubG, 0, 0, f*W*0.47, g); c.rotation.x = PI/2;
    const cap = add(cyl(R*0.1, R*0.12, 0.05, 10), metal, 0, 0, f*(W*0.47+0.04), g); cap.rotation.x = PI/2;
    for(let i=0;i<nb;i++){ const a = i/nb*2*PI; const b = add(cyl(0.018,0.018,0.04,6), steel, Math.cos(a)*R*0.4, Math.sin(a)*R*0.4, f*(W*0.47+0.02), g); b.rotation.x = PI/2; }
    [0.25,0.55].forEach(rr => { const rib = add(new THREE.TorusGeometry(R*(0.75+rr*0.2), 0.006, 4, 32), darkM, 0, 0, f*W*0.4, g); });
  });
  for(let i=0;i<3;i++){ const gr = add(new THREE.TorusGeometry(R+0.002, 0.008, 4, 40), darkM, 0, 0, (i-1)*W*0.2, g); }  // tread grooves
  return g;
}
// ---- nose gear: long raked leg, twin wheels, mudguard, lights, doors, crew ladder ----
const NGX = 6.55, ngY0 = fuseBotY(NGX-0.12, 0);
const ngTop = V(NGX-0.12, ngY0+0.1, 0), ngMid = V(NGX-0.01, 0.78, 0), ngAx = V(NGX+0.055, 0.34, 0);
strut(0.1, ngTop, ngMid, gearP);
strut(0.07, V(NGX-0.005, 0.84, 0), V(NGX+0.05, 0.36, 0), chrome);
add(cyl(0.13,0.13,0.16,14), gearP, NGX-0.1, ngY0-0.12, 0);                       // steering collar
add(cyl(0.12,0.12,0.12,14), gearP, NGX-0.02, 0.86, 0);                           // oleo gland
const nax = add(cyl(0.05,0.05,0.66,10), steel, ngAx.x, ngAx.y, 0); nax.rotation.x = PI/2;
add(box(0.2,0.14,0.2,0.02), gearP, ngAx.x, ngAx.y+0.04, 0);                       // fork
[0.2,-0.2].forEach(z => wheel(0.34, 0.24, ngAx.x, ngAx.y, z, 6));
// torque links
strut(0.022, V(NGX+0.02, 0.8, 0.07), V(NGX+0.16, 0.6, 0.07), steel); strut(0.022, V(NGX+0.16, 0.6, 0.07), V(NGX+0.07, 0.44, 0.07), steel);
// mudguard behind the wheels (curved shell on a bracket)
const mg = add(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 18, 1, true, PI*0.78, PI*0.62), gearP, ngAx.x, ngAx.y, 0); mg.rotation.x = PI/2;
mg.material = gearP.clone(); mg.material.side = THREE.DoubleSide;
strut(0.03, V(NGX-0.02, 0.86, 0), V(NGX-0.22, 0.66, 0), gearP);
// drag brace to the bay and the steering jack
strut(0.05, V(NGX-0.06, 1.3, 0), V(NGX-0.95, ngY0+0.06, 0), gearP);
strut(0.035, V(NGX-0.1, 1.55, 0.1), V(NGX+0.45, ngY0+0.05, 0.12), steel);
// landing / taxi lights on the leg
[[0.14,1.18],[-0.14,1.18]].forEach(([z,y]) => {
  add(box(0.16,0.08,0.06,0.01), gearP, NGX+0.03, y, z*0.55);
  const l = add(cyl(0.065,0.07,0.08,12), steel, NGX+0.1, y, z); l.rotation.z = PI/2;
  const g = add(cyl(0.055,0.055,0.02,12), lampM, NGX+0.145, y, z); g.rotation.z = PI/2;
});
// nose-gear bay (dark recess) and the open doors
fBot.decal(fa(6.0, 0.3), fa(6.0,-0.3), fb(7.45), fb(4.95), darkM, 0.006);
[1,-1].forEach(sd => {
  const d = add(box(1.7, 0.44, 0.035, 0.012), lightP, 6.05, ngY0-0.17, sd*0.33);
  for(let i=0;i<3;i++) add(box(0.09,0.12,0.06,0.01), steel, 6.75-i*0.7, ngY0+0.02, sd*0.33);   // hinges
  add(box(1.6, 0.03, 0.02, 0), seamL, 6.05, ngY0-0.36, sd*(0.33+0.022));
});
// crew boarding ladder (the Su-34 crew climb in through the nose-gear bay)
const LT = V(5.2, fuseBotY(5.2,0)+0.05, 0), LB = V(4.72, 0.0, 0);
[0.22,-0.22].forEach(z => {
  const r = strut(0.03, V(LT.x, LT.y, z), V(LB.x, LB.y+0.03, z), steel);
  add(box(0.12,0.04,0.08,0.01), darkM, LB.x, 0.02, z);                    // rubber feet
});
for(let i=1;i<=9;i++){ const t = i/10; const p = LT.clone().lerp(LB, t); const r = add(cyl(0.018,0.018,0.44,6), metal, p.x, p.y, 0); r.rotation.x = PI/2; }
add(box(0.12,0.06,0.5,0.01), steel, LT.x, LT.y-0.02, 0);                   // ladder top bracket

// ---- main gear: tandem two-wheel bogies ----
const MGX = -1.32;
[1,-1].forEach(sd => {
  const zl = sd*2.47, top = V(MGX, wingBotY(MGX, 2.47)+0.08, zl);
  strut(0.12, top, V(MGX, 0.92, zl), gearP);
  strut(0.085, V(MGX, 0.98, zl), V(MGX, 0.52, zl), chrome);
  add(cyl(0.14,0.14,0.14,14), gearP, MGX, 0.98, zl);
  add(cyl(0.15,0.15,0.2,14), gearP, MGX, top.y-0.2, zl);
  add(box(1.36, 0.15, 0.13, 0.03), gearP, MGX, 0.475, zl);                 // bogie beam
  const pv = add(cyl(0.09,0.09,0.2,12), steel, MGX, 0.5, zl); pv.rotation.x = PI/2;
  strut(0.022, V(MGX+0.05, 0.95, zl+sd*0.1), V(MGX+0.25, 0.72, zl+sd*0.1), steel);
  strut(0.022, V(MGX+0.25, 0.72, zl+sd*0.1), V(MGX+0.12, 0.55, zl+sd*0.1), steel);
  [MGX+0.56, MGX-0.56].forEach(x => {
    const ax = add(cyl(0.058,0.058,0.44,10), steel, x, 0.475, sd*2.27); ax.rotation.x = PI/2;
    wheel(0.475, 0.38, x, 0.475, sd*2.215, 8);
    strut(0.02, V(x, 0.56, zl), V(MGX, 0.62, zl), steel);                  // brake rods
  });
  // drag strut forward to the wing, side brace into the nacelle, retraction jack
  strut(0.06, V(MGX, 1.6, zl), V(MGX+1.05, wingBotY(MGX+1.05, 2.47)+0.05, zl), gearP);
  strut(0.05, V(MGX, 1.3, zl), V(MGX, 1.78, sd*(N.zc(MGX)+N.hw(MGX)-0.04)), gearP);
  strut(0.04, V(MGX-0.1, 1.9, zl), V(MGX-0.75, wingBotY(MGX-0.75, 2.47)+0.05, zl-sd*0.05), steel);
  // big leg door on the outboard side with its brackets
  add(box(1.15, 1.2, 0.04, 0.015), lightP, MGX+0.02, 1.68, sd*2.66);
  [1.25, 1.95].forEach(y => add(box(0.1, 0.08, 0.2, 0.01), steel, MGX, y, sd*2.57));
  // wheel well in the wing root
  const W = wing[sd>0?0:1];
  const bA = x => { const L = wLE(2.5), Tr = wTE(2.5), xf = clamp((L-x)/(L-Tr),0,1); return (1+Math.acos(1-2*xf)/PI)/2; };
  W.decal(bA(-0.35), bA(-2.35), wingWB(2.3), wingWB(2.85), darkM, 0.008);
  // inboard bay door hanging from the wing
  add(box(1.6, 0.04, 0.5, 0.012), lightP, MGX-0.05, wingBotY(MGX, 2.25)-0.2, sd*2.25).rotation.x = sd*1.25;
});

// =====================================================================
// PYLONS AND STORES
// =====================================================================
const bombM = paint(0x6e7868, SM), whiteM = paint(0xd9dbd6, SM), greyM = paint(0xa8aeb0, SM), khibM = paint(0x8ea3b0, SM);
function finSet(g, n, prof, x0, rot0, mat, th=0.018){
  for(let i=0;i<n;i++){
    const fg = new THREE.Group(); fg.rotation.x = rot0 + i*2*PI/n; g.add(fg);
    const sh = new THREE.Shape(prof.map(p => new THREE.Vector2(p[0]+x0, p[1])));
    add(new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false}), mat, 0, 0, -th/2, fg);
  }
}
function lugs(g, xs, top){ xs.forEach(x => add(box(0.12, 0.07, 0.08, 0.01), steel, x, top-0.02, 0, g)); }
function kab500(g){                                  // KAB-500Kr TV-guided bomb, axis at y=-0.18
  const a = new THREE.Group(); a.position.y = -0.185; g.add(a);
  lathe([[0.001,1.53],[0.06,1.51],[0.11,1.45],[0.145,1.36]], 18, glass, 0,0,0, a);
  lathe([[0.145,1.36],[0.165,1.25],[0.178,1.05],[0.178,-0.95],[0.165,-1.2],[0.12,-1.42],[0.07,-1.5],[0.001,-1.5]], 20, bombM, 0,0,0, a);
  lathe([[0.18,0.62],[0.18,0.54]], 20, yellow, 0,0,0, a);
  lathe([[0.18,-0.4],[0.18,-0.48]], 20, darkM, 0,0,0, a);
  finSet(a, 4, [[-0.85,0.1],[-1.43,0.08],[-1.46,0.34],[-1.18,0.34]], 0, PI/4, bombM);
  finSet(a, 4, [[1.15,0.12],[0.75,0.12],[0.8,0.24],[1.05,0.24]], 0, PI/4, bombM, 0.014);
  lugs(g, [0.25,-0.25], 0.0);
}
function kh31(g){                                    // Kh-31 ramjet missile, axis at y=-0.2
  const a = new THREE.Group(); a.position.y = -0.2; g.add(a);
  lathe([[0.001,2.35],[0.06,2.28],[0.12,2.12],[0.17,1.9],[0.18,1.75]], 20, dielec, 0,0,0, a);
  lathe([[0.18,1.75],[0.18,-2.2],[0.15,-2.33],[0.08,-2.36],[0.001,-2.36]], 20, whiteM, 0,0,0, a);
  for(let i=0;i<4;i++){
    const ang = PI/4 + i*PI/2, cy = Math.cos(ang)*0.25, cz = Math.sin(ang)*0.25;
    const t = add(cyl(0.085,0.085,1.9,12), whiteM, -1.05, cy, cz, a); t.rotation.z = PI/2;
    const mouth = add(cyl(0.07,0.07,0.03,12), darkM, -0.1, cy, cz, a); mouth.rotation.z = PI/2;
    const web = add(bx(1.7,0.04,0.05), whiteM, -1.05, Math.cos(ang)*0.19, Math.sin(ang)*0.19, a); web.rotation.x = -ang;
  }
  finSet(a, 4, [[0.55,0.15],[-0.05,0.15],[0.05,0.42],[0.35,0.42]], 0, PI/4, whiteM);
  finSet(a, 4, [[-1.95,0.15],[-2.32,0.15],[-2.34,0.47],[-2.15,0.47]], 0, 0, whiteM);
  lathe([[0.183,0.9],[0.183,0.84]], 20, redM, 0,0,0, a);
  lugs(g, [0.4,-0.4], 0.0);
}
function r73(g){                                     // R-73 dogfight missile on its rail, axis at y=-0.09
  const a = new THREE.Group(); a.position.y = -0.095; g.add(a);
  lathe([[0.001,1.45],[0.05,1.42],[0.075,1.36]], 14, glass, 0,0,0, a);
  lathe([[0.075,1.36],[0.086,1.25],[0.086,-1.4],[0.06,-1.45],[0.001,-1.45]], 16, whiteM, 0,0,0, a);
  finSet(a, 4, [[1.18,0.07],[1.0,0.07],[1.04,0.2],[1.12,0.2]], 0, 0, whiteM, 0.012);
  finSet(a, 4, [[0.98,0.07],[0.85,0.07],[0.88,0.16],[0.94,0.16]], 0, PI/4, whiteM, 0.01);
  finSet(a, 4, [[-1.0,0.07],[-1.4,0.07],[-1.42,0.27],[-1.25,0.27]], 0, PI/4, whiteM, 0.012);
  lathe([[0.088,0.3],[0.088,0.24]], 16, yellow, 0,0,0, a);
}
function r77(g){                                     // R-77 with its lattice tail fins, axis at y=-0.11
  const a = new THREE.Group(); a.position.y = -0.11; g.add(a);
  lathe([[0.001,1.8],[0.04,1.74],[0.08,1.58],[0.1,1.42]], 16, dielec, 0,0,0, a);
  lathe([[0.1,1.42],[0.1,-1.72],[0.085,-1.79],[0.001,-1.8]], 16, greyM, 0,0,0, a);
  finSet(a, 4, [[0.6,0.08],[-0.7,0.08],[-0.65,0.16],[0.5,0.16]], 0, PI/4, greyM, 0.012);
  for(let i=0;i<4;i++){
    const fg = new THREE.Group(); fg.rotation.x = PI/4 + i*PI/2; fg.position.x = -1.68; a.add(fg);
    add(bx(0.05,0.06,0.06), greyM, 0, 0.11, 0, fg);
    [-0.1,0.1].forEach(z => add(bx(0.07,0.26,0.012), greyM, 0, 0.26, z, fg));
    [0.14,0.39].forEach(y => add(bx(0.07,0.012,0.21), greyM, 0, y, 0, fg));
    [-0.035,0.035].forEach(z => { const b = add(bx(0.06,0.3,0.008), greyM, 0, 0.265, z, fg); b.rotation.x = 0.6; });
  }
  lathe([[0.103,0.9],[0.103,0.85]], 16, yellow, 0,0,0, a);
}
function rail(g, L){ add(box(L, 0.08, 0.1, 0.015), greyM, 0, -0.03, 0, g); add(box(L*0.9, 0.025, 0.05, 0), steel, 0, -0.075, 0, g); }
// pylon: side profile hanging below yTop (relative), extruded thin
function pylon(x0, x1, yTop, h, z, th=0.12, mat=lightP){
  const sh = new THREE.Shape([[x0,0.08],[x0-0.28,-h],[x1+0.22,-h],[x1,-h+0.14],[x1,0.08]].map(p => new THREE.Vector2(p[0], p[1])));
  const m = add(new THREE.ExtrudeGeometry(sh, {depth:th-0.03, bevelEnabled:true, bevelThickness:0.015, bevelSize:0.015, bevelSegments:1}), mat, 0, yTop, z - (th-0.03)/2);
  add(box(x0-x1-0.7, 0.012, th+0.01, 0), seamL, (x0+x1)/2, yTop-h*0.5, z);
  return yTop - h;
}
function sway(x, y, z, dz){ [-1,1].forEach(f => { const s = add(box(0.06, 0.12, 0.04, 0.01), steel, x, y-0.04, z+f*dz); s.rotation.x = f*0.35; }); }
// underwing stations
[1,-1].forEach(sd => {
  // inner: Kh-31
  let zz = 3.3, y0 = wingBotY(-1.6, zz)+0.04, yb = pylon(-0.15, -3.0, y0, 0.42, sd*zz, 0.14);
  sway(-0.9, yb, sd*zz, 0.12); sway(-2.3, yb, sd*zz, 0.12);
  let g = group(-1.45, yb+0.01, sd*zz); kh31(g);
  // middle: R-77 on rail launcher
  zz = 4.5; y0 = wingBotY(-2.5, zz)+0.04; yb = pylon(-1.2, -3.85, y0, 0.3, sd*zz, 0.12);
  g = group(-2.45, yb+0.01, sd*zz); rail(g, 2.2); const g2 = group(0, -0.08, 0, g); r77(g2);
  // outer: R-73 on rail
  zz = 5.75; y0 = wingBotY(-3.3, zz)+0.04; yb = pylon(-2.35, -4.25, y0, 0.26, sd*zz, 0.1);
  g = group(-3.3, yb+0.01, sd*zz); rail(g, 1.7); const g3 = group(0, -0.08, 0, g); r73(g3);
  // nacelle station: KAB-500
  const nz = N.zc(0.9), nyb = N.yc(0.9) - N.hh(0.9);
  yb = pylon(2.1, -0.15, nyb+0.05, 0.24, sd*nz, 0.14);
  sway(1.55, yb, sd*nz, 0.11); sway(0.25, yb, sd*nz, 0.11);
  g = group(0.92, yb+0.01, sd*nz); kab500(g);
  // wingtip: Khibiny ECM pod on its adapter
  const tipY = wYC(7.05);
  add(box(1.9, 0.07, 0.16, 0.02), khibM, -3.95, tipY, sd*7.05);
  const p = group(-3.5, tipY, sd*7.17);
  lathe([[0.001,1.85],[0.07,1.7],[0.13,1.45],[0.16,1.15]], 18, dielec, 0,0,0, p);
  lathe([[0.16,1.15],[0.165,0.9],[0.165,-1.0],[0.15,-1.25]], 18, khibM, 0,0,0, p);
  lathe([[0.15,-1.25],[0.11,-1.5],[0.05,-1.68],[0.001,-1.72]], 18, dielec, 0,0,0, p);
});
// tunnel (centreline) stations: two KAB-500 in tandem
[2.15, -1.45].forEach(x => {
  const yT = fuseBotY(x, 0) + 0.05;
  const yb = pylon(x+1.15, x-1.15, yT, 0.42, 0, 0.14);
  sway(x+0.55, yb, 0, 0.11); sway(x-0.55, yb, 0, 0.11);
  const g = group(x, yb+0.01, 0); kab500(g);
});


// =====================================================================
// DETAIL PASS
// =====================================================================
canard.forEach(S => S.decal(0.5, 0.995, 0.0, 0.975, lower, 0.004));
const canopyY = (x, z) => { const c = clamp(z/CW(x), -1, 1); return fuseTopY(x, z) - 0.015 + Math.max(0, CYT(x)-fuseTopY(x,0))*Math.pow(Math.max(0,1-c*c), 0.3); };
const liftA = (x, s, le, te, top) => { const L = le(s), Tr = te(s), xf = clamp((L-x)/(L-Tr), 0.0005, 0.9995), t = Math.acos(1-2*xf)/PI; return top ? (1-t)/2 : (1+t)/2; };
const xfA = (xf, top) => { const t = Math.acos(1-2*clamp(xf,0.0005,0.9995))/PI; return top ? (1-t)/2 : (1+t)/2; };
// highest / lowest skin at a plan point (used to keep panel detail off hidden skin)
function topAt(x, z){
  let y = -1e9; const az = Math.abs(z);
  if(x <= XN && x >= XT && az < F.w(x)) y = Math.max(y, fuseTopY(x, z));
  if(x <= BX0 && x >= BX1 && az < B.W(x)) y = Math.max(y, bodyTopY(x, z));
  if(az >= WZ0 && az <= WZ1 && x <= wLE(az) && x >= wTE(az)) y = Math.max(y, wingTopY(x, az));
  if(x <= CX0 && x >= CX1 && az < CW(x)) y = Math.max(y, canopyY(x, z));
  if(x <= TX0 && x >= TX1 && Math.abs(az-BZ) < TB.hw(x)) y = Math.max(y, TB.yc(x) + TB.hh(x)*Math.sqrt(1-Math.pow((az-BZ)/TB.hw(x),2)));
  if(az >= SZ0 && az <= SZ1 && x <= sLE(az) && x >= sTE(az)) y = Math.max(y, sYC(az) + 0.06);
  return y;
}
function botAt(x, z){
  let y = 1e9; const az = Math.abs(z);
  if(x <= XN && x >= XT && az < F.w(x)) y = Math.min(y, fuseBotY(x, z));
  if(x <= BX0 && x >= BX1 && az < B.W(x)) y = Math.min(y, bodyBotY(x, z));
  if(az >= WZ0 && az <= WZ1 && x <= wLE(az) && x >= wTE(az)) y = Math.min(y, wingBotY(x, az));
  if(x <= NX0 && x >= NX1){ const dz = Math.abs(az - N.zc(x))/N.hw(x); if(dz < 1){ const e = N.p(x); y = Math.min(y, N.yc(x) - N.hh(x)*Math.pow(1-Math.pow(dz,e), 1/e)); } }
  if(x <= TX0 && x >= TX1 && Math.abs(az-BZ) < TB.hw(x)) y = Math.min(y, TB.yc(x) - TB.hh(x)*Math.sqrt(1-Math.pow((az-BZ)/TB.hw(x),2)));
  return y;
}
const visTop = p => p.y >= topAt(p.x, p.z) - 0.012;
const visBot = p => p.y <= botAt(p.x, p.z) + 0.012;
const visAll = p => true;
const scrG = new THREE.BoxGeometry(0.05, 0.022, 0.05);
let scrStep = 0.54;
// panel line along a constant-b (alongA) or constant-a run, split where the skin is hidden; screws along it
function pline(S, fixed, r0, r1, alongA, w, mat, vis, screws = true){
  const q = alongA ? S.at((r0+r1)/2, fixed) : S.at(fixed, (r0+r1)/2);
  const len = (alongA ? q.la : q.lb)*Math.abs(r1-r0);
  const n = Math.max(3, Math.ceil(len/0.12)), runs = []; let st = -1;
  for(let i=0;i<=n;i++){
    const t = lerp(r0, r1, i/n), p = alongA ? S.fn(t, fixed) : S.fn(fixed, t), ok = vis(p);
    if(ok && st < 0) st = i;
    if((!ok || i === n) && st >= 0){ const e = ok ? i : i-1; if(e > st) runs.push([lerp(r0,r1,st/n), lerp(r0,r1,e/n)]); st = -1; }
  }
  runs.forEach(([u0, u1]) => {
    const L = len*Math.abs(u1-u0)/Math.abs(r1-r0); if(L < 0.25) return;
    if(alongA) S.lineA(fixed, u0, u1, w, mat, 0.01); else S.lineB(fixed, u0, u1, w, mat, 0.01);
    if(!screws) return;
    const k = Math.floor(L/scrStep);
    for(let j=1;j<k;j++){ const u = lerp(u0, u1, j/k); if(alongA) S.stick(u, fixed, scrG, mat, 0.008); else S.stick(fixed, u, scrG, mat, 0.008); }
  });
}
// access panel: rectangle patch + corner screws, only if all of it is visible
function apanel(S, a0, a1, b0, b1, mat, smat, vis){
  const pts = [[a0,b0],[a1,b0],[a0,b1],[a1,b1],[(a0+a1)/2,(b0+b1)/2]];
  if(!pts.every(([a,b]) => vis(S.fn(a,b)))) return false;
  S.decal(a0, a1, b0, b1, mat, 0.008);
  const da = (a1-a0)*0.12, db = (b1-b0)*0.12;
  [[a0+da,b0+db],[a1-da,b0+db],[a0+da,b1-db],[a1-da,b1-db]].forEach(([a,b]) => S.stick(a, b, scrG, smat, 0.012));
  return true;
}

// ---------------- fuselage panel map ----------------
const LW = 0.028;
pline(radTop, rb(9.33), 0.01, 0.99, true, 0.04, seamU, visAll, false);
pline(radBot, rb(9.33), 0.01, 0.99, true, 0.04, seamL, visAll, false);
for(let x = 9.15; x > -10.95; x -= 0.82){ if(x < -11.0) break;
  pline(fTop, fb(x), 0.004, 0.996, true, LW, seamU, visTop);
  pline(fBot, fb(x), 0.004, 0.996, true, LW, seamL, visBot);
}
[0.5, 0.33, 0.67, 0.18, 0.82].forEach(a => pline(fTop, a, fb(9.2), fb(-10.95), false, LW, seamU, visTop));
[0.5, 0.3, 0.7, 0.15, 0.85].forEach(a => pline(fBot, a, fb(9.2), fb(-10.95), false, LW, seamL, visBot));
for(let x = 6.2; x > -7.6; x -= 0.9){
  pline(bTop, bbp(x), 0.003, 0.997, true, LW, seamU, visTop);
  pline(bBot, bbp(x), 0.003, 0.997, true, LW, seamL, visBot);
}
[0.07, 0.16, 0.26, 0.74, 0.84, 0.93].forEach(a => pline(bTop, a, 0.03, 0.97, false, LW, seamU, visTop));
[0.06, 0.13, 0.87, 0.94].forEach(a => pline(bBot, a, 0.03, 0.97, false, LW, seamL, visBot));
// nacelles: frames and stringers on the visible outboard / lower skin
const visNac = p => visBot(p) || Math.abs(p.z) > N.zc(clamp(p.x,NX1,NX0)) + 0.25;
nac.forEach((S, k) => {
  const ranges = k ? [[0.3, 0.98]] : [[0.0, 0.2],[0.52, 1.0]];
  for(let x = 3.0; x > -7.2; x -= 0.95) ranges.forEach(([a0,a1]) => pline(S, nb_(x), a0, a1, true, LW, seamL, visNac));
  (k ? [0.5, 0.42, 0.62, 0.75, 0.88] : [0.0, 0.08, 0.88, 0.75, 0.62]).forEach(a => pline(S, a, nb_(3.4), nb_(-7.3), false, LW, seamL, visNac));
});
// booms
boom.forEach(S => { for(let x = -3.4; x > -8.6; x -= 0.85) pline(S, (TX0-x)/(TX0-TX1), 0.0, 0.999, true, LW, seamU, p => visTop(p) || visBot(p) || Math.abs(Math.abs(p.z)-BZ) > 0.2); });

// ---------------- wings, stabilators, fins: panel lines and control surfaces ----------------
const wB = zz => (zz-WZ0)/(WZ1-WZ0);
wing.forEach((S, k) => {
  [[true, seamU, visTop],[false, seamL, visBot]].forEach(([top, mat, vis]) => {
    // leading-edge slat and trailing-edge flaperon hinge lines, front and rear spars
    pline(S, xfA(0.13, top), wB(2.45), wB(7.0), false, 0.035, mat, vis);
    pline(S, xfA(0.76, top), wB(2.45), wB(7.0), false, 0.035, mat, vis);
    pline(S, xfA(0.36, top), wB(2.45), wB(6.95), false, LW, mat, vis);
    pline(S, xfA(0.6, top), wB(2.45), wB(6.95), false, LW, mat, vis);
    // control surface breaks and rib lines
    [4.75].forEach(zz => { pline(S, wB(zz), xfA(0.76, top), xfA(0.999, top), true, 0.04, mat, visAll, false); });
    [4.4].forEach(zz => { pline(S, wB(zz), xfA(0.001, top), xfA(0.13, top), true, 0.04, mat, visAll, false); });
    [2.9, 3.6, 4.3, 5.2, 5.9, 6.6].forEach(zz => pline(S, wB(zz), xfA(0.13, top), xfA(0.76, top), true, LW, mat, vis));
  });
  // fuel / access panels on top and bottom
  [[3.2,0.42,0.55],[4.0,0.42,0.55],[4.9,0.4,0.55],[5.6,0.42,0.55],[3.0,0.18,0.3],[5.3,0.18,0.3]].forEach(([zz,x0,x1]) => {
    apanel(S, xfA(x1,true), xfA(x0,true), wB(zz-0.2), wB(zz+0.2), panelU, seamU, visTop);
    apanel(S, xfA(x0,false), xfA(x1,false), wB(zz-0.2), wB(zz+0.2), panelL, seamL, visBot);
  });
});
stab.forEach(S => {
  const sB = zz => (zz-SZ0)/(SZ1-SZ0);
  [[true, seamU],[false, seamL]].forEach(([top, mat]) => {
    pline(S, xfA(0.3, top), sB(2.55), sB(4.85), false, LW, mat, visAll);
    pline(S, xfA(0.7, top), sB(2.55), sB(4.85), false, LW, mat, visAll);
    [3.1, 3.9].forEach(zz => pline(S, sB(zz), xfA(0.05, top), xfA(0.95, top), true, LW, mat, visAll));
  });
});
const fB = y => (y-FY0)/(FY1-FY0);
fin.forEach(S => {
  [true, false].forEach(top => {
    pline(S, xfA(0.71, top), fB(2.95), fB(5.9), false, 0.035, seamU, visAll);      // rudder hinge
    pline(S, xfA(0.33, top), fB(2.75), fB(5.9), false, LW, seamU, visAll);        // spar
    pline(S, fB(2.95), xfA(0.71, top), xfA(0.999, top), true, 0.035, seamU, visAll, false);
    pline(S, fB(4.0), xfA(0.71, top), xfA(0.999, top), true, 0.03, seamU, visAll, false);
    [3.25, 3.85, 5.0, 5.55].forEach(y => pline(S, fB(y), xfA(0.04, top), xfA(0.71, top), true, LW, seamU, visAll));
  });
});

// ---------------- access panels on the fuselage ----------------
[[8.7,0.06,0.16],[8.1,0.06,0.16],[6.4,0.07,0.15],[2.6,0.36,0.44],[1.0,0.36,0.44],[-0.8,0.36,0.44],[-2.6,0.37,0.45],[-4.4,0.38,0.46],[-6.2,0.38,0.46],[-8.4,0.12,0.22],[-9.6,0.12,0.22]].forEach(([x,a0,a1]) => {
  [[a0,a1],[1-a1,1-a0]].forEach(([u0,u1]) => apanel(fTop, u0, u1, fb(x+0.3), fb(x-0.3), panelU, seamU, visTop));
});
[[8.9,0.25,0.38],[4.3,0.12,0.22],[-8.6,0.18,0.3],[-9.8,0.18,0.3],[-5.5,0.35,0.45],[-3.0,0.38,0.46]].forEach(([x,a0,a1]) => {
  [[a0,a1],[1-a1,1-a0]].forEach(([u0,u1]) => apanel(fBot, u0, u1, fb(x+0.3), fb(x-0.3), panelL, seamL, visBot));
});
[[4.6,0.1,0.18],[3.4,0.11,0.19],[2.0,0.12,0.2],[0.2,0.12,0.2],[-1.6,0.12,0.2],[-3.4,0.12,0.2],[-5.0,0.13,0.21],[1.0,0.2,0.27],[-0.8,0.21,0.28],[-2.6,0.2,0.27],[-4.2,0.21,0.28]].forEach(([x,a0,a1]) => {
  [[a0,a1],[1-a1,1-a0]].forEach(([u0,u1]) => apanel(bTop, u0, u1, bbp(x+0.32), bbp(x-0.32), panelU, seamU, visTop));
});
nac.forEach((S, k) => {
  [2.0, 0.4, -1.4, -2.8, -4.3, -5.8].forEach(x => {
    const a0 = k ? 0.45 : 0.02, a1 = k ? 0.48 : 0.05;
    apanel(S, k ? 0.4 : 0.02, k ? 0.48 : 0.1, nb_(x+0.35), nb_(x-0.35), panelU, seamL, visNac);
    apanel(S, k ? 0.62 : 0.8, k ? 0.7 : 0.88, nb_(x+0.3), nb_(x-0.3), panelL, seamL, visNac);
  });
});

// ---------------- canopy frames, cockpit fittings ----------------
const cA = (x, z) => Math.acos(clamp(z/CW(x), -1, 1))/PI;
canopy.lineA(cbp(7.83), 0.02, 0.98, 0.07, frameM, 0.012);
canopy.lineA(cbp(6.95), 0.02, 0.98, 0.08, frameM, 0.012);
canopy.lineA(cbp(5.25), 0.02, 0.98, 0.05, frameM, 0.012);
canopy.lineA(cbp(3.95), 0.02, 0.98, 0.08, frameM, 0.012);
canopy.lineB(0.5, cbp(6.95), cbp(3.62), 0.07, frameM, 0.012);
[0.02, 0.98].forEach(a => canopy.lineB(a, cbp(7.83), cbp(3.62), 0.09, frameM, 0.012));
[0.36, -0.36].forEach(z => canopy.lineB(cA(7.4, z), cbp(7.83), cbp(6.95), 0.06, frameM, 0.012));
[0.62, 0.38].forEach(a => canopy.lineB(a, cbp(6.95), cbp(3.62), 0.03, frameM, 0.012));
// canopy handles, hinge fairings, rear-view periscope, rescue markings
[1,-1].forEach(sd => {
  canopy.stick(sd > 0 ? 0.43 : 0.57, cbp(4.05), box(0.3,0.06,0.1,0.02), frameM, 0.02);
  fTop.stick(fa(7.3, sd*1.06), fb(7.3), box(0.5,0.02,0.12,0.0), yellow, 0.012);
});
canopy.stick(0.5, cbp(6.95), box(0.16,0.12,0.1,0.02), frameM, 0.05);
canopy.stick(0.5, cbp(6.95), box(0.04,0.06,0.18,0.0), glass, 0.11);

// ---------------- team-colour markings ----------------
// segmented band along both fuselage sides: forward fuselage below the chine, then the nacelle flanks
[[9.0,8.4],[8.25,7.65],[7.5,6.9]].forEach(([x0,x1]) => {
  fBot.decal(0.04, 0.15, fb(x0), fb(x1), team, 0.014);
  fBot.decal(0.85, 0.96, fb(x0), fb(x1), team, 0.014);
});
nac.forEach((S, k) => {
  for(let i=0;i<8;i++){
    const x0 = 3.0 - i*1.22, x1 = x0 - 1.06;
    S.decal(k ? 0.43 : 0.0, k ? 0.5 : 0.07, nb_(x0), nb_(x1), team, 0.014);
  }
});
// fin bands, both sides of each fin
fin.forEach(S => { S.decal(0.004, 0.496, fB(4.28), fB(4.68), team, 0.012); S.decal(0.504, 0.996, fB(4.28), fB(4.68), team, 0.012); });
// tactical number plates on the intake flanks
nac.forEach((S, k) => S.decal(k ? 0.4 : 0.05, k ? 0.45 : 0.1, nb_(3.35), nb_(3.05), team, 0.016));

// ---------------- nozzle petals and actuators ----------------
[1,-1].forEach(sd => {
  const g = group(0, 1.98, sd*1.10);
  for(let i=0;i<24;i++){
    const pg = new THREE.Group(); pg.rotation.x = i/24*2*PI; g.add(pg);
    const p = add(bx(0.9, 0.018, 0.125), nozM, -8.1, 0.553, 0, pg); p.rotation.z = 0.075;
    const q = add(bx(0.34, 0.015, 0.11), nozD, -8.36, 0.478, 0, pg); q.rotation.z = -0.03;
    if(i%3 === 0){ strut(0.018, V(-7.52, 0.6, 0), V(-7.95, 0.57, 0), steel, pg, 6); add(bx(0.08,0.04,0.06), steel, -7.52, 0.6, 0, pg); }
  }
  [-7.66, -8.1].forEach(x => { const r = add(new THREE.TorusGeometry(x > -7.8 ? 0.583 : 0.556, 0.012, 4, 32), nozD, x, 0, 0, g); r.rotation.y = PI/2; });
});

// ---------------- sensors, antennas, lights ----------------
const bladeG = (h, c) => { const sh = new THREE.Shape([[c/2,0],[-c/2,0],[-c/2+0.04,h],[-c/2+0.14,h]].map(p=>new THREE.Vector2(p[0],p[1]))); const g = new THREE.ExtrudeGeometry(sh, {depth:0.018, bevelEnabled:false}); g.translate(0,0,-0.009); return g; };
function antenna(S, a, b, h, c, mat, down){
  S.stick(a, b, box(c+0.1, 0.03, 0.12, 0.01), mat, 0.005);
  const m = S.stick(a, b, bladeG(h, c), darkM, 0.01);
  return m;
}
antenna(fTop, 0.5, fb(2.7), 0.32, 0.36, blueP);
antenna(fTop, 0.5, fb(-0.2), 0.24, 0.3, blueP);
antenna(fTop, 0.5, fb(-3.6), 0.26, 0.3, blueP);
antenna(fTop, 0.5, fb(-9.6), 0.2, 0.26, blueP);
antenna(fBot, 0.5, fb(8.6), 0.26, 0.3, lightP);
antenna(fBot, 0.5, fb(-4.4), 0.24, 0.3, lightP);
antenna(fBot, 0.5, fb(-6.6), 0.22, 0.26, lightP);
antenna(fBot, 0.5, fb(-9.8), 0.2, 0.26, lightP);
// anti-collision beacons
fTop.stick(0.5, fb(-1.2), cyl(0.07,0.09,0.06,12), blueP, 0.02);
fTop.stick(0.5, fb(-1.2), new THREE.SphereGeometry(0.065, 12, 6, 0, 2*PI, 0, PI/2), redL, 0.04);
fBot.stick(0.5, fb(-5.4), cyl(0.07,0.09,0.06,12), lightP, 0.02);
fBot.stick(0.5, fb(-5.4), new THREE.SphereGeometry(0.065, 12, 6, 0, 2*PI, 0, PI/2), redL, 0.04);
// pitot tubes and angle-of-attack vanes on the nose flanks
[1,-1].forEach(sd => {
  const a = sd > 0 ? 0.12 : 0.88, b = fb(9.0);
  fTop.stick(a, b, box(0.18,0.06,0.1,0.015), blueP, 0.02);
  const q = fTop.at(a, b), base = q.p.clone().addScaledVector(q.n, 0.04);
  const tip = base.clone().add(V(0.0, 0.0, sd*0.18));
  strut(0.018, base, tip, metal);
  strut(0.012, tip, tip.clone().add(V(0.45,0,0)), metal);
  add(cyl(0.006,0.012,0.08,6), metal, tip.x+0.49, tip.y, tip.z).rotation.z = -PI/2;
  // AoA vane
  const qv = fTop.at(sd > 0 ? 0.1 : 0.9, fb(8.2));
  const v = fTop.stick(sd > 0 ? 0.1 : 0.9, fb(8.2), cyl(0.05,0.05,0.03,10), blueP, 0.012);
  const vane = add(bx(0.16, 0.012, 0.06), steel, 0,0,0);
  vane.position.copy(qv.p).addScaledVector(qv.n, 0.04); orient(vane, qv.n, V(1,0,0)); vane.translateX(-0.06);
  // static ports and temperature probe
  fTop.stick(sd > 0 ? 0.08 : 0.92, fb(7.9), cyl(0.035,0.035,0.02,10), metal, 0.01);
  fTop.stick(sd > 0 ? 0.22 : 0.78, fb(8.9), cyl(0.025,0.035,0.08,8), metal, 0.03);
});
// retractable refuelling probe fairing on the left side ahead of the canopy
apanel(fTop, 0.82, 0.9, fb(9.0), fb(7.6), panelU, seamU, visTop);
fTop.stick(0.86, fb(8.4), box(1.3, 0.1, 0.16, 0.04), blueP, 0.03);
fTop.stick(0.86, fb(8.95), cyl(0.05,0.07,0.12,10), metal, 0.06, V(1,0,0)).rotation.z += 0;
// optical sensor window under the nose
fBot.decal(0.42, 0.58, fb(8.9), fb(8.5), glass, 0.012);
// radar-warning blisters and IFF antennas
[1,-1].forEach(sd => {
  [[8.95,0.22],[7.0,0.2]].forEach(([x, a]) => fBot.stick(sd > 0 ? a : 1-a, fb(x), new THREE.SphereGeometry(0.08, 10, 6, 0, 2*PI, 0, PI/2), dielec, -0.01));
  bTop.stick(sd > 0 ? 0.05 : 0.95, bbp(5.2), box(0.3,0.05,0.08,0.015), dielec, 0.0);
  // canard pivot fairings
  bTop.stick(sd > 0 ? 0.13 : 0.87, bbp(5.0), box(0.8,0.1,0.2,0.04), blueP, 0.0);
  // stabilator pivot fairings and booms' tail cones
  const bs = boom[sd>0?0:1];
  bs.stick(sd > 0 ? 0.0 : 0.5, (TX0+7.45)/(TX0-TX1), box(0.9,0.06,0.24,0.03), blueP, 0.0, V(1,0,0));
  bs.stick(sd > 0 ? 0.0 : 0.5, (TX0+8.3)/(TX0-TX1), cyl(0.05,0.05,0.12,10), metal, 0.03);
  // boom tail lights
  add(new THREE.SphereGeometry(0.045, 10, 6), lampM, -8.92, 2.24, sd*BZ);
});
// fin tip caps, rear lights, static dischargers
fin.forEach((S, k) => {
  const sd = k ? -1 : 1, yT = FY1, L = fLE(yT), T = fTE(yT);
  add(box(L-T+0.1, 0.11, 0.07, 0.03), dielec, (L+T)/2 - 0.05, yT+0.04, sd*BZ);
  add(box(0.12, 0.08, 0.05, 0.01), lampM, fTE(yT-0.15)+0.0, yT-0.15, sd*BZ);
  [5.6, 4.6, 3.6].forEach(y => { const x = fTE(y); strut(0.008, V(x+0.05, y, sd*BZ), V(x-0.16, y+0.02, sd*BZ), darkM, undefined, 5); });
  // dielectric antenna panel at the fin leading edge
  S.decal(0.43, 0.57, fB(5.2), fB(5.85), dielec, 0.008);
});
wing.forEach((S, k) => {
  const sd = k ? -1 : 1;
  [6.8, 6.1, 5.4, 3.4].forEach(zz => { const x = wTE(zz), y = wYC(zz); strut(0.008, V(x+0.05, y, sd*zz), V(x-0.2, y, sd*zz), darkM, undefined, 5); });
  // flaperon hinge fairings underneath
  [3.0, 4.0, 5.0, 6.0].forEach(zz => {
    const x = wLE(zz) - 0.76*(wLE(zz)-wTE(zz));
    const m = add(box(0.9, 0.12, 0.08, 0.03), lightP, x-0.3, wingBotY(x, zz)-0.04, sd*zz);
  });
});
stab.forEach((S, k) => {
  const sd = k ? -1 : 1;
  [4.7, 4.0].forEach(zz => { const x = sTE(zz), y = sYC(zz); strut(0.008, V(x+0.05, y, sd*zz), V(x-0.18, y, sd*zz), darkM, undefined, 5); });
});
// Khibiny pod details: team band, nav lights, antenna strakes
[1,-1].forEach(sd => {
  const p = group(-3.5, wYC(7.05), sd*7.17);
  lathe([[0.168,0.55],[0.168,0.15]], 18, team, 0,0,0, p);
  add(new THREE.SphereGeometry(0.05, 10, 6), sd > 0 ? grnL : redL, 1.05, 0.1, sd*0.11, p);
  [-0.6,-0.2,0.6].forEach(x => add(box(0.25,0.04,0.06,0.01), dielec, x, -0.17, 0, p));
  [0.95, -0.95].forEach(x => { const r = add(new THREE.TorusGeometry(0.162, 0.008, 4, 24), seamU, x, 0, 0, p); r.rotation.y = PI/2; });
});
// chaff / flare dispensers along the tail stinger
[1,-1].forEach(sd => {
  for(let r=0;r<2;r++) for(let i=0;i<8;i++){
    const x = -9.0 - i*0.2, a = sd > 0 ? 0.3 + r*0.07 : 0.7 - r*0.07;
    fTop.stick(a, fb(x), box(0.15, 0.025, 0.1, 0.0), darkM, 0.006);
  }
});
// braking-parachute container on the stinger
fTop.stick(0.5, fb(-10.3), box(1.1, 0.12, 0.5, 0.06), blueP, 0.0);
fTop.lineA(fb(-10.3), 0.35, 0.65, 0.03, seamU, 0.07);
// dorsal airbrake outline behind the cockpit
pline(fTop, fb(1.95), 0.32, 0.68, true, 0.04, seamU, visTop, false);
pline(fTop, fb(0.25), 0.32, 0.68, true, 0.04, seamU, visTop, false);
[0.32, 0.68].forEach(a => pline(fTop, a, fb(1.95), fb(0.25), false, 0.04, seamU, visTop, false));
// auxiliary intake louvres under the intake ducts
nac.forEach((S, k) => { for(let i=0;i<9;i++) S.stick(k ? 0.75 : 0.75, nb_(2.55 - i*0.13), bx(0.06, 0.03, 0.62), darkM, 0.004); });
// cooling scoops and vents
[[-2.0,0.08],[-3.8,0.08],[-5.4,0.09],[1.5,0.06]].forEach(([x,a]) => {
  [a, 1-a].forEach(u => { const m = bTop.stick(u, bbp(x), box(0.36,0.08,0.16,0.03), blueP, 0.02); bTop.stick(u, bbp(x+0.16), bx(0.02,0.06,0.12), darkM, 0.04); });
});
// walkway / no-step lines on the LERX
[1,-1].forEach(sd => [0.2, 0.32].forEach(a => pline(bTop, sd > 0 ? a : 1-a, bbp(5.4), bbp(2.2), false, 0.03, M(0x2c3a44), visTop, false)));
// pylon bolts

// GSh-30-1 cannon in the starboard wing root: muzzle port, blast panel, gas vents
{
  const a = bap(3.3, 1.75);
  bTop.decal(a-0.03, a+0.03, bbp(3.9), bbp(2.7), metal, 0.01);
  const m = bTop.stick(a, bbp(3.95), cyl(0.075,0.075,0.05,12), darkM, 0.01, V(1,0,0)); m.rotation.z += 0;
  for(let i=0;i<4;i++) bTop.stick(a, bbp(3.6-i*0.2), bx(0.08,0.02,0.05), darkM, 0.02);
}
// pylon fasteners and fuze / arming details on the bombs
scene_pylons: {
  const pyl = [];
  [1,-1].forEach(sd => { pyl.push([-1.57, 3.3*sd, wingBotY(-1.6,3.3)-0.15, 2.4], [-2.52, 4.5*sd, wingBotY(-2.5,4.5)-0.1, 2.2], [-3.3, 5.75*sd, wingBotY(-3.3,5.75)-0.08, 1.6], [0.98, N.zc(0.9)*sd, N.yc(0.9)-N.hh(0.9)-0.06, 1.9]); });
  [2.15, -1.45].forEach(x => pyl.push([x, 0, fuseBotY(x,0)-0.12, 1.9]));
  pyl.forEach(([x, z, y, L]) => {
    [-1,1].forEach(f => [-0.35, 0, 0.35].forEach(dx => add(cyl(0.022,0.022,0.02,6), steel, x + dx*L*0.6, y, z + f*0.072).rotation.x = PI/2));
  });
}
// hydraulic lines down the gear legs
[1,-1].forEach(sd => {
  const zl = sd*2.47;
  strut(0.014, V(MGX+0.12, wingBotY(MGX,2.47), zl+sd*0.08), V(MGX+0.12, 1.0, zl+sd*0.08), steel, undefined, 6);
  strut(0.014, V(MGX-0.12, wingBotY(MGX,2.47), zl+sd*0.06), V(MGX-0.12, 1.0, zl+sd*0.06), steel, undefined, 6);
  [1.3, 1.8].forEach(y => add(box(0.3,0.04,0.24,0.01), steel, MGX, y, zl));
});
strut(0.012, V(NGX-0.05, ngY0, 0.1), V(NGX+0.02, 0.95, 0.1), steel, undefined, 6);
// maintenance stencils and markings
[1,-1].forEach(sd => {
  [[3.1,0.05],[1.2,0.05],[-3.0,0.06]].forEach(([x,a]) => fBot.stick(sd>0?a+0.12:0.88-a, fb(x), bx(0.24,0.012,0.1), yellow, 0.012));
  [[2.4,0.4],[0.8,0.41],[-2.2,0.42]].forEach(([x,a]) => bTop.stick(sd>0?a-0.3:1.3-a, bbp(x), bx(0.3,0.012,0.08), M(0xd8d8d0), 0.012));
  // engine drain masts and fuel dump
  const S = nac[sd>0?0:1];
  [-3.6, -5.4].forEach(x => S.stick(0.75, nb_(x), cyl(0.02,0.03,0.12,8), metal, 0.05));
  // vortex sensors / small scoops under the LERX
  [5.6, 4.6].forEach(x => bBot.stick(sd > 0 ? 0.08 : 0.92, bbp(x), box(0.2,0.05,0.08,0.015), lightP, 0.0));
});
// spine ECM / datalink fairing ahead of the fins
fTop.stick(0.5, fb(-5.2), box(1.3,0.09,0.36,0.04), blueP, 0.0);
for(let i=0;i<5;i++) fTop.stick(0.5, fb(-4.75 - i*0.22), bx(0.04,0.02,0.3), seamU, 0.07);

}});
