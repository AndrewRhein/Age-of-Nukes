// Lockheed Martin C-130J Super Hercules — tactical airlifter (parked, gear down)
// Axes: +X nose, +Y up, +Z starboard. Units metres. Length 29.8, span 40.4, height 11.8.
registerVehicle({ id:'c130j', name:'C-130J Super Hercules', nation:'United States', role:'Tactical airlifter', build(K){
const {THREE, add, box, cyl, group, paint, M, mats} = K;
const team = mats.team;
const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
const DS = THREE.DoubleSide;
const SM = {flatShading:false, side:DS};

// ---------------- materials (USAF overall grey) ----------------
const baseM   = paint(0x575c61, SM);                   // skin seen through panel seams
const skinA   = paint(0x6a7075, SM), skinB = paint(0x686e73, SM), skinC = paint(0x6c7277, SM);
const skins   = [skinA, skinB, skinC, skinA];
const ctrlM   = paint(0x62686d, SM);                   // control surfaces
const radomeM = paint(0x585d61, SM);
const darkSk  = paint(0x44484c, SM);
const walkM   = paint(0x3f4346, SM);
const metal   = M(0x3a3e42, {roughness:0.55, metalness:0.35, flatShading:false, side:DS});
const steelM  = M(0x7b8086, {roughness:0.45, metalness:0.4, flatShading:false, side:DS});
const blackM  = M(0x17181a, {roughness:0.85, flatShading:false, side:DS});
const rubberM = M(0x1b1b1c, {roughness:0.95, flatShading:false, side:DS});
const glassM  = M(0x152a37, {roughness:0.15, metalness:0.4, flatShading:false, side:DS});
const hubM    = M(0x9a9fa4, {roughness:0.5, metalness:0.3, flatShading:false, side:DS});
const propM   = M(0x26292c, {roughness:0.7, flatShading:false, side:DS});
const propTip = M(0x8c9196, {roughness:0.6, flatShading:false, side:DS});
const redL    = M(0xc0281e, {roughness:0.4, emissive:0x3a0806, flatShading:false});
const grnL    = M(0x1fa34a, {roughness:0.4, emissive:0x05300f, flatShading:false});
const whiteL  = M(0xf2f0e6, {roughness:0.3, emissive:0x333330, flatShading:false});
const formL   = M(0x93a383, {roughness:0.5, flatShading:false});
const exhM    = M(0x2b2420, {roughness:0.9, flatShading:false, side:DS});

// ---------------- maths helpers ----------------
function interp(pts){ // monotone cubic through [[x,v]...] (ascending x)
  const n = pts.length, xs = pts.map(p=>p[0]), ys = pts.map(p=>p[1]), d = [], m = new Array(n);
  for(let i=0;i<n-1;i++) d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
  m[0] = d[0]; m[n-1] = d[n-2];
  for(let i=1;i<n-1;i++) m[i] = d[i-1]*d[i] <= 0 ? 0 : (d[i-1]+d[i])/2;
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
// grid surface: fn(a,b) with a,b in [0,1]; hint = outward direction at patch centre (Vector3)
function grid(fn, nu, nv, mat, hint, parent){
  const pos = [], idx = [];
  for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const p = fn(i/nu, j/nv); pos.push(p.x,p.y,p.z); }
  const id = (i,j) => i*(nv+1)+j;
  let flip = false;
  if(hint){
    const a = fn(0.5,0.5), b = fn(0.5+0.5/nu,0.5), c = fn(0.5,0.5+0.5/nv);
    const n = new THREE.Vector3().crossVectors(b.sub(a), c.sub(a));
    flip = n.dot(hint) < 0;
  }
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
    const a=id(i,j), b=id(i+1,j), c=id(i+1,j+1), d=id(i,j+1);
    if(flip) idx.push(a,c,b, a,d,c); else idx.push(a,b,c, a,c,d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(idx); g.computeVertexNormals();
  const uv = new Float32Array((nu+1)*(nv+1)*2);
  for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ uv[id(i,j)*2] = i/nu; uv[id(i,j)*2+1] = j/nv; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv,2));
  return add(g, mat, 0,0,0, parent || K.root);
}
// lofted body with super-elliptic sections. tables [[x,v]...]: yb (bottom), yt (top), hw (half width)
function body(o){
  const B = {yb:interp(o.yb), yt:interp(o.yt), hw:interp(o.hw), zc:o.zc||0, nT:o.nT||2.2, nB:o.nB||2.6,
             x0:o.yb[0][0], x1:o.yb[o.yb.length-1][0]};
  B.raw = (x, th) => {
    const yb = B.yb(x), yt = B.yt(x), hw = B.hw(x), yc = (yb+yt)/2, c = Math.cos(th), s = Math.sin(th);
    const n = s >= 0 ? B.nT : B.nB;
    return V3(x, yc + (s>=0 ? yt-yc : yc-yb)*Math.sign(s)*Math.pow(Math.abs(s), 2/n),
                 B.zc + hw*Math.sign(c)*Math.pow(Math.abs(c), 2/n));
  };
  B.yc = x => (B.yb(x)+B.yt(x))/2;
  B.nrm = (x, th) => {
    const e = 2e-3, px = B.raw(x+e,th).sub(B.raw(x-e,th)), pt = B.raw(x,th+e).sub(B.raw(x,th-e));
    const n = new THREE.Vector3().crossVectors(px, pt);
    if(n.lengthSq() < 1e-12) return V3(0, Math.sin(th), Math.cos(th));
    return n.normalize();
  };
  B.pt = (x, th, off=0) => off ? B.raw(x,th).addScaledVector(B.nrm(x,th), off) : B.raw(x,th);
  B.patch = (xa, xb, ta, tb, off, mat, nu, nv, parent) => {
    nu = nu || Math.max(1, Math.ceil(Math.abs(xb-xa)/0.35)); nv = nv || Math.max(1, Math.ceil(Math.abs(tb-ta)/0.12));
    const xm = (xa+xb)/2, tm = (ta+tb)/2;
    const hint = B.raw(xm, tm).sub(V3(xm, B.yc(xm), B.zc));
    return grid((a,b) => B.pt(xa+(xb-xa)*a, ta+(tb-ta)*b, off), nu, nv, mat, hint, parent);
  };
  // whole closed skin between xa and xb (caps at the ends if pointy)
  B.skin = (xa, xb, mat, nx, nt, capA, capB) => {
    nt = nt || 48;
    const xs = []; for(let i=0;i<=nx;i++){ const t = i/nx; xs.push(xa + (xb-xa)*(0.5-0.5*Math.cos(Math.PI*t))*0.5 + (xb-xa)*t*0.5); }
    const pos = [], idx = [];
    xs.forEach(x => { for(let j=0;j<nt;j++){ const p = B.raw(x, j/nt*Math.PI*2); pos.push(p.x,p.y,p.z); } });
    for(let i=0;i<nx;i++) for(let j=0;j<nt;j++){
      const a=i*nt+j, b=(i+1)*nt+j, c=(i+1)*nt+(j+1)%nt, d=i*nt+(j+1)%nt;
      idx.push(a,b,c, a,c,d);
    }
    const cap = (x, ring, dir) => {
      const ci = pos.length/3; pos.push(x+dir*0.01, B.yc(x), B.zc);
      for(let j=0;j<nt;j++){ const a = ring*nt+j, b = ring*nt+(j+1)%nt; if(dir>0) idx.push(ci,a,b); else idx.push(ci,b,a); }
    };
    if(capA) cap(xs[0], 0, -1);
    if(capB) cap(xs[nx], nx, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
    return add(g, mat);
  };
  return B;
}
// NACA-style symmetric thickness (half-thickness for max thickness th)
const naca = u => 5*(0.2969*Math.sqrt(Math.max(0,u)) - 0.1260*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u);
// foil loft: sections [{o:V3 leading edge, c:V3 chord dir, t:V3 thickness dir, len, th}]
function foil(secs, mat, N=14, parent, capEnd=true, capStart=false){
  const pos = [], idx = [], R = 2*N+1;
  const us = []; for(let k=0;k<=N;k++) us.push((1-Math.cos(Math.PI*k/N))/2);
  secs.forEach(s => {
    const ring = [];
    for(let k=N;k>=0;k--) ring.push([us[k], 1]);
    for(let k=1;k<=N;k++) ring.push([us[k], -1]);
    ring.forEach(([u,sg]) => {
      const h = s.th*naca(u)*sg + (s.camber||0)*s.len*4*u*(1-u);
      const p = s.o.clone().addScaledVector(s.c, u*s.len).addScaledVector(s.t, h);
      pos.push(p.x,p.y,p.z);
    });
  });
  // orientation: triangle normal on the upper surface must point along +t
  const P = k => V3(pos[k*3], pos[k*3+1], pos[k*3+2]);
  const kq = Math.floor(N/2), a0 = P(kq), b0 = P(R+kq), c0 = P(R+kq+1);
  const fl = new THREE.Vector3().crossVectors(b0.sub(a0), c0.sub(a0)).dot(secs[0].t) < 0;
  for(let i=0;i<secs.length-1;i++) for(let k=0;k<R-1;k++){
    const a=i*R+k, b=(i+1)*R+k, c=(i+1)*R+k+1, d=i*R+k+1;
    if(fl) idx.push(a,c,b, a,d,c); else idx.push(a,b,c, a,c,d);
  }
  const capAt = (i) => { const ci = pos.length/3; const s = secs[i];
    const p = s.o.clone().addScaledVector(s.c, 0.35*s.len); pos.push(p.x,p.y,p.z);
    const out = secs[i].o.clone().sub(secs[i === 0 ? 1 : i-1].o);
    const a = P(i*R), b = P(i*R+1), f2 = new THREE.Vector3().crossVectors(a.sub(p), b.sub(p)).dot(out) < 0;
    for(let k=0;k<R-1;k++){ if(f2) idx.push(ci, i*R+k+1, i*R+k); else idx.push(ci, i*R+k, i*R+k+1); } };
  if(capEnd) capAt(secs.length-1);
  if(capStart) capAt(0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  return add(g, mat, 0,0,0, parent || K.root);
}
// orient a mesh's +Y axis along direction d
const UPV = V3(0,1,0);
function alignY(m, d){ m.quaternion.setFromUnitVectors(UPV, d.clone().normalize()); return m; }
function rod(a, b, r, mat, seg=8){ // cylinder between two points
  const d = b.clone().sub(a), m = add(cyl(r, r, d.length(), seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
  return alignY(m, d);
}

// =====================================================================
// FUSELAGE
// =====================================================================
const F = body({
  yb:[[-14.9,5.0],[-14.6,4.8],[-13.5,4.32],[-12,3.7],[-10,2.86],[-8,2.03],[-6,1.26],[-4.6,0.82],[-3.6,0.72],
      [8,0.72],[10,0.78],[11.5,0.88],[12.8,0.98],[13.5,1.1],[14.1,1.32],[14.55,1.66],[14.8,2.06],[14.9,2.5]],
  yt:[[-14.9,5.12],[-14.6,5.2],[-13.5,5.17],[-12,5.04],[-10,4.88],[-8,4.75],[-6,4.68],[8.6,4.66],[10.5,4.73],
      [11.6,4.88],[12.25,4.9],[12.7,4.8],[13.25,4.27],[13.6,4.02],[14.1,3.82],[14.55,3.52],[14.8,3.16],[14.9,2.82]],
  hw:[[-14.9,0.1],[-14.6,0.38],[-13.5,0.78],[-12,1.22],[-10,1.65],[-8,1.95],[-6,2.1],[-4.5,2.15],[10.5,2.15],
      [12,2.08],[12.8,1.96],[13.5,1.74],[14.1,1.4],[14.55,0.98],[14.8,0.56],[14.9,0.14]],
  nT:2.2, nB:2.9
});
F.skin(-14.9, 13.95, baseM, 140, 64, true, false);
F.skin(13.95, 14.9, radomeM, 14, 64, false, true);

// wing-root fairing (hump) on top
const HUMP = body({
  yb:[[-5.3,3.7],[5.4,3.7]],
  yt:[[-5.3,4.6],[-3.6,5.2],[-2.2,5.43],[2.8,5.43],[3.9,5.16],[5.4,4.6]],
  hw:[[-5.3,0.5],[-3.8,1.45],[-2.3,1.72],[2.9,1.72],[4.0,1.45],[5.4,0.5]],
  nT:2.3, nB:2.0
});
HUMP.skin(-5.3, 5.4, baseM, 40, 40, true, true);

// main-gear sponsons
const SPON = [1,-1].map(sd => {
  const S = body({
    yb:[[-5.3,1.9],[-4.2,1.05],[-3,0.8],[4,0.8],[5.0,1.15],[5.8,1.95]],
    yt:[[-5.3,2.95],[-4,3.05],[4.6,3.05],[5.8,2.95]],
    hw:[[-5.3,0.12],[-4.4,0.62],[-3.2,0.9],[3.8,0.9],[5.0,0.62],[5.8,0.12]],
    zc: sd*1.95, nT:2.4, nB:3.2
  });
  S.skin(-5.3, 5.8, baseM, 40, 40, true, true);
  S.sd = sd; return S;
});

// =====================================================================
// WING (high, straight, slight dihedral)
// =====================================================================
const W = {
  le: z => z <= 5.2 ? 2.6 : 2.6 - (z-5.2)*0.04,
  te: z => z <= 5.2 ? -2.3 : -2.3 + (z-5.2)*(1.7/15),
  yc: z => 4.95 + Math.max(0, z-1.0)*0.042,
  ratio: z => 0.165 - 0.045*Math.min(z,20.2)/20.2,
};
W.ch = z => W.le(z) - W.te(z);
W.th = z => W.ch(z)*W.ratio(z);
W.pt = (sd, z, u, up, off=0) => V3(W.le(z) - u*W.ch(z), W.yc(z) + (up?1:-1)*(W.th(z)*naca(u) + off), sd*z);
W.patch = (sd, za, zb, ua, ub, up, off, mat, nz, nu) => {
  nz = nz || Math.max(1, Math.ceil(Math.abs(zb-za)/0.8)); nu = nu || Math.max(2, Math.ceil(Math.abs(ub-ua)*10));
  return grid((a,b) => W.pt(sd, za+(zb-za)*a, ua+(ub-ua)*b, up, off), nz, nu, mat, V3(0, up?1:-1, 0));
};
const WTIP = 20.2;
[1,-1].forEach(sd => {
  const zs = [0, 1.0, 2.2, 3.4, 4.3, 5.2]; for(let z=6.2; z<19.7; z+=1.0) zs.push(z); zs.push(19.7);
  const secs = zs.map(z => ({o:V3(W.le(z), W.yc(z), sd*z), c:V3(-1,0,0), t:V3(0,1,0), len:W.ch(z), th:W.th(z)}));
  // rounded tip
  [[19.95,0.97,0.75],[20.12,0.9,0.45],[20.2,0.8,0.15]].forEach(([z,cf,tf]) => {
    const c = W.ch(19.7)*cf;
    secs.push({o:V3(W.le(19.7) - (W.ch(19.7)-c)*0.35, W.yc(z), sd*z), c:V3(-1,0,0), t:V3(0,1,0), len:c, th:W.th(19.7)*tf});
  });
  foil(secs, baseM, 18);
});

// =====================================================================
// TAIL: fin with dorsal fillet, tailplane
// =====================================================================
const FIN = {
  secs:[[4.6,-6.9,7.75,0.62],[5.3,-8.6,6.15,0.66],[6.2,-9.85,4.92,0.62],[8,-10.7,3.95,0.52],[10,-11.75,2.93,0.42],[11.5,-12.5,2.22,0.34],[11.8,-12.62,1.98,0.28]],
};
FIN.at = y => { // interpolate le, chord, th
  const s = FIN.secs; let i = 0; while(i < s.length-2 && y > s[i+1][0]) i++;
  const t = Math.max(0, Math.min(1, (y - s[i][0])/(s[i+1][0]-s[i][0])));
  return {le: s[i][1]+(s[i+1][1]-s[i][1])*t, ch: s[i][2]+(s[i+1][2]-s[i][2])*t, th: s[i][3]+(s[i+1][3]-s[i][3])*t};
};
FIN.pt = (sd, y, u, off=0) => { const f = FIN.at(y); return V3(f.le - u*f.ch, y, sd*(f.th*naca(u)+off)); };
FIN.patch = (sd, ya, yb, ua, ub, off, mat, ny, nu) => {
  ny = ny || Math.max(1, Math.ceil((yb-ya)/0.6)); nu = nu || Math.max(2, Math.ceil((ub-ua)*10));
  return grid((a,b) => FIN.pt(sd, ya+(yb-ya)*a, ua+(ub-ua)*b, off), ny, nu, mat, V3(0,0,sd));
};
foil(FIN.secs.map(([y,le,ch,th]) => ({o:V3(le,y,0), c:V3(-1,0,0), t:V3(0,0,1), len:ch, th})), baseM, 18);

const HT = { le: z => -10.55 - z*0.2, ch: z => 4.3 - z*0.27, y: 5.05, th: z => (4.3 - z*0.27)*0.11 };
HT.pt = (sd, z, u, up, off=0) => V3(HT.le(z) - u*HT.ch(z), HT.y + (up?1:-1)*(HT.th(z)*naca(u)+off), sd*z);
HT.patch = (sd, za, zb, ua, ub, up, off, mat, nz, nu) => {
  nz = nz || Math.max(1, Math.ceil(Math.abs(zb-za)/0.7)); nu = nu || Math.max(2, Math.ceil(Math.abs(ub-ua)*10));
  return grid((a,b) => HT.pt(sd, za+(zb-za)*a, ua+(ub-ua)*b, up, off), nz, nu, mat, V3(0, up?1:-1, 0));
};
const HTIP = 8.0;
[1,-1].forEach(sd => {
  const secs = [0, 1.5, 3, 4.5, 6, 7.6].map(z => ({o:V3(HT.le(z), HT.y, sd*z), c:V3(-1,0,0), t:V3(0,1,0), len:HT.ch(z), th:HT.th(z)}));
  [[7.85,0.92,0.6],[8.0,0.8,0.2]].forEach(([z,cf,tf]) => { const c = HT.ch(7.6)*cf;
    secs.push({o:V3(HT.le(7.6) - (HT.ch(7.6)-c)*0.3, HT.y, sd*z), c:V3(-1,0,0), t:V3(0,1,0), len:c, th:HT.th(7.6)*tf}); });
  foil(secs, baseM, 14);
});

// =====================================================================
// ENGINES: four nacelles (AE2100D3), props added later
// =====================================================================
const ENG = [5.05, 10.0].flatMap(z => [1,-1].map(sd => {
  const zE = sd*z, xF = W.le(z) + 3.1, yA = W.yc(z) - W.th(z)*0.5 - 0.2;
  const rel = (tbl) => tbl.map(([dx,v]) => [xF-dx, yA+v]).reverse();
  const rw  = (tbl) => tbl.map(([dx,v]) => [xF-dx, v]).reverse();
  const N = body({
    yb: rel([[0,-0.5],[0.3,-0.88],[1.0,-0.96],[2.5,-0.92],[4.0,-0.82],[5.6,-0.58],[6.8,-0.28],[7.4,0.05]]),
    yt: rel([[0,0.5],[0.3,0.58],[1.0,0.68],[2.5,0.85],[4.0,0.95],[5.6,0.98],[6.8,0.85],[7.4,0.7]]),
    hw: rw([[0,0.5],[0.3,0.6],[1.0,0.66],[2.5,0.68],[4.0,0.64],[5.6,0.5],[6.8,0.26],[7.4,0.08]]),
    zc: zE, nT:2.2, nB:2.4
  });
  N.skin(xF-7.4, xF, baseM, 40, 36, true, false);
  N.xF = xF; N.yA = yA; N.zE = zE; N.sd = sd; N.inb = z < 6;
  return N;
}));

// =====================================================================
// LANDING GEAR
// =====================================================================
function tyre(R, w, x, y, z){
  const g = group(x, y, z);
  const prof = [];
  const ri = R*0.55, hw = w/2, rr = Math.min(hw*0.6, R*0.18);
  prof.push(new THREE.Vector2(ri, -hw*0.92));
  for(let k=0;k<=5;k++){ const a = -Math.PI/2 + k/5*Math.PI/2; prof.push(new THREE.Vector2(R-0.012 - rr + Math.cos(a)*rr, -hw + rr + Math.sin(a)*rr)); }
  for(let k=0;k<=5;k++){ const a = k/5*Math.PI/2; prof.push(new THREE.Vector2(R-0.012 - rr + Math.cos(a)*rr, hw - rr + Math.sin(a)*rr)); }
  prof.push(new THREE.Vector2(ri, hw*0.92));
  const t = add(new THREE.LatheGeometry(prof, 28), rubberM, 0,0,0, g); t.rotation.x = Math.PI/2;
  // tread ribs touching ground
  [-0.28, 0, 0.28].forEach(f => { const r = add(new THREE.TorusGeometry(R-0.022, 0.022, 5, 32), rubberM, 0,0, f*w, g); });
  // hub, cap, bolts
  [1,-1].forEach(s => {
    const h = add(cyl(R*0.5, R*0.5, 0.06, 18), hubM, 0,0, s*(hw*0.88), g); h.rotation.x = Math.PI/2;
    const c = add(cyl(R*0.2, R*0.24, 0.08, 14), hubM, 0,0, s*(hw*0.88+0.05), g); c.rotation.x = Math.PI/2;
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2;
      const b = add(cyl(0.025,0.025,0.05,6), metal, Math.cos(a)*R*0.36, Math.sin(a)*R*0.36, s*(hw*0.88+0.04), g); b.rotation.x = Math.PI/2; }
  });
  return g;
}
// main gear: tandem single wheels each side, partly inside the sponson
const MR = 0.71, MW = 0.5;
SPON.forEach(S => {
  const sd = S.sd, zw = sd*2.38;
  [1.25, -0.4].forEach(x => {
    tyre(MR, MW, x, MR, zw);
    // axle stub & strut into the sponson
    const ax = add(cyl(0.09,0.09,0.42,10), metal, x, MR, zw - sd*0.35); ax.rotation.x = Math.PI/2;
    add(box(0.22, 0.75, 0.18, 0.03), metal, x, MR+0.4, zw - sd*0.52);
    const ol = add(cyl(0.1,0.1,0.6,10), steelM, x, MR+0.55, zw - sd*0.52);
  });
});
// nose gear: twin wheels
const NX = 11.7, NR = 0.5, NW = 0.36;
[0.32, -0.32].forEach(z => tyre(NR, NW, NX, NR, z));
{
  const ax = add(cyl(0.07,0.07,0.36,10), metal, NX, NR, 0); ax.rotation.x = Math.PI/2;
  add(cyl(0.12,0.12,0.5,12), steelM, NX, NR+0.3, 0);        // oleo
  add(cyl(0.15,0.15,0.5,12), metal, NX, NR+0.75, 0);        // upper strut into the well
  add(box(0.5,0.08,0.08,0.02), metal, NX-0.2, NR+0.55, 0).rotation.z = 0.6; // torque link
  add(box(0.3,0.12,0.36,0.03), metal, NX, NR+0.12, 0);       // axle yoke
}

// =====================================================================
// STAGE 2: propellers, intakes, exhausts, tanks, glazing, doors, ramp
// =====================================================================
const spinProf = [[0.0,-0.02],[0.48,-0.02],[0.48,0.1],[0.46,0.35],[0.41,0.6],[0.31,0.85],[0.18,1.02],[0.06,1.13],[0,1.16]].map(([r,h]) => new THREE.Vector2(r,h));
function propeller(N){
  const xF = N.xF, yA = N.yA, zE = N.zE, hub = V3(xF, yA, zE), xb = xF + 0.33;
  const sp = add(new THREE.LatheGeometry(spinProf, 24), metal, xF, yA, zE); sp.rotation.z = -Math.PI/2;
  const bp = add(cyl(0.5,0.5,0.06,24), steelM, xF+0.01, yA, zE); bp.rotation.z = Math.PI/2; // backplate ring
  const rs = [0.42,0.62,0.85,1.1,1.35,1.6,1.8,1.92,2.0,2.05];
  const cs = [0.22,0.33,0.4,0.4,0.37,0.32,0.26,0.21,0.15,0.07];
  const ts = [0.08,0.055,0.042,0.034,0.028,0.024,0.02,0.017,0.014,0.01];
  for(let k=0;k<6;k++){
    const ph = k*Math.PI/3 + 0.26 + (N.sd>0?0:0.2);
    const er = V3(0, Math.cos(ph), Math.sin(ph)), et = V3(0, -Math.sin(ph), Math.cos(ph)), ea = V3(1,0,0);
    const secs = rs.map((r,i) => {
      const be = (44 + 12*r/2.05)*Math.PI/180;
      const sw = -0.34*Math.pow(Math.max(0,(r-0.7)/1.35), 2);
      const c = et.clone().multiplyScalar(-Math.cos(be)).addScaledVector(ea, -Math.sin(be)).normalize();
      const t = new THREE.Vector3().crossVectors(er, c).normalize();
      const C = V3(xb, yA, zE).addScaledVector(er, r).addScaledVector(et, sw).addScaledVector(ea, -0.02*r);
      return {o:C.clone().addScaledVector(c, -0.38*cs[i]), c, t, len:cs[i], th:ts[i]};
    });
    foil(secs.slice(0,8), propM, 6, null, false);
    foil(secs.slice(7), propTip, 6);
    // blade root cuff and pitch-change collar
    rod(V3(xb,yA,zE).addScaledVector(er,0.3), V3(xb,yA,zE).addScaledVector(er,0.6), 0.075, propM, 10);
    rod(V3(xb,yA,zE).addScaledVector(er,0.4), V3(xb,yA,zE).addScaledVector(er,0.47), 0.095, steelM, 10);
  }
}
ENG.forEach(N => {
  propeller(N);
  const {xF, yA, zE, sd} = N;
  // chin intake: lip ring + dark throat below the spinner
  const lip = add(new THREE.TorusGeometry(0.27, 0.06, 8, 20), skinC, xF-0.12, yA-0.58, zE); lip.rotation.y = Math.PI/2; lip.scale.set(1,0.62,1.25);
  const thr = add(cyl(0.26,0.26,0.12,20), blackM, xF-0.15, yA-0.58, zE); thr.rotation.z = Math.PI/2; thr.scale.set(0.62,1,1.25);
  // splitter inside intake
  add(box(0.06, 0.28, 0.04, 0.01), metal, xF-0.13, yA-0.58, zE);
  // exhaust stack: AE2100 exhaust exits at the rear upper outboard side of the nacelle
  const xe = xF-5.2, ye = yA+0.05, ze = zE + sd*0.5;
  const ex = add(cyl(0.2,0.24,0.7,14), exhM, xe, ye, ze); ex.rotation.z = Math.PI/2; ex.rotation.y = -sd*0.25;
  const ep = V3(xe-0.34*Math.cos(0.25), ye, ze + sd*0.34*Math.sin(0.25));
  const exr = add(new THREE.TorusGeometry(0.2, 0.035, 6, 16), metal, ep.x, ep.y, ep.z); exr.rotation.y = Math.PI/2 - sd*0.25;
  const exi = add(cyl(0.165,0.165,0.04,14), blackM, ep.x+0.01, ep.y, ep.z); exi.rotation.z = Math.PI/2; exi.rotation.y = -sd*0.25;
});

// underwing external tanks on pylons (between engines)
[1,-1].forEach(sd => {
  const zt = 7.45, z = sd*zt;
  const yb = W.yc(zt) - W.th(zt)*0.48;
  const tank = add(new THREE.LatheGeometry([[0,-3.75],[0.18,-3.6],[0.38,-3.2],[0.55,-2.4],[0.6,-1.4],[0.6,1.2],[0.55,2.2],[0.4,3.0],[0.2,3.55],[0,3.8]].map(([r,h])=>new THREE.Vector2(r,h)), 24), skinA, 0.5, yb-0.95, z);
  tank.rotation.z = -Math.PI/2;
  foil([0,1].map(i => ({o:V3(2.0, yb+0.15 - i*0.85, z), c:V3(-1,0,0), t:V3(0,0,1), len:3.6, th:0.2})), skinB, 10, null, false);
  // tank fins at the tail
  [0,1,2,3].forEach(k => { const a = k*Math.PI/2 + Math.PI/4;
    const f = add(box(0.55, 0.02, 0.22, 0.005), skinB, -2.9, yb-0.95 + Math.sin(a)*0.37, z + Math.cos(a)*0.37); f.rotation.x = -a; });
});

// ---- cockpit glazing ----
const winG = (xa,xb,ta,tb) => F.patch(xa, xb, ta, tb, 0.025, glassM, 3, 3);
{
  const n = 6, t0 = 0.66, t1 = Math.PI - 0.66, gap = 0.04, step = (t1-t0)/n;
  for(let i=0;i<n;i++) winG(12.76, 13.18, t0+i*step+gap/2, t0+(i+1)*step-gap/2);
  [[0.4,0.84],[Math.PI-0.84,Math.PI-0.4]].forEach(([a,b]) => {
    winG(12.12, 12.62, a, b); winG(11.55, 12.04, a+0.04, b-0.02);
  });
  [[1.06,1.3],[1.34,1.54],[Math.PI-1.54,Math.PI-1.34],[Math.PI-1.3,Math.PI-1.06]].forEach(([a,b]) => winG(12.3, 12.64, a, b));
  [[-0.46,-0.14],[Math.PI+0.14,Math.PI+0.46]].forEach(([a,b]) => winG(13.0, 13.5, a, b));
}
// ---- doors ----
function door(xa, xb, ta, tb, win){
  F.patch(xa-0.05, xb+0.05, ta-0.03, tb+0.03, 0.012, darkSk, 4, 6);
  F.patch(xa, xb, ta, tb, 0.024, skinA, 4, 6);
  if(win){ const xm = (xa+xb)/2, tm = win; const p = F.pt(xm, tm, 0.03), n = F.nrm(xm, tm);
    alignY(add(cyl(0.15,0.15,0.04,16), metal, p.x, p.y, p.z), n);
    const g = F.pt(xm, tm, 0.05); alignY(add(cyl(0.11,0.11,0.03,16), glassM, g.x, g.y, g.z), n); }
}
door(9.55, 10.5, Math.PI-0.12, Math.PI+0.92, Math.PI+0.12);     // crew entry door (left, forward)
door(-5.75, -4.85, -0.8, 0.12, -0.05);                          // paratroop doors
door(-5.75, -4.85, Math.PI-0.12, Math.PI+0.8, Math.PI+0.05);
// ---- cargo ramp and upper cargo door ----
F.patch(-9.0, -4.7, Math.PI+0.6, 2*Math.PI-0.6, 0.012, darkSk, 12, 10);
F.patch(-8.95, -4.75, Math.PI+0.64, 2*Math.PI-0.64, 0.024, skinB, 12, 10);
F.patch(-12.7, -9.05, Math.PI+0.66, 2*Math.PI-0.66, 0.012, darkSk, 10, 10);
F.patch(-12.65, -9.1, Math.PI+0.7, 2*Math.PI-0.7, 0.024, skinC, 10, 10);

// =====================================================================
// STAGE 3: skin panels, control surfaces, markings, small details
// =====================================================================
let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
const pickSkin = () => skins[Math.floor(rnd()*skins.length)];
const TAU = Math.PI*2, PI = Math.PI;
const normT = t => ((t % TAU) + TAU) % TAU;
function insideBody(B, p){
  if(p.x <= B.x0 || p.x >= B.x1) return false;
  const yb = B.yb(p.x), yt = B.yt(p.x), hw = B.hw(p.x), yc = (yb+yt)/2, dy = p.y - yc;
  const h = dy >= 0 ? yt-yc : yc-yb, n = dy >= 0 ? B.nT : B.nB;
  return Math.pow(Math.abs((p.z-B.zc)/hw), n) + Math.pow(Math.abs(dy/h), n) < 1;
}
function insideWing(p){
  const z = Math.abs(p.z); if(z > 20.1) return false;
  const u = (W.le(z) - p.x)/W.ch(z); if(u < 0 || u > 1) return false;
  return Math.abs(p.y - W.yc(z)) < W.th(z)*naca(u);
}
// reserved (x,theta) rectangles on the fuselage: glazing, doors, ramp, hatches
const RES = [
  [12.68,13.27,0.6,PI-0.6],[11.5,12.7,0.36,0.88],[11.5,12.7,PI-0.88,PI-0.36],[12.25,12.7,1.0,PI-1.0],
  [12.95,13.56,TAU-0.5,TAU-0.1],[12.95,13.56,PI+0.1,PI+0.5],
  [9.45,10.6,PI-0.17,PI+0.97],[-5.85,-4.75,TAU-0.86,TAU],[-5.85,-4.75,0,0.17],[-5.85,-4.75,PI-0.17,PI+0.86],
  [-12.8,-4.6,PI+0.55,TAU-0.55],
  [9.7,10.55,PI/2-0.22,PI/2+0.22],[-6.9,-6.05,PI/2-0.22,PI/2+0.22]
];
// theta step that gives a seam of ~3.5 cm of real arc length at angle t
function arcGap(B, x, t, dir, gap=0.035){
  let tt = t, acc = 0, prev = B.raw(x, t);
  for(let k=0;k<200 && acc < gap;k++){ tt += dir*0.002; const q = B.raw(x, tt); acc += q.distanceTo(prev); prev = q; }
  return Math.abs(tt - t);
}
const hitRes = (xa,xb,ta,tb) => RES.some(r => xa < r[1] && xb > r[0] && ta < r[3] && tb > r[2]);
// fuselage panels
{
  const xs = []; for(let x=-14.1; x<13.86; x+=0.6) xs.push(x); xs.push(13.86);
  const NT = 28;
  for(let i=0;i<xs.length-1;i++){
    const xa = xs[i], xb = xs[i+1], xm = (xa+xb)/2;
    for(let j=0;j<NT;j++){
      const ta = j/NT*TAU, tb = (j+1)/NT*TAU, tm = (ta+tb)/2;
      const g1 = arcGap(F, xm, ta, +1), g2 = arcGap(F, xm, tb, -1);
      if(hitRes(xa,xb,ta,tb)) continue;
      const c = F.pt(xm, tm, 0.03);
      if(insideBody(HUMP,c) || SPON.some(S => insideBody(S,c)) || insideWing(c)) continue;
      F.patch(xa+0.035, xb-0.035, ta+g1, tb-g2, 0.012, pickSkin(), 2, 2);
    }
  }
}
// hump panels
for(let x=-4.6; x<4.7; x+=1.05) for(let j=1;j<10;j++){
  const ta = j/10*PI, tb = (j+1)/10*PI; if(tb > PI) continue; const xm = x+0.52, tm = (ta+tb)/2;
  const c = HUMP.pt(xm, tm, 0.03); if(insideWing(c) || insideBody(F, HUMP.pt(xm,tm,-0.05)) && c.y < F.yt(xm)) continue;
  if(c.y < 4.75) continue;
  HUMP.patch(x+0.03, x+1.02, ta+arcGap(HUMP,xm,ta,1), tb-arcGap(HUMP,xm,tb,-1), 0.012, pickSkin(), 2, 2);
}
// sponson panels
SPON.forEach(S => {
  const sd = S.sd;
  for(let x=-4.4; x<5.0; x+=0.95) [[-1.5,-0.95],[-0.95,-0.4],[-0.4,0.15],[0.15,0.7],[0.7,1.1]].forEach(([a,b]) => {
    let ta = a, tb = b; if(sd < 0){ ta = PI - b; tb = PI - a; }
    const c = S.pt(x+0.47, (ta+tb)/2, 0.03); if(insideBody(F, c)) return;
    S.patch(x+0.03, x+0.92, ta+arcGap(S,x+0.47,ta,1), tb-arcGap(S,x+0.47,tb,-1), 0.012, pickSkin(), 2, 2);
  });
});
// wing panels + control surfaces
[1,-1].forEach(sd => {
  const zb = [1.75]; for(let z=2.3; z<19.3; z+=0.56) zb.push(z); zb.push(19.55);
  const rows = [[0.05,0.17],[0.17,0.32],[0.32,0.46],[0.46,0.6],[0.6,0.72]];
  for(let i=0;i<zb.length-1;i++){
    const za = zb[i]+0.025, z2 = zb[i+1]-0.025, zm = (za+z2)/2, g = 0.03/W.ch(zm);
    rows.forEach(([ua,ub]) => {
      W.patch(sd, za, z2, ua+g, ub-g, true, 0.012, pickSkin(), 1, 2);
      const nearEng = Math.abs(zm-5.05) < 0.95 || Math.abs(zm-10.0) < 0.95 || Math.abs(zm-7.45) < 0.45;
      if(!nearEng || ub < 0.2) W.patch(sd, za, z2, ua+g, ub-g, false, 0.012, pickSkin(), 1, 2);
    });
  }
  // flaps (split by nacelles) and ailerons
  [[1.8,4.35],[5.75,9.3],[10.7,13.45]].forEach(([a,b]) => [true,false].forEach(up => W.patch(sd, a, b, 0.745, 0.985, up, 0.018, ctrlM, 3, 3)));
  [[13.6,16.55],[16.65,19.45]].forEach(([a,b]) => [true,false].forEach(up => W.patch(sd, a, b, 0.75, 0.985, up, 0.018, ctrlM, 3, 3)));
  [true,false].forEach(up => W.patch(sd, 14.0, 15.6, 0.9, 0.99, up, 0.026, darkSk, 2, 2));     // aileron trim tab
  // black walkway lines near the root
  [0.12, 0.62].forEach(u => W.patch(sd, 2.0, 4.2, u, u+0.012, true, 0.02, walkM, 3, 1));
  [2.0, 4.2].forEach(z => W.patch(sd, z, z+0.04, 0.12, 0.632, true, 0.02, walkM, 1, 4));
});
// fin panels, rudder
[1,-1].forEach(sd => {
  const ys = [5.2, 5.75, 6.3, 6.85, 7.4, 8.05, 8.95, 9.6, 10.25, 10.9, 11.65];
  for(let i=0;i<ys.length-1;i++){
    if(ys[i] === 8.05) continue;                       // team band sits here
    [[0.05,0.22],[0.22,0.4],[0.4,0.58]].forEach(([a,b]) => FIN.patch(sd, ys[i]+0.03, ys[i+1]-0.03, a+0.01, b-0.01, 0.012, pickSkin(), 2, 2));
  }
  FIN.patch(sd, 5.9, 8.05, 0.62, 0.98, 0.018, ctrlM, 3, 3);
  FIN.patch(sd, 8.95, 11.6, 0.62, 0.98, 0.018, ctrlM, 3, 3);
  FIN.patch(sd, 6.2, 7.6, 0.9, 0.99, 0.026, darkSk, 2, 2);  // rudder tab
});
// tailplane panels, elevators
[1,-1].forEach(sd => {
  for(let z=0.9; z<7.6; z+=0.67) [[0.05,0.25],[0.25,0.45],[0.45,0.63]].forEach(([a,b]) => [true,false].forEach(up =>
    HT.patch(sd, z+0.03, Math.min(7.6, z+0.64), a+0.01, b-0.01, up, 0.012, pickSkin(), 1, 2)));
  [[0.9,4.2],[4.3,7.7]].forEach(([a,b]) => [true,false].forEach(up => HT.patch(sd, a, b, 0.66, 0.985, up, 0.018, ctrlM, 3, 3)));
  [true,false].forEach(up => HT.patch(sd, 1.6, 3.2, 0.9, 0.99, up, 0.026, darkSk, 2, 2));
});
// nacelle cowl panels and latches
ENG.forEach(N => {
  const xs = [0.4, 1.45, 2.6, 3.8, 5.0, 6.2].map(d => N.xF - d);
  for(let i=0;i<xs.length-1;i++) for(let j=0;j<10;j++){
    const ta = j/10*TAU, tb = (j+1)/10*TAU, tm = (ta+tb)/2, xm = (xs[i]+xs[i+1])/2;
    if(Math.sin(tm) > 0.55) continue;
    const c = N.pt(xm, tm, 0.03); if(insideWing(c)) continue;
    N.patch(xs[i+1]+0.03, xs[i]-0.03, ta+arcGap(N,xm,ta,1,0.03), tb-arcGap(N,xm,tb,-1,0.03), 0.012, pickSkin(), 2, 2);
  }
  // latches along the lower cowl seam, both sides
  [-0.55, PI+0.55].forEach(t => [0.9, 1.9, 3.1, 4.3].forEach(d => {
    const p = N.pt(N.xF-d, t, 0.02), n = N.nrm(N.xF-d, t);
    alignY(add(box(0.16, 0.03, 0.06, 0.01), metal, p.x, p.y, p.z), n);
  }));
  // oil-cooler scoop under the cowl
  const sp = N.pt(N.xF-2.2, -PI/2, 0);
  add(box(0.8, 0.22, 0.5, 0.06), skinB, sp.x, sp.y-0.06, sp.z);
  add(box(0.05, 0.14, 0.4, 0.01), blackM, sp.x+0.4, sp.y-0.08, sp.z);
});

// ---------------- team colour markings ----------------
[1,-1].forEach(sd => {
  const ta = sd > 0 ? 0.30 : PI-0.42, tb = sd > 0 ? 0.42 : PI-0.30;
  for(let x=9.2; x>-11.6; x-=1.85) F.patch(x-1.5, x, ta, tb, 0.034, team, 5, 2);
  // wingtip bands
  [true,false].forEach(up => W.patch(sd, 17.7, 18.55, 0.0, 1.0, up, 0.032, team, 2, 16));
});
// fin band (both sides, wraps the fin)
[1,-1].forEach(sd => FIN.patch(sd, 8.1, 8.9, 0.0, 1.0, 0.032, team, 2, 16));

// ---------------- portholes ----------------
function porthole(x, t){
  const g = mount(F, x, t, 0.01);
  add(cyl(0.17,0.17,0.05,16), skinC, 0, 0.02, 0, g);
  add(cyl(0.12,0.12,0.04,16), glassM, 0, 0.04, 0, g);
}
function mount(B, x, t, off=0){ const p = B.pt(x, t, off), n = B.nrm(x, t); const g = group(p.x, p.y, p.z); alignY(g, n); return g; }
[7.6, 5.8, -2.1, -3.4].forEach(x => { porthole(x, 0.13); porthole(x, PI-0.13); });
// top escape hatches
door(9.75, 10.5, PI/2-0.18, PI/2+0.18, 0);
door(-6.85, -6.1, PI/2-0.18, PI/2+0.18, 0);

// ---------------- probes, sensors, antennas, lights ----------------
// pitot tubes and AoA vanes on the nose sides
[0.05, -0.18, PI-0.05, PI+0.18].forEach((t,i) => {
  const g = mount(F, 13.35, t, 0.0);
  add(box(0.16, 0.06, 0.1, 0.015), metal, 0, 0.03, 0, g);
  add(cyl(0.025, 0.035, 0.22, 8), steelM, 0, 0.14, 0, g);
  const tip = add(cyl(0.018, 0.018, 0.34, 8), steelM, 0.15, 0.24, 0, g); tip.rotation.z = Math.PI/2;
});
[0.55, PI-0.55].forEach(t => { const g = mount(F, 13.2, t, 0); add(cyl(0.05,0.06,0.03,10), metal, 0,0.015,0, g); add(box(0.12,0.1,0.015,0.005), metal, -0.04, 0.07, 0, g); });
// windscreen wipers
[1.3, PI-1.3].forEach(t => { const p = F.pt(13.15, t, 0.04), q = F.pt(12.8, t+0.12*(t<2?1:-1), 0.04); rod(p, q, 0.015, blackM, 5); });
// missile-warning sensors (nose cheeks and tail cone)
[[13.6,-0.05],[13.6,PI+0.05],[-13.9,0.2],[-13.9,PI-0.2],[12.4,-0.95],[12.4,PI+0.95]].forEach(([x,t]) => {
  const g = mount(F, x, t, 0); add(cyl(0.11,0.13,0.06,12), metal, 0,0.03,0, g);
  const d = add(new THREE.SphereGeometry(0.09, 12, 6, 0, TAU, 0, PI/2), glassM, 0, 0.05, 0, g);
});
// blade antennas (top and belly)
function blade(B, x, t, h, len){
  const g = mount(B, x, t, 0);
  add(box(len+0.12, 0.035, 0.14, 0.01), metal, 0, 0.015, 0, g);
  const b = add(box(len, h, 0.04, 0.012), skinC, -0.04, h/2+0.02, 0, g); b.rotation.z = 0.25;
  return g;
}
[[8.4,PI/2,0.4,0.28],[7.2,PI/2,0.25,0.2],[-7.6,PI/2,0.45,0.3],[-9.0,PI/2,0.3,0.22],[6.5,-PI/2,0.35,0.25],[3.0,-PI/2,0.3,0.22],[-3.0,-PI/2+0.4,0.25,0.2],[-3.0,-PI/2-0.4,0.25,0.2],[10.8,PI/2,0.2,0.18]]
  .forEach(([x,t,h,l]) => blade(F, x, t, h, l));
// SATCOM dome and GPS puck on the hump
{ const p = HUMP.pt(-1.0, PI/2, 0); add(new THREE.SphereGeometry(0.42, 16, 8, 0, TAU, 0, PI/2), skinC, p.x, p.y-0.02, p.z).scale.set(1.5,0.55,1);
  const q = HUMP.pt(2.0, PI/2, 0); add(cyl(0.14,0.17,0.07,14), skinC, q.x, q.y+0.02, q.z);
  const r = HUMP.pt(0.6, PI/2, 0); add(cyl(0.12,0.12,0.05,12), metal, r.x, r.y+0.01, r.z); add(new THREE.SphereGeometry(0.11,10,6,0,TAU,0,PI/2), redL, r.x, r.y+0.03, r.z); }
// belly anti-collision beacon
{ const p = F.pt(1.0, -PI/2, 0); add(cyl(0.12,0.12,0.06,12), metal, p.x, p.y-0.02, p.z);
  add(new THREE.SphereGeometry(0.1,10,6,0,TAU,0,PI/2), redL, p.x, p.y-0.04, p.z).rotation.x = PI; }
// long-wire/HF antenna masts from cockpit roof to fin
{ const a = F.pt(10.2, PI/2, 0), b = FIN.pt(1, 8.6, 0.1, 0); 
  const m1 = add(cyl(0.03,0.05,0.4,8), metal, a.x, a.y+0.2, a.z);
  rod(V3(a.x, a.y+0.38, a.z), V3(b.x+0.0, b.y, 0), 0.012, blackM, 4); }
// formation-light strips (fuselage sides fore/aft, fin)
[[11.0,0.2],[11.0,PI-0.2],[-9.6,0.55],[-9.6,PI-0.55]].forEach(([x,t]) => {
  const g = mount(F, x, t, 0.01); add(box(0.9, 0.025, 0.1, 0.01), formL, 0, 0.012, 0, g); });
[1,-1].forEach(sd => { const p = FIN.pt(sd, 9.6, 0.32, 0.01); const s = add(box(0.06, 1.2, 0.025, 0.008), formL, p.x, p.y, p.z); s.rotation.y = 0; });
// tail-cone light and fin-tip light
add(cyl(0.08,0.11,0.12,10), whiteL, -14.87, 5.06, 0).rotation.z = PI/2;
{ const f = FIN.at(11.8); add(box(0.4, 0.08, 0.12, 0.02), whiteL, f.le-0.9, 11.76, 0); }
// wingtip nav lights + static dischargers on all trailing edges
[1,-1].forEach(sd => {
  const z = 20.12, x = W.le(19.7) - 0.4;
  add(new THREE.SphereGeometry(0.11, 10, 8), sd > 0 ? grnL : redL, x, W.yc(z), sd*z);
  add(new THREE.SphereGeometry(0.07, 8, 6), whiteL, x-1.2, W.yc(z), sd*(z-0.05));
  const sdis = (p) => { add(cyl(0.025,0.025,0.06,6), metal, p.x-0.02, p.y, p.z).rotation.z = PI/2; rod(V3(p.x-0.03,p.y,p.z), V3(p.x-0.34,p.y,p.z), 0.009, blackM, 4); };
  [14.2, 15.8, 17.2, 18.6, 19.4].forEach(zz => sdis(W.pt(sd, zz, 0.985, true, 0)));
  [3.5, 5.5, 7.2].forEach(zz => sdis(HT.pt(sd, zz, 0.985, true, 0)));
});
[7.0, 9.0, 11.0].forEach(y => { const p = FIN.pt(1, y, 0.985, 0); add(cyl(0.025,0.025,0.06,6), metal, p.x-0.02, p.y, 0).rotation.z = PI/2; rod(V3(p.x-0.03,p.y,0), V3(p.x-0.22,p.y+0.08,0), 0.009, blackM, 4); });
// landing lights (retractable, under the outer wing) and fuel vents
[1,-1].forEach(sd => {
  [12.2].forEach(z => { const p = W.pt(sd, z, 0.18, false, 0);
    add(box(0.5, 0.06, 0.35, 0.02), metal, p.x, p.y-0.02, p.z);
    const l = add(cyl(0.12,0.12,0.06,12), whiteL, p.x+0.05, p.y-0.1, p.z); l.rotation.z = 1.2; });
  const v = W.pt(sd, 18.9, 0.5, false, 0); add(cyl(0.025,0.04,0.22,6), metal, v.x, v.y-0.1, v.z);
  // fuel dump masts at the flap/aileron break
  const d = W.pt(sd, 13.52, 0.9, false, 0); rod(V3(d.x+0.3, d.y+0.02, d.z), V3(d.x-0.35, d.y-0.06, d.z), 0.035, metal, 8);
});
// nose-gear doors, taxi light
[1,-1].forEach(sd => { const d = add(box(1.4, 0.5, 0.04, 0.01), skinB, NX+0.1, F.yb(NX)-0.18, sd*0.62); d.rotation.x = sd*0.08; });
{ const t = add(box(0.12,0.1,0.25,0.02), metal, NX+0.1, NR+0.95, 0); add(cyl(0.05,0.05,0.04,10), whiteL, NX+0.18, NR+0.95, 0.08).rotation.z = PI/2; add(cyl(0.05,0.05,0.04,10), whiteL, NX+0.18, NR+0.95, -0.08).rotation.z = PI/2; }
// main gear: brake lines, scissor links
SPON.forEach(S => { const sd = S.sd; [1.25, -0.4].forEach(x => {
  rod(V3(x, MR+0.9, sd*1.86), V3(x+0.05, MR+0.15, sd*1.98), 0.02, blackM, 5);
  add(box(0.35, 0.06, 0.06, 0.01), metal, x+0.15, MR+0.38, sd*1.86).rotation.z = -0.7;
}); });
// sponson: APU exhaust (left), refuel panel (right), chaff/flare dispensers, air scoops
{ const sl = SPON[1], sr = SPON[0];
  const ap = sl.pt(4.6, PI+0.1, 0.02), an = sl.nrm(4.6, PI+0.1); alignY(add(cyl(0.18,0.2,0.08,14), exhM, ap.x, ap.y, ap.z), an).scale.set(1,1,0.7);
  sr.patch(2.8, 3.5, 0.1, 0.4, 0.026, darkSk, 2, 2);
  [sl, sr].forEach(S => { const t0 = S.sd > 0 ? -0.35 : PI+0.35;
    [-3.4, -2.8].forEach(x => { const p = S.pt(x, t0, 0.01), n = S.nrm(x, t0); alignY(add(box(0.45, 0.06, 0.3, 0.01), blackM, p.x, p.y, p.z), n); });
    const p = S.pt(4.9, S.sd > 0 ? 0.35 : PI-0.35, 0), n = S.nrm(4.9, S.sd > 0 ? 0.35 : PI-0.35);
    alignY(add(box(0.5, 0.12, 0.28, 0.03), skinC, p.x, p.y, p.z), n);
  });
}
// ramp hinges and ramp toe
[-0.6, 0, 0.6].forEach(z => add(box(0.3, 0.12, 0.18, 0.03), metal, -4.7, F.yb(-4.7)-0.02, z));
// tank seams, pylon sway braces
[1,-1].forEach(sd => { const zt = 7.45, z = sd*zt, yb = W.yc(zt) - W.th(zt)*0.48, yc = yb-0.95;
  [1.6, -0.9].forEach(x => { const r = add(new THREE.TorusGeometry(0.6, 0.018, 6, 24), skinB, x, yc, z); r.rotation.y = PI/2; });
  [1.4, -0.7].forEach(x => [1,-1].forEach(s => rod(V3(x, yc+0.5, z + s*0.38), V3(x, yc+0.86, z+s*0.08), 0.03, metal, 6)));
  add(cyl(0.06,0.06,0.05,10), metal, 0.8, yc+0.6, z+sd*0.0).rotation.x = 0;
});

// ---------------- stage 3b: finer hardware ----------------
// fastener rows along the wing spars (upper) and fuel access covers (lower)
[1,-1].forEach(sd => {
  [0.17, 0.6].forEach(u => { for(let z=2.0; z<19.3; z+=0.32){ const p = W.pt(sd, z, u, true, 0.012);
    add(cyl(0.028,0.03,0.025,6), metal, p.x, p.y+0.008, p.z); } });
  for(let z=2.6; z<18.5; z+=1.12){ if(Math.abs(z-5.05) < 0.9 || Math.abs(z-10) < 0.9 || Math.abs(z-7.45) < 0.4) continue;
    const p = W.pt(sd, z, 0.39, false, 0.014);
    const c = add(cyl(0.2,0.2,0.025,16), skinC, p.x, p.y-0.01, p.z);
    for(let k=0;k<6;k++){ const a = k/6*TAU; add(cyl(0.022,0.022,0.02,5), metal, p.x+Math.cos(a)*0.15, p.y-0.025, p.z+Math.sin(a)*0.15); } }
  // fuel filler caps on top
  [6.6, 12.0].forEach(z => { const p = W.pt(sd, z, 0.3, true, 0.012); add(cyl(0.12,0.12,0.03,14), metal, p.x, p.y+0.01, p.z); });
  // flap & aileron hinge brackets under the trailing edge
  [2.4, 3.8, 6.4, 7.8, 8.9, 11.4, 12.8, 14.6, 16.0, 17.4, 18.8].forEach(z => {
    const p = W.pt(sd, z, 0.74, false, 0), q = W.pt(sd, z, 0.86, false, 0);
    const len = p.x - q.x + 0.1;
    add(box(len, 0.16, 0.07, 0.02), metal, (p.x+q.x)/2, Math.min(p.y,q.y)-0.05, sd*z);
  });
});
// fastener rows along the fuselage lap joints
[0.62, PI-0.62, 1.32, PI-1.32].forEach(t => { for(let x=-10.5; x<11.2; x+=0.34){
  const c = F.pt(x, t, 0.03); if(insideBody(HUMP, c) || hitRes(x-0.1,x+0.1,t-0.05,t+0.05)) continue;
  const g = mount(F, x, t, 0.012); add(cyl(0.026,0.028,0.024,6), metal, 0, 0.01, 0, g); } });
// nacelle louvres, both sides, aft of the cowl
ENG.forEach(N => [0.15, PI-0.15].forEach(t => { for(let k=0;k<6;k++){
  const x = N.xF - 3.0 - k*0.2, p = N.pt(x, t, 0.012), n = N.nrm(x, t);
  alignY(add(box(0.07, 0.04, 0.34, 0.01), darkSk, p.x, p.y, p.z), n); } }));
// windshield frame bars
{
  const n = 6, t0 = 0.66, t1 = PI-0.66, step = (t1-t0)/n;
  for(let i=0;i<=n;i++){ const t = t0 + i*step; rod(F.pt(12.74, t, 0.035), F.pt(13.2, t, 0.035), 0.022, darkSk, 5); }
  rod(F.pt(13.2, t0, 0.035), F.pt(13.2, PI/2, 0.035), 0.02, darkSk, 5); rod(F.pt(13.2, PI/2, 0.035), F.pt(13.2, t1, 0.035), 0.02, darkSk, 5);
  rod(F.pt(12.74, t0, 0.035), F.pt(12.74, PI/2, 0.035), 0.02, darkSk, 5); rod(F.pt(12.74, PI/2, 0.035), F.pt(12.74, t1, 0.035), 0.02, darkSk, 5);
}
// prop blade de-ice boots
ENG.forEach(N => { for(let k=0;k<6;k++){
  const ph = k*PI/3 + 0.26 + (N.sd>0?0:0.2), er = V3(0, Math.cos(ph), Math.sin(ph));
  const a = V3(N.xF+0.33, N.yA, N.zE).addScaledVector(er, 0.62), b = V3(N.xF+0.33, N.yA, N.zE).addScaledVector(er, 0.9);
  rod(a, b, 0.05, blackM, 8); } });
// extra antennas on the belly and spine
[[9.4,-PI/2+0.3,0.2,0.16],[9.4,-PI/2-0.3,0.2,0.16],[8.0,-PI/2,0.15,0.3],[-1.0,-PI/2+0.25,0.22,0.18],[-1.0,-PI/2-0.25,0.22,0.18],[5.0,-PI/2,0.28,0.2],[-8.2,PI/2,0.2,0.16],[11.4,PI/2-0.35,0.16,0.14]]
  .forEach(([x,t,h,l]) => blade(F, x, t, h, l));
[[4.2,-PI/2+0.35],[2.2,-PI/2-0.35],[7.0,-PI/2+0.3]].forEach(([x,t]) => { const g = mount(F, x, t, 0);
  add(cyl(0.05,0.07,0.04,8), metal, 0, 0.02, 0, g); add(cyl(0.012,0.018,0.7,6), blackM, 0, 0.37, 0, g); });
// tank access panels and nose cones
[1,-1].forEach(sd => { const zt = 7.45, z = sd*zt, yb = W.yc(zt) - W.th(zt)*0.48, yc = yb-0.95;
  [0.4, -0.4].forEach(x => { const p = V3(x, yc - 0.6, z); add(box(0.5, 0.03, 0.3, 0.01), skinC, p.x, p.y+0.01, p.z); });
  add(cyl(0.05,0.05,0.1,8), metal, -3.28, yc, z).rotation.z = PI/2;
});
}});
