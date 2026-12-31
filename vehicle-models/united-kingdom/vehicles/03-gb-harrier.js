// Harrier GR9: 14.1 m long, 9.25 m span, 3.55 m high, in the hover with all four nozzles swung down. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// NOZZLE EXIT CENTRES (x, y, z): front (1.68, 1.16, +1.29 / -1.29), rear (-0.66, 1.16, +1.07 / -1.07); jets leave 80 degrees below the horizontal, pointing aft: direction (-0.17, -0.98, 0)
// WEAPON POINTS: rocket pod noses (0.01, 1.29, +3.30 / -3.30); bomb noses (1.11, 1.60, +1.72 / -1.72); missile noses (-0.19, 1.39, +4.08 / -4.08)
registerVehicle({ id:'gb-harrier', name:'Harrier GR9', nation:'United Kingdom', role:'Jump jet — hovers, rocket pods and bombs', build(K){
const XN = 7.06, X = s => XN - s;
const SKIN = 0x474e54, SKINL = 0x50575d, SKIND = 0x3a4046, RAM = 0x40464c, SEAM = 0x22262a, FAST = 0x3c4248, GLASS = 0x191f25;
const {THREE, add, box, cyl, group, paint, M, mats, root} = K;
const PI = Math.PI, V3 = (x,y,z) => new THREE.Vector3(x,y,z), lerp = (a,b,t) => a + (b-a)*t, cl01 = t => Math.min(1, Math.max(0, t));
const team = mats.team, lamp = mats.lamp;

// ---------------- maths and surface helpers ----------------
function pchip(pts){
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), n = xs.length, d = [], m = [];
  for(let i=0;i<n-1;i++) d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
  m[0] = d[0]; m[n-1] = d[n-2];
  for(let i=1;i<n-1;i++){
    if(d[i-1]*d[i] <= 0) m[i] = 0;
    else { const h0 = xs[i]-xs[i-1], h1 = xs[i+1]-xs[i], w1 = 2*h1+h0, w2 = h1+2*h0; m[i] = (w1+w2)/(w1/d[i-1]+w2/d[i]); }
  }
  return x => {
    if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
    let i = 0; while(x > xs[i+1]) i++;
    const h = xs[i+1]-xs[i], t = (x-xs[i])/h, t2 = t*t, t3 = t2*t;
    return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h*m[i+1];
  };
}
function plin(pts){ return x => { if(x <= pts[0][0]) return pts[0][1]; for(let i=1;i<pts.length;i++) if(x <= pts[i][0]) return lerp(pts[i-1][1], pts[i][1], (x-pts[i-1][0])/(pts[i][0]-pts[i-1][0])); return pts[pts.length-1][1]; }; }
function geom(pos, uv, idx){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// smooth skin through rings of points. hard = ring indices with a crease; normals always face outward (or inward for ducts)
function loft(rings, o={}){
  const Mn = rings[0].length, hard = o.hard||[], closed = o.closed!==false, pos = [], uv = [], idx = [], col = []; let c = 0;
  for(let j=0;j<Mn;j++){ if(hard.includes(j)){ col.push([c,c+1]); c += 2; } else { col.push([c,c]); c++; } }
  const put = p => { pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3); };
  rings.forEach(r => r.forEach((p,j) => { put(p); if(col[j][0]!==col[j][1]) put(p); }));
  const at = i => V3(pos[i*3],pos[i*3+1],pos[i*3+2]);
  const ctr = rings.map(r => r.reduce((a,p) => a.add(p), V3(0,0,0)).multiplyScalar(1/Mn));
  let sgn = 0;
  for(let i=0;i<rings.length-1;i++) for(let j=0;j<(closed?Mn:Mn-1);j++){
    const k = (j+1)%Mn, a = i*c+col[j][1], b = i*c+col[k][0], d = (i+1)*c+col[j][1], e = (i+1)*c+col[k][0];
    idx.push(a,b,d, b,e,d);
    const A = at(a), n = at(b).sub(A).cross(at(d).sub(A)); sgn += n.dot(A.sub(ctr[i]));
  }
  const flip = (sgn < 0) !== !!o.inward; if(flip) for(let i=0;i<idx.length;i+=3){ const t = idx[i]; idx[i] = idx[i+1]; idx[i+1] = t; }
  const cap = (r, cc, dir) => { const b = pos.length/3; r.forEach(put); put(cc); const n = r[1].clone().sub(r[0]).cross(cc.clone().sub(r[0])), f = n.dot(dir) < 0;
    for(let j=0;j<Mn;j++){ const k = (j+1)%Mn; f ? idx.push(b+k,b+j,b+Mn) : idx.push(b+j,b+k,b+Mn); } };
  const L = rings.length-1, s = o.inward ? -1 : 1;
  if(o.cap0) cap(rings[0], ctr[0], ctr[0].clone().sub(ctr[1]).multiplyScalar(s));
  if(o.cap1) cap(rings[L], ctr[L], ctr[L].clone().sub(ctr[L-1]).multiplyScalar(s));
  return geom(pos, uv, idx);
}
const _m4 = new THREE.Matrix4();
function orient(m, P, N, D){ const n = N.clone().normalize(), x = D.clone().sub(n.clone().multiplyScalar(D.dot(n))).normalize(); _m4.makeBasis(x, n, V3(0,0,0).crossVectors(x,n)); m.quaternion.setFromRotationMatrix(_m4); m.position.copy(P); return m; }
// a parametric skin: point function and rough outward direction
function surface(pt, out){ const e = 2e-3;
  return { pt, nrm(a,b){ const da = pt(a+e,b).sub(pt(a-e,b)), db = pt(a,b+e).sub(pt(a,b-e)), n = da.cross(db).normalize(); if(n.dot(out(a,b)) < 0) n.negate(); return n; } }; }
function stick(geo, mat, S, a, b, lift=0, D=null){ const N = S.nrm(a,b); return orient(add(geo,mat), S.pt(a,b).addScaledVector(N,lift), N, D || S.pt(a-0.05,b).sub(S.pt(a,b))); }
// flat ribbon lying on a skin along a parameter polyline (panel joints, stripes): one mesh for the whole run
function line(S, P, mat=seamM, w=0.015, lift=0.011, step=0.22){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<P.length-1;i++){
    const A = S.pt(...P[i]), B = S.pt(...P[i+1]), n = Math.max(1, Math.ceil(A.distanceTo(B)/step)), b0 = pos.length/3;
    for(let j=0;j<=n;j++){ const t = j/n, q = [lerp(P[i][0],P[i+1][0],t), lerp(P[i][1],P[i+1][1],t)], p = S.pt(...q), N = S.nrm(...q);
      const d = 0.02, D = S.pt(lerp(P[i][0],P[i+1][0],t+d), lerp(P[i][1],P[i+1][1],t+d)).sub(S.pt(lerp(P[i][0],P[i+1][0],t-d), lerp(P[i][1],P[i+1][1],t-d))).normalize();
      const T = V3(0,0,0).crossVectors(N,D).normalize(), ex = j===0 ? -w*0.45 : j===n ? w*0.45 : 0; p.addScaledVector(N,lift).addScaledVector(D,ex);
      [1,-1].forEach(k => { pos.push(p.x+T.x*k*w/2, p.y+T.y*k*w/2, p.z+T.z*k*w/2); uv.push(p.x*0.5, p.y*0.5+p.z*0.3); });
      if(j<n){ const a = b0+j*2; idx.push(a,a+2,a+1, a+1,a+2,a+3); } }
  }
  const g = geom(pos,uv,idx); fixUp(g, S, P); return add(g, mat);
}
function fixUp(g, S, P){ const n = g.attributes.normal, N = S.nrm((P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2); let s = 0; const k = Math.min(n.count, 6); for(let i=0;i<k;i++) s += n.getX(i)*N.x+n.getY(i)*N.y+n.getZ(i)*N.z;
  if(s < 0){ const ix = g.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i]; ix[i] = ix[i+1]; ix[i+1] = t; } g.computeVertexNormals(); } }
// conforming skin patch between four parameter corners
function patch(S, q, mat, lift=0.008, na=8, nb=9, pw=1){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=na;i++) for(let j=0;j<=nb;j++){ const u = Math.pow(i/na,pw), v = j/nb, a = lerp(lerp(q[0][0],q[1][0],u), lerp(q[3][0],q[2][0],u), v), b = lerp(lerp(q[0][1],q[1][1],u), lerp(q[3][1],q[2][1],u), v);
    const p = S.pt(a,b).addScaledVector(S.nrm(a,b),lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3);
    if(i<na && j<nb){ const k = i*(nb+1)+j; idx.push(k,k+nb+1,k+1, k+1,k+nb+1,k+nb+2); } }
  const g = geom(pos,uv,idx); fixUp(g, S, [q[0],q[2]]); return add(g, mat);
}
const rectQ = (a0,b0,a1,b1) => [[a0,b0],[a1,b0],[a1,b1],[a0,b1]];
// chordwise band trimmed exactly to the leading and trailing edges
const band = (S, b, w, mat=team) => patch(S, rectQ(0.004,b-w/2,0.992,b+w/2), mat, 0.0125, 16, 3, 2);
const loop = (S, q, mat, w) => line(S, [...q, q[0]], mat, w);
function panel(S, a0,b0,a1,b1, mat){ const q = rectQ(a0,b0,a1,b1); if(mat) patch(S, q, mat); loop(S, q); }
// a row of flush fastener heads as one mesh
function rivets(S, p0, p1, n, r=0.009){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.011), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
    for(let j=0;j<6;j++){ const c = Math.cos(j*PI/3)*r, s = Math.sin(j*PI/3)*r; pos.push(P.x+T.x*c+B.x*s, P.y+T.y*c+B.y*s, P.z+T.z*c+B.z*s); uv.push(0,0); }
    for(let j=1;j<5;j++) idx.push(k,k+j,k+j+1); }
  return add(geom(pos,uv,idx), fastM);
}
function rod(a, b, r, mat, seg=10, r2=r){ const d = b.clone().sub(a), m = add(cyl(r2,r,d.length(),seg), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m; }
function lathe(prof, seg=32){ return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0],p[1])), seg); }

// ---------------- paint ----------------
const smooth = {flatShading:false};
const seamM  = M(SEAM, {flatShading:false, roughness:0.85});
const gapM   = M(0x24272a, {flatShading:false, roughness:0.9});
const fastM  = M(FAST, smooth);
const skin   = paint(SKIN, {flatShading:false, roughness:0.62});
const skinL  = paint(SKINL, {flatShading:false, roughness:0.62});
const skinD  = paint(SKIND, {flatShading:false, roughness:0.66});
const ramM   = paint(RAM, {flatShading:false, roughness:0.7});
const glassM = M(GLASS, {flatShading:false, roughness:0.16, metalness:0.45});
const glassD = M(0x18222a, {flatShading:false, roughness:0.15, metalness:0.4});
const frameM = paint(SKIND, {flatShading:false});
const white  = M(0xb9bcbc, {flatShading:false, roughness:0.5}), whiteD = M(0x8d9192, {flatShading:false, roughness:0.55});
const chrome = M(0xc9cccd, {flatShading:false, roughness:0.22, metalness:0.7});
const steel  = M(0x55595c, {flatShading:false, roughness:0.5, metalness:0.4});
const tyreM  = M(0x1d1d1d, {flatShading:false, roughness:0.92}), grooveM = M(0x0d0d0d, smooth);
const darkM  = M(0x15171a, {flatShading:false, roughness:0.95}), ductM = M(0x3b4045, {flatShading:false, roughness:0.85});
const bayM   = M(0x767b74, {flatShading:false, roughness:0.8});
const nozM   = M(0x4e4e4d, {flatShading:false, roughness:0.45, metalness:0.55}), nozL = M(0x626160, {flatShading:false, roughness:0.4, metalness:0.55}), nozD = M(0x221f1c, {flatShading:false, roughness:0.85}), burnt = M(0x383736, {flatShading:false, roughness:0.7, metalness:0.3});
const redL = M(0xa8281e, {flatShading:false, roughness:0.35}), grnL = M(0x1f7a3c, {flatShading:false, roughness:0.35}), slime = M(0xa9ad8a, smooth);

const stations = (a,b,st) => { const n = Math.max(1,Math.round((b-a)/st)); return Array.from({length:n+1}, (_,i) => a+(b-a)*i/n); };

// ---------------- lifting surfaces: piecewise plan view, thin rounded aerofoil ----------------
const tL = [0,0.006,0.02,0.05,0.1,0.18,0.28,0.4,0.52,0.64,0.76,0.88,1], foil = t => Math.min(1, 2.6*Math.sqrt(Math.max(t,0))*(1-t)) + 0.05*t;
// o.O origin, B span direction, C thickness direction; le/te/th lists over span b; t0/t1 = chord fractions where the solid starts and stops (cut-outs, elevons)
function lifting(o){
  const le = plin(o.le), te = plin(o.te), T = plin(o.th), B = o.B.clone().normalize(), C = o.C.clone().normalize(), b0 = o.b0===undefined ? o.le[0][0] : o.b0, b1 = o.b1===undefined ? o.le[o.le.length-1][0] : o.b1, t0 = o.t0||(() => 0), t1 = o.t1||(() => 1);
  const pt = (t,b,k) => { const p = o.O.clone().addScaledVector(B,b).addScaledVector(C, k*T(b)*0.5*foil(t)); p.x -= lerp(le(b),te(b),t); return p; };
  const bs = new Set(o.le.concat(o.te,o.th,(o.cuts||[]).map(b => [b])).map(p => p[0]).filter(b => b>=b0 && b<=b1)); for(let i=0;i<=(o.n||10);i++) bs.add(lerp(b0,b1,i/(o.n||10)));
  const list = [...bs].sort((a,b) => a-b).filter((b,i,a) => i===0 || b-a[i-1] > 0.004), blunt = !!o.t0;
  const rings = list.map(b => { const tt = tL.map(t => lerp(t0(b),t1(b),t)), r = tt.map(t => pt(t,b,1)); for(let i=tL.length-1;i>=(blunt?0:1);i--) r.push(pt(tt[i],b,-1)); return r; });
  const n = tL.length, mesh = add(loft(rings, {hard:blunt?[0,n-1,n,2*n-1]:[n-1,n], cap0:true, cap1:true}), o.mat||skin); mesh.name = o.name||'surface';
  return {mesh, pt, le, te, b0, b1, top: surface((t,b) => pt(t,b,1), () => C), bot: surface((t,b) => pt(t,b,-1), () => C.clone().negate()), f: (s,b) => (s-le(b))/(te(b)-le(b))};
}
// edge treatment band, control surface gaps, spar joints and dischargers shared by all thin surfaces
function edgeBand(S, W, w, mat, b0=W.b0, b1=W.b1){ const n = 10; for(let i=0;i<1;i++){ const P = []; for(let j=0;j<=n;j++){ const b = lerp(b0,b1,j/n); P.push([w/(W.te(b)-W.le(b)), b]); } line(S, P); 
  const g = [], uv = [], idx = []; P.forEach(([t,b],j) => { for(let k=0;k<=4;k++){ const tt = 0.004+(t-0.004)*k/4*k/4, p = S.pt(tt,b).addScaledVector(S.nrm(Math.max(tt,0.006),b),0.0075); g.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3,p.y*0.5); if(j<n && k<4){ const a = j*5+k; idx.push(a,a+5,a+1,a+1,a+5,a+6); } } });
  const G = geom(g,uv,idx); const nn = G.attributes.normal, N = S.nrm(P[2][0]*0.5,P[2][1]); if(nn.getX(12)*N.x+nn.getY(12)*N.y+nn.getZ(12)*N.z < 0){ const ix = G.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i]; ix[i]=ix[i+1]; ix[i+1]=t; } G.computeVertexNormals(); } add(G, mat); } }
function wick(W, b, L=0.16){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.006, gapM, 5); }

// ---------------- undercarriage ----------------
function wheel(x, R, z, W, sd, bolts){
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=6;i++){ const a = -PI/2+PI/2*i/6; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=6;i++){ const a = PI/2*i/6; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,32), tyreM, x, R, z); t.rotation.x = PI/2; t.name = 'tyre';
  [-0.22,0,0.22].forEach(k => add(new THREE.TorusGeometry(R-0.003,0.006,5,36), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.85],[0,e*0.88]],24), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.012,0.012,0.02,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.015,10), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.47); h.rotation.x = PI/2; }
}
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.8,r*0.8,0.11,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
// door panel with toothed ends hanging from a hinge line (along x), P = hinge centre
function door(P, L, H, tilt, teeth, th=0.03){
  const q = teeth ? [] : [[L/2,0],[L/2-0.05,-H],[-L/2+0.05,-H],[-L/2,0]]; if(teeth) { for(let j=0;j<=2*teeth;j++) q.push([L/2-(j%2)*0.07, -H*j/(2*teeth)]); for(let j=2*teeth;j>=0;j--) q.push([-L/2+(j%2)*0.07, -H*j/(2*teeth)]); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(q.map(p => new THREE.Vector2(p[0],p[1]))), {depth:th, bevelEnabled:false}); g.translate(0,0,-th/2);
  const m = add(g, skin, P.x, P.y, P.z); m.rotation.x = tilt; m.name = 'gearDoor';
  const side = P.z >= 0 ? -1 : 1, off = V3(0,0,side*(th/2+0.004)).applyAxisAngle(V3(1,0,0),tilt), dn = V3(0,-1,0).applyAxisAngle(V3(1,0,0),tilt);
  const inn = add(box(L-0.22,H-0.12,0.012,0), bayM); inn.position.copy(P).addScaledVector(dn,H/2).add(off); inn.rotation.x = tilt;
  [-0.32,0,0.32].forEach(k => { const r = add(box(0.03,H-0.14,0.03,0), whiteD); r.position.copy(P).addScaledVector(dn,H/2).addScaledVector(off,1.3); r.position.x += k*L; r.rotation.x = tilt; const h = add(box(0.08,0.09,0.06,0.01), steel); h.position.copy(P); h.position.x += k*L; });
}
function noseGear(s, R, W, twin, yTop, fwd){
  const x = X(s), d = twin ? W/2+0.07 : 0;
  if(twin) [1,-1].forEach(k => wheel(x, R, k*d, W, k, 7)); else wheel(x, R, 0, W, 1, 7);
  const ax = add(cyl(0.04,0.04,twin?0.3:W+0.16,12), white, x, R, 0); ax.rotation.x = PI/2;
  if(twin) rod(V3(x,R-0.05,0), V3(x,R+0.45,0), 0.05, chrome, 14); else { [1,-1].forEach(k => { rod(V3(x,R,k*(W/2+0.05)), V3(x,R*2+0.05,k*(W/2+0.04)), 0.032, white, 10); }); add(box(0.13,0.09,W+0.17,0.02), white, x, R*2+0.07, 0); rod(V3(x,R*2+0.08,0), V3(x,R*2+0.35,0), 0.05, chrome, 14); }
  const y1 = twin ? R+0.36 : R*2+0.2; rod(V3(x,y1,0), V3(x,yTop,0), 0.07, white, 16).name = 'noseLeg'; rod(V3(x,y1,0), V3(x,y1+0.08,0), 0.088, whiteD, 16);
  links(x-0.07, y1+0.06, twin?R+0.05:R*2+0.08, 0, -0.14, 0.018);
  [1,-1].forEach(k => { const t = add(cyl(0.03,0.03,0.12,10), steel, x+0.02, y1+0.14, k*0.085); t.rotation.z = PI/2; rod(V3(x+0.05,yTop,k*0.03), V3(x+0.075,y1,k*0.03), 0.007, gapM, 5); });
  rod(V3(x,y1+0.2,0), V3(x+fwd,yTop+0.03,0), 0.032, white, 10); rod(V3(x,y1+0.3,0.05), V3(x-0.4,yTop+0.02,0.05), 0.024, whiteD, 8);
  add(box(0.05,0.05,0.24,0.01), whiteD, x+0.09, y1+0.24, 0); [-0.085,0.085].forEach(z => { const h = add(cyl(0.05,0.035,0.06,16), steel, x+0.13, y1+0.24, z); h.rotation.z = -PI/2; const l = add(cyl(0.043,0.043,0.012,16), lamp, x+0.162, y1+0.24, z); l.rotation.z = PI/2; });
}
// dark wheel well on a skin with ribs, pipework and a pale rim
function well(S, a0, b0, a1, b1, ribs){ patch(S, rectQ(a0,b0,a1,b1), darkM, 0.008, 10, 6); loop(S, rectQ(a0,b0,a1,b1), whiteD, 0.03);
  for(let i=1;i<ribs;i++) line(S, [[lerp(a0,a1,i/ribs),b0],[lerp(a0,a1,i/ribs),b1]], ductM, 0.035, 0.012); [0.3,0.62].forEach(k => line(S, [[a0,lerp(b0,b1,k)],[a1,lerp(b0,b1,k)]], bayM, 0.018, 0.016)); }

function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
// faceted sensor window with frame
function sensor(S, a, b, r=0.07){ stick(cyl(r*1.35,r*1.4,0.014,6), skinD, S, a, b, 0.005); stick(cyl(r,r,0.012,6), glassD, S, a, b, 0.012); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
// flat bulkhead across a ring of any outline
function bulkhead(r, mat, fwd){ const f = THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(p.z,p.y)), []), pos = [], uv = [], idx = []; r.forEach(p => { pos.push(p.x,p.y,p.z); uv.push(p.z,p.y); });
  f.forEach(t => { const a = r[t[0]], n = r[t[1]].clone().sub(a).cross(r[t[2]].clone().sub(a)); (n.x > 0) === !!fwd ? idx.push(...t) : idx.push(t[0],t[2],t[1]); }); return add(geom(pos,uv,idx), mat); }
// tube with elliptical section: list of [s, y, z, half width, half height, exponent]
function pod(T, mat, sd=1, seg=28, caps=true){ const c = [1,2,3,4,5].map(k => pchip(T.map(r => [r[0], r[k]===undefined?2:r[k]]))), pt = (s,a) => { const e = 2/c[4](s), C = Math.cos(a), S = Math.sin(a); return V3(X(s), c[0](s)+c[3](s)*Math.sign(C)*Math.pow(Math.abs(C),e), sd*(c[1](s)+c[2](s)*Math.sign(S)*Math.pow(Math.abs(S),e))); };
  const st = stations(T[0][0], T[T.length-1][0], 0.2); const m = add(loft(st.map(s => Array.from({length:seg},(_,i) => pt(s,2*PI*i/seg))), {cap0:caps, cap1:caps}), mat);
  const S = surface(pt, (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))); S.mesh = m; return S; }
// everything built by f becomes one mesh per paint (rows of tiny parts, stores, tailplanes)
function pack(f, name, part){
  const n = root.children.length; f(); const kids = root.children.slice(n), by = new Map();
  const walk = o => { if(o.isMesh){ if(!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); } o.children.forEach(walk); };
  kids.forEach(o => { o.updateMatrixWorld(true); walk(o); }); kids.forEach(o => root.remove(o)); const out = [];
  by.forEach((L, mat) => { const P = [], N = [], U = [], nm = new THREE.Matrix3(), v = new THREE.Vector3();
    L.forEach(m => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv; nm.getNormalMatrix(m.matrixWorld);
      for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld); P.push(v.x,v.y,v.z); v.fromBufferAttribute(q,i).applyMatrix3(nm).normalize(); N.push(v.x,v.y,v.z); u ? U.push(u.getX(i),u.getY(i)) : U.push(0,0); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2));
    const m = add(g, mat); m.name = name||''; if(part) m.userData.part = part; out.push(m); });
  return out;
}
function tag(f, part){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.userData.part = part; if(!m.name) m.name = part; }); }
const SEG = {1:[[0.2,1.6],[0.6,2],[0.6,0]], 6:[[1,1.8],[0.7,2],[0.2,2],[0,1.6],[0,0.3],[0.25,0],[0.75,0],[1,0.3],[1,0.8],[0.75,1.1],[0,1]], 8:[[0.2,1.1],[0,1.4],[0,1.8],[0.25,2],[0.75,2],[1,1.8],[1,1.4],[0.8,1.1],[0.2,1.1],[0,0.8],[0,0.3],[0.25,0],[0.75,0],[1,0.3],[1,0.8],[0.8,1.1]], 0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }

// ---------------- stores ----------------
const MW = M(0x9fa3a3, {flatShading:false, roughness:0.55}), MD = M(0x666b6d, {flatShading:false, roughness:0.6}), pylM = paint(SKIND, {flatShading:false, roughness:0.66});
const alongX = (g, mat, x, y, z) => { const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; };
function finSet(x, y, z, n, a0, r, pts, th, mat){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); for(let i=0;i<n;i++){ const a = a0+2*PI*i/n, g = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false}); g.translate(0,r,-th/2); g.rotateX(a); add(g, mat, x, y, z); } }
// thin pylon with launch rail: x = middle, yt = skin it hangs from, yb = rail underside
function pylon(x, z, L, yt, yb, rail=1.25){ const h = yt-yb, g = new THREE.ExtrudeGeometry(new THREE.Shape([[L*0.42,h+0.06],[L*0.52,h*0.35],[L*0.5,0.07],[-L*0.5,0.07],[-L*0.46,h*0.5],[-L*0.36,h+0.06]].map(p => new THREE.Vector2(p[0],p[1]))), {depth:0.05, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.015, bevelSegments:1}); g.translate(0,0,-0.025); add(g, pylM, x, yb, z);
  add(box(L*rail,0.075,0.09,0.02), MD, x, yb+0.0375, z); [0.35,-0.05,-0.42].forEach(k => add(box(0.05,0.06,0.05,0), steel, x+k*L, yb-0.01, z)); [0.25,-0.25].forEach(k => add(box(0.012,h*0.6,0.106,0), seamM, x+k*L, yb+h*0.5, z)); }

// ================= BLENDED HULL =================
// Each cross-section is the smooth union of superellipses (fuselage, one intake duct per side, wing-root deck), read out as radius over angle:
// a = 0 is the top, +PI/2 the right side, PI the keel, negative angles the left side. C(s), I(s), D(s) return {z,y,w,ht,hb,n} or null.
function edist(p, z, y){ const dz = Math.abs(Math.abs(z)-p.z), dy = y-p.y, h = dy > 0 ? p.ht : p.hb, ay = Math.abs(dy), n = p.n, u = Math.pow(dz/p.w,n)+Math.pow(ay/h,n); if(u < 1e-6) return -Math.min(p.w,h);
  const F = Math.pow(u,1/n), gz = Math.pow(dz/p.w,n-1)/p.w, gy = Math.pow(ay/h,n-1)/h; return (F-1)/(Math.pow(F,1-n)*Math.hypot(gz,gy)); }
const smin = (a,b,k) => { const h = Math.max(k-Math.abs(a-b),0)/k; return Math.min(a,b)-h*h*k/4; };
// radius table with smooth (cubic) read-out; section(s) -> list of [shape, blend width]
function radii(s0, s1, ds, yc, section){
  const ns = Math.ceil((s1-s0)/ds), na = 120, G = [];
  for(let i=0;i<=ns;i++){ const s = lerp(s0,s1,i/ns), P = section(s), y0 = yc(s), row = new Float64Array(na+1);
    for(let j=0;j<=na;j++){ const a = PI*j/na, sa = Math.sin(a), ca = Math.cos(a), f = r => { let d = 9; P.forEach(([p,k],m) => { const e = edist(p, r*sa, y0+r*ca); d = m ? smin(d,e,k) : e; }); return d; };
      let r = 1.9; const e = Math.max(0.0005, 0.02); while(r > 0.002 && f(r) > 0) r -= Math.min(e, r*0.12+0.0005); let lo = r, hi = r+e; for(let k=0;k<14;k++){ const m = (lo+hi)/2; f(m) > 0 ? hi = m : lo = m; } row[j] = lo; } G.push(row); }
  const cr = (a,b,c,d,t) => b+0.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  return (s,a) => { a = Math.abs(a); if(a > PI) a = 2*PI-a; const u = Math.min(ns, Math.max(0,(s-s0)/(s1-s0)*ns)), i = Math.min(ns-1,Math.floor(u)), t = u-i, v = a/PI*na, j = Math.min(na-1,Math.floor(v)), w = v-j;
    const J = k => k < 0 ? -k : k > na ? 2*na-k : k, R = k => { const g = G[Math.max(0,Math.min(ns,k))]; return cr(g[J(j-1)],g[j],g[j+1],g[J(j+2)],w); }; return Math.max(0.001, cr(R(i-1),R(i),R(i+1),R(i+2),t)); };
}
const hullPt = (R, yc, shift) => (s,a,d=0) => { const r = R(s,a)-d, z = r*Math.sin(a), y = yc(s)+r*Math.cos(a); return V3(X(s+(shift?shift(s,a,y):0)), y, z); };
const hullSkin = pt => surface((s,a) => pt(s,a), (s,a) => V3(0,Math.cos(a),Math.sin(a)));
// angle list from top to keel, denser near the given angles
function angles(n, peaks){ const W = [0], N = 720; for(let i=0;i<N;i++){ const a = PI*(i+0.5)/N; let w = 1; peaks.forEach(([c,s,k]) => w += k*Math.exp(-(((a-c)/s)**2))); W.push(W[i]+w); } const r = []; let k = 0; for(let i=0;i<=n;i++){ const t = W[N]*i/n; while(k < N-1 && W[k+1] < t) k++; r.push(PI*(k+(t-W[k])/(W[k+1]-W[k]))/N); } return r; }
// skins from a0 to a1 (upper and lower halves painted apart), both sides
function hullPart(pt, st, A, split, name, m0, m1){ const up = A.filter(a => a <= split+1e-6), dn = A.filter(a => a >= split-1e-6); up[up.length-1] = split; dn[0] = split;
  const U = up.slice(1).map(a => -a).reverse().concat(up), D = dn.concat(dn.slice(0,-1).map(a => 2*PI-a).reverse());
  add(loft(st.map(s => U.map(a => pt(s,a))), {closed:false}), m0).name = name; add(loft(st.map(s => D.map(a => pt(s,a > PI ? a-2*PI : a))), {closed:false}), m1).name = name; }
const ringOf = (A,f) => A.concat(A.slice(1,-1).map(a => -a).reverse()).map(f);
// height of the upper skin at distance z from the centre
const skinY = pt => (s,z) => { let lo = 0, hi = PI/2; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).z < z ? lo = m : hi = m; } return pt(s,(lo+hi)/2).y; };
// angle on the hull for a given height (side) or distance out (top / bottom)
const angAtY = (pt,s,y,a0=0,a1=PI) => { let lo = a0, hi = a1; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).y > y ? lo = m : hi = m; } return (lo+hi)/2; };
const topA = (pt,s,z) => { let lo = 0, hi = PI/2; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).z < z ? lo = m : hi = m; } return (lo+hi)/2; };
const botA = (pt,s,z) => { let lo = PI/2, hi = PI; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).z > z ? lo = m : hi = m; } return (lo+hi)/2; };

// ---------------- canopy: tinted bubble standing on the hull ----------------
function canopy(c, topY){
  const pt = (s,q) => { const w = c.w(s), yb = topY(s,w)-0.03, yt = c.top(s), a = (1-q)*PI/2, cs = Math.cos(a), sn = Math.max(0,Math.sin(a)); return V3(X(s), yb+(yt-yb)*Math.pow(sn,0.92), w*Math.sign(cs)*Math.pow(Math.abs(cs),0.92)); };
  const st = stations(0,1,1/26).map(t => lerp(c.s0,c.s1,Math.pow(t,1.3)));
  add(loft(st.map(s => Array.from({length:29},(_,i) => pt(s,-1+i/14))), {closed:false}), glassM).name = 'canopy';
  const S = surface(pt, (s,q) => V3(0.1,1,1.2*q));
  [1,-1].forEach(k => line(S, stations(c.s0+0.1,c.s1-0.04,0.2).map(s => [s,k*0.94]), frameM, c.sill||0.06, 0.006));
  const arch = (s,w,m) => line(S, stations(-0.93,0.93,0.155).map(q => [s,q]), m, w, 0.013, 0.05);
  arch(c.s1-0.05, 0.09, frameM); c.bows.forEach(([s,w]) => arch(s, w, frameM)); (c.cord||[]).forEach(s => arch(s, 0.012, gapM));
  return S;
}
// paint shapes
const shape = (s,b,o) => noise(s/2.6+o, b/1.7+3.3, o*1.7, true)*0.75+noise(s/1.05+o*3, b/0.95+9, 4.5, true)*0.25;
const id = (s,b) => [s,b];


const under = paint(0x4b5258, {flatShading:false, roughness:0.62}), diel = paint(0x2b2f33, {flatShading:false, roughness:0.6}), stencil = paint(0x8d9397, {flatShading:false, roughness:0.6});
const bombM = paint(0x4d5543, {flatShading:false, roughness:0.7}), podM = paint(0x878b8a, {flatShading:false, roughness:0.6}), podD = paint(0x4e5355, {flatShading:false, roughness:0.65});
// ================= BODY: short nose, big half-round cheeks, slim tail boom =================
const NOSE = 0.10, LIP = 3.72, JOIN = 5.6, END = 13.75;
const yc = pchip([[0.1,1.66],[1,1.70],[2.5,1.76],[5,1.78],[8,1.80],[10,1.98],[12,2.12],[13.75,2.18]]);
const cw = pchip([[0.1,0.10],[0.2,0.145],[0.5,0.24],[1.0,0.35],[1.7,0.44],[2.6,0.50],[3.8,0.53],[5.5,0.62],[8,0.62],[9.3,0.50],[10.6,0.36],[12,0.24],[13.2,0.14],[13.75,0.08]]);
const ct = pchip([[0.1,0.10],[0.2,0.14],[0.5,0.21],[1.0,0.31],[1.7,0.42],[2.6,0.50],[3.8,0.58],[5.5,0.66],[8,0.64],[9.3,0.52],[10.6,0.36],[12,0.23],[13.2,0.14],[13.75,0.08]]);
const cb = pchip([[0.1,0.10],[0.2,0.16],[0.5,0.27],[1.0,0.40],[1.7,0.53],[2.6,0.64],[3.8,0.70],[5.5,0.74],[7.6,0.74],[9.0,0.66],[10.2,0.46],[12,0.25],[13.2,0.14],[13.75,0.08]]);
const cn = pchip([[0.1,2.0],[1,2.15],[3,2.5],[6,2.9],[9,2.7],[13.75,2.1]]);
const Iz = pchip([[3.72,0.40],[5,0.40],[7,0.34],[9,0.20],[10.5,0.0],[13.75,0]]), Iw = pchip([[3.72,0.80],[4.1,0.83],[5.2,0.80],[6.6,0.68],[7.8,0.56],[9.2,0.34],[10.5,0.10],[13.75,0.02]]), Ih = pchip([[3.72,0.63],[4.1,0.67],[5.2,0.68],[6.6,0.62],[7.8,0.54],[9.2,0.38],[10.5,0.12],[13.75,0.02]]), Iy = pchip([[3.72,1.76],[6,1.74],[8,1.76],[10,1.95],[13.75,2.18]]);
const YW = 2.36, Dw = pchip([[3.72,0.40],[4.6,0.62],[5.4,0.86],[8.4,0.88],[9.4,0.62],[10.5,0.26],[13.75,0.05]]), Dt = pchip([[3.72,0.05],[4.8,0.14],[5.6,0.20],[8,0.19],[9.4,0.12],[10.5,0.05],[13.75,0.02]]), Dy = pchip([[3.72,2.26],[5,2.34],[8.5,2.34],[13.75,2.2]]);
const Cs = s => ({z:0, y:yc(s), w:cw(s), ht:ct(s), hb:cb(s), n:cn(s)}), Is = s => ({z:Iz(s), y:Iy(s), w:Iw(s), ht:Ih(s), hb:Ih(s), n:2.35}), Ds = s => ({z:0, y:Dy(s), w:Dw(s), ht:Dt(s), hb:Dt(s), n:2.4});
const RC = radii(NOSE, JOIN+0.3, 0.05, yc, s => [[Cs(s),0]]), RU = radii(LIP, END, 0.06, yc, s => [[Cs(s),0],[Is(s),lerp(0.02,0.22,cl01((s-LIP)/3))],[Ds(s),lerp(0.03,0.22,cl01((s-LIP)/2))]]);
const rake = (s,a,y) => 0.14*cl01(1-(s-LIP)/1.2)*cl01((2.3-y)/1.1)*cl01((RU(s,a)-RC(Math.min(s,JOIN),a)-0.02)/0.1);
const FP = hullPt(RC, yc), BP = hullPt(RU, yc, rake), F = hullSkin(FP), Bd = hullSkin(BP), A = angles(64, [[1.0,0.12,3],[2.1,0.12,3]]), SPLIT = 2.2;
const topY = (s,z) => skinY(s < LIP ? FP : BP)(s,z);
hullPart(FP, [0.1,0.13,0.17,0.24,0.34,0.46,0.6].concat(stations(0.75,LIP,0.15)), A, SPLIT, 'forebody', skin, under); hullPart((s,a) => FP(s,a,0.02), stations(LIP,JOIN+0.2,0.2), A, SPLIT, 'forebody', skinD, skinD);
hullPart(BP, stations(LIP+0.10,LIP+1.4,0.1).concat(stations(LIP+1.6,END,0.17)), A, SPLIT, 'body', skin, under);
{ const c = add(new THREE.SphereGeometry(0.10,18,12), glassD, X(0.10), yc(0.1), 0); c.name = 'seeker'; c.scale.set(1.0,1,1); const r = add(new THREE.TorusGeometry(0.105,0.014,8,28), skinD, X(0.115), yc(0.1), 0); r.rotation.y = PI/2; }
// fat rounded lips, ducts running back to the first fan stage
{ const free = (s,a) => cl01((RU(s,a)-RC(Math.min(s,JOIN),a)-0.01)/0.08), duct = (s,d) => ringOf(A, a => BP(s, a, lerp(0.022, d, free(s,a))));
  const lipR = k => ringOf(A, a => { const t = free(LIP,a), g = k*PI, q = BP(LIP+0.10, a, lerp(0.02*k, 0.045*(1-Math.cos(g)), t)); q.x += 0.10*Math.sin(g)*t; return q; });
  add(loft([0,0.12,0.25,0.38,0.5,0.62,0.75,0.88,1].map(lipR)), skinL).name = 'lip'; add(loft([lipR(1), duct(4.0,0.10), duct(4.35,0.11)], {inward:true}), ductM); add(loft([duct(4.35,0.11), duct(4.8,0.12), duct(5.2,0.14)], {inward:true}), darkM); bulkhead(duct(5.2,0.14), darkM, true); }
canopy({ s0:1.30, s1:3.95, w: pchip([[1.3,0.05],[1.5,0.20],[1.85,0.33],[2.4,0.405],[3.0,0.41],[3.5,0.36],[3.95,0.27]]), top: pchip([[1.3,2.06],[1.6,2.34],[2.0,2.62],[2.45,2.80],[2.95,2.86],[3.45,2.83],[3.95,2.72]]), bows:[[1.98,0.07],[3.6,0.05]], cord:[2.75], sill:0.06 }, topY);
const DOR = pod([[3.5,2.30,0,0.24,0.40],[3.95,2.30,0,0.31,0.40],[4.7,2.30,0,0.36,0.37],[6,2.30,0,0.38,0.33],[8,2.28,0,0.34,0.31],[9.6,2.25,0,0.24,0.28],[11,2.24,0,0.15,0.22],[12.2,2.24,0,0.06,0.12]], skin, 1, 28); DOR.mesh.name = 'spine';
// infra-red camera hump on the nose with its square window
const FL = pod([[0.40,1.90,0,0.085,0.07],[0.52,1.92,0,0.11,0.10],[0.9,1.97,0,0.12,0.12],[1.35,2.04,0,0.08,0.10]], skin, 1, 22, true); FL.mesh.name = 'flir'; add(box(0.012,0.10,0.13,0), glassD, X(0.394), 1.90, 0); add(box(0.03,0.13,0.16,0.01), skinD, X(0.412), 1.90, 0);

// ================= WING: thick, swept, drooping towards the tips =================
const AN = 0.195, flat = (y,an) => sd => ({O:V3(XN,y,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd)});
const LE = [[0.45,4.55],[0.72,5.05],[1.0,5.42],[4.3,7.98],[4.55,8.22],[4.68,8.55]], TE = [[0.45,9.30],[1.0,9.38],[2.6,9.36],[4.55,9.24],[4.68,9.15]], TH = [[0.45,0.34],[1.2,0.32],[2.6,0.22],[4.4,0.11],[4.68,0.05]];
const WING = [1,-1].map(sd => lifting({ name:'wing', ...flat(YW+0.16,AN)(sd), n:14, le:LE, te:TE, th:TH }));
const TP = [1,-1].map(sd => { let c; pack(() => { c = lifting({ name:'tailplane', ...flat(2.20,0.27)(sd), n:8, le:[[0.12,11.75],[0.35,12.0],[2.0,13.25],[2.14,13.42],[2.18,13.6]], te:[[0.12,13.55],[0.35,13.62],[2.0,14.02],[2.18,14.04]], th:[[0.12,0.15],[2.18,0.035]] });
  [c.top,c.bot].forEach(S => { edgeBand(S, c, 0.07, ramM, 0.4, 2.05); [0.65,1.1,1.55].forEach(b => { line(S, [[0.08,b],[0.985,b]]); rivets(S, [0.1,b+0.04],[0.95,b+0.04], 14, 0.008); }); line(S, stations(0.35,2.05,0.4).map(b => [0.52,b])); rivets(S, [0.54,0.4],[0.54,2.0], 20, 0.008); }); }, 'tailplane');
  { const p = c.pt(0.5,0.2,0), m = add(cyl(0.14,0.14,0.12,20), skinD, p.x, p.y, p.z); m.rotation.x = PI/2-0.27*sd; } return c; });
const FIN = lifting({ name:'fin', O:V3(XN,2.28,0), B:V3(0,1,0), C:V3(0,0,1), n:12, le:[[-0.12,10.05],[0.02,10.45],[0.18,10.95],[1.12,12.30],[1.22,12.48],[1.27,12.7]], te:[[-0.12,13.25],[0.18,13.38],[1.12,13.72],[1.27,13.72]], th:[[-0.12,0.24],[0.18,0.20],[1.12,0.08],[1.27,0.045]] });
{ const f = lifting({ name:'ventralFin', O:V3(XN,1.95,0), B:V3(0,-1,0), C:V3(0,0,1), n:4, le:[[0,11.2],[0.42,11.75],[0.47,11.9]], te:[[0,12.75],[0.42,12.55],[0.47,12.5]], th:[[0,0.07],[0.47,0.035]] }); [f.top,f.bot].forEach(S => { rivets(S, [0.1,0.2],[0.92,0.2], 12, 0.008); line(S, [[0.08,0.3],[0.95,0.3]]); }); }
// tail sting with the yaw puffer jets and the warning receiver
pod([[13.55,2.18,0,0.10,0.10],[13.8,2.18,0,0.085,0.085],[14.02,2.18,0,0.06,0.06],[14.11,2.18,0,0.025,0.025]], skinD, 1, 20); [1,-1].forEach(sd => { add(box(0.16,0.05,0.03,0.005), darkM, X(13.62), 2.18, sd*0.092); });

// ================= FOUR SWIVELLING NOZZLES, turned 80 degrees down =================
const DIRN = V3(-Math.sin(10*PI/180), -Math.cos(10*PI/180), 0);
function swivel(s, y, z0, sd, r, w, d, hot){
  const mO = hot ? nozM : podM, C0 = V3(X(s), y, z0*sd), Zo = V3(0,0,sd), rb = r*0.98, side = V3(0,0,0).crossVectors(DIRN, Zo).normalize();   // side = fore and aft
  { const q = add(cyl(r*1.16,r*1.22,0.10,32), skinD, C0.x, C0.y, C0.z-0.02*sd); q.rotation.x = PI/2*sd; const t = add(new THREE.TorusGeometry(r*1.06,0.02,8,36), nozL, C0.x, C0.y, C0.z+0.035*sd); for(let i=0;i<14;i++){ const a = i*PI/7, b = add(cyl(0.012,0.012,0.02,6), steel, C0.x+Math.cos(a)*r*1.13, C0.y+Math.sin(a)*r*1.13, C0.z+0.035*sd); b.rotation.x = PI/2; } }
  // elbow: round at the fuselage, turning through a right angle into a flattened rectangular mouth
  const LEN = r*1.72, ringAt = (t, inset) => { let c, u; const n = 40, turn = Math.min(1, t/0.62)*PI/2, Rb = rb*0.92; if(t <= 0.62){ c = C0.clone().addScaledVector(Zo, Rb*Math.sin(turn)).addScaledVector(DIRN, Rb*(1-Math.cos(turn))); } else c = C0.clone().addScaledVector(Zo, Rb).addScaledVector(DIRN, Rb+(t-0.62)/0.38*(LEN-Rb));
    u = Zo.clone().multiplyScalar(Math.sin(turn)).addScaledVector(DIRN, -Math.cos(turn));                          // outer side of the bend
    const k = cl01((t-0.25)/0.6), e = lerp(2, 5, k), a1 = lerp(rb, w/2, k)-inset, b1 = lerp(rb, d/2, k)-inset;
    return Array.from({length:n}, (_, i) => { const a = 2*PI*i/n, cc = Math.cos(a), ss = Math.sin(a), f = x => Math.sign(x)*Math.pow(Math.abs(x), 2/e); return c.clone().addScaledVector(side, a1*f(cc)).addScaledVector(u, b1*f(ss)); }); };
  const T = [0,0.1,0.2,0.3,0.4,0.5,0.62,0.75,0.88,1]; const m = add(loft(T.map(t => ringAt(t,0))), mO); m.name = 'nozzle'; add(loft([ringAt(1,0), ringAt(1,0.022)]), nozL); add(loft([1,0.9,0.78,0.64].map(t => ringAt(t,0.022)), {inward:true}), nozD); add(loft([ringAt(0.70,0.03), ringAt(0.66,0.05)], {cap0:true, cap1:true}), darkM);
  const E = C0.clone().addScaledVector(Zo, rb*0.92).addScaledVector(DIRN, LEN), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, DIRN.clone().negate(), V3(0,0,0).crossVectors(side, DIRN.clone().negate())));
  [-0.17,0.17].forEach(k => { const v = add(box(0.018,0.20,d-0.05,0), nozL, E.x, E.y, E.z); v.quaternion.copy(Q); v.position.addScaledVector(side, k*w).addScaledVector(DIRN,-0.10); }); { const v = add(box(w-0.05,0.18,0.016,0), nozL, E.x, E.y, E.z); v.quaternion.copy(Q); v.position.addScaledVector(DIRN,-0.10); }
  // stiffening bands and mouth flange
  [0.46,0.80].forEach(t => { const rg = ringAt(t,-0.012), rh = ringAt(t+0.035,-0.012); add(loft([ringAt(t,0), rg, rh, ringAt(t+0.035,0)]), hot ? burnt : podD); }); { const a = ringAt(0.955,0), b = ringAt(0.955,-0.02), c = ringAt(1,-0.02), e = ringAt(1,0); add(loft([a,b,c,e]), hot ? nozL : podD); }
  return E; }
const EXITS = [1,-1].flatMap(sd => [swivel(5.28, 1.72, 0.99, sd, 0.33, 0.56, 0.47, false), swivel(7.62, 1.70, 0.78, sd, 0.32, 0.54, 0.46, true)]);
// steel heat shields on the flank behind and below the rear nozzles, and a splash plate behind the front ones
[1,-1].forEach(sd => { patch(Bd, rectQ(8.05,1.35*sd,9.55,2.25*sd), burnt, 0.009, 12, 8); loop(Bd, rectQ(8.05,1.35*sd,9.55,2.25*sd), nozM, 0.03); [8.35,8.7,9.05,9.35].forEach(s => line(Bd, stations(1.38,2.22,0.12).map(a => [s,a*sd]), nozM, 0.016)); rivets(Bd,[8.1,1.4*sd],[9.5,1.4*sd],24,0.009); rivets(Bd,[8.1,2.2*sd],[9.5,2.2*sd],24,0.009); });

// ================= UNDERCARRIAGE: nose wheel, twin main wheels in line, small outriggers at mid-wing =================
tag(() => { noseGear(3.35, 0.32, 0.22, false, 1.25, 0.45); noseGear(8.0, 0.34, 0.20, true, 1.28, 0.55); [1,-1].forEach(k => { const b = add(cyl(0.15,0.15,0.05,20), steel, X(8.0), 0.34, k*0.075); b.rotation.x = PI/2; });
  [1,-1].forEach(sd => { door(V3(X(3.30),1.14,0.20*sd), 1.05, 0.40, sd*0.12, 0); door(V3(X(8.0),1.14,0.34*sd), 1.0, 0.30, sd*0.35, 0);
    const z = 2.60*sd, x = X(9.02), yT = 1.93; wheel(x-0.10, 0.175, z, 0.12, sd, 6); [1,-1].forEach(k => rod(V3(x-0.10,0.175,z+k*0.085), V3(x-0.02,0.42,z+k*0.075), 0.022, white, 8)); { const a = add(cyl(0.022,0.022,0.20,8), steel, x-0.10, 0.175, z); a.rotation.x = PI/2; } add(box(0.09,0.07,0.21,0.015), white, x-0.015, 0.45, z);
    rod(V3(x-0.01,0.45,z), V3(x,0.95,z), 0.033, chrome, 12); rod(V3(x,0.80,z), V3(x+0.02,yT,z), 0.052, white, 14); rod(V3(x,0.80,z), V3(x,0.88,z), 0.065, whiteD, 14); links(x-0.06, 0.92, 0.48, z, -0.12, 0.014); rod(V3(x+0.02,1.25,z), V3(x+0.42,yT-0.04,z), 0.022, white, 8); rod(V3(x+0.055,yT,z+0.03), V3(x+0.045,0.85,z+0.03), 0.007, gapM, 5); [1,-1].forEach(k => door(V3(x-0.05,1.86,z+k*0.10), 0.62, 0.30, k*0.10, 0)); }); }, 'gear');
[1,-1].forEach(sd => { const P = pod([[7.55,2.02,2.60,0.02,0.02],[7.75,2.00,2.60,0.09,0.09],[8.2,1.97,2.60,0.12,0.13],[9.2,1.96,2.60,0.12,0.13],[9.65,1.97,2.60,0.09,0.09],[9.95,1.98,2.60,0.03,0.03]], skin, sd, 20); P.mesh.name = 'outriggerPod'; [8.1,8.7,9.3].forEach(s => line(P, stations(0.6,PI*2-0.6,0.35).map(a => [s,a]))); });

// ================= STORES =================
// 500 lb guided bomb: seeker with small fins, long body, folding tail
function bomb(x, y, z){ alongX(lathe([[0,-2.75],[0.09,-2.74],[0.115,-2.5],[0.137,-2.2],[0.137,-0.95],[0.115,-0.72],[0.09,-0.62],[0.075,-0.35],[0.075,-0.12],[0.05,-0.03],[0,0]],20), bombM, x, y, z).name = 'bomb'; alongX(lathe([[0.0765,-0.12],[0.051,-0.03],[0,0.002]],16), glassD, x, y, z); [-0.62,-1.05,-2.2].forEach(d => alongX(cyl(0.14,0.14,0.02,20), podD, x+d, y, z)); alongX(cyl(0.139,0.139,0.03,20), M(0x8a7a3c, smooth), x-0.98, y, z);
  finSet(x-0.42, y, z, 4, PI/4, 0.07, [[0.10,0],[0.0,0.14],[-0.10,0.14],[-0.10,0]], 0.012, podD); finSet(x-2.45, y, z, 4, PI/4, 0.11, [[0.30,0],[0.0,0.20],[-0.28,0.20],[-0.28,0]], 0.014, bombM); [-1.3,-1.7].forEach(d => add(box(0.07,0.05,0.04,0), steel, x+d, y+0.145, z)); }
// nineteen-tube 70 mm rocket pod with the warheads showing
function rockets(x, y, z){ alongX(lathe([[0,-2.05],[0.12,-2.04],[0.17,-1.92],[0.205,-1.6],[0.205,-0.10],[0.197,-0.02]],26), podM, x, y, z).name = 'rocketPod'; alongX(lathe([[0.197,-0.02],[0.188,0],[0,0.002]],26), podD, x, y, z); [-0.25,-0.75,-1.15,-1.6].forEach(d => alongX(cyl(0.209,0.209,0.028,26), podD, x+d, y, z)); alongX(cyl(0.10,0.10,0.04,14), nozD, x-2.05, y, z);
  [[1,0],[6,0.075],[12,0.145]].forEach(([n,r]) => { for(let i=0;i<n;i++){ const a = 2*PI*i/n; alongX(cyl(0.033,0.033,0.012,12), darkM, x+0.004, y+Math.cos(a)*r, z+Math.sin(a)*r); alongX(lathe([[0.024,0],[0.02,0.05],[0,0.09]],8), bombM, x-0.005, y+Math.cos(a)*r, z+Math.sin(a)*r); } }); }
// short-range missile on its rail
function dart(x, y, z){ alongX(lathe([[0.05,-2.9],[0.0635,-2.86],[0.0635,-0.22],[0.055,-0.10],[0.035,-0.03],[0,0]],16), MW, x, y, z).name = 'missile'; alongX(lathe([[0.0565,-0.10],[0.036,-0.03],[0,0.002]],14), glassD, x, y, z); [-0.45,-0.95,-2.0].forEach(d => alongX(cyl(0.0655,0.0655,0.025,16), MD, x+d, y, z)); finSet(x-0.52, y, z, 4, PI/4, 0.06, [[0.12,0],[-0.02,0.15],[-0.08,0.15],[-0.10,0]], 0.01, MW); finSet(x-2.62, y, z, 4, PI/4, 0.06, [[0.28,0],[0.0,0.21],[-0.22,0.21],[-0.22,0]], 0.012, MW); }
const sway = (x,y,z,w) => [0.28,-0.28].forEach(d => [1,-1].forEach(k => { const m = add(box(0.03,0.1,0.014,0), steel, x+d, y-0.03, z+k*w); m.rotation.x = k*0.6; }));
const RP = []; [1,-1].forEach((sd,i) => { const W = WING[i], ub = z => z/Math.cos(AN), und = (s,z) => W.bot.pt(W.f(s,ub(z)),ub(z)).y;
  pack(() => { const z = 1.72; pylon(X(7.35), z*sd, 1.55, und(7.35,z), 1.76, 0.9); sway(X(7.25),1.73,z*sd,0.10); bomb(X(5.95), 1.60, z*sd); }, 'bomb');
  pack(() => { const z = 3.30; pylon(X(8.25), z*sd, 1.15, und(8.25,z), 1.52, 0.95); sway(X(8.15),1.48,z*sd,0.12); rockets(X(7.05), 1.29, z*sd); RP.push([X(7.05),1.29,z*sd]); }, 'rocketPod');
  pack(() => { const z = 4.08; pylon(X(8.55), z*sd, 0.80, und(8.55,z), 1.46, 2.2); dart(X(7.25), 1.385, z*sd); }, 'missile'); });
// belly strakes that trap the jets under the fuselage
[1,-1].forEach(sd => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[X(5.0),1.14],[X(5.35),0.84],[X(7.25),0.82],[X(7.45),1.10]].map(p => new THREE.Vector2(...p))), {depth:0.05, bevelEnabled:true, bevelThickness:0.03, bevelSize:0.02, bevelSegments:2}); g.translate(0,0,-0.025); const m = add(g, under, 0, 0, 0.36*sd); m.rotation.x = 0; m.name = 'strake'; [5.6,6.1,6.6,7.1].forEach(s => add(box(0.012,0.20,0.118,0), seamM, X(s), 0.96, 0.36*sd)); }); add(box(0.05,0.18,0.72,0.01), under, X(4.98), 1.02, 0);

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, W = WING[i], q = (S,P,...o) => line(S, P.map(([s,a]) => [s,a*sd]), ...o), rv = (S,p,r,n,k=0.0085) => rivets(S, [p[0],p[1]*sd],[r[0],r[1]*sd], n, k), pn = (S,a0,b0,a1,b1,m) => panel(S,a0,b0*sd,a1,b1*sd,m), arc = (S,s,a0,a1,m,w) => q(S, stations(a0,a1,0.12).map(a => [s,a]), m, w);
  // forebody
  [0.62,1.15].forEach(s => arc(F, s, 0.45, PI)); [1.9,2.6,3.3].forEach(s => arc(F, s, 1.05, PI)); rv(F,[1.2,0.5],[1.2,3.05],34); q(F, [[0.65,1.5],[3.6,1.45]]); q(F, [[0.65,2.3],[3.6,2.35]]); rv(F,[0.7,1.54],[3.55,1.49],44); rv(F,[0.7,2.26],[3.55,2.31],44); pn(F,0.70,1.65,1.08,2.15,skinL); pn(F,1.25,1.6,1.8,2.15); pn(F,1.98,1.6,2.5,2.2); pn(F,2.7,1.62,3.2,2.2); [0,1,2].forEach(k => stick(box(0.16,0.01,0.06,0), darkM, F, 2.3+k*0.17, (1.62+k*0.24)*sd, 0.01));
  // blow-in doors round the cheek, each with its dark gap
  [0.95,1.22,1.49,1.76,2.03,2.30].forEach(a => { patch(Bd, rectQ(4.08,(a-0.105)*sd,4.49,(a+0.10)*sd), darkM, 0.006, 5, 4); patch(Bd, rectQ(4.12,(a-0.085)*sd,4.44,(a+0.085)*sd), skinL, 0.014, 5, 4); });
  [4.55,5.05,6.3,7.1].forEach(s => arc(Bd, s, 1.05, 2.75)); [9.75,10.5,11.3,12.1,12.9].forEach(s => arc(Bd, s, 0.5, PI)); q(Bd, [[9.7,1.05],[13.6,1.05]]); q(Bd, [[4.6,1.62],[5.15,1.62]]); q(Bd, [[6.05,1.62],[7.35,1.62]]); q(Bd, [[9.7,2.05],[13.6,2.05]]); rv(Bd,[9.75,1.1],[13.5,1.1],50); rv(Bd,[9.75,2.0],[13.5,2.0],50); rv(Bd,[4.6,1.14],[7.05,1.14],36); rv(Bd,[4.6,2.45],[7.05,2.45],36);
  pn(Bd,6.25,1.85,6.95,2.25,skinL); pn(Bd,9.9,1.3,10.4,1.75); pn(Bd,10.65,1.3,11.2,1.75,skinL); pn(Bd,11.45,1.35,12.0,1.8); vent(Bd, 6.65, 1.36*sd, 0.36, 0.18, 6); vent(Bd, 10.15, 0.85*sd, 0.30, 0.15, 5); vent(Bd, 9.95, 2.4*sd, 0.36, 0.18, 6);
  stick(new THREE.SphereGeometry(1,12,8), skinD, Bd, 10.9, 1.9*sd, 0.02, V3(1,0,0)).scale.set(0.20,0.05,0.07); q(F, [[2.0,1.42],[2.5,1.42]], slime, 0.035, 0.012); q(Bd, [[12.2,1.45],[12.7,1.45]], slime, 0.035, 0.012);
  { const p = F.pt(0.9,1.62*sd), n = F.nrm(0.9,1.62*sd), e = p.clone().addScaledVector(n,0.06); rod(p,e,0.010,steel,8); rod(e,e.clone().add(V3(0.2,0,0)),0.008,chrome,8,0.004); }
  // wing: flaps, ailerons, fastener rows, fences, vortex generators, puffer jet at the tip
  const T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b), fl = b => 1-(b < 2.7 ? 1.05 : 0.55)/ch(b);
  [T,Bt].forEach(S => { edgeBand(S, W, 0.09, ramM, 1.15, 4.45); [[1.05,2.6],[2.85,4.3]].forEach(([a,c]) => { line(S, stations(a,c,0.3).map(b => [fl(b),b]), gapM, 0.022); [a,c].forEach(b => line(S, [[fl(b),b],[0.995,b]], gapM, 0.018)); }); [1.5,2.1,2.7,3.3,3.85].forEach(b => { const z = fl(b)-0.02; line(S, [[0.06,b],[z,b]]); rivets(S, [0.08,b+0.04],[z-0.01,b+0.04], Math.round(ch(b)*6), 0.0085); }); line(S, stations(1.0,4.3,0.4).map(b => [0.34,b])); rivets(S, [0.36,1.0],[0.36,4.2], 34, 0.0085); rivets(S, [0.12,1.2],[0.16,4.2], 34, 0.0085); });
  [1.55,2.2,3.0,3.9].forEach(b => stick(box(0.34,0.05,0.06,0.012), under, Bt, fl(b)+0.02, b, 0.015, V3(1,0,0))); for(let k=0;k<9;k++){ const b = 2.7+k*0.18; stick(box(0.09,0.035,0.008,0), skinD, T, 0.24, b, 0.018, V3(1,0,0.25*sd)); }
  [2.35,3.55].forEach(b => { const P = stations(0.015,0.34,0.04).map(t => T.pt(t,b)), sh = new THREE.Shape([...P.map(p => new THREE.Vector2(p.x,p.y-0.01)), ...P.slice().reverse().map((p,n) => new THREE.Vector2(p.x+(n===P.length-1?0.05:0),p.y+0.10*Math.min(1,(n+0.2)/3)))]), g = new THREE.ExtrudeGeometry(sh,{depth:0.016,bevelEnabled:false}); add(g, skinL, 0, 0, P[0].z-0.008).name = 'fence'; });
  { const p = W.pt(0.75,4.5,-1); add(box(0.20,0.03,0.09,0.005), darkM, p.x, p.y, p.z); const l = W.pt(0.1,4.62,0), n = add(new THREE.SphereGeometry(0.035,12,8), sd>0?grnL:redL, l.x-0.05,l.y,l.z+0.02*sd); n.scale.set(2.2,0.8,0.7); } [3.4,3.8,4.2].forEach(b => wick(W,b,0.12));
  { const S = i ? FIN.bot : FIN.top, c = b => FIN.te(b)-FIN.le(b), r = b => 1-0.52/c(b); edgeBand(S, FIN, 0.08, ramM, 0.2, 1.08); line(S, stations(0.2,1.0,0.27).map(b => [r(b),b]), gapM, 0.02); [0.2,1.0].forEach(b => line(S, [[r(b),b],[0.995,b]], gapM, 0.018)); [0.38,0.70].forEach(b => { line(S, [[0.06,b],[r(b)-0.01,b]]); rivets(S, [0.09,b+0.04],[r(b)-0.03,b+0.04], 16, 0.0085); }); rivets(S, [0.40,0.22],[0.40,1.0], 16, 0.0085); patch(S, rectQ(0.01,1.08,0.99,1.26), diel, 0.009); band(S, 0.93, 0.13); number(S, '74', FIN.f(i?12.15:12.45,0.42), 0.42, i?0.055:-0.055, 0.11, stencil, 0.028); }
  q(Bd, [[10.0,1.22],[12.8,1.22]], team, 0.06, 0.0145, 0.15); band(T, 4.12, 0.20, team); number(F, '74', sd > 0 ? 1.80 : 1.42, 1.72*sd, sd > 0 ? -0.11 : 0.11, -0.12*sd, stencil, 0.028);
});
line(F, [[0.6,PI],[2.7,PI]]); [4.6,5.4,6.2,7.0,7.8,8.6].forEach(s => [1,-1].forEach(k => line(DOR, stations(0,1.2,0.2).map(a => [s,a*k])))); blade(DOR, 5.0, 0, 0.17, 0.24); blade(DOR, 9.2, 0, 0.13, 0.2); blade(F, 1.9, PI, 0.12, 0.2); blade(Bd, 10.2, PI, 0.12, 0.2);
// engine bay doors on the back between the wings, ram scoop ahead of the fin
[1,-1].forEach(k => { panel(DOR, 6.3,0.12*k,7.6,0.85*k); }); pod([[9.75,2.50,0,0.07,0.07],[9.85,2.51,0,0.085,0.09],[10.3,2.49,0,0.08,0.09],[10.7,2.46,0,0.05,0.06]], skin, 1, 18); add(cyl(0.055,0.055,0.012,16), darkM, X(9.742), 2.50, 0).rotation.z = PI/2;
// bolt-on refuelling probe housing above the left cheek
{ const P = pod([[3.85,2.42,0.60,0.03,0.03],[4.05,2.42,0.60,0.075,0.075],[5.0,2.44,0.62,0.075,0.075],[5.5,2.44,0.64,0.05,0.05]], skinL, -1, 16); P.mesh.name = 'probe'; add(cyl(0.02,0.045,0.22,12), steel, X(3.76), 2.42, -0.60).rotation.z = -PI/2; add(box(0.5,0.16,0.05,0.01), skin, X(4.7), 2.34, -0.60); }
stick(new THREE.SphereGeometry(0.045,14,8), redL, DOR, 8.3, 0, 0).scale.y = 0.6; stick(new THREE.SphereGeometry(0.04,14,8), redL, Bd, 9.7, PI, 0).scale.y = 0.6; add(new THREE.SphereGeometry(0.03,10,6), lamp, X(14.11), 2.18, 0);
}});
