// Ilyushin Il-76MD "Candid-B" — Russian strategic military airlifter, parked.
// +X = nose, +Y = up, +Z = starboard. Metres. Length 46.6, span 50.5, height 14.76.
registerVehicle({ id:'il76md', name:'Ilyushin Il-76MD "Candid-B"', nation:'Russia', role:'Strategic military airlifter', build(K){
const {THREE, add, box, cyl, paint, M, mats} = K;
const PI = Math.PI, TAU = PI*2;
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const SM = {flatShading:false};

// ---------------- materials ----------------
const cTop = paint(0xd2d6d8, SM), cBot = paint(0x7b8389, SM);
const cWing = paint(0xb9bec1, SM), cWingB = paint(0x80888d, SM);
const cEng = paint(0xc4c8ca, SM), cPyl = paint(0xaeb3b6, SM);
const radome = paint(0x687075, SM);
const lineT = M(0x9fa5a8, SM), lineB = M(0x6e757a, SM), line = M(0x5c6367), plateT = M(0xb2b7ba), plateB = M(0x7a8186);
const dark = M(0x26292b, {roughness:0.7}), duct = M(0x34383a, {side:THREE.DoubleSide});
const exhM = M(0x2a2827, {side:THREE.DoubleSide, roughness:0.6});
const chrome = M(0xd2d5d7, {roughness:0.3, metalness:0.5, flatShading:false});
const burnt = M(0x7a7165, {roughness:0.5, metalness:0.4, flatShading:false});
const gearM = M(0xb9bdbf, {roughness:0.55}), oleo = M(0xe2e5e7, {roughness:0.25, metalness:0.6, flatShading:false});
const hubM = M(0x55644a, {roughness:0.7}), tyre = M(0x1c1c1c, {roughness:0.95, flatShading:false}), treadM = M(0x141414);
const glass = M(0x1c4862, {roughness:0.2, flatShading:false}), frameM = M(0x9ea4a7, SM);
const redL = M(0xd0301f, {emissive:0x5a0a05}), grnL = M(0x2fbf4a, {emissive:0x0a4014}), whtL = M(0xf6f3ea, {emissive:0x403c30});
const antM = M(0x3a3e41), wood = M(0x8a6a3c), cartM = M(0x5c604f), team = mats.team;

// ---------------- generic helpers ----------------
function orient(o, xa, ya){
  const X = xa.clone().normalize();
  const Y = ya.clone().addScaledVector(X, -ya.dot(X)).normalize();
  const Z = new THREE.Vector3().crossVectors(X, Y);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  return o;
}
function strip(p0, p1, up, w, h, mat){
  const d = p1.clone().sub(p0);
  const m = add(new THREE.BoxGeometry(d.length(), h, w), mat, (p0.x+p1.x)/2, (p0.y+p1.y)/2, (p0.z+p1.z)/2);
  return orient(m, d, up);
}
function rod(p0, p1, r, mat, seg=8){
  const d = p1.clone().sub(p0), L = d.length();
  const m = add(cyl(r, r, L, seg), mat, (p0.x+p1.x)/2, (p0.y+p1.y)/2, (p0.z+p1.z)/2);
  m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
  return m;
}
// superellipse ring point: th=0 top, th=PI/2 toward +Z
function ringPt(st, th, pe=2){
  const c = Math.cos(th), s = Math.sin(th), e = 2/pe;
  const cc = Math.sign(c)*Math.pow(Math.abs(c), e), ss = Math.sign(s)*Math.pow(Math.abs(s), e);
  const ry = c >= 0 ? st.rt : st.rb, rz = s >= 0 ? st.rz : (st.rzi !== undefined ? st.rzi : st.rz);
  return [st.x, st.cy + cc*ry, (st.cz||0) + ss*rz];
}
const KEYS = ['cy','cz','rt','rb','rz','rzi'];
function stAt(sts, x){
  const get = (s,k) => s[k] !== undefined ? s[k] : (k === 'rzi' ? s.rz : 0);
  const pack = s => { const r = {x}; KEYS.forEach(k => r[k] = get(s,k)); return r; };
  if(x >= sts[0].x) return pack(sts[0]);
  if(x <= sts[sts.length-1].x) return pack(sts[sts.length-1]);
  for(let i=0;i<sts.length-1;i++){
    const a = sts[i], b = sts[i+1];
    if(x <= a.x && x >= b.x){
      const t = (a.x - x)/((a.x - b.x) || 1), r = {x};
      KEYS.forEach(k => r[k] = get(a,k) + (get(b,k) - get(a,k))*t);
      return r;
    }
  }
}
// lofted skin through ring stations (any order along x); faces oriented outward per quad
function loft(sts, mat, o={}){
  const N = o.n || 32, a0 = o.a0 !== undefined ? o.a0 : 0, a1 = o.a1 !== undefined ? o.a1 : TAU, pe = o.p || 2;
  const pos = [], uv = [], idx = [], W = N+1;
  sts.forEach(st => { for(let j=0;j<=N;j++){ const p = ringPt(st, a0+(a1-a0)*j/N, pe); pos.push(p[0],p[1],p[2]); uv.push(p[0]*0.3, j/N*3); } });
  const P = k => V(pos[k*3], pos[k*3+1], pos[k*3+2]);
  for(let i=0;i<sts.length-1;i++){
    const c = V((sts[i].x+sts[i+1].x)/2, ((sts[i].cy||0)+(sts[i+1].cy||0))/2, ((sts[i].cz||0)+(sts[i+1].cz||0))/2);
    for(let j=0;j<N;j++){
      const a=i*W+j, b=(i+1)*W+j, cc=(i+1)*W+j+1, d=i*W+j+1;
      const Pa=P(a), Pb=P(b), Pc=P(cc), Pd=P(d);
      const n = new THREE.Vector3().crossVectors(Pc.clone().sub(Pa), Pd.clone().sub(Pb));
      if(n.lengthSq() < 1e-14) continue;
      const m = Pa.add(Pb).add(Pc).add(Pd).multiplyScalar(0.25).sub(c);
      if(n.dot(m) >= 0) idx.push(a,b,d, b,cc,d); else idx.push(a,d,b, b,d,cc);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return add(g, mat);
}
// a surface made of ring stations: points, local frames, oriented groups and skin bands on it
function surface(sts, pe=2){
  const P = (x,th) => V(...ringPt(stAt(sts,x), th, pe));
  function frame(x, th){
    const p = P(x,th);
    const tx = P(x+0.03,th).sub(P(x-0.03,th)); if(tx.lengthSq() < 1e-10) tx.set(1,0,0); tx.normalize();
    const tt = P(x,th+0.01).sub(P(x,th-0.01)).normalize();
    const n = new THREE.Vector3().crossVectors(tt, tx).normalize();
    return {p, tx, tt, n};
  }
  function grp(x, th, off=0){
    const f = frame(x,th);
    const g = K.group(f.p.x+f.n.x*off, f.p.y+f.n.y*off, f.p.z+f.n.z*off);
    orient(g, f.tx, f.n);
    return g;
  }
  function band(x0, x1, th0, th1, o={}){
    const nx = o.nx || 1, sc = o.sc !== undefined ? o.sc : 1, off = o.off !== undefined ? o.off : 0.015, st = [];
    for(let i=0;i<=nx;i++){
      const x = x0 + (x1-x0)*i/nx, s = stAt(sts, x);
      st.push({x, cy:s.cy, cz:s.cz, rt:s.rt*sc+off, rb:s.rb*sc+off, rz:s.rz*sc+off, rzi:s.rzi*sc+off});
    }
    return loft(st, o.mat || line, {a0:th0, a1:th1, n:o.n || Math.max(1, Math.ceil(Math.abs(th1-th0)*10)), p:pe});
  }
  return {P, frame, grp, band};
}
// NACA-style half thickness (for absolute thickness t)
const yt = u => 5*(0.2969*Math.sqrt(Math.max(0,u)) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1015*u*u*u*u);
// lofted aerofoil: secs = [{x(LE), y, z, c, t, cam, ax:'y'|'z'}]; side 'u'/'l' builds one face only
function foil(secs, mat, o={}){
  const n = o.n || 12, g = o.grow || 0, u0 = o.u0 !== undefined ? o.u0 : 0, u1 = o.u1 !== undefined ? o.u1 : 1;
  const us = []; for(let k=0;k<=n;k++) us.push(u0 + (u1-u0)*(1-Math.cos(k/n*PI))/2);
  const ring = [];
  if(o.side !== 'l') for(let k=n;k>=0;k--) ring.push([us[k], 1]);
  if(o.side !== 'u') for(let k=(o.side==='l'?0:1);k<=n;k++) ring.push([us[k], -1]);
  const R = ring.length, pos = [], uv = [], idx = [];
  const Pt = (sc,[u,sd]) => { const x = sc.x + g - u*(sc.c + 2*g); const h = (sc.cam||0)*4*u*(1-u) + sd*(yt(u)*sc.t + g); return sc.ax==='z' ? [x, sc.y, sc.z+h] : [x, sc.y+h, sc.z]; };
  const C = sc => V(sc.x - sc.c/2, sc.y, sc.z);
  secs.forEach(sc => ring.forEach(rp => { const p = Pt(sc, rp); pos.push(p[0],p[1],p[2]); uv.push(p[0]*0.3, (sc.ax==='z'?p[1]:p[2])*0.3); }));
  const Q = k => V(pos[k*3], pos[k*3+1], pos[k*3+2]);
  const tri = (a,b,c,ref) => {
    const nn = Q(b).sub(Q(a)).cross(Q(c).sub(Q(a)));
    const m = Q(a).add(Q(b)).add(Q(c)).multiplyScalar(1/3).sub(ref);
    if(nn.dot(m) >= 0) idx.push(a,b,c); else idx.push(a,c,b);
  };
  for(let i=0;i<secs.length-1;i++){
    const ref = C(secs[i]).add(C(secs[i+1])).multiplyScalar(0.5);
    for(let j=0;j<R-1;j++){ const a=i*R+j, b=(i+1)*R+j, c=(i+1)*R+j+1, d=i*R+j+1; tri(a,b,d,ref); tri(b,c,d,ref); }
  }
  if(o.caps){
    [0, secs.length-1].forEach(i => {
      const nb = i === 0 ? 1 : secs.length-2, out = C(secs[i]).sub(C(secs[nb]));
      const base = pos.length/3, c = C(secs[i]);
      for(let j=0;j<R;j++){ const q = Q(i*R+j); pos.push(q.x,q.y,q.z); uv.push(0,0); }
      const ci = pos.length/3; pos.push(c.x,c.y,c.z); uv.push(0,0);
      for(let j=0;j<R-1;j++){
        const a = base+j, b = base+j+1;
        const nn = Q(a).sub(Q(ci)).cross(Q(b).sub(Q(ci)));
        if(nn.dot(out) >= 0) idx.push(ci,a,b); else idx.push(ci,b,a);
      }
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return add(geo, mat);
}

// ======================================================================
// FUSELAGE  (d = distance from nose tip, x = 23.3 - d)
// [d, top, bottom, half-width, centre-y]
const FD = [[-0.08,3.40,3.40,0,3.40],[0,3.7,3.1,0.36,3.40],[0.35,4.13,2.8,0.74,3.45],[0.8,4.42,2.52,1.0,3.5],
  [1.5,4.82,2.17,1.38,3.58],[2.3,5.12,1.92,1.7,3.68],[3.0,5.40,1.78,1.93,3.78],[3.7,5.92,1.69,2.12,3.88],
  [4.4,6.26,1.64,2.26,3.95],[5.4,6.38,1.61,2.36,3.99],...Array.from({length:18}, (_,i) => [6.6 + i*(24.4/17), 6.4,1.6,2.4,4.0]),
  [32,6.41,1.7,2.39,4.06],[33,6.42,1.92,2.36,4.15],[35,6.44,2.45,2.22,4.4],[37,6.45,3.05,2.0,4.7],
  [39,6.42,3.62,1.72,5.0],[41,6.36,4.12,1.38,5.25],[42.8,6.28,4.5,1.06,5.4],[44.2,6.18,4.72,0.82,5.45],
  [45.3,6.0,4.9,0.6,5.45],[45.7,5.8,5.1,0.32,5.45],[45.82,5.45,5.45,0,5.45]];
const X = d => 23.3 - d;
const FS = FD.map(([d,t,b,hw,cy]) => ({x:X(d), cy, rt:t-cy, rb:cy-b, rz:hw}));
const fuse = surface(FS);
const SPLIT = 1.62;
loft(FS, cTop, {a0:-SPLIT, a1:SPLIT, n:36});
loft(FS, cBot, {a0:SPLIT, a1:TAU-SPLIT, n:30});

// panel lines (frames) around the fuselage, light on the top paint, dark on the belly
const ringDs = [6.2,7.9,9.6,11.3,13.0,14.7,16.4,18.1,19.8,21.5,23.2,24.9,26.6,28.3,30.0,33.2,37.4,39.6,41.6,43.4];
ringDs.forEach(d => {
  fuse.band(X(d), X(d)-0.045, -SPLIT, SPLIT, {mat:lineT, off:0.008, n:40});
  fuse.band(X(d), X(d)-0.045, SPLIT, TAU-SPLIT, {mat:lineB, off:0.008, n:34});
});
// longitudinal panel lines, segmented between frames
[[6.6,18.1],[31.4,43.4]].forEach(([da,db]) => {
  const ds = [da, ...ringDs.filter(d => d > da && d < db), db];
  for(let i=0;i<ds.length-1;i++) [0.62,-0.62,2.05,-2.05].forEach(th => {
    if(da > 30 && Math.abs(th) > 2) return; // cargo door area gets its own seams
    fuse.band(X(ds[i]), X(ds[i+1]), th-0.012, th+0.012, {mat: Math.abs(th) < 1.6 ? lineT : lineB, off:0.008, nx:2, n:1});
  });
});

// ---- glazed navigator nose ----
const NG0 = 0.85, NG1 = TAU-0.85;
fuse.band(X(0.03), X(2.5), NG0, NG1, {mat:glass, off:0.012, nx:8, n:30});
const nRings = [0.03,0.35,0.8,1.3,1.85,2.45];
nRings.slice(1).forEach(d => fuse.band(X(d), X(d)-0.06, NG0, NG1, {mat:frameM, off:0.03, n:30}));
[0.85,1.25,1.65,2.05,2.45,2.85].forEach(t0 => [t0, TAU-t0].forEach(th => {
  for(let i=0;i<nRings.length-1;i++){
    if(Math.abs(th-PI) < 0.8 && nRings[i] > 1.2) continue; // lower ones are hidden by the radome
    fuse.band(X(nRings[i]), X(nRings[i+1]), th-0.022, th+0.022, {mat:frameM, off:0.03, nx:2, n:1});
  }
}));
for(let i=0;i<3;i++) fuse.band(X(nRings[i]), X(nRings[i+1]), PI-0.022, PI+0.022, {mat:frameM, off:0.03, nx:2, n:1});
// chin radar radome under the glazing
loft([[22.15,0],[22.05,0.3],[21.85,0.52],[21.6,0.7],[21.3,0.86],[20.95,0.97],[20.6,1.04],[20.25,1.05],[19.9,1.02],[19.6,0.9],[19.3,0.7],[19.08,0.42],[18.95,0]].map(([x,r]) => ({x, cy:2.12, rt:r*0.55, rb:r*0.6, rz:r*1.12})), radome, {n:36});

// ---- cockpit windscreen and side windows ----
fuse.band(X(3.0), X(4.38), -1.1, 1.1, {mat:glass, off:0.012, nx:4, n:24});
const wRings = [3.0, 3.7, 4.38];
wRings.forEach(d => fuse.band(X(d)+0.03, X(d)-0.03, -1.12, 1.12, {mat:frameM, off:0.03, n:24}));
[-1.1,-0.72,-0.36,0,0.36,0.72,1.1].forEach(th => { for(let i=0;i<2;i++) fuse.band(X(wRings[i]), X(wRings[i+1]), th-0.025, th+0.025, {mat:frameM, off:0.03, nx:2, n:1}); });
[1,-1].forEach(sd => {
  const a = sd > 0 ? 1.15 : -1.42, b = sd > 0 ? 1.42 : -1.15;
  fuse.band(X(4.55), X(5.7), a, b, {mat:glass, off:0.012, nx:2, n:3});
  [4.55, 5.12, 5.7].forEach(d => fuse.band(X(d)+0.03, X(d)-0.03, a-0.02, b+0.02, {mat:frameM, off:0.03, n:3}));
  [a, b].forEach(th => fuse.band(X(4.55), X(5.7), th-0.02, th+0.02, {mat:frameM, off:0.03, nx:2, n:1}));
  // wiper on the windscreen
  const g = fuse.grp(X(3.05), sd*0.55, 0.03);
  add(box(0.08,0.05,0.08,0.01), antM, 0,0,0, g);
  add(new THREE.BoxGeometry(0.03,0.03,0.6), antM, -0.15, 0.03, -sd*0.0, g).rotation.y = 1.0*sd;
});
// astrodome behind the cockpit
{ const g = fuse.grp(X(6.2), 0, 0); add(cyl(0.3,0.32,0.06,16), plateT, 0,0,0, g);
  const s = add(new THREE.SphereGeometry(0.24, 14, 8, 0, TAU, 0, PI/2), glass, 0, 0.02, 0, g); }

// ---- cargo hold portholes ----
[7.4,9.2,11.0,12.8,14.6,16.4].forEach(d => [1.48,-1.48].forEach(th => {
  const g = fuse.grp(X(d), th, 0);
  add(cyl(0.22,0.22,0.05,14), plateB, 0,0,0, g);
  add(cyl(0.16,0.16,0.08,14), glass, 0,0.01,0, g);
}));

// ---- doors and hatches (outlined) ----
function outline(da, db, ta, tb, mat){
  fuse.band(X(da), X(da)-0.05, ta, tb, {mat, off:0.01, n:3});
  fuse.band(X(db)+0.05, X(db), ta, tb, {mat, off:0.01, n:3});
  fuse.band(X(da), X(db), ta-0.012, ta+0.012, {mat, off:0.01, nx:2, n:1});
  fuse.band(X(da), X(db), tb-0.012, tb+0.012, {mat, off:0.01, nx:2, n:1});
}
// crew entrance door, forward left
outline(5.7, 6.75, -2.35, -1.82, lineB);
{ const g = fuse.grp(X(6.0), -2.0, 0.01); add(box(0.2,0.05,0.07,0.01), dark, 0,0,0, g);
  const w = fuse.grp(X(6.3), -1.92, 0); add(cyl(0.1,0.1,0.06,10), glass, 0,0.01,0, w); }
// paratroop doors aft of the gear fairings, both sides
[1,-1].forEach(sd => {
  const a = sd > 0 ? 1.62 : -2.1, b = sd > 0 ? 2.1 : -1.62;
  outline(33.3, 35.0, a, b, lineB);
  const w = fuse.grp(X(33.9), sd*1.78, 0); add(cyl(0.12,0.12,0.06,10), glass, 0,0.01,0, w);
  const h = fuse.grp(X(34.6), sd*1.9, 0.01); add(box(0.08,0.05,0.22,0.01), dark, 0,0,0, h);
});
// escape hatches on the spine
[[7.0,0],[16.0,0],[31.8,0]].forEach(([d]) => outline(d, d+0.9, -0.3, 0.3, lineT));
// rear loading ramp and clamshell doors (underside of the upswept tail)
fuse.band(X(31.3), X(31.3)-0.06, 2.3, TAU-2.3, {mat:lineB, off:0.01, n:12});
fuse.band(X(35.4), X(35.4)-0.06, 2.3, TAU-2.3, {mat:lineB, off:0.01, n:12});
fuse.band(X(42.6), X(42.6)-0.06, 2.3, TAU-2.3, {mat:lineB, off:0.01, n:10});
[2.3, TAU-2.3].forEach(th => fuse.band(X(31.3), X(42.6), th-0.012, th+0.012, {mat:lineB, off:0.01, nx:8, n:1}));
[PI-0.38, PI+0.38].forEach(th => fuse.band(X(35.4), X(42.6), th-0.012, th+0.012, {mat:lineB, off:0.01, nx:6, n:1}));
for(let i=0;i<6;i++){ const th = PI + (i-2.5)*0.22; const g = fuse.grp(X(31.33), th, 0); const k = add(cyl(0.07,0.07,0.28,8), plateB, 0,0,0, g); k.rotation.z = PI/2; }

// ---- team-colour stripes, segmented, both sides of the fuselage ----
for(let i=0;i<14;i++){
  const x0 = 16.8 - i*2.4;
  fuse.band(x0, x0-2.0, 1.08, 1.32, {mat:team, off:0.022, nx:3, n:3});
  fuse.band(x0, x0-2.0, -1.32, -1.08, {mat:team, off:0.022, nx:3, n:3});
}

// ---- antennas, lights, probes ----
function blade(sf, x, th, h, len, sweep=0.5){
  const g = sf.grp(x, th, 0);
  add(box(len*1.25, 0.05, 0.2, 0.01), plateB, 0,0,0, g);
  const s = new THREE.Shape([new THREE.Vector2(len/2,0), new THREE.Vector2(-len/2,0), new THREE.Vector2(-len/2-h*sweep, h), new THREE.Vector2(-len/2-h*sweep+len*0.45, h)]);
  const geo = new THREE.ExtrudeGeometry(s, {depth:0.05, bevelEnabled:false}); geo.translate(0,0,-0.025);
  add(geo, antM, 0, 0, 0, g);
  return g;
}
function whip(sf, x, th, h){
  const g = sf.grp(x, th, 0);
  add(cyl(0.07,0.09,0.06,8), plateB, 0,0,0, g);
  const r = add(cyl(0.012,0.02,h,6), antM, -h*0.25, h/2, 0, g); r.rotation.z = 0.5;
}
blade(fuse, X(8.4), 0, 0.42, 0.5); blade(fuse, X(10.4), 0.3, 0.3, 0.4); blade(fuse, X(10.4), -0.3, 0.3, 0.4);
blade(fuse, X(12.6), 0, 0.55, 0.6); blade(fuse, X(33.0), 0, 0.45, 0.5); blade(fuse, X(36.0), 0.25, 0.3, 0.4);
blade(fuse, X(7.2), PI, 0.4, 0.45); blade(fuse, X(9.0), PI+0.35, 0.3, 0.4); blade(fuse, X(9.0), PI-0.35, 0.3, 0.4);
blade(fuse, X(11.5), PI, 0.55, 0.55); blade(fuse, X(13.6), PI, 0.35, 0.4); blade(fuse, X(15.8), PI+0.3, 0.3, 0.35);
blade(fuse, X(15.8), PI-0.3, 0.3, 0.35);
whip(fuse, X(14.4), 0.15, 1.1); whip(fuse, X(37.5), -0.2, 0.9);
// ADF / flush antenna plates
[[12.0,PI-0.6],[12.0,PI+0.6],[34.0,0.5]].forEach(([d,th]) => fuse.band(X(d), X(d)-0.9, th-0.12, th+0.12, {mat:plateB, off:0.012, nx:1, n:3}));
// anti-collision beacons
[[11.8,0],[16.9,PI]].forEach(([d,th]) => { const g = fuse.grp(X(d), th, 0); add(cyl(0.16,0.18,0.06,12), plateB, 0,0,0, g); add(new THREE.SphereGeometry(0.12,10,6,0,TAU,0,PI/2), redL, 0,0.02,0, g); });
// landing / taxi light housings under the forward fuselage
[2.45,-2.45].forEach(th => { const g = fuse.grp(X(8.0), th, 0); add(box(0.5,0.08,0.32,0.02), plateB, 0,0,0, g); add(cyl(0.11,0.11,0.06,12), whtL, 0,0.04,0, g); });
// pitot booms and angle-of-attack vanes on the nose sides
[[0.72,1],[1.0,1],[-0.72,-1],[-1.0,-1]].forEach(([th]) => {
  const g = fuse.grp(X(2.75), th, 0);
  add(box(0.22,0.08,0.1,0.02), plateB, 0,0.02,0, g);
  const t = add(cyl(0.022,0.022,0.6,6), chrome, 0.28, 0.12, 0, g); t.rotation.z = PI/2;
  add(cyl(0.018,0.018,0.12,6), chrome, 0.02, 0.07, 0, g);
});
[1.5,-1.5].forEach(th => { const g = fuse.grp(X(4.2), th, 0); add(cyl(0.07,0.07,0.04,10), plateB, 0,0,0, g); add(box(0.16,0.12,0.02,0.005), dark, -0.03,0.08,0, g); });
[1.75,-1.75].forEach(th => { const g = fuse.grp(X(5.0), th, 0); add(box(0.24,0.03,0.16,0.005), plateB, 0,0,0, g); });

// ---- dorsal wing-root fairing ----
const DS = [[9.2,0,0],[8.2,0.25,0.95],[6.6,0.5,1.45],[4.8,0.7,1.75],[2.5,0.78,1.85],[-2.0,0.78,1.85],[-4.5,0.66,1.7],[-6.5,0.4,1.3],[-8.0,0.18,0.8],[-8.8,0,0]]
  .map(([x,rt,rz]) => ({x, cy:6.5, rt, rb:0.5, rz}));
loft(DS, cTop, {n:28});
const dors = surface(DS);
[4.0, 0.5, -3.0, -6.0].forEach(x => dors.band(x, x-0.04, -1.45, 1.45, {mat:lineT, off:0.008, n:16}));
blade(dors, 1.5, 0, 0.5, 0.55); blade(dors, -4.0, 0, 0.35, 0.4); whip(dors, 5.4, 0.3, 0.9);
{ const g = dors.grp(-1.2, 0, 0); add(cyl(0.16,0.18,0.06,12), plateB, 0,0,0, g); add(new THREE.SphereGeometry(0.12,10,6,0,TAU,0,PI/2), redL, 0,0.02,0, g); }

// ======================================================================
// MAIN GEAR FAIRINGS (sponsons) and MAIN GEAR — 2 legs per side, 4 wheels abreast on each
const FF = [[5.7,0,2.3],[5.6,0.42,2.75],[5.3,0.7,2.9],[4.7,0.89,3.0],[3.8,0.98,3.0],[2.2,1,3.0],[0.5,1,3.0],[-1.2,1,3.0],[-2.9,1,3.0],[-4.6,1,3.0],[-6.4,0.86,2.95],[-7.8,0.6,2.75],[-8.9,0.3,2.4],[-9.6,0,2.0]];
const WR = 0.65, WW = 0.44, WY = WR + 0.012, legX = [1.0, -2.4], legZ = 3.95, offs = [-0.92,-0.38,0.38,0.92];
function wheel(x, y, z, R, Wd, os){
  const t = add(cyl(R, R, Wd, 24), tyre, x, y, z); t.rotation.x = PI/2;
  const sw = add(cyl(R*0.9, R*0.9, Wd+0.04, 24), tyre, x, y, z); sw.rotation.x = PI/2;
  const h = add(cyl(R*0.56, R*0.56, Wd+0.07, 16), hubM, x, y, z); h.rotation.x = PI/2;
  const c = add(cyl(R*0.22, R*0.26, 0.07, 12), gearM, x, y, z + os*(Wd/2+0.06)); c.rotation.x = PI/2;
  for(let k=0;k<12;k++){ const a = k/12*TAU; const b = add(cyl(0.026,0.026,0.05,6), dark, x + Math.cos(a)*R*0.4, y + Math.sin(a)*R*0.4, z + os*(Wd/2+0.045)); b.rotation.x = PI/2; }
  const NT = 36;
  for(let k=0;k<NT;k++){ const a = -PI/2 + k/NT*TAU; const tb = add(new THREE.BoxGeometry(0.04, 0.075, Wd*0.82), treadM, x + Math.cos(a)*(R-0.005), y + Math.sin(a)*(R-0.005), z); tb.rotation.z = a; }
}
[1,-1].forEach(zs => {
  const FST = FF.map(([x,f,cz]) => ({x, cy:2.95, cz:zs*cz, rt:1.5*f, rb:1.35*f, rz:(zs>0?1.72:1.6)*f, rzi:(zs>0?1.6:1.72)*f}));
  loft(FST, cBot, {n:30, p:2.6});
  const fs = surface(FST, 2.6);
  const thA = zs > 0 ? -0.25 : -3.4, thB = zs > 0 ? 3.4 : 0.25, side = zs*PI/2;
  [4.0, -0.7, -4.4, -6.1].forEach(x => fs.band(x, x-0.04, thA, thB, {mat:lineB, off:0.008, n:30}));
  fs.band(4.4, -7.4, side-0.012, side+0.012, {mat:lineB, off:0.008, nx:10, n:1});
  // bottom bay door seams
  [PI-0.42, PI+0.42].forEach(th => fs.band(2.3, -3.7, th-0.012, th+0.012, {mat:line, off:0.008, nx:4, n:1}));
  [2.3, -3.7].forEach(x => fs.band(x, x-0.04, PI-0.42, PI+0.42, {mat:line, off:0.008, n:6}));
  // air intakes / APU at the front of the fairings
  { const g = fs.grp(3.9, zs*1.05, 0); add(box(0.7,0.18,0.4,0.04), cBot, 0,0.04,0, g); add(box(0.06,0.12,0.3,0.01), dark, 0.33,0.05,0, g); }
  if(zs < 0){ const g = fs.grp(2.6, -0.55, 0); add(box(0.5,0.12,0.34,0.03), cBot, 0,0.02,0, g); add(box(0.4,0.06,0.24,0.01), dark, 0,0.07,0, g); }
  // flare/chaff dispenser blocks on the fairing rear flank
  const disp = (sf, x, th) => {
    const g = sf.grp(x, th, 0);
    add(box(1.5, 0.26, 0.72, 0.03), cartM, 0, 0, 0, g);
    for(let i=0;i<8;i++) for(let j=0;j<4;j++) add(cyl(0.055,0.055,0.04,8), dark, -0.62 + i*0.177, 0.14, -0.24 + j*0.16, g);
  };
  disp(fs, -6.9, zs*(PI/2 + 0.1));
  disp(fuse, X(37.6), zs*1.95);
  disp(fs, -5.0, zs*(PI/2 + 0.75));

  // main gear legs and wheels
  legX.forEach(xl => {
    const zc = zs*legZ;
    const ax = add(cyl(0.1,0.1,2.2,10), gearM, xl, WY, zc); ax.rotation.x = PI/2;
    add(box(0.6, 0.5, 0.26, 0.05), gearM, xl, WY+0.26, zc);
    add(cyl(0.12,0.12,0.62,12), oleo, xl, WY+0.72, zc);
    add(cyl(0.19,0.19,1.0,12), gearM, xl, WY+1.45, zc);
    add(cyl(0.22,0.22,0.1,12), dark, xl, WY+0.98, zc);
    strip(V(xl+0.12, WY+1.0, zc), V(xl+0.32, WY+0.72, zc), V(0,0,1), 0.08, 0.08, gearM);
    strip(V(xl+0.32, WY+0.72, zc), V(xl+0.12, WY+0.42, zc), V(0,0,1), 0.08, 0.08, gearM);
    add(cyl(0.05,0.05,0.12,8), dark, xl+0.32, WY+0.72, zc).rotation.x = PI/2;
    rod(V(xl, WY+0.85, zc), V(xl+1.25, 2.05, zc), 0.07, gearM);
    [-0.38, 0.38].forEach(o => rod(V(xl-0.1, WY+0.6, zc), V(xl-0.05, WY+0.1, zc+o*zs*0.6), 0.02, dark, 5));
    add(box(0.05, 0.62, 0.8, 0.02), cBot, xl+0.38, 1.72, zc);
    offs.forEach(o => wheel(xl, WY, zc + o, WR, WW, Math.sign(o)));
    // wheel chocks fore and aft
    [-1, 1].forEach(f => add(box(0.3, 0.26, 2.5, 0.04), wood, xl + f*0.62, 0.13, zc));
  });
});

// ---- nose gear: 4 wheels abreast ----
{
  const xn = 17.9, RN = 0.55, WN = 0.32, YN = RN + 0.012;
  const ax = add(cyl(0.08,0.08,1.6,10), gearM, xn, YN, 0); ax.rotation.x = PI/2;
  add(box(0.45, 0.36, 0.2, 0.04), gearM, xn, YN+0.22, 0);
  add(cyl(0.09,0.09,0.55,10), oleo, xn, YN+0.62, 0);
  add(cyl(0.15,0.15,1.1,12), gearM, xn, YN+1.42, 0);
  add(cyl(0.18,0.18,0.08,12), dark, xn, YN+0.9, 0);
  strip(V(xn+0.1, YN+0.95, 0), V(xn+0.27, YN+0.68, 0), V(0,0,1), 0.07, 0.07, gearM);
  strip(V(xn+0.27, YN+0.68, 0), V(xn+0.1, YN+0.4, 0), V(0,0,1), 0.07, 0.07, gearM);
  rod(V(xn, YN+0.85, 0), V(xn+1.1, 1.95, 0), 0.06, gearM);
  [-1,1].forEach(s => rod(V(xn-0.02, YN+1.25, s*0.12), V(xn-0.3, YN+0.9, s*0.22), 0.035, oleo, 6));
  // taxi lights on a bracket
  add(box(0.12, 0.1, 0.5, 0.02), gearM, xn+0.18, YN+1.3, 0);
  [-0.18, 0.18].forEach(z => { const l = add(cyl(0.08,0.08,0.08,10), whtL, xn+0.26, YN+1.3, z); l.rotation.z = PI/2; });
  [-0.66,-0.27,0.27,0.66].forEach(o => wheel(xn, YN, o, RN, WN, Math.sign(o)));
  [-1,1].forEach(s => add(box(2.2, 0.85, 0.05, 0.02), cBot, xn, 1.42, s*0.95));
  add(new THREE.BoxGeometry(2.0, 0.04, 1.8), dark, xn, 1.6, 0);
  [-1,1].forEach(f => add(box(0.28, 0.24, 1.9, 0.04), wood, xn + f*0.55, 0.12, 0));
}

// ======================================================================
// WING — high, swept, with anhedral
const WS = [{s:0,le:4.8,c:9.0,y:6.55,t:1.15},{s:8,le:0.8,c:6.1,y:6.15,t:0.82},{s:25.05,le:-7.725,c:3.32,y:5.3,t:0.36}];
const CAM = 0.05;
function wsec(sv){ const a = Math.min(25.05, Math.abs(sv)); const [A,B] = a <= 8 ? [WS[0],WS[1]] : [WS[1],WS[2]]; const t = (a-A.s)/(B.s-A.s); const r = {}; ['le','c','y','t'].forEach(k => r[k] = A[k] + (B[k]-A[k])*t); return r; }
function wpt(s, u, sd, off=0){ const w = wsec(s), uu = Math.min(1, Math.max(0, u)); return V(w.le - uu*w.c, w.y + CAM*4*uu*(1-uu) + sd*(yt(uu)*w.t + off), s); }
function wnorm(s, u, sd){
  const a = wpt(s, Math.min(1,u+0.01), sd).sub(wpt(s, Math.max(0,u-0.01), sd)), b = wpt(s+0.05, u, sd).sub(wpt(s-0.05, u, sd));
  const n = new THREE.Vector3().crossVectors(a, b).normalize(); if(n.y*sd < 0) n.negate(); return n;
}
function wspan(s0, s1, u, sd, w, h, mat){
  const pts = [s0], k = 8*Math.sign(s0+s1); if((s0-k)*(s1-k) < 0) pts.push(k); pts.push(s1);
  for(let i=0;i<pts.length-1;i++) strip(wpt(pts[i],u,sd), wpt(pts[i+1],u,sd), wnorm((pts[i]+pts[i+1])/2,u,sd), w, h, mat);
}
function wchord(s, u0, u1, sd, nseg, w, h, mat){
  for(let i=0;i<nseg;i++){ const ua = u0+(u1-u0)*i/nseg, ub = u0+(u1-u0)*(i+1)/nseg; strip(wpt(s,ua,sd), wpt(s,ub,sd), wnorm(s,(ua+ub)/2,sd), w, h, mat); }
}
function wgrp(s, u, sd, off=0){ const p = wpt(s,u,sd,off), n = wnorm(s,u,sd); const g = K.group(p.x,p.y,p.z); orient(g, V(1,0,0), n); return g; }
const wsecObj = s => { const w = wsec(s); return {x:w.le, y:w.y, z:s, c:w.c, t:w.t, cam:CAM, ax:'y'}; };
const tipSec = s => ({x:WS[2].le-0.12, y:5.29, z:s, c:2.95, t:0.17, cam:CAM, ax:'y'});
const wsecs = [tipSec(-25.25), wsecObj(-25.05), wsecObj(-8), wsecObj(0), wsecObj(8), wsecObj(25.05), tipSec(25.25)];
foil(wsecs, cWing, {side:'u', n:16, caps:true});
foil(wsecs, cWingB, {side:'l', n:16, caps:true});
const band2 = (sa, sb, mat, g, side, u0, u1) => { const ss = [sa]; if(Math.abs(sa) < 8 && Math.abs(sb) > 8) ss.push(8*Math.sign(sb)); ss.push(sb); return foil(ss.map(wsecObj), mat, {side, grow:g, n:14, u0, u1}); };

[1,-1].forEach(zs => {
  // leading-edge slats
  [[2.6,6.4],[7.2,11.4],[12.6,16.6],[17.0,20.8],[21.1,24.6]].forEach(([a,b]) => {
    band2(zs*a, zs*b, cWing, 0.02, undefined, 0, 0.12);
    wspan(zs*a, zs*b, 0.125, 1, 0.05, 0.03, line);
    wspan(zs*a, zs*b, 0.1, -1, 0.05, 0.03, line);
  });
  // triple-slotted flaps and ailerons: hinge lines and segment ends
  [[2.5,7.9,0.72],[8.1,12.9,0.72],[13.1,17.3,0.72],[17.5,21.0,0.74],[21.2,24.5,0.74]].forEach(([a,b,u]) => {
    wspan(zs*a, zs*b, u, 1, 0.05, 0.03, line);
    wspan(zs*a, zs*b, u+0.03, -1, 0.05, 0.03, line);
    [a,b].forEach(s => wchord(zs*s, u, 1, 1, 2, 0.04, 0.03, line));
  });
  // aileron trim tab
  wchord(zs*19.0, 0.88, 1, 1, 1, 0.04, 0.03, line); wchord(zs*20.5, 0.88, 1, 1, 1, 0.04, 0.03, line);
  wspan(zs*19.0, zs*20.5, 0.88, 1, 0.04, 0.03, line);
  // spoiler panels
  for(let i=0;i<6;i++){ const a = 3.0 + i*2.3 + 0.08, b = a + 2.14, m = (a+b)/2; strip(wpt(zs*a,0.63,1), wpt(zs*b,0.63,1), wnorm(zs*m,0.63,1), 0.55, 0.03, plateT); }
  // spar and rib panel lines
  const sb = [2.6,4.5,6.5,8,10,12,14,16,18,20,22,24.4];
  [[0.2,1],[0.52,1],[0.2,-1],[0.6,-1]].forEach(([u,sd]) => { for(let i=0;i<sb.length-1;i++) wspan(zs*sb[i], zs*sb[i+1], u, sd, 0.04, 0.026, sd > 0 ? lineT : lineB); });
  [4.5,10,14,18,21.4].forEach(s => { wchord(zs*s, 0.2, 0.52, 1, 2, 0.04, 0.026, lineT); wchord(zs*s, 0.2, 0.6, -1, 2, 0.04, 0.026, lineB); });
  // production joints (full-chord bands, upper and lower)
  [2.45, 8.0, 17.4].forEach(s => { band2(zs*s, zs*(s+0.06), lineT, 0.012, 'u'); band2(zs*s, zs*(s+0.06), lineB, 0.012, 'l'); });
  // team bands near the wingtips (top and bottom)
  band2(zs*22.3, zs*23.3, team, 0.024, 'u'); band2(zs*22.3, zs*23.3, team, 0.024, 'l');
  // lower-surface access panels and upper fuel filler caps
  [3.5,5.0,9.0,10.5,13.5,15.0,16.5,18.5,20.0,21.5,23.0,24.0].forEach(s => { const g = wgrp(zs*s, 0.38, -1); add(box(0.6,0.03,0.4,0.01), plateB, 0,0,0, g); });
  [5.0,10.0,15.0,20.5].forEach(s => { const g = wgrp(zs*s, 0.4, 1); add(cyl(0.09,0.09,0.04,10), plateT, 0,0,0, g); });
  // flap-track fairings (canoes) under the trailing edge
  [3.8, 9.6, 14.6].forEach(s => {
    const z = zs*s, w = wsec(s), xt = w.le - w.c;
    const prof = [[0.48,0],[0.58,0.15],[0.72,0.23],[0.86,0.26],[1.0,0.25]];
    const sts = prof.map(([u,r]) => ({x:w.le-u*w.c, cy:wpt(z,u,-1).y - r*0.55, cz:z, rt:r, rb:r*1.1, rz:r*0.72}));
    const yT = sts[sts.length-1].cy;
    [[0.45,0.21],[0.85,0.13],[1.15,0]].forEach(([dx,r],k) => sts.push({x:xt-dx, cy:yT-0.06*(k+1), cz:z, rt:r, rb:r*1.1, rz:r*0.72}));
    loft(sts, cWingB, {n:12});
    add(box(0.28,0.22,0.1,0.02), dark, xt-0.1, yT+0.1, z);
  });
  // static dischargers
  [18,19.5,21.5,23,24.4].forEach(s => { const p = wpt(zs*s, 1, 0); add(box(0.12,0.05,0.05,0.01), dark, p.x+0.02, p.y, p.z); rod(V(p.x,p.y,p.z), V(p.x-0.4,p.y,p.z), 0.012, dark, 5); });
  [0.72,0.86,1.0].forEach(u => { const p = wpt(zs*25.1, u, 0); add(box(0.1,0.05,0.05,0.01), dark, p.x, p.y, p.z); rod(p, p.clone().add(V(-0.26,0,zs*0.08)), 0.012, dark, 5); });
  // wingtip navigation and tail lights
  { const p = wpt(zs*25.12, 0.08, 0); add(box(0.35,0.12,0.14,0.03), plateT, p.x, p.y, p.z); add(new THREE.SphereGeometry(0.08,10,8), zs > 0 ? grnL : redL, p.x+0.12, p.y, p.z+zs*0.03);
    const q = wpt(zs*25.1, 0.95, 0); add(box(0.12,0.08,0.1,0.02), whtL, q.x, q.y, q.z); }
});

// ======================================================================
// ENGINES — four Soloviev D-30KP turbofans on pylons, with thrust reversers
function engine(s, yc){
  const z = s, w = wsec(s), xf = w.le + 3.3, nt = yc + 0.97, ym = w.y;
  const prof = [[0,0.8],[0.12,0.88],[0.45,0.94],[1.1,0.97],[2.4,0.97],[2.85,0.95],[3.2,0.965],[3.9,0.93],[4.6,0.84],[5.25,0.72],[5.6,0.66]];
  const sts = prof.map(([d,r]) => ({x:xf-d, cy:yc, cz:z, rt:r, rb:r, rz:r}));
  loft(sts, cEng, {n:28});
  const e = surface(sts);
  e.band(xf+0.01, xf-0.3, 0, TAU, {mat:chrome, off:0.008, nx:3, n:28});
  const dg = add(new THREE.CylinderGeometry(0.79,0.79,0.7,24,1,true), duct, xf-0.35, yc, z); dg.rotation.z = PI/2;
  const fd = add(cyl(0.78,0.78,0.04,24), dark, xf-0.66, yc, z); fd.rotation.z = PI/2;
  loft([{x:xf-0.22,cy:yc,cz:z,rt:0,rb:0,rz:0},{x:xf-0.4,cy:yc,cz:z,rt:0.17,rb:0.17,rz:0.17},{x:xf-0.62,cy:yc,cz:z,rt:0.27,rb:0.27,rz:0.27}], chrome, {n:16});
  for(let k=0;k<33;k++){ const a = k/33*TAU; const b = add(new THREE.BoxGeometry(0.03, 0.5, 0.12), M(0x8d9194), xf-0.6, yc + Math.cos(a)*0.52, z + Math.sin(a)*0.52); b.rotation.set(a, 0.55, 0); }
  // thrust reverser cascade band, vanes and actuator fairings
  e.band(xf-2.85, xf-3.5, 0, TAU, {mat:dark, off:0.012, nx:2, n:28});
  for(let k=0;k<32;k++){ const th = k/32*TAU; const g = e.grp(xf-3.17, th, 0.014); add(new THREE.BoxGeometry(0.5, 0.04, 0.07), M(0x55595c), 0,0,0, g); }
  [0.6, -0.6].forEach(th => { const g = e.grp(xf-3.2, th, 0); add(box(1.3,0.16,0.2,0.05), cEng, 0,0.02,0, g); });
  // exhaust
  const nz = add(new THREE.CylinderGeometry(0.64,0.64,0.6,24,1,true), exhM, xf-5.3, yc, z); nz.rotation.z = PI/2;
  e.band(xf-5.42, xf-5.6, 0, TAU, {mat:exhM, off:0.006, nx:1, n:28});
  loft([{x:xf-5.05,cy:yc,cz:z,rt:0.44,rb:0.44,rz:0.44},{x:xf-5.7,cy:yc,cz:z,rt:0.34,rb:0.34,rz:0.34},{x:xf-6.25,cy:yc,cz:z,rt:0.12,rb:0.12,rz:0.12},{x:xf-6.4,cy:yc,cz:z,rt:0,rb:0,rz:0}], burnt, {n:16});
  // cowl panel lines, latches, louvres, scoop, drain mast
  [1.3, 2.45, 4.25].forEach(d => e.band(xf-d, xf-d-0.04, 0, TAU, {mat:line, off:0.008, n:28}));
  for(let k=0;k<12;k++){ const g = e.grp(xf-1.45-(k%6)*0.17, PI + (k<6?0.55:-0.55), 0); add(box(0.16,0.04,0.06,0.01), dark, 0,0,0, g); }
  [1.25,-1.25].forEach(th => { for(let k=0;k<3;k++){ const g = e.grp(xf-3.95-k*0.2, th, 0); add(box(0.1,0.04,0.3,0.01), dark, 0,0,0, g); } });
  { const g = e.grp(xf-0.9, PI, 0); add(box(0.6,0.16,0.34,0.04), cEng, 0,0.04,0, g); add(box(0.04,0.1,0.26,0.01), dark, 0.29,0.05,0, g); }
  { const g = e.grp(xf-4.5, PI, 0); const s2 = new THREE.Shape([new THREE.Vector2(0.15,0), new THREE.Vector2(-0.15,0), new THREE.Vector2(-0.3,0.25), new THREE.Vector2(-0.18,0.25)]); const geo = new THREE.ExtrudeGeometry(s2,{depth:0.04,bevelEnabled:false}); geo.translate(0,-0.02,-0.02); add(geo, dark, 0,0,0, g); }
  // generator cooling scoops and starter exhaust
  [0.95,-0.95].forEach(th => { const g = e.grp(xf-1.8, th, 0); add(box(0.5,0.12,0.22,0.03), cEng, 0,0.03,0, g); add(box(0.04,0.08,0.16,0.01), dark, 0.24,0.04,0, g); });
  [2.1,-2.1].forEach(th => { const g = e.grp(xf-2.2, th, 0); add(cyl(0.11,0.11,0.06,10), dark, 0,0.01,0, g); add(cyl(0.14,0.14,0.03,10), line, 0,0,0, g); });
  // pylon
  const xl = w.le;
  const pts = [[xf-1.2, nt-0.25],[xf-5.0, nt-0.25],[xl-3.8, ym-0.1],[xl-3.8, ym],[xl-0.3, ym],[xl-0.08, ym-0.2],[xf-1.0, nt+0.15]];
  K.extrude(pts, 0.34, cPyl, z);
  [1,-1].forEach(sd => {
    [0.0, 0.33, 0.66].forEach(t => { const x = xf-1.6 - t*3.0, y0 = nt-0.05, y1 = nt + 0.25 + t*0.45; strip(V(x,y0,z+sd*0.172), V(x-0.25,y1,z+sd*0.172), V(0,0,sd), 0.012, 0.035, line); });
    for(let k=0;k<4;k++) add(box(0.22,0.06,0.02,0.005), dark, xf-2.2-k*0.3, nt+0.05, z+sd*0.175);
  });
}
[[6.8,4.05],[12.0,4.15]].forEach(([s,y]) => { engine(s, y); engine(-s, y); });

// ======================================================================
// TAIL — swept fin with T-tail, bullet fairing
const finSec = y => { const le = -11.2 - (y-6.4)*0.79, te = -21.0 - (y-6.4)*0.12; return {x:le, y, z:0, c:le-te, t:1.0 - (y-5.6)/8.4*0.5, cam:0, ax:'z'}; };
foil([finSec(5.6), finSec(14.0)], cTop, {n:16, caps:true});
K.extrude([[-8.4,6.36],[-12.6,6.2],[-12.6,8.1],[-11.7,7.15]], 0.5, cTop, 0);
const fpt = (y,u,sd,off=0) => { const f = finSec(y); return V(f.x - u*f.c, y, sd*(yt(u)*f.t + off)); };
const fspan = (y0,y1,u,sd,w,h,mat) => strip(fpt(y0,u,sd), fpt(y1,u,sd), V(0,0,sd), w, h, mat);
const fchord = (y,u0,u1,sd,n,w,h,mat) => { for(let i=0;i<n;i++){ const a = u0+(u1-u0)*i/n, b = u0+(u1-u0)*(i+1)/n; strip(fpt(y,a,sd), fpt(y,b,sd), V(0,0,sd), w, h, mat); } };
foil([finSec(9.4), finSec(10.4)], team, {side:'u', grow:0.022, n:16});
foil([finSec(9.4), finSec(10.4)], team, {side:'l', grow:0.022, n:16});
[1,-1].forEach(sd => {
  fspan(6.7, 13.7, 0.7, sd, 0.05, 0.03, line);
  fchord(11.4, 0.7, 1, sd, 2, 0.04, 0.03, line);
  fchord(7.0, 0.86, 1, sd, 1, 0.04, 0.03, line); fchord(8.4, 0.86, 1, sd, 1, 0.04, 0.03, line); fspan(7.0, 8.4, 0.86, sd, 0.04, 0.03, line);
  fchord(7.6, 0.05, 0.7, sd, 3, 0.04, 0.026, lineT); fchord(12.4, 0.05, 0.7, sd, 3, 0.04, 0.026, lineT);
  fspan(6.7, 13.6, 0.15, sd, 0.04, 0.026, lineT);
  // VOR blades on the fin
  const p = fpt(12.9, 0.3, sd); const g = K.group(p.x, p.y, p.z); orient(g, V(1,0,0), V(0,0,sd));
  add(box(0.5,0.04,0.12,0.01), plateT, 0,0,0, g);
  const bl = add(new THREE.BoxGeometry(0.4, 0.35, 0.03), antM, -0.1, 0.18, 0, g); bl.rotation.z = 0.4;
});
[7.5, 9.6, 12.5].forEach(y => { const p = fpt(y, 1, 0); add(box(0.12,0.05,0.05,0.01), dark, p.x, p.y, p.z); rod(p, p.clone().add(V(-0.38,-0.05,0)), 0.012, dark, 5); });
// horizontal stabiliser on top of the fin
const stabSec = z => { const a = Math.abs(z); if(a > 8.75) return {x:-16.1-8.7*0.55-0.08, y:14.25, z, c:1.9, t:0.1, cam:0, ax:'y'}; return {x:-16.1-a*0.55, y:14.25, z, c:4.9-a*0.3218, t:0.5-a*0.0322, cam:0, ax:'y'}; };
const ssecs = [-8.85,-8.7,0,8.7,8.85].map(stabSec);
foil(ssecs, cWing, {side:'u', n:14, caps:true});
foil(ssecs, cWingB, {side:'l', n:14, caps:true});
const spt = (z,u,sd) => { const f = stabSec(z); return V(f.x - u*f.c, f.y + sd*yt(u)*f.t, z); };
[1,-1].forEach(zs => {
  [1,-1].forEach(sd => {
    strip(spt(zs*0.6,0.68,sd), spt(zs*8.4,0.68,sd), V(0,sd,0), 0.05, 0.03, line);
    [0.6, 4.4, 8.4].forEach(a => { strip(spt(zs*a,0.68,sd), spt(zs*a,0.84,sd), V(0,sd,0), 0.04, 0.03, line); strip(spt(zs*a,0.84,sd), spt(zs*a,1,sd), V(0,sd,0), 0.04, 0.03, line); });
  });
  strip(spt(zs*0.6,0.15,1), spt(zs*8.3,0.15,1), V(0,1,0), 0.04, 0.026, lineT);
  strip(spt(zs*0.6,0.45,1), spt(zs*8.3,0.45,1), V(0,1,0), 0.04, 0.026, lineT);
  [5.5, 7.0, 8.3].forEach(a => { const p = spt(zs*a, 1, 0); add(box(0.12,0.05,0.05,0.01), dark, p.x, p.y, p.z); rod(p, p.clone().add(V(-0.24,0,0)), 0.012, dark, 5); });
  const p = spt(zs*8.82, 0.6, 0); rod(p, p.clone().add(V(-0.2,0,zs*0.08)), 0.012, dark, 5);
  const q = spt(zs*8.8, 0.1, 0); add(box(0.25,0.08,0.1,0.02), plateT, q.x, q.y, q.z);
});
// bullet fairing at the fin/stabiliser junction
const BS = [[-15.3,0],[-15.6,0.22],[-16.2,0.4],[-17.0,0.5],[-21.0,0.5],[-22.0,0.42],[-22.7,0.25],[-23.05,0]].map(([x,r]) => ({x, cy:14.25, rt:r, rb:r, rz:r}));
loft(BS, cTop, {n:22});
const bul = surface(BS);
bul.band(-15.31, -15.95, 0, TAU, {mat:radome, off:0.01, nx:3, n:22});
bul.band(-18.6, -18.64, 0, TAU, {mat:lineT, off:0.008, n:22});
add(new THREE.SphereGeometry(0.09,10,8), whtL, -23.0, 14.25, 0);

// ======================================================================
// TAIL GUNNER STATION — glazed cabin and twin GSh-23 turret
fuse.band(X(43.9), X(45.76), 0.5, TAU-0.5, {mat:glass, off:0.012, nx:6, n:28});
const gR = [43.9, 44.6, 45.2, 45.62];
gR.forEach(d => fuse.band(X(d)+0.025, X(d)-0.025, 0.48, TAU-0.48, {mat:frameM, off:0.03, n:28}));
[0.5,1.1,1.7,2.3].forEach(t0 => [t0, TAU-t0].forEach(th => { for(let i=0;i<gR.length-1;i++) fuse.band(X(gR[i]), X(gR[i+1]), th-0.025, th+0.025, {mat:frameM, off:0.03, nx:2, n:1}); }));
{
  const tx = -21.75, ty = 4.78;
  add(box(1.1, 0.82, 1.15, 0.2), cBot, tx, ty-0.04, 0);
  add(cyl(0.34,0.34,0.62,14), cBot, tx-0.35, ty-0.04, 0).rotation.x = PI/2;
  add(box(0.3, 0.42, 0.62, 0.06), dark, tx-0.62, ty-0.05, 0);
  [-0.15, 0.15].forEach(z => {
    const a = add(cyl(0.075,0.075,0.3,10), dark, -22.65, ty-0.06, z); a.rotation.z = PI/2;
    const b = add(cyl(0.042,0.042,0.5,8), dark, -22.95, ty-0.06, z); b.rotation.z = PI/2;
    const c = add(cyl(0.062,0.062,0.12,8), dark, -23.16, ty-0.06, z); c.rotation.z = PI/2;
  });
  add(box(0.22,0.14,0.22,0.03), glass, tx+0.05, ty+0.4, 0.3);
}
// ======================================================================
// EXTRA DETAIL PASS
// more frames ahead of and behind the wing, plus longitudinal stringer lines
[7.05,8.75,10.45,12.15,13.85,15.55,32.3,34.3,36.3,38.5,40.6,42.5].forEach(d => {
  fuse.band(X(d), X(d)-0.04, -SPLIT, SPLIT, {mat:lineT, off:0.008, n:40});
  fuse.band(X(d), X(d)-0.04, SPLIT, TAU-SPLIT, {mat:lineB, off:0.008, n:34});
});
{
  const all = [...ringDs, 7.05,8.75,10.45,12.15,13.85,15.55,32.3,34.3,36.3,38.5,40.6,42.5].sort((a,b) => a-b);
  const seg = (da, db, th, mat) => { const ds = [da, ...all.filter(d => d > da && d < db), db]; for(let i=0;i<ds.length-1;i++) fuse.band(X(ds[i]), X(ds[i+1]), th-0.011, th+0.011, {mat, off:0.008, nx:2, n:1}); };
  [0.3,-0.3].forEach(th => { seg(6.6, 14.0, th, lineT); seg(32.0, 43.4, th, lineT); });
  [2.62,-2.62].forEach(th => seg(6.7, 31.2, th, lineB));
}
// raised access panels on the lower fuselage and spine
for(let i=0;i<8;i++) [2.36,-2.36].forEach(th => fuse.band(X(7.0 + i*1.3)+0.27, X(7.0 + i*1.3)-0.27, th-0.08, th+0.08, {mat:plateB, off:0.012, nx:1, n:2}));
[8.3,9.4,10.9,12.0,13.2,34.0].forEach((d,i) => { const g = fuse.grp(X(d), i%2 ? 0.14 : -0.14, 0); add(box(0.45,0.03,0.32,0.01), plateT, 0,0,0, g); });
blade(fuse, X(30.2), PI+0.42, 0.3, 0.38); blade(fuse, X(30.2), PI-0.42, 0.3, 0.38);
blade(dors, 3.6, 0.5, 0.28, 0.35); blade(dors, 3.6, -0.5, 0.28, 0.35);
dors.band(7.6, -7.6, 0.9, 0.92, {mat:lineT, off:0.008, nx:8, n:1}); dors.band(7.6, -7.6, -0.92, -0.9, {mat:lineT, off:0.008, nx:8, n:1});
// remove-before-flight streamers on the pitot booms
[0.72,-0.72,1.0,-1.0].forEach((th,i) => {
  const g = fuse.grp(X(2.75), th, 0);
  add(new THREE.BoxGeometry(0.014,0.3,0.014), M(0xdddddd), 0.42, -0.03, 0, g);
  add(new THREE.BoxGeometry(0.06,0.32,0.012), redL, 0.42, -0.34, 0, g);
});
[1,-1].forEach(zs => {
  // gear safety-pin streamers on the main legs
  legX.forEach(xl => { add(new THREE.BoxGeometry(0.014,0.25,0.014), M(0xdddddd), xl-0.2, WY+1.05, zs*legZ); add(new THREE.BoxGeometry(0.06,0.3,0.012), redL, xl-0.2, WY+0.78, zs*legZ); });
  // second row of wing access panels, more rib lines, extra flap-track fairing
  [4.2,7.6,9.8,11.4,14.2,15.8,17.8,19.2,22.2,23.6].forEach(s => { const g = wgrp(zs*s, 0.52, -1); add(box(0.5,0.03,0.32,0.01), plateB, 0,0,0, g); });
  [6.0,12.0,16.0,20.0,23.6].forEach(s => { wchord(zs*s, 0.2, 0.52, 1, 2, 0.04, 0.026, lineT); wchord(zs*s, 0.2, 0.6, -1, 2, 0.04, 0.026, lineB); });
  { const s = 16.9, z = zs*s, w = wsec(s), xt = w.le - w.c;
    const sts = [[0.55,0],[0.66,0.12],[0.8,0.18],[1.0,0.18]].map(([u,r]) => ({x:w.le-u*w.c, cy:wpt(z,u,-1).y - r*0.55, cz:z, rt:r, rb:r*1.1, rz:r*0.72}));
    const yT = sts[sts.length-1].cy; [[0.4,0.14],[0.8,0]].forEach(([dx,r],k) => sts.push({x:xt-dx, cy:yT-0.05*(k+1), cz:z, rt:r, rb:r*1.1, rz:r*0.72}));
    loft(sts, cWingB, {n:10}); add(box(0.24,0.18,0.08,0.02), dark, xt-0.08, yT+0.08, z); }
  // aileron actuator fairings on the lower surface
  [18.4, 20.2, 22.0, 23.8].forEach(s => { const g = wgrp(zs*s, 0.7, -1); add(box(0.9,0.12,0.16,0.04), cWingB, 0,0,0, g); });
  // fuel vent / dump pipe at the wingtip
  { const p = wpt(zs*24.9, 0.9, -1); rod(p, p.clone().add(V(-0.45,-0.05,0)), 0.035, chrome, 6); }
  // anti-slip walkway at the wing root
  band2(zs*2.7, zs*3.3, M(0x6d7377), 0.018, 'u', 0.18, 0.55);
  // elevator actuator fairings under the stabiliser
  [2.2, 5.6].forEach(a => { const p = spt(zs*a, 0.62, -1); add(box(0.8,0.12,0.14,0.04), cWingB, p.x, p.y, p.z); });
  // stabiliser rib lines (top) and spar line (bottom)
  [2.5, 6.5].forEach(a => { strip(spt(zs*a,0.15,1), spt(zs*a,0.42,1), V(0,1,0), 0.035, 0.026, lineT); strip(spt(zs*a,0.42,1), spt(zs*a,0.68,1), V(0,1,0), 0.035, 0.026, lineT); });
  strip(spt(zs*0.6,0.2,-1), spt(zs*8.3,0.2,-1), V(0,-1,0), 0.04, 0.026, lineB);
  // fairing access plates
  const FST2 = FF.map(([x,f,cz]) => ({x, cy:2.95, cz:zs*cz, rt:1.5*f, rb:1.35*f, rz:(zs>0?1.72:1.6)*f, rzi:(zs>0?1.6:1.72)*f}));
  const fs2 = surface(FST2, 2.6);
  [[3.0,0.9],[1.6,1.3],[-1.6,0.95],[-3.2,1.35],[-5.6,1.1],[2.2,2.0]].forEach(([x,t]) => { const g = fs2.grp(x, zs*t, 0); add(box(0.6,0.03,0.42,0.01), plateB, 0,0,0, g); });
  // additional dispensers under the fairing tail
  { const g = fs2.grp(-7.4, zs*(PI/2+1.1), 0); add(box(1.2,0.24,0.6,0.03), cartM, 0,0,0, g);
    for(let i=0;i<7;i++) for(let j=0;j<4;j++) add(cyl(0.05,0.05,0.04,8), dark, -0.5 + i*0.167, 0.13, -0.21 + j*0.14, g); }
});
// fin panel line near the tip
[1,-1].forEach(sd => fchord(13.3, 0.05, 0.7, sd, 3, 0.04, 0.026, lineT));
// final touches: rear portholes, door kick-steps, brake hoses, rudder hinge fairings, inlet probes, tail-cone dispensers
[36.0, 38.6].forEach(d => [1.45,-1.45].forEach(th => { const g = fuse.grp(X(d), th, 0); add(cyl(0.2,0.2,0.05,14), plateB, 0,0,0, g); add(cyl(0.145,0.145,0.08,14), glass, 0,0.01,0, g); }));
[0,1,2].forEach(i => { const g = fuse.grp(X(6.0 + i*0.3), -2.55 - i*0.02, 0); add(box(0.2,0.06,0.12,0.01), dark, 0,0,0, g); });
[1,-1].forEach(zs => legX.forEach(xl => [-0.92, 0.92].forEach(o => rod(V(xl+0.08, WY+0.62, zs*legZ), V(xl+0.06, WY+0.06, zs*legZ + o*0.75), 0.018, dark, 5))));
[1,-1].forEach(sd => [7.2, 9.0, 12.0, 13.4].forEach(y => { const p = fpt(y, 0.68, sd); const g = K.group(p.x, p.y, p.z); orient(g, V(1,0,0), V(0,0,sd)); add(box(0.5,0.1,0.1,0.03), cTop, 0,0,0, g); }));
[[6.8,4.05],[12.0,4.15],[-6.8,4.05],[-12.0,4.15]].forEach(([s,yc]) => { const w = wsec(s), xf = w.le + 3.3; add(new THREE.BoxGeometry(0.2,0.05,0.05), dark, xf-0.2, yc+0.74, s); });
[1,-1].forEach(sd => { const g = fuse.grp(X(41.0), sd*1.85, 0); add(box(1.0,0.2,0.5,0.03), cartM, 0,0,0, g);
  for(let i=0;i<6;i++) for(let j=0;j<3;j++) add(cyl(0.045,0.045,0.035,8), dark, -0.4 + i*0.16, 0.11, -0.15 + j*0.15, g); });
}});
