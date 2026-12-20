// Fairchild Republic A-10C Thunderbolt II — parked, gear down, combat load.
// Axes: +X nose, +Y up, +Z starboard. Units: metres. Length 16.26, span 17.53, height 4.47.
registerVehicle({ id:'a10c', name:'A-10C Thunderbolt II', nation:'United States', role:'Close air support attack jet', build(K){
const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats} = K;
const team = mats.team, R = K.root, PI = Math.PI;
const SM = {flatShading:false};
// ---------- materials (FS36118 gunship grey scheme) ----------
const BASE = paint(0x4a4f53, SM);           // structure seen in panel lines
const SKIN = [paint(0x5c6267, SM), paint(0x575d62, SM), paint(0x61676c, SM)];
const SKINF = paint(0x5c6267);               // flat-shaded version for small blocks
const DARK = M(0x24272a, SM), WELL = M(0x34373a, SM);
const METAL = M(0x8a8e90, {roughness:0.45, metalness:0.35, flatShading:false});
const STEEL = M(0x4b4f52, {roughness:0.6, metalness:0.2, flatShading:false});
const BURNT = M(0x3c3732, {roughness:0.7, flatShading:false});
const RUB = M(0x1c1c1c, SM), GLASS = M(0x23455a, {roughness:0.15, metalness:0.25, flatShading:false});
const OLIVE = paint(0x5a5f3d, SM), YEL = M(0xc8a12a, SM), LGREY = paint(0xb6bab6, SM), MGREY = paint(0x80858a, SM);
const WHITE = M(0xe4e4dc, SM), RED = M(0xc0261b, SM), FALSE = M(0x2c3034, SM);
const REDL = M(0xd8281e, {emissive:0x500000}), GRNL = M(0x2fbf4a, {emissive:0x0a3a10}), FORM = M(0xcfe6a0, {emissive:0x1c2a0c});
const V3 = THREE.Vector3, UP = new V3(0,1,0);

// ---------- geometry utilities ----------
function geoFrom(pos, idx){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]+pos[i+2]*0.6, pos[i+1]+pos[i+2]*0.6);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function Acc(){
  const pos = [], idx = [];
  return {
    grid(G){ const o = pos.length/3, nu = G.length, nv = G[0].length;
      for(let i=0;i<nu;i++) for(let j=0;j<nv;j++) pos.push(G[i][j][0], G[i][j][1], G[i][j][2]);
      for(let i=0;i<nu-1;i++) for(let j=0;j<nv-1;j++){ const a=o+i*nv+j, b=o+(i+1)*nv+j, c=b+1, d=a+1; idx.push(a,b,c, a,c,d); } },
    fan(c, ring, flip){ const o = pos.length/3; pos.push(...c); ring.forEach(p => pos.push(p[0],p[1],p[2]));
      for(let s=0;s<ring.length;s++){ const a=o+1+s, b=o+1+(s+1)%ring.length; if(flip) idx.push(o,b,a); else idx.push(o,a,b); } },
    geo(){ return geoFrom(pos, idx); }
  };
}
const gridGeo = G => { const a = Acc(); a.grid(G); return a.geo(); };
// lathe about the X axis: prof = [[x, r], ...] in increasing x; theta measured from +Z toward +Y
function lathe(prof, seg=24, th0=0, thL=2*PI){
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0, p[1]), p[0])), seg, -(th0+thL), thL);
  g.rotateZ(-PI/2); return g;
}
function rod(a, b, r, mat, seg=8, parent=R){
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
  const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
function stud(p, n, r, mat, h=0.012){
  const m = add(cyl(r, r, h, 6), mat, p[0], p[1], p[2]);
  m.quaternion.setFromUnitVectors(UP, new V3(...n).normalize()); return m;
}
function pchip(xs, ys){
  const n = xs.length, h = [], d = [], m = new Array(n);
  for(let i=0;i<n-1;i++){ h[i] = xs[i+1]-xs[i]; d[i] = (ys[i+1]-ys[i])/h[i]; }
  m[0] = d[0]; m[n-1] = d[n-2];
  for(let i=1;i<n-1;i++){ if(d[i-1]*d[i] <= 0) m[i] = 0; else { const w1 = 2*h[i]+h[i-1], w2 = h[i]+2*h[i-1]; m[i] = (w1+w2)/(w1/d[i-1]+w2/d[i]); } }
  return x => {
    if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
    let i = 0; while(x > xs[i+1]) i++;
    const t = (x-xs[i])/h[i], t2 = t*t, t3 = t2*t;
    return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h[i]*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h[i]*m[i+1];
  };
}
function clipY(poly, y0, y1){
  const clip = (P, keep, y) => { const out = [];
    for(let i=0;i<P.length;i++){ const a = P[i], b = P[(i+1)%P.length], ka = keep(a), kb = keep(b);
      if(ka) out.push(a); if(ka !== kb){ const t = (y-a[1])/(b[1]-a[1]); out.push([a[0]+(b[0]-a[0])*t, y]); } }
    return out; };
  return clip(clip(poly, p => p[1] >= y0, y0), p => p[1] <= y1, y1);
}
// deterministic pseudo-random
let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

// ================= FUSELAGE (lofted super-ellipse sections) =================
// [x, centreY, halfWidth, topHalfHeight, bottomHalfHeight, superellipse exponent]
const FS = [
  [-8.00,2.35,0.00,0.00,0.00,2.0],[-7.92,2.35,0.11,0.11,0.10,2.0],[-7.60,2.33,0.25,0.26,0.23,2.0],
  [-6.80,2.30,0.36,0.37,0.33,2.1],[-5.40,2.24,0.46,0.48,0.44,2.15],[-3.80,2.17,0.56,0.58,0.55,2.2],
  [-2.20,2.10,0.66,0.67,0.68,2.3],[-0.80,2.04,0.74,0.73,0.76,2.4],[0.60,2.00,0.78,0.75,0.76,2.4],
  [1.80,1.97,0.80,0.74,0.75,2.4],[3.00,1.94,0.80,0.73,0.76,2.4],[4.30,1.91,0.79,0.71,0.78,2.4],
  [5.30,1.89,0.76,0.69,0.76,2.4],[6.00,1.86,0.71,0.66,0.72,2.3],[6.60,1.82,0.63,0.60,0.66,2.2],
  [7.10,1.76,0.50,0.48,0.54,2.15],[7.40,1.72,0.38,0.36,0.42,2.1],[7.60,1.695,0.27,0.26,0.30,2.0],
  [7.72,1.68,0.17,0.17,0.19,2.0],[7.78,1.675,0.09,0.09,0.10,2.0],[7.80,1.68,0.00,0.00,0.00,2.0]];
const FX = FS.map(s => s[0]), FC = [1,2,3,4,5].map(k => pchip(FX, FS.map(s => s[k])));
const F = x => ({yc:FC[0](x), a:Math.max(0,FC[1](x)), bt:Math.max(0,FC[2](x)), bb:Math.max(0,FC[3](x)), p:FC[4](x)});
function fusP(x, t, off=0){
  const s = F(x), e = 2/s.p, se = v => Math.sign(v)*Math.pow(Math.abs(v), e);
  const P = tt => { const c = Math.cos(tt), si = Math.sin(tt); return [s.a*se(c), s.yc + (si>=0?s.bt:s.bb)*se(si)]; };
  const p = P(t); if(!off) return [x, p[1], p[0]];
  const p1 = P(t+0.002), p0 = P(t-0.002); const nz = p1[1]-p0[1], ny = -(p1[0]-p0[0]); const l = Math.hypot(nz, ny) || 1;
  return [x, p[1]+ny/l*off, p[0]+nz/l*off];
}
const fusN = (x, t) => { const a = fusP(x,t,0), b = fusP(x,t,1); return [b[0]-a[0], b[1]-a[1], b[2]-a[2]]; };
// angle on the section for a given z (top: t in [0,PI], bottom: t in [-PI,0])
function tAtZ(x, z, top){ const s = F(x); const c = Math.max(-1, Math.min(1, Math.sign(z)*Math.pow(Math.min(1, Math.abs(z)/Math.max(s.a,1e-3)), s.p/2))); const t = Math.acos(c); return top ? t : -t; }
const fusTop = (x, z) => fusP(x, tAtZ(x, z, true))[1];
const fusBot = (x, z) => fusP(x, tAtZ(x, z, false))[1];
function fusLoft(x0, x1, t0, t1, off, mat, xs=null, dt=0.12){
  if(!xs){ const nx = Math.max(1, Math.ceil((x1-x0)/0.2)); xs = []; for(let i=0;i<=nx;i++) xs.push(x0+(x1-x0)*i/nx); }
  const nt = Math.max(1, Math.ceil((t1-t0)/dt)), G = [];
  for(const x of xs){ const row = []; for(let j=0;j<=nt;j++) row.push(fusP(x, t0+(t1-t0)*j/nt, off)); G.push(row); }
  return add(gridGeo(G), mat);
}
{ // main skin
  const xs = [-8.0,-7.985,-7.96,-7.92,-7.86,-7.78];
  for(let x=-7.65; x<6.9; x+=0.22) xs.push(x);
  xs.push(6.9,7.05,7.2,7.32,7.42,7.5,7.57,7.62,7.66,7.695,7.725,7.748,7.765,7.778,7.788,7.795,7.799,7.8);
  fusLoft(0,0,-PI/2,1.5*PI,0,BASE,xs,PI/28).name = 'fuselage';
}

// ---- fuselage panels + fasteners, team stripes ----
const STRIPE_X = [[5.75,6.45],[5.0,5.68],[4.25,4.93],[3.5,4.18],[2.75,3.43],[2.0,2.68],
                  [-2.95,-2.3],[-3.7,-3.03],[-4.45,-3.78],[-5.2,-4.53],[-5.95,-5.28],[-6.7,-6.03],[-7.45,-6.78]];
const ST_T = [[0.03,0.23],[PI-0.23,PI-0.03]];
for(const [xa,xb] of STRIPE_X) for(const [ta,tb] of ST_T) fusLoft(xa, xb, ta, tb, 0.022, team, null, 0.05);
const inStripe = xm => STRIPE_X.some(([a,b]) => xm > a-0.05 && xm < b+0.05);
{
  const XE = []; for(let x=7.35; x>-7.7; x-=0.5) XE.push(+x.toFixed(3)); XE.push(-7.72); XE.reverse();
  const TE = [-1.571,-1.05,-0.5,0.0,0.26,0.72,1.18,1.571,1.96,2.42,2.88,3.142,3.64,4.19,4.712];
  for(let j=0;j<TE.length-1;j++){
    const sh = (j === 3 || j === 10) ? 0 : (j % 2) * 0.25;
    const XR = XE.map((x, k) => (k === 0 || k === XE.length-1) ? x : x + sh);
    for(let i=0;i<XR.length-1;i++){
    const x0 = XR[i]+0.018, x1 = XR[i+1]-0.018, t0 = TE[j]+0.012, t1 = TE[j+1]-0.012, xm = (x0+x1)/2, tm = (t0+t1)/2;
    if(xm > 2.5 && xm < 5.3 && tm > 1.18 && tm < 1.96) continue;                 // under canopy
    if((j === 3 || j === 10) && inStripe(xm)) continue;                          // team stripe goes here
    if(xm < -2.4 && xm > -6.0 && (tm > 0.72 && tm < 2.42)) { /* under nacelle pylons: keep, add fewer studs */ }
    fusLoft(x0, x1, t0, t1, 0.010, SKIN[(i*7+j*3)%3], null, 0.1);
    if(F(xm).a > 0.3) for(const [fx, ft] of [[x0+0.05,t0+0.03],[x1-0.05,t0+0.03],[x0+0.05,t1-0.03],[x1-0.05,t1-0.03]])
      stud(fusP(fx, ft, 0.016), fusN(fx, ft), 0.012, STEEL, 0.012);
  }}
}
// nose cap panel (smooth skin over the gun bay front)
{ const xs = [7.37,7.45,7.52,7.58,7.63,7.67,7.705,7.735,7.755,7.772,7.785,7.794,7.799,7.8];
  fusLoft(0, 0, -PI/2, 1.5*PI, 0.010, SKIN[2], xs, PI/24); }
// painted false canopy under the nose
fusLoft(3.4, 5.0, -PI/2-0.5, -PI/2+0.5, 0.013, FALSE, null, 0.08);

// ================= CANOPY =================
const CX = 3.8, CY = 2.46, CA = 1.38, CB = 0.9, CC = 0.53;
{
  const g = new THREE.SphereGeometry(1, 36, 14, 0, 2*PI, 0, PI/2); g.scale(CA, CB, CC);
  add(g, GLASS, CX, CY, 0).name = 'canopy';
  const ring = new THREE.TorusGeometry(1, 0.035, 6, 48); ring.rotateX(PI/2); ring.scale(CA, 1, CC);
  add(ring, DARK, CX, CY+0.01, 0);
  for(const xa of [5.02, 4.6, 2.66]){
    const k = Math.sqrt(1 - Math.pow((xa-CX)/CA, 2));
    const t = new THREE.TorusGeometry(1, 0.05, 6, 24, PI); t.rotateY(PI/2); t.scale(1, CB*k, CC*k);
    add(t, DARK, xa, CY, 0);
  }
  // windscreen centre post and canopy hinge fairing at the rear
  const wp = add(box(0.5, 0.05, 0.05, 0.01), DARK, 4.82, CY+0.58, 0); wp.rotation.z = -0.62;
  add(box(0.35, 0.12, 0.3, 0.04), SKINF, 2.5, 2.67, 0);
  // mirrors-ish canopy actuator bulges on the sills
  for(const s of [1,-1]) add(box(0.6, 0.06, 0.06, 0.015), DARK, 3.6, CY+0.02, s*0.505);
}

// ================= GAU-8 AVENGER =================
{
  const gx0 = 6.55, gy = 1.40, gz = -0.06;
  // gun port fairing under the nose
  const fg = lathe([[6.3,0.0],[6.35,0.12],[6.6,0.2],[7.3,0.21],[7.55,0.19],[7.63,0.15],[7.64,0.0]], 20);
  add(fg, SKIN[0], 0, gy+0.02, gz);
  for(let i=0;i<7;i++){
    const a = i*2*PI/7, by = gy + Math.sin(a)*0.11, bz = gz + Math.cos(a)*0.11;
    const b = add(cyl(0.032, 0.032, 1.55, 10), STEEL, gx0+0.8, by, bz); b.rotation.z = PI/2;
    const mz = add(cyl(0.04, 0.04, 0.05, 10), DARK, 8.11, by, bz); mz.rotation.z = PI/2;
  }
  for(const cx of [7.92, 7.72]){ const c = add(cyl(0.16, 0.16, 0.05, 20), METAL, cx, gy, gz); c.rotation.z = PI/2; }
  const hub = add(cyl(0.06, 0.06, 0.6, 10), DARK, 7.85, gy, gz); hub.rotation.z = PI/2;
}

// ================= WING =================
const TD = Math.tan(7*PI/180);
const AF = f => 5*(0.2969*Math.sqrt(f) - 0.1260*f - 0.3516*f*f + 0.2843*f*f*f - 0.1036*f*f*f*f);
const PLw = z => { const s = Math.abs(z);
  if(s <= 3.1) return {xle:1.15, c:3.05, y:1.40, t:0.16, cam:0.012};
  if(s <= 8.3){ const u = (s-3.1)/5.2; return {xle:1.15-0.30*u, c:3.05-1.05*u, y:1.40+(s-3.1)*TD, t:0.16-0.03*u, cam:0.012}; }
  const u = Math.min(1, (s-8.3)/0.465); return {xle:0.85-0.12*u*u, c:2.0-0.12*u*u, y:1.40+5.2*TD-0.2*Math.pow(u,1.6), t:0.13-0.03*u, cam:0.012};
};
const PLs = z => ({xle:-6.42, c:1.62, y:2.33, t:0.10, cam:0});
function wsec(PL, z, f, up, dy=0, grow=1){ const p = PL(z); const ht = AF(f)*p.t*p.c*grow + dy; const cam = (p.cam||0)*p.c*4*f*(1-f);
  return [p.xle - f*p.c, p.y + cam + (up ? ht : -ht), z]; }
function liftPiece(PL, zs, f0, f1, mat, o={}){
  const n = o.n || (f0 === 0 ? 14 : 5), grow = o.grow || 1, dy = o.dy || 0;
  const fs = []; for(let i=0;i<=n;i++){ const u = i/n; fs.push(f0 === 0 ? f1*(1-Math.cos(u*PI/2)) : f0+(f1-f0)*u); }
  const U = zs.map(z => fs.map(f => wsec(PL, z, f, true, dy, grow)));
  const L = zs.map(z => fs.slice().reverse().map(f => wsec(PL, z, f, false, dy, grow)));
  const acc = Acc();
  const strip = rows => { const G = []; for(let s=0;s<rows[0].length;s++) G.push(rows.map(r => r[s])); acc.grid(G); };
  if(o.only === 'upper') strip(U); else if(o.only === 'lower') strip(L); else {
    if(f0 === 0) strip(zs.map((z,k) => L[k].slice(0,-1).concat(U[k])));
    else { strip(U); strip(zs.map((z,k) => [L[k][L[k].length-1], U[k][0]])); strip(L); }
    if(f1 < 1) strip(zs.map((z,k) => [U[k][U[k].length-1], L[k][0]]));
    if(o.caps !== false){
      const ring = k => U[k].concat(L[k]);
      const cen = r => { const c = [0,0,0]; r.forEach(p => { c[0]+=p[0]; c[1]+=p[1]; c[2]+=p[2]; }); return c.map(v => v/r.length); };
      acc.fan(cen(ring(0)), ring(0), true); const kl = zs.length-1; acc.fan(cen(ring(kl)), ring(kl), false);
    }
  }
  return add(acc.geo(), mat, 0, 0, 0, o.parent || R);
}
const zSpan = (za, zb) => { const br = [-8.3,-3.1,3.1,8.3]; const zs = [za]; br.forEach(b => { if(b > za+1e-6 && b < zb-1e-6) zs.push(b); }); zs.push(zb); return zs; };
const tipZ = s => { const a = [8.3,8.39,8.48,8.57,8.66,8.72,8.765]; return s > 0 ? a : a.map(v => -v).reverse(); };
const wLow = (z, x) => { const p = PLw(z); const f = Math.max(0.005, Math.min(1, (p.xle-x)/p.c)); return wsec(PLw, z, f, false)[1]; };
const wUp = (z, x) => { const p = PLw(z); const f = Math.max(0.005, Math.min(1, (p.xle-x)/p.c)); return wsec(PLw, z, f, true)[1]; };

liftPiece(PLw, [-3.1, 3.1], 0, 0.72, BASE).name = 'wing centre';
liftPiece(PLw, [-0.8, 0.8], 0.72, 1, BASE);
for(const s of [1,-1]){
  const span = (a, b) => s > 0 ? [a, b] : [-b, -a];
  liftPiece(PLw, zSpan(...span(3.1, 8.3)), 0, 0.72, BASE);
  liftPiece(PLw, tipZ(s), 0, 1, SKIN[0]);
  // flaps (inboard / outboard) and split decelerons
  liftPiece(PLw, zSpan(...span(0.8, 3.06)), 0.72, 1, SKIN[1]);
  liftPiece(PLw, zSpan(...span(3.14, 5.46)), 0.72, 1, SKIN[2]);
  liftPiece(PLw, zSpan(...span(5.51, 8.26)), 0.72, 0.86, SKIN[1]);       // deceleron upper/lower halves
  liftPiece(PLw, zSpan(...span(5.51, 8.26)), 0.86, 1, SKIN[0]);
  // inboard leading-edge slats
  liftPiece(PLw, zSpan(...span(0.95, 2.25)), 0, 0.12, SKIN[2], {grow:1.07, dy:0.004, n:8});
  // trim tab on the deceleron
  { const zz = s*6.2, p = PLw(zz); add(box(0.18, 0.03, 0.5, 0.01), DARK, p.xle - p.c + 0.08, wsec(PLw, zz, 0.96, true)[1] - 0.005, zz); }
  // panels on the wing skin (upper and lower)
  const ZC = [0.85,1.55,2.3,3.05, 3.15,3.8,4.45,5.1,5.75,6.4,7.05,7.7,8.25];
  for(let i=0;i<ZC.length-1;i++){
    if(i === 3) continue;
    const za = ZC[i]+0.02, zb = ZC[i+1]-0.02, band = (i === 10);
    for(const [fa, fb] of [[0.02,0.235],[0.25,0.475],[0.49,0.71]]){
      for(const up of [true, false]){
        if(band) continue;
        if(!up && (za < 3.0 && zb > 2.2)) continue;                     // gear pod sits here
        liftPiece(PLw, span(za, zb), fa, fb, SKIN[(i+(up?0:1)+Math.round(fa*10))%3], {only: up ? 'upper' : 'lower', dy:0.009, n:4});
        if(up) for(const [zz, ff] of [[za+0.06, fa+0.02],[zb-0.06, fa+0.02],[za+0.06, fb-0.02],[zb-0.06, fb-0.02]]){
          const p = wsec(PLw, s*zz, ff, true, 0.014); stud(p, [0,1,0], 0.012, STEEL, 0.012);
        }
      }
    }
  }
  // team bands near the tips (top and bottom, across the deceleron too)
  for(const only of ['upper','lower']){
    liftPiece(PLw, span(7.07, 7.68), 0, 0.72, team, {only, dy:0.02, n:10});
    liftPiece(PLw, span(7.07, 7.68), 0.86, 1, team, {only, dy:0.012, n:3});
    liftPiece(PLw, span(7.07, 7.68), 0.72, 0.86, team, {only, dy:0.012, n:3});
  }
  // flap / deceleron hinge fairings and static dischargers
  for(const zz of [1.2, 2.0, 2.8, 3.5, 4.3, 5.1, 5.9, 6.8, 7.8]){
    const z = s*zz, p = PLw(z), xh = p.xle - 0.72*p.c, yl = wLow(z, xh);
    add(box(0.45, 0.09, 0.07, 0.02), SKINF, xh - 0.12, yl - 0.02, z);
  }
  for(const zz of [5.8, 6.6, 7.4, 8.1]){
    const z = s*zz, p = PLw(z), te = wsec(PLw, z, 1, true);
    const d = add(cyl(0.007, 0.007, 0.16, 5), DARK, te[0]-0.07, te[1], z); d.rotation.z = PI/2;
  }
  // wingtip: nav light, RWR fairings, chaff/flare dispenser underneath
  { const zt = s*8.74, p = PLw(zt), yt = p.y;
    add(new THREE.SphereGeometry(0.05, 10, 8), s > 0 ? GRNL : REDL, p.xle - 0.1, yt - 0.03, zt);
    add(box(0.12, 0.05, 0.06, 0.012), FORM, p.xle - p.c*0.6, yt - 0.02, s*8.755);
    const rw = lathe([[0.0,0.0],[0.06,0.045],[0.2,0.05],[0.25,0.0]], 10); add(rw, SKIN[1], p.xle - 0.28, yt - 0.04, s*8.66);
    const d = add(cyl(0.007, 0.007, 0.16, 5), DARK, p.xle - p.c - 0.06, yt - 0.06, s*8.6); d.rotation.z = PI/2;
    // dispenser under outer wing
    const zz = s*7.95, xd = PLw(zz).xle - 0.95, yd = wLow(zz, xd);
    add(box(0.7, 0.025, 0.36, 0.01), DARK, xd, yd - 0.008, zz);
    for(let a=0;a<8;a++) for(let b=0;b<4;b++) add(new THREE.BoxGeometry(0.06, 0.018, 0.06), STEEL, xd - 0.28 + a*0.08, yd - 0.024, zz - 0.12 + b*0.08);
  }
}

// ================= MAIN GEAR PODS + MAIN GEAR =================
function wheel(x, y, z, r, w, hubMat){
  const g = group(x, y, z);
  const rh = r*0.56;
  const tp = lathe([[-w/2, rh],[-w/2, r*0.88],[-w*0.43, r*0.965],[-w*0.27, r],[w*0.27, r],[w*0.43, r*0.965],[w/2, r*0.88],[w/2, rh]], 30);
  tp.rotateY(-PI/2); add(tp, RUB, 0, 0, 0, g);
  const hb = add(cyl(rh, rh, w*0.9, 20), hubMat, 0, 0, 0, g); hb.rotation.x = PI/2;
  const hc = add(cyl(rh*0.45, rh*0.55, w*0.98, 14), METAL, 0, 0, 0, g); hc.rotation.x = PI/2;
  for(const sd of [1,-1]) for(let i=0;i<8;i++){ const a = i*PI/4; const b = add(cyl(0.014, 0.014, w*0.96, 6), STEEL, Math.cos(a)*rh*0.72, Math.sin(a)*rh*0.72, 0, g); b.rotation.x = PI/2; if(sd<0) b.position.z = 0.002; }
  // tread grooves (thin dark rings inset in the crown)
  for(const zz of [-w*0.13, w*0.13]){ const t = add(new THREE.TorusGeometry(r-0.004, 0.006, 4, 40), DARK, 0, 0, zz, g); }
  return g;
}
const MGX = 0.1, MGR = 0.457, MGZ = 2.62;
for(const s of [1,-1]){
  const zc = s*MGZ;
  const pg = lathe([[-1.95,0.0],[-1.8,0.15],[-1.4,0.26],[-0.8,0.34],[0.0,0.37],[1.2,0.37],[1.7,0.35],[2.0,0.30],[2.18,0.22],[2.27,0.12],[2.3,0.0]], 24);
  pg.scale(1, 0.82, 1); add(pg, SKIN[0], 0, 1.22, zc).name = 'gear pod';
  // pod panels
  for(const [xa, xb] of [[1.25,1.95],[-0.1,1.2],[-1.0,-0.15]]) for(const [ta, tb] of [[0.25,1.2],[1.95,2.9]]){
    const prof = []; for(let k=0;k<=6;k++){ const x = xa + (xb-xa)*k/6; const r = (x > 1.2 ? 0.37 - (x-1.2)*0.14 : x > 0 ? 0.37 : 0.37 + x*0.04) + 0.008; prof.push([x, r]); }
    const pp = lathe(prof, 8, ta, tb-ta); pp.scale(1, 0.82, 1); add(pp, SKIN[2], 0, 1.22, zc);
  }
  // wheel well (wheel retracts forward, half exposed)
  add(box(1.15, 0.03, 0.5, 0.01), WELL, 0.85, 0.93, zc);
  wheel(MGX, MGR, zc - s*0.02, MGR, 0.28, METAL);
  const zs = zc + s*0.2;
  add(cyl(0.085, 0.085, 0.32, 12), STEEL, MGX, 1.0, zs);             // strut cylinder
  add(cyl(0.062, 0.062, 0.5, 12), METAL, MGX, 0.72, zs);             // chromed piston
  const ax = add(cyl(0.05, 0.05, 0.24, 10), STEEL, MGX, MGR, zc + s*0.1); ax.rotation.x = PI/2;
  add(box(0.12, 0.14, 0.08, 0.02), STEEL, MGX, MGR + 0.06, zs);
  // torque links
  rod([MGX+0.03, 0.62, zs], [MGX+0.17, 0.72, zs], 0.022, STEEL); rod([MGX+0.17, 0.72, zs], [MGX+0.03, 0.86, zs], 0.022, STEEL);
  // drag brace up into the pod
  rod([MGX, 0.8, zs], [0.75, 1.02, zs - s*0.05], 0.035, STEEL);
  rod([MGX, 0.92, zs], [MGX-0.6, 1.0, zs - s*0.08], 0.03, STEEL);
  // brake lines
  rod([MGX-0.06, 0.55, zs - s*0.02], [MGX-0.07, 1.0, zs - s*0.02], 0.009, DARK, 5);
  // landing / taxi light at the pod nose (port pod only has landing light)
  if(s < 0){ add(new THREE.SphereGeometry(0.07, 10, 8), mats.lamp, 2.22, 1.17, zc); }
  // pod-tail chaff/flare dispenser
  add(box(0.5, 0.025, 0.24, 0.01), DARK, -1.15, 1.22 - 0.27*0.82 + 0.005, zc);
  for(let a=0;a<6;a++) for(let b=0;b<3;b++) add(new THREE.BoxGeometry(0.055, 0.016, 0.055), STEEL, -1.35 + a*0.075, 0.99, zc - 0.075 + b*0.075);
  // gear pin streamer
  add(box(0.03, 0.22, 0.05, 0.005), RED, MGX - 0.08, 0.86, zs + s*0.05);
  // wheel chocks
  for(const dx of [-0.52, 0.52]){ const ch = add(box(0.22, 0.16, 0.32, 0.03), YEL, MGX + dx, 0.08, zc - s*0.02); }
  rod([MGX-0.52, 0.12, zc - s*0.02 + s*0.17], [MGX+0.52, 0.12, zc - s*0.02 + s*0.17], 0.01, mats.canvas, 4);
}

// ================= NOSE GEAR (offset to starboard) =================
{
  const nx = 5.45, nz = 0.30, nr = 0.31, yb = fusBot(nx, nz);
  wheel(nx, nr, nz, nr, 0.2, METAL);
  for(const sd of [1,-1]) add(box(0.1, 0.5, 0.03, 0.01), STEEL, nx, nr + 0.18, nz + sd*0.125);
  add(box(0.18, 0.08, 0.3, 0.02), STEEL, nx, 0.68, nz);
  const ax = add(cyl(0.035, 0.035, 0.28, 8), STEEL, nx, nr, nz); ax.rotation.x = PI/2;
  add(cyl(0.055, 0.055, 0.45, 12), METAL, nx, 0.92, nz);
  add(cyl(0.075, 0.075, yb - 1.1 + 0.1, 12), STEEL, nx, (1.1 + yb + 0.1)/2, nz);
  rod([nx+0.03, 0.75, nz], [nx+0.16, 0.86, nz], 0.018, STEEL); rod([nx+0.16, 0.86, nz], [nx+0.04, 1.0, nz], 0.018, STEEL);
  rod([nx, 1.05, nz], [nx-0.7, yb + 0.05, nz], 0.03, STEEL);
  add(new THREE.SphereGeometry(0.05, 8, 6), mats.lamp, nx + 0.09, 1.02, nz);
  add(box(0.08, 0.06, 0.1, 0.01), STEEL, nx + 0.05, 1.02, nz);
  // well and open doors
  add(box(1.3, 0.03, 0.44, 0.01), WELL, nx + 0.1, yb + 0.02, nz);
  for(const sd of [1,-1]){
    const d = add(box(1.2, 0.26, 0.02, 0.008), SKIN[1], nx + 0.1, yb - 0.1, nz + sd*0.25);
    d.rotation.x = sd*0.35;
  }
  add(box(0.03, 0.18, 0.05, 0.005), RED, nx - 0.06, 0.8, nz + 0.08);
}

// ================= BOARDING LADDER (port side, deployed) =================
{
  const lz0 = -0.62, lx = 3.95, yt = fusBot(lx, lz0) + 0.05;
  add(box(0.55, 0.12, 0.18, 0.02), WELL, lx, yt, lz0);
  for(const dx of [-0.2, 0.2]) rod([lx+dx, yt, lz0 - 0.03], [lx+dx, 0.12, -1.0], 0.02, METAL, 6);
  for(let k=1;k<=4;k++){ const u = k/5; const y = yt + (0.12-yt)*u, z = lz0 - 0.03 + (-1.0 - lz0 + 0.03)*u;
    add(box(0.42, 0.03, 0.09, 0.01), STEEL, lx, y, z); }
  add(box(0.5, 0.04, 0.16, 0.01), STEEL, lx, 0.12, -1.0);
}

// ================= ENGINES (TF34 pods) =================
const NX0 = -2.33, NY = 2.95, NZ = 1.45;
const NPROF = [[-5.9,0.43],[-6.42,0.47],[-6.45,0.495],[-6.3,0.515],[-6.0,0.545],[-5.5,0.59],[-4.8,0.635],[-4.0,0.665],[-3.2,0.68],[-2.7,0.68],[-2.48,0.672],[-2.40,0.655],[-2.35,0.63],[-2.36,0.60],[-2.42,0.585],[-2.75,0.565]];
const nR = x => { const o = NPROF.slice(3, 13); for(let i=0;i<o.length-1;i++) if(x >= o[i][0] && x <= o[i+1][0]) return o[i][1] + (o[i+1][1]-o[i][1])*(x-o[i][0])/(o[i+1][0]-o[i][0]); return 0.6; };
for(const s of [1,-1]){
  const zc = s*NZ, G = group(0, NY, zc);
  add(lathe(NPROF, 32), BASE, 0, 0, 0, G).name = 'nacelle';
  // nacelle panels
  const XS = [-6.2,-5.4,-4.6,-3.8,-3.05,-2.55];
  for(let i=0;i<XS.length-1;i++) for(let j=0;j<8;j++){
    const xa = XS[i]+0.02, xb = XS[i+1]-0.02, prof = [];
    for(let k=0;k<=4;k++){ const x = xa+(xb-xa)*k/4; prof.push([x, nR(x)+0.009]); }
    add(lathe(prof, 4, j*PI/4+0.015, PI/4-0.03), SKIN[(i+j)%3], 0, 0, 0, G);
    if(j%2 === 0){ const th = j*PI/4+0.06, x = xa+0.08, r = nR(x)+0.015; stud([x, NY + r*Math.sin(th), zc + r*Math.cos(th)], [0, Math.sin(th), Math.cos(th)], 0.012, STEEL);
                   const x2 = xb-0.08, r2 = nR(x2)+0.015; stud([x2, NY + r2*Math.sin(th), zc + r2*Math.cos(th)], [0, Math.sin(th), Math.cos(th)], 0.012, STEEL); }
  }
  // inlet lip, fan, spinner
  const lip = add(new THREE.TorusGeometry(0.615, 0.028, 8, 36), METAL, -2.36, 0, 0, G); lip.rotation.y = PI/2;
  const fd = add(cyl(0.565, 0.565, 0.03, 32), DARK, -2.76, 0, 0, G); fd.rotation.z = PI/2;
  add(lathe([[-2.78,0.17],[-2.62,0.14],[-2.52,0.09],[-2.46,0.03],[-2.45,0.0]], 16), METAL, 0, 0, 0, G);
  for(let i=0;i<26;i++){
    const bg = group(-2.66, 0, 0, G); bg.rotation.x = i*2*PI/26;
    const bl = add(new THREE.BoxGeometry(0.02, 0.4, 0.1), STEEL, 0, 0.36, 0, bg); bl.rotation.y = 0.55;
  }
  // exhaust: core cowl, plug, fan-duct vanes
  add(lathe([[-6.8,0.26],[-6.76,0.30],[-6.4,0.37],[-5.95,0.42]], 24), BURNT, 0, 0, 0, G);
  add(lathe([[-7.12,0.0],[-7.06,0.07],[-6.88,0.16],[-6.7,0.21],[-6.55,0.22]], 20), DARK, 0, 0, 0, G);
  for(let i=0;i<12;i++){ const vg = group(-6.15, 0, 0, G); vg.rotation.x = i*PI/6; add(new THREE.BoxGeometry(0.2, 0.08, 0.015), STEEL, 0, 0.43, 0, vg); }
  // top cooling scoop and drain mast
  add(box(0.5, 0.08, 0.14, 0.03), SKIN[1], -3.6, 0.68, 0, G);
  add(box(0.08, 0.12, 0.03, 0.01), DARK, -5.3, -0.62, 0, G);
  // team band ring on the nacelle (optional extra)
  { const prof = []; for(let k=0;k<=3;k++){ const x = -5.1 + 0.36*k/3; prof.push([x, nR(x)+0.018]); } add(lathe(prof, 32), team, 0, 0, 0, G); }
  // pylon to the fuselage
  const PG = group(-4.4, 2.80, s*0.8); PG.rotation.x = -s*0.24;
  const pp = [[1.55,-0.6],[1.3,0.0],[1.05,0.55],[0.6,0.62],[-1.1,0.62],[-1.35,0.45],[-1.5,0.0],[-1.55,-0.6]].map(q => [q[0], q[1]*s]);
  plate(pp, -0.12, 0.12, SKIN[0], PG, 0.07);
  plate([[1.0,-0.3*s],[0.85,0.35*s],[-0.9,0.35*s],[-1.1,-0.3*s]], 0.1, 0.135, SKIN[2], PG, 0.02);
  for(const dx of [0.7, -0.2, -1.0]) add(new THREE.BoxGeometry(0.05, 0.03, 0.5), STEEL, dx, 0.13, 0, PG);
}
// APU exhaust and spine details between the nacelles
add(box(0.36, 0.06, 0.2, 0.03), DARK, -5.2, fusTop(-5.2, 0) + 0.02, 0);
add(box(0.5, 0.05, 0.16, 0.02), SKIN[1], -3.2, fusTop(-3.2, 0) + 0.02, 0);

// ================= TAIL =================
liftPiece(PLs, [-2.87, 2.87], 0, 0.66, SKIN[0]).name = 'stabiliser';
liftPiece(PLs, [-0.28, 0.28], 0.66, 1, SKIN[0]);
for(const s of [1,-1]){
  const span = (a, b) => s > 0 ? [a, b] : [-b, -a];
  liftPiece(PLs, span(0.3, 2.76), 0.66, 1, SKIN[1]);
  add(box(0.12, 0.02, 0.5, 0.008), DARK, -7.96, 2.33 + 0.005, s*1.4);
  for(const zz of [1.0, 2.2]){ const d = add(cyl(0.006, 0.006, 0.09, 5), DARK, -8.07, 2.33, s*zz); d.rotation.z = PI/2; }
  for(const [fa, fb] of [[0.03,0.3],[0.33,0.63]]) for(const [za, zb] of [[0.35,1.2],[1.25,2.0],[2.05,2.7]]) for(const only of ['upper','lower'])
    liftPiece(PLs, span(za, zb), fa, fb, SKIN[(Math.round(za*3)+(only==='upper'?0:1))%3], {only, dy:0.007, n:3});
  // fins
  const fz = s*2.87;
  const FIN = [[-6.85,1.58],[-6.55,1.75],[-6.6,3.9],[-6.72,4.22],[-6.95,4.36],[-7.25,4.40],[-7.62,4.38],[-7.62,2.45],[-8.06,2.45],[-8.06,1.85],[-7.9,1.65],[-7.6,1.58]];
  const RUD = [[-7.645,2.47],[-7.645,4.36],[-7.82,4.35],[-7.98,4.28],[-8.06,4.12],[-8.06,2.47]];
  extrude(FIN, 0.16, SKIN[0], fz, R, 0.045).name = 'fin';
  extrude(RUD, 0.12, SKIN[1], fz, R, 0.035);
  // fin panels (both faces)
  for(const sd of [1,-1]){
    for(const [xa, xb, ya, yb] of [[-6.75,-7.15,2.5,3.35],[-7.2,-7.55,2.5,3.35],[-6.8,-7.15,3.95,4.3],[-7.2,-7.55,3.95,4.35],[-6.9,-7.5,1.7,2.2]]){
      const p = add(new THREE.BoxGeometry(Math.abs(xa-xb), yb-ya, 0.01), SKIN[2], (xa+xb)/2, (ya+yb)/2, fz + sd*0.082);
    }
    // team band across fin + rudder
    add(box(0.6, 0.03, 0.02, 0.005), DARK, -7.0, 2.4, fz + sd*0.083);
  }
  extrude(clipY(FIN, 3.48, 3.86), 0.2, team, fz, R, 0.02);
  extrude(clipY(RUD, 3.48, 3.86), 0.15, team, fz, R, 0.02);
  // rudder trim tab, dischargers, formation light, top RWR/light fairing
  add(box(0.14, 0.45, 0.03, 0.008), DARK, -8.0, 2.85, fz);
  for(const yy of [3.3, 4.1]){ const d = add(cyl(0.006, 0.006, 0.1, 5), DARK, -8.1, yy, fz); d.rotation.z = PI/2; }
  add(box(0.25, 0.04, 0.17, 0.01), FORM, -7.0, 3.1, fz);
  add(box(0.3, 0.06, 0.12, 0.02), SKIN[1], -7.3, 4.41, fz);
  add(new THREE.SphereGeometry(0.035, 8, 6), mats.lamp, -7.62, 4.39, fz);
  // hinge brackets for the rudder
  for(const yy of [2.7, 3.3, 3.95]) add(box(0.06, 0.06, 0.18, 0.01), STEEL, -7.63, yy, fz);
}
// tail-cone light, RWR antennas
add(new THREE.SphereGeometry(0.05, 8, 6), mats.lamp, -8.02, 2.35, 0);
for(const s of [1,-1]) add(lathe([[0,0],[0.05,0.04],[0.16,0.045],[0.2,0]], 10), SKIN[1], -7.95, 2.35, s*0.08);

// ================= FUSELAGE DETAILS =================
// air-refuelling receptacle (UARRSI) on the nose with lead-in lines
{ const x = 6.35, y = fusTop(x, 0);
  add(box(0.45, 0.06, 0.26, 0.02), DARK, x, y, 0);
  for(const sd of [1,-1]){ const d = add(box(0.42, 0.02, 0.13, 0.01), SKIN[1], x, y + 0.07, sd*0.2); d.rotation.x = sd*0.5; }
  for(const sd of [1,-1]) for(let k=0;k<5;k++){ const xx = 6.05 - k*0.22; add(box(0.16, 0.012, 0.035, 0.004), WHITE, xx, fusTop(xx, sd*0.07) + 0.012, sd*0.07); }
}
// pitot probes, AOA vanes, formation lights on the nose sides
for(const s of [1,-1]){
  const x = 6.9, t = s > 0 ? 0.35 : PI-0.35, p = fusP(x, t), n = fusN(x, t);
  add(box(0.12, 0.06, 0.04, 0.01), STEEL, p[0], p[1], p[2]);
  const pr = add(cyl(0.012, 0.016, 0.45, 6), METAL, p[0]+0.25, p[1], p[2] + s*0.03); pr.rotation.z = PI/2;
  add(box(0.12, 0.035, 0.035, 0.006), RED, p[0]+0.42, p[1], p[2] + s*0.03); add(box(0.02, 0.16, 0.04, 0.004), RED, p[0]+0.44, p[1] - 0.09, p[2] + s*0.03);
  const q = fusP(6.3, s > 0 ? -0.25 : PI+0.25); add(box(0.1, 0.06, 0.04, 0.01), DARK, q[0], q[1], q[2]);
  const r = fusP(5.9, s > 0 ? 0.6 : PI-0.6); const fl = add(box(0.35, 0.05, 0.03, 0.01), FORM, r[0], r[1], r[2]);
  fl.rotation.x = s > 0 ? -0.6 : 0.6;
  const r2 = fusP(-1.6, s > 0 ? 0.5 : PI-0.5); const f2 = add(box(0.35, 0.05, 0.03, 0.01), FORM, r2[0], r2[1], r2[2]); f2.rotation.x = s > 0 ? -0.5 : 0.5;
  // static ports & gun-gas vents
  for(let k=0;k<3;k++){ const v = fusP(7.0 - k*0.14, s > 0 ? -0.45 : PI+0.45); add(box(0.08, 0.03, 0.04, 0.005), DARK, v[0], v[1], v[2]); }
  // canopy external release handle box and step
  const h = fusP(4.6, s > 0 ? 0.55 : PI-0.55); add(box(0.14, 0.08, 0.04, 0.01), s > 0 ? DARK : YEL, h[0], h[1], h[2]);
  // NACA ducts on rear fuselage
  const nd = fusP(-1.2, s > 0 ? 0.05 : PI-0.05); add(box(0.35, 0.05, 0.03, 0.008), DARK, nd[0], nd[1] - 0.12, nd[2]);
}
// blade antennas (UHF/VHF/IFF/TACAN), GPS bump, beacon
for(const [x, top, h] of [[1.9, true, 0.35],[0.6, true, 0.28],[-1.0, true, 0.22],[-6.3, true, 0.25],[3.0, false, 0.3],[1.6, false, 0.22],[-3.5, false, 0.25]]){
  const y = top ? fusTop(x, 0) : fusBot(x, 0), sg = top ? 1 : -1;
  add(box(0.24, 0.035, 0.1, 0.012), STEEL, x, y + sg*0.01, 0);
  const b = add(box(0.18, h, 0.03, 0.01), SKIN[1], x - 0.04, y + sg*h/2, 0); b.rotation.z = 0.3;
}
add(cyl(0.12, 0.14, 0.04, 14), SKIN[2], 1.2, fusTop(1.2, 0) + 0.01, 0);
add(new THREE.SphereGeometry(0.07, 10, 6, 0, 2*PI, 0, PI/2), REDL, -0.3, fusTop(-0.3, 0), 0);
add(new THREE.SphereGeometry(0.07, 10, 6, 0, 2*PI, PI/2, PI/2), REDL, 2.2, fusBot(2.2, 0), 0);
// gun ammo access door outline and rivet strips under the nose
for(const s of [1,-1]){ const p = fusP(2.2, s > 0 ? -0.75 : PI+0.75); add(box(1.4, 0.02, 0.02, 0.005), DARK, p[0], p[1], p[2]); }

// ================= PYLONS & STORES =================
function pylon(z, xc, len, depth, th=0.13){
  const xf = xc + len/2, xb = xc - len/2, bot = wLow(z, xc) - depth;
  const pts = [[xf-0.14, bot],[xf, bot+0.13]];
  for(let k=0;k<=8;k++){ const x = xf - (xf-xb)*k/8; pts.push([x, wLow(z, x) + 0.05]); }
  pts.push([xb, bot+0.07],[xb+0.12, bot]);
  extrude(pts, th, SKIN[0], z, R, 0.03);
  for(const dx of [-len*0.3, len*0.3]) add(new THREE.BoxGeometry(0.06, 0.02, th+0.01), DARK, xc + dx, bot + depth*0.5, z);
  return bot;
}
function rack(x, ybot, z, len=0.8){ add(box(len, 0.08, 0.12, 0.02), STEEL, x, ybot - 0.035, z); return ybot - 0.075; }
function sway(x, ytop, z, r){ for(const dx of [-0.25, 0.25]) for(const sd of [1,-1]){ const b = add(box(0.04, 0.1, 0.04, 0.008), STEEL, x + dx, ytop - 0.03, z + sd*r*0.55); b.rotation.x = sd*0.5; } }
function fins(g, n, a0, pts, th, mat){
  const out = [];
  for(let i=0;i<n;i++){ const fg = group(0, 0, 0, g); fg.rotation.x = a0 + i*2*PI/n; extrude(pts, th, mat, 0, fg, 0.004); out.push(fg); }
  return out;
}
function band(g, x, r, w, mat){ const b = add(cyl(r, r, w, 20), mat, x, 0, 0, g); b.rotation.z = PI/2; }
function gbu12(x, y, z){
  const g = group(x, y, z);
  add(lathe([[-1.64,0.0],[-1.63,0.07],[-1.2,0.085],[-0.95,0.11],[-0.6,0.137],[0.7,0.137],[0.98,0.125],[1.12,0.10],[1.16,0.075],[1.2,0.072],[1.45,0.07],[1.58,0.055],[1.635,0.0]], 20), OLIVE, 0, 0, 0, g);
  band(g, 0.62, 0.14, 0.06, YEL); band(g, -0.3, 0.139, 0.03, STEEL);
  add(new THREE.SphereGeometry(0.05, 10, 8), GLASS, 1.62, 0, 0, g);
  const rg = add(new THREE.TorusGeometry(0.1, 0.012, 6, 20), OLIVE, 1.52, 0, 0, g); rg.rotation.y = PI/2;
  fins(g, 4, PI/4, [[1.56,0.05],[1.52,0.1],[1.47,0.1],[1.47,0.05]], 0.01, OLIVE);
  fins(g, 4, PI/4, [[1.42,0.06],[1.30,0.17],[1.21,0.17],[1.21,0.06]], 0.012, OLIVE);
  fins(g, 4, PI/4, [[-1.12,0.08],[-1.34,0.38],[-1.62,0.38],[-1.62,0.07]], 0.014, OLIVE);
  return g;
}
function gbu38(x, y, z){
  const g = group(x, y, z);
  add(lathe([[-1.18,0.0],[-1.17,0.05],[-1.1,0.075],[-0.62,0.125],[-0.5,0.137],[0.45,0.137],[0.8,0.115],[1.0,0.08],[1.12,0.04],[1.16,0.0]], 20), OLIVE, 0, 0, 0, g);
  band(g, 0.55, 0.135, 0.06, YEL); band(g, -0.55, 0.132, 0.06, MGREY);
  fins(g, 4, PI/4, [[-0.86,0.1],[-1.05,0.31],[-1.17,0.31],[-1.16,0.07]], 0.014, MGREY);
  fins(g, 2, 0, [[0.35,0.13],[0.26,0.19],[-0.35,0.19],[-0.42,0.13]], 0.012, MGREY);
  add(box(0.3, 0.05, 0.06, 0.01), STEEL, 0, 0.14, 0, g);
  return g;
}
function maverick(x, y, z){
  const g = group(x, y, z);
  add(lathe([[-1.245,0.0],[-1.24,0.12],[-1.2,0.152],[0.95,0.152],[1.05,0.145],[1.12,0.128]], 20), LGREY, 0, 0, 0, g);
  const d = add(new THREE.SphereGeometry(0.128, 14, 10, 0, 2*PI, 0, PI/2), GLASS, 1.12, 0, 0, g); d.rotation.z = -PI/2; d.scale.set(1, 0.8, 1);
  band(g, 1.0, 0.155, 0.05, METAL); band(g, 0.2, 0.155, 0.04, YEL); band(g, -0.4, 0.154, 0.03, MGREY);
  fins(g, 4, PI/4, [[0.25,0.14],[-0.9,0.36],[-1.12,0.36],[-1.12,0.14]], 0.012, LGREY);
  fins(g, 4, PI/4, [[-1.14,0.14],[-1.19,0.3],[-1.245,0.3],[-1.245,0.14]], 0.012, LGREY);
  for(const dx of [-0.5, 0.4]) add(box(0.12, 0.05, 0.05, 0.01), STEEL, dx, 0.16, 0, g);
  return g;
}
function rocketPod(x, y, z){
  const g = group(x, y, z);
  add(lathe([[-0.85,0.0],[-0.83,0.08],[-0.72,0.125],[0.78,0.125],[0.84,0.118],[0.85,0.0]], 20), OLIVE, 0, 0, 0, g);
  band(g, 0.5, 0.128, 0.05, STEEL); band(g, -0.4, 0.128, 0.05, STEEL);
  const off = [[0,0]]; for(let i=0;i<6;i++) off.push([Math.cos(i*PI/3)*0.075, Math.sin(i*PI/3)*0.075]);
  for(const [oy, oz] of off){ const t = add(cyl(0.033, 0.033, 0.03, 10), DARK, 0.855, oy, oz, g); t.rotation.z = PI/2;
    const r = add(new THREE.TorusGeometry(0.031, 0.006, 4, 12), METAL, 0.865, oy, oz, g); r.rotation.y = PI/2; }
  for(const dx of [-0.35, 0.35]) add(box(0.1, 0.04, 0.05, 0.01), STEEL, dx, 0.13, 0, g);
  return g;
}
function sniper(x, y, z){
  const g = group(x, y, z);
  add(lathe([[-1.25,0.0],[-1.22,0.1],[-1.1,0.15],[0.7,0.15],[0.78,0.14]], 20), MGREY, 0, 0, 0, g);
  add(new THREE.SphereGeometry(0.145, 16, 12), MGREY, 0.85, 0, 0, g);
  const w = add(cyl(0.07, 0.07, 0.04, 14), GLASS, 0.97, -0.03, 0, g); w.rotation.z = PI/2 + 0.4;
  band(g, 0.3, 0.153, 0.04, STEEL); band(g, -0.6, 0.153, 0.04, STEEL);
  for(let i=0;i<5;i++){ add(box(0.03, 0.03, 0.31, 0.006), DARK, -0.2 - i*0.1, 0.0, 0, g); }
  add(box(0.5, 0.05, 0.08, 0.01), STEEL, 0, 0.16, 0, g);
  return g;
}
function ecmPod(x, y, z){
  const g = group(x, y, z);
  const prof = [[1.4,0.0],[1.32,0.18],[1.1,0.27],[-1.1,0.27],[-1.32,0.18],[-1.4,0.0],[-1.32,-0.18],[-1.1,-0.27],[1.1,-0.27],[1.32,-0.18]];
  extrude(prof, 0.3, MGREY, 0, g, 0.06);
  for(const xx of [1.15, -1.15]) for(const sd of [1,-1]) add(new THREE.BoxGeometry(0.22, 0.4, 0.01), DARK, xx, 0, sd*0.15, g);
  for(let i=0;i<4;i++) for(const sd of [1,-1]) add(new THREE.BoxGeometry(0.02, 0.45, 0.012), DARK, -0.6 + i*0.4, 0, sd*0.152, g);
  add(box(0.4, 0.06, 0.1, 0.01), STEEL, 0.1, 0.29, 0, g);
  return g;
}
function aim9(g, x, y, z, roll){
  const m = group(x, y, z, g); m.rotation.x = roll;
  add(lathe([[-1.435,0.0],[-1.43,0.058],[-1.38,0.0635],[1.2,0.0635],[1.33,0.05],[1.4,0.03]], 14), LGREY, 0, 0, 0, m);
  add(new THREE.SphereGeometry(0.032, 10, 8), GLASS, 1.4, 0, 0, m);
  band(m, 0.9, 0.065, 0.05, YEL); band(m, -0.2, 0.065, 0.04, MGREY);
  fins(m, 4, PI/4, [[1.15,0.055],[1.02,0.16],[0.95,0.16],[0.95,0.055]], 0.008, LGREY);
  const rf = fins(m, 4, PI/4, [[-0.95,0.055],[-1.28,0.24],[-1.42,0.24],[-1.42,0.055]], 0.008, LGREY);
  rf.forEach(fg => { const r = add(cyl(0.032, 0.032, 0.012, 10), METAL, -1.39, 0.225, 0, fg); r.rotation.x = PI/2; });
  add(box(0.9, 0.04, 0.04, 0.008), STEEL, 0.1, 0.075, 0, m);
  add(box(0.08, 0.05, 0.08, 0.008), RED, 1.42, 0, 0, m);       // seeker cover
  add(box(0.02, 0.2, 0.05, 0.004), RED, 1.42, -0.12, 0, m);    // streamer
  return m;
}
// station layout (St1 = port tip ... St11 = starboard tip)
{
  // St5 / St6 / St7 under the centre wing box
  for(const zz of [-0.45, 0.45]){ const xc = -0.07, b = pylon(zz, xc, 1.7, 0.2); const rb = rack(xc, b, zz); sway(xc, rb + 0.02, zz, 0.137); gbu38(xc - 0.05, rb - 0.137, zz); }
  pylon(0, 0.0, 1.5, 0.14, 0.12);
  // St4 / St8: GBU-12 laser-guided bombs
  for(const zz of [-1.7, 1.7]){ const xc = -0.07, b = pylon(zz, xc, 1.6, 0.26); const rb = rack(xc, b, zz); sway(xc, rb + 0.02, zz, 0.137); gbu12(xc - 0.15, rb - 0.137, zz); }
  // St3 / St9: AGM-65 Mavericks on LAU-117 rails
  for(const zz of [-3.9, 3.9]){ const p = PLw(zz), xc = p.xle - 0.42*p.c, b = pylon(zz, xc, 1.5, 0.24);
    add(box(1.9, 0.12, 0.15, 0.03), MGREY, xc - 0.1, b - 0.05, zz); maverick(xc - 0.05, b - 0.11 - 0.152, zz);
    add(box(0.05, 0.05, 0.2, 0.005), RED, xc - 0.5, b - 0.12, zz + 0.1); }
  // St2: LAU-131 rocket pod (port)
  { const zz = -5.1, p = PLw(zz), xc = p.xle - 0.42*p.c, b = pylon(zz, xc, 1.4, 0.22); const rb = rack(xc, b, zz, 0.7); sway(xc, rb + 0.02, zz, 0.125); rocketPod(xc, rb - 0.125, zz); }
  // St10: Sniper targeting pod (starboard)
  { const zz = 5.1, p = PLw(zz), xc = p.xle - 0.42*p.c, b = pylon(zz, xc, 1.4, 0.22); const rb = rack(xc, b, zz, 0.7); sway(xc, rb + 0.02, zz, 0.15); sniper(xc + 0.15, rb - 0.15, zz); }
  // St1: ALQ-131 ECM pod (port tip)
  { const zz = -6.4, p = PLw(zz), xc = p.xle - 0.42*p.c, b = pylon(zz, xc, 1.3, 0.2); const rb = rack(xc, b, zz, 0.7); ecmPod(xc + 0.1, rb - 0.27, zz); }
  // St11: LAU-105 dual rail with two AIM-9s (starboard tip)
  { const zz = 6.4, p = PLw(zz), xc = p.xle - 0.42*p.c, b = pylon(zz, xc, 1.3, 0.2);
    const ad = add(box(1.3, 0.14, 0.18, 0.03), MGREY, xc, b - 0.06, zz);
    const G = group(xc, b - 0.12, zz);
    for(const sd of [1,-1]){
      const rl = add(box(1.5, 0.05, 0.06, 0.01), STEEL, 0.1, -0.08, sd*0.13, G); rl.rotation.x = -sd*0.7;
      add(box(0.3, 0.12, 0.08, 0.02), MGREY, 0.1, -0.02, sd*0.08, G).rotation.x = -sd*0.7;
      aim9(G, -0.1, -0.08 - 0.105*Math.cos(0.7), sd*(0.13 + 0.105*Math.sin(0.7)), -sd*0.7);
    }
  }
}
}});
