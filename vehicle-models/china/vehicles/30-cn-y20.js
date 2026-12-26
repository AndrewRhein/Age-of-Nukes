// ENGINE CENTRES (x, y, z), model metres, nose +X, ground y=0, before the viewer re-centres the model along x
//   inner engines: intake lip ( 9.15, 4.72, +-7.9)   core exhaust ( 3.75, 4.72, +-7.9)
//   outer engines: intake lip ( 5.95, 4.50, +-14.2)  core exhaust ( 0.55, 4.50, +-14.2)      fan cowl radius 1.30, exhaust radius 0.50
registerVehicle({ id:'cn-y20', name:'Xian Y-20', nation:'China', role:'Transport aircraft', build(K){
// Y-20: 47 m long, 45 m span, 15 m high. s = metres aft of the nose tip.
// Fat pressurised hull, high swept wing on a saddle fairing, four big turbofans, T-tail, twelve main wheels in belly sponsons.
const XN = 23.5, X = s => XN - s, SW = 0.034;
const SKIN = 0x616a71, SKINL = 0x687178, SKIND = 0x5a636a, SEAM = 0x3f464c, FAST = 0x4c545a, GLASS = 0x1f2326, DIEL = 0x737b7f, RADM = 0x50575b;
const {THREE, add, box, cyl, group, paint, M, mats, root} = K;
const PI = Math.PI, V3 = (x,y,z) => new THREE.Vector3(x,y,z), lerp = (a,b,t) => a + (b-a)*t;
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
function line(S, P, mat=seamM, w=SW, lift=0.009, step=0.35){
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
function patch(S, q, mat, lift=0.004, na=8, nb=5, pw=1){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=na;i++) for(let j=0;j<=nb;j++){ const u = Math.pow(i/na,pw), v = j/nb, a = lerp(lerp(q[0][0],q[1][0],u), lerp(q[3][0],q[2][0],u), v), b = lerp(lerp(q[0][1],q[1][1],u), lerp(q[3][1],q[2][1],u), v);
    const p = S.pt(a,b).addScaledVector(S.nrm(a,b),lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3);
    if(i<na && j<nb){ const k = i*(nb+1)+j; idx.push(k,k+nb+1,k+1, k+1,k+nb+1,k+nb+2); } }
  const g = geom(pos,uv,idx); fixUp(g, S, [q[0],q[2]]); return add(g, mat);
}
const rectQ = (a0,b0,a1,b1) => [[a0,b0],[a1,b0],[a1,b1],[a0,b1]];
// chordwise band trimmed exactly to the leading and trailing edges
const band = (S, b, w, mat=team) => patch(S, rectQ(0.004,b-w/2,0.992,b+w/2), mat, 0.02, 16, 3, 2);
const loop = (S, q, mat, w) => line(S, [...q, q[0]], mat, w);
function panel(S, a0,b0,a1,b1, mat){ const q = rectQ(a0,b0,a1,b1); if(mat) patch(S, q, mat); loop(S, q); }
// a row of flush fastener heads as one mesh
function rivets(S, p0, p1, n, r=0.016){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.007), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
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
function lifting(o){ // o.O origin, B span direction, C thickness direction; le/te/th lists over span b
  const le = plin(o.le), te = plin(o.te), T = plin(o.th), B = o.B.clone().normalize(), C = o.C.clone().normalize(), b0 = o.le[0][0], b1 = o.le[o.le.length-1][0];
  const pt = (t,b,k) => { const p = o.O.clone().addScaledVector(B,b).addScaledVector(C, k*T(b)*0.5*foil(t)); p.x -= lerp(le(b),te(b),t); return p; };
  const bs = new Set(o.le.concat(o.te,o.th).map(p => p[0]).filter(b => b>=b0 && b<=b1)); for(let i=0;i<=(o.n||10);i++) bs.add(lerp(b0,b1,i/(o.n||10)));
  const list = [...bs].sort((a,b) => a-b).filter((b,i,a) => i===0 || b-a[i-1] > 0.02);
  // softly rounded tip edge
  const rings = list.map(b => { const r = tL.map(t => pt(t,b,1)); for(let i=tL.length-1;i>=1;i--) r.push(pt(tL[i],b,-1)); return r; });
  const mesh = add(loft(rings, {hard:[tL.length-1,tL.length], cap0:true, cap1:true}), o.mat||skin); mesh.name = o.name||'surface';
  return {mesh, pt, le, te, b0, b1, top: surface((t,b) => pt(t,b,1), () => C), bot: surface((t,b) => pt(t,b,-1), () => C.clone().negate()), f: (s,b) => (s-le(b))/(te(b)-le(b))};
}
// edge treatment band, control surface gaps, spar joints and dischargers shared by all thin surfaces
function edgeBand(S, W, w, mat, b0=W.b0, b1=W.b1){ const n = 10; for(let i=0;i<1;i++){ const P = []; for(let j=0;j<=n;j++){ const b = lerp(b0,b1,j/n); P.push([w/(W.te(b)-W.le(b)), b]); } line(S, P); 
  const g = [], uv = [], idx = []; P.forEach(([t,b],j) => { for(let k=0;k<=4;k++){ const tt = 0.004+(t-0.004)*k/4*k/4, p = S.pt(tt,b).addScaledVector(S.nrm(Math.max(tt,0.006),b),0.0035); g.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3,p.y*0.5); if(j<n && k<4){ const a = j*5+k; idx.push(a,a+5,a+1,a+1,a+5,a+6); } } });
  const G = geom(g,uv,idx); const nn = G.attributes.normal, N = S.nrm(P[2][0]*0.5,P[2][1]); if(nn.getX(12)*N.x+nn.getY(12)*N.y+nn.getZ(12)*N.z < 0){ const ix = G.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i]; ix[i]=ix[i+1]; ix[i+1]=t; } G.computeVertexNormals(); } add(G, mat); } }
function wick(W, b, L=0.16){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.006, gapM, 5); }

// ---------------- undercarriage ----------------
function wheel(x, R, z, W, sd, bolts){
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=6;i++){ const a = -PI/2+PI/2*i/6; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=6;i++){ const a = PI/2*i/6; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,32), tyreM, x, R, z); t.rotation.x = PI/2; t.name = 'tyre';
  [-0.22,0,0.22].forEach(k => add(new THREE.TorusGeometry(R-0.003,0.006,5,36), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.85],[0,e*0.88]],24), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  const bt = [], hl = []; for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, g = cyl(0.012,0.012,0.02,6), q = cyl(R*0.055,R*0.055,0.015,10); g.rotateX(PI/2); g.translate(Math.cos(a)*R*0.32, Math.sin(a)*R*0.32, sd*e*0.5); q.rotateX(PI/2); q.translate(Math.cos(a+0.3)*R*0.42, Math.sin(a+0.3)*R*0.42, sd*e*0.47); bt.push(g); hl.push(q); }
  add(merge(bt), steel, x, R, z); add(merge(hl), darkM, x, R, z);
}
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.8,r*0.8,0.11,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
// door panel with toothed ends hanging from a hinge line (along x), P = hinge centre
function door(P, L, H, tilt, teeth, th=0.03){
  const q = []; if(!teeth) q.push([L/2,0],[L/2-0.06,-H],[-L/2+0.06,-H],[-L/2,0]); else { for(let j=0;j<=2*teeth;j++) q.push([L/2-(j%2)*0.07, -H*j/(2*teeth)]); for(let j=2*teeth;j>=0;j--) q.push([-L/2+(j%2)*0.07, -H*j/(2*teeth)]); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(q.map(p => new THREE.Vector2(p[0],p[1]))), {depth:th, bevelEnabled:false}); g.translate(0,0,-th/2);
  const m = add(g, skin, P.x, P.y, P.z); m.rotation.x = tilt; m.name = 'gearDoor';
  const side = P.z >= 0 ? -1 : 1, off = V3(0,0,side*(th/2+0.004)).applyAxisAngle(V3(1,0,0),tilt), dn = V3(0,-1,0).applyAxisAngle(V3(1,0,0),tilt);
  const inn = add(box(L-0.22,H-0.12,0.012,0), bayM); inn.position.copy(P).addScaledVector(dn,H/2).add(off); inn.rotation.x = tilt;
  [-0.32,0,0.32].forEach(k => { const r = add(box(0.03,H-0.14,0.03,0), whiteD); r.position.copy(P).addScaledVector(dn,H/2).addScaledVector(off,1.3); r.position.x += k*L; r.rotation.x = tilt; const h = add(box(0.08,0.09,0.06,0.01), steel); h.position.copy(P); h.position.x += k*L; });
}
// dark wheel well on a skin with ribs, pipework and a pale rim
function well(S, a0, b0, a1, b1, ribs){ patch(S, rectQ(a0,b0,a1,b1), darkM, 0.008, 10, 6); loop(S, rectQ(a0,b0,a1,b1), whiteD, 0.03);
  for(let i=1;i<ribs;i++) line(S, [[lerp(a0,a1,i/ribs),b0],[lerp(a0,a1,i/ribs),b1]], ductM, 0.035, 0.012); [0.3,0.62].forEach(k => line(S, [[a0,lerp(b0,b1,k)],[a1,lerp(b0,b1,k)]], bayM, 0.018, 0.016)); }
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
// ---------------- super-elliptic bodies: a = angle from the top, clockwise seen from behind, right side positive ----------------
function tube(o){
  const F = k => typeof o[k]==='function' ? o[k] : pchip(o[k]), cy = F('cy'), W = F('W'), Ht = F('Ht'), Hb = o.Hb ? F('Hb') : Ht, nn = o.n ? F('n') : (() => 2), zc = o.z ? F('z') : (() => 0), Wi = o.Wi ? F('Wi') : W, sd = o.sd||1;
  const pt = (s,a,d=0) => { const c = Math.cos(a), q = Math.sin(a), n = nn(s), r = Math.pow(Math.pow(Math.abs(c),n)+Math.pow(Math.abs(q),n), -1/n);
    let y = cy(s) + Math.max(0.001,(c>=0?Ht(s):Hb(s))-d)*c*r, z = zc(s) + Math.max(0.001,(q>=0?W(s):Wi(s))-d)*q*r; if(o.mod) [y,z] = o.mod(s,a,y,z); return V3(X(s + (o.sh ? o.sh(s,y) : 0)), y, z*sd); };
  const S = surface((s,a) => pt(s,a), (s,a) => V3(0,Math.cos(a),Math.sin(a)*sd)); S.seg = o.seg||48;
  S.ring = (s,d=0) => Array.from({length:S.seg}, (_,i) => pt(s,2*PI*i/S.seg,d)); S.W = W; S.cy = cy; S.Ht = Ht; S.Hb = Hb; S.z = zc;
  S.base = (s,z) => cy(s) + Ht(s)*Math.pow(Math.max(0,1-Math.pow(Math.abs(z)/W(s),nn(s))), 1/nn(s));
  S.skin = (list, mat, op) => add(loft(list.map(s => S.ring(s)), op||{}), mat);
  S.hoop = (s,a0=0,a1=2*PI,mat,w) => line(S, stations(a0,a1,0.4).map(a => [s,a]), mat, w);
  return S; }
function merge(list){ const p = [], n = [], u = []; list.forEach(g0 => { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u,2)); return g; }
const turned = (prof, seg=24) => { const g = lathe(prof, seg); g.rotateZ(-PI/2); return g; };           // [radius, x], x ascending
// alternating worked panels on any skin, each a hair above it
function quilt(S, ss, bs, pick){ for(let i=0;i<ss.length-1;i++) for(let j=0;j<bs.length-1;j++){ const m = pick(i,j); if(m) patch(S, rectQ(ss[i],bs[j],ss[i+1],bs[j+1]), m, 0.003, 5, 4); } }
function lampBall(p, r, mat, sx=1.8){ const m = add(new THREE.SphereGeometry(r,12,8), mat, p.x,p.y,p.z); m.scale.set(sx,0.75,0.8); return m; }
const radM = paint(RADM, {flatShading:false, roughness:0.7}), diel = paint(DIEL, smooth), fanM = M(0x5b6063, {flatShading:false, roughness:0.45, metalness:0.45}), walk = M(0x42494f, smooth);
const bell = t => { t = Math.abs(t); return t >= 1 ? 0 : (1-t*t)*(1-t*t); };
// low conforming fairing: rises from the skin at its edges to height h
function fairing(S, q, h, mat, k=6, na=14, nb=10){
  const w = (a,b) => { const inv = (x,x0,x1) => (x-x0)/(x1-x0), u = inv(a,q[0][0],q[2][0]), v = inv(b,q[0][1],q[2][1]), e = Math.min(1, k*Math.max(0,Math.min(u,1-u))), f = Math.min(1, k*0.6*Math.max(0,Math.min(v,1-v))); return h*Math.sqrt(e*(2-e))*Math.sqrt(f*(2-f)); };
  const s0 = Math.sign(q[2][0]-q[0][0]);
  const R = {pt:(a,b) => S.pt(a,b).addScaledVector(S.nrm(a,b), w(a,b)), nrm:S.nrm}; const m = patch(R, q, mat, 0.004, na*2, nb*2); m.name = 'fairing'; return {S:R, m, s0}; }
const swap = S => ({pt:(b,t) => S.pt(t,b), nrm:(b,t) => S.nrm(t,b)});
function disc(S, a, b, r, mat, lift=0.01, h=0.02, seg=20){ return stick(cyl(r,r,h,seg), mat, S, a, b, lift); }
function porthole(S, a, b, r){ disc(S,a,b,r*1.35,frameM,0.006); disc(S,a,b,r,glassD,0.014); }
function hoses(P, n=2, d=0.06){ for(let i=0;i<n;i++) for(let k=0;k<P.length-1;k++) rod(P[k].clone().add(V3(0,0,(i-(n-1)/2)*d)), P[k+1].clone().add(V3(0,0,(i-(n-1)/2)*d)), 0.012, gapM, 5); }
function pitot(S, s, a, L=0.5){ const p = S.pt(s,a), n = S.nrm(s,a), q = p.clone().addScaledVector(n,0.17); rod(p,q,0.026,steel,10); rod(q.clone().add(V3(-0.1,0,0)), q.clone().add(V3(L,0,0)), 0.02, chrome, 10, 0.011); }
// flap-track canoe hanging under a wing
function canoe(S, b, t, L, h, w){ const m = stick(new THREE.SphereGeometry(1,20,12), skin, S, t, b, 0, V3(-1,0,0)); m.scale.set(L,h,w); m.name = 'flapTrack'; }

// ================= FUSELAGE =================
const fT = pchip([[0,3.3],[0.05,3.5],[0.3,3.92],[1,4.47],[2,4.98],[2.5,5.25],[3.2,5.72],[4,6.17],[5,6.56],[6.2,6.84],[8,7.0],[34,7.0],[38,6.96],[42,6.82],[45,6.55],[46.1,6.36],[46.5,6.22]]);
const fB = pchip([[0,3.3],[0.05,3.1],[0.3,2.7],[1,2.2],[2,1.82],[4,1.5],[6,1.41],[8,1.4],[29.5,1.4],[32,1.82],[36,3.05],[40,4.35],[44,5.5],[46.1,6.05],[46.5,6.2]]);
const fC = pchip([[0,3.3],[2,3.45],[4,3.8],[6,4.08],[8,4.2],[29,4.2],[34,4.65],[38,5.2],[42,5.82],[45,6.12],[46.5,6.21]]);
const F = tube({ seg:72, cy:fC, Ht:s => fT(s)-fC(s), Hb:s => fC(s)-fB(s),
  W:[[0,0.02],[0.05,0.24],[0.3,0.68],[1,1.24],[2,1.74],[3,2.1],[4,2.36],[5,2.54],[6.2,2.67],[8,2.75],[29.5,2.75],[34,2.55],[38,1.98],[42,1.18],[45,0.52],[46.1,0.24],[46.5,0.03]], n:[[0,2],[4,2.1],[9,2.3],[30,2.3],[38,2.15],[46,2]] });
F.skin([0,0.02,0.05,0.1,0.2,0.32,0.5,0.75,1.05,1.4,1.75], radM, {cap0:true}).name = 'radome';
F.skin(stations(1.75,6.5,0.2).concat(stations(7,46,0.5),[46.2,46.35,46.5]), skin, {cap1:true}).name = 'fuselage';
// saddle fairing over the wing box
const D = tube({ seg:56, cy:() => 6.3, W:[[9.6,0.45],[11.6,1.35],[14.5,2.3],[24,2.4],[27.5,1.6],[30.5,0.5]], Ht:[[9.6,0.62],[12,0.98],[14.9,1.62],[17.5,1.92],[23,1.9],[27,1.25],[30.5,0.66]], Hb:() => 0.5, n:() => 2.5 });
D.skin(stations(9.6,30.5,0.35), skin, {cap0:true,cap1:true}).name = 'wingSaddle';

// ================= COCKPIT =================
const pane = q => { patch(F, q, glassM, 0.008, 8, 8); line(F, [...q, q[0]], frameM, 0.07, 0.016); };
[1,-1].forEach(sd => { const f = a => a*sd;
  pane([[2.45,f(0.03)],[3.62,f(0.03)],[3.74,f(0.46)],[2.6,f(0.52)]]);
  pane([[2.65,f(0.58)],[3.78,f(0.52)],[4.0,f(0.92)],[3.02,f(1.0)]]);
  pane([[3.14,f(1.06)],[4.1,f(0.98)],[4.42,f(1.0)],[4.05,f(1.25)]]);
  pane([[4.56,f(1.0)],[5.25,f(1.02)],[5.25,f(1.25)],[4.24,f(1.26)]]);
  pane([[4.15,f(0.16)],[4.6,f(0.16)],[4.68,f(0.44)],[4.24,f(0.46)]]);
  { const n = F.nrm(3.2,f(0.42)), A = F.pt(2.42,f(0.2)).addScaledVector(n,0.02), E = F.pt(3.2,f(0.42)).addScaledVector(n,0.035); rod(A,E,0.014,gapM,6); disc(F,2.4,f(0.2),0.045,gapM,0.02,0.06,10); }
  pitot(F, 2.3, f(1.5)); pitot(F, 2.3, f(1.75)); disc(F,3.3,f(1.72),0.08,steel); stick(box(0.2,0.012,0.13,0), steel, F, 3.7, f(1.6), 0.012); });

// ================= WING =================
const wa = 3.6*PI/180, WY = 7.33, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,WY,0), B:V3(0,-Math.sin(wa),Math.cos(wa)*sd), C:V3(0,Math.cos(wa),Math.sin(wa)*sd), n:20,
  le:[[0,13.7],[2.2,14.9],[8.2,18.1],[21.9,25.4],[22.3,25.75],[22.52,26.4]], te:[[0,25.1],[2.2,25.15],[8.2,25.55],[21.9,28.45],[22.3,28.5],[22.52,28.4]], th:[[0,1.4],[2.2,1.3],[8.2,0.92],[21.9,0.34],[22.3,0.2],[22.52,0.05]] }));

// ================= FOUR TURBOFANS =================
const fanBlades = (() => { const l = []; for(let i=0;i<24;i++){ const g = box(0.03,0.72,0.2,0); g.rotateY(0.62); g.translate(0,0.66,0); g.rotateX(i*2*PI/24); l.push(g); } return merge(l); })();
const guideVanes = (() => { const l = []; for(let i=0;i<32;i++){ const g = box(0.24,0.26,0.02,0); g.translate(0,0.92,0); g.rotateX(i*2*PI/32); l.push(g); } return merge(l); })();
const spinner = turned([[0,-0.1],[0.32,-0.1],[0.31,0.05],[0.24,0.28],[0.12,0.48],[0.03,0.57],[0,0.58]],28);
const NAC = []; [[7.9,14.35,4.72],[14.2,17.55,4.5]].forEach(([ez,s0,y],e) => [1,-1].forEach((sd,i) => { const z = ez*sd, W = WING[i];
  const N = tube({ sd, seg:56, z:() => ez, cy:() => y, W:[[s0,1.1],[s0+0.1,1.17],[s0+0.4,1.25],[s0+1.2,1.3],[s0+2.3,1.27],[s0+3.3,1.13],[s0+3.8,1.03]], Ht:[[s0,1.1],[s0+0.1,1.17],[s0+0.4,1.25],[s0+1.2,1.3],[s0+2.3,1.27],[s0+3.3,1.13],[s0+3.8,1.03]] });
  N.skin([0,0.03,0.08,0.16,0.28,0.45].map(k => s0+k).concat(stations(s0+0.7,s0+3.8,0.22)), skin).name = 'fanCowl'; NAC.push(N);
  add(loft([N.ring(s0),N.ring(s0-0.04,0.025),N.ring(s0-0.045,0.06),N.ring(s0-0.01,0.1),N.ring(s0+0.12,0.14)]), nozL).name = 'lip'; patch(N, rectQ(s0+0.02,0,s0+0.26,2*PI-0.001), nozL, 0.003, 4, 56);
  const mk = (s,r) => Array.from({length:48},(_,k) => V3(X(s), y+r*Math.cos(2*PI*k/48), z+r*Math.sin(2*PI*k/48)));
  add(loft([mk(s0+0.1,0.965),mk(s0+0.45,0.95),mk(s0+0.95,1.0)], {inward:true}), ductM); add(loft([mk(s0+0.95,1.0),mk(s0+1.4,1.0)], {inward:true, cap1:true}), darkM);
  add(fanBlades, fanM, X(s0+1.12), y, z).name = 'fan'; add(spinner, whiteD, X(s0+1.05), y, z).name = 'spinner';
  // bypass slot, core cowl, exhaust pipe and plug
  const ax = (prof,mat,s,seg=44) => { const m = add(lathe(prof,seg), mat, X(s), y, z); m.rotation.z = PI/2; return m; };
  add(loft([N.ring(s0+3.8),N.ring(s0+3.79,0.03),N.ring(s0+3.3,0.09)]), nozL); add(loft([mk(s0+3.7,1.0),mk(s0+3.0,1.02),mk(s0+2.95,1.02)], {inward:true, cap1:true}), nozD); add(guideVanes, steel, X(s0+3.35), y, z);
  ax([[0.86,-0.9],[0.84,0],[0.78,0.4],[0.66,0.95],[0.6,1.2]], skinD, s0+3.6).name = 'coreCowl'; ax([[0.6,0],[0.55,0.3],[0.5,0.62],[0.475,0.62]], nozM, s0+4.78).name = 'nozzle';
  add(loft([mk(s0+5.4,0.475),mk(s0+5.0,0.5),mk(s0+4.8,0.5)], {inward:true, cap1:true}), nozD); ax([[0.3,-0.5],[0.29,0.1],[0.2,0.5],[0.06,0.85],[0,0.87]], burnt, s0+5.1, 24);
  [[4.02,0.825],[4.5,0.69]].forEach(([d,r]) => { const t = add(new THREE.TorusGeometry(r,0.012,6,44), seamM, X(s0+d), y, z); t.rotation.y = PI/2; });
  // pylon: deep blade from the cowl spine up to the wing underside
  const b = ez/Math.cos(wa), le = W.le(b), yw = W.pt(0.3,b,-1).y+0.22, h = yw-(y+0.8), P = lifting({ name:'pylon', O:V3(XN,yw,z), B:V3(0,-1,0), C:V3(0,0,1), n:4, le:[[0,le+0.12],[h*0.42,s0+1.7],[h,s0+0.95]], te:[[0,le+5.0],[h*0.5,s0+6.0],[h,s0+4.4]], th:[[0,0.44],[h,0.42]] });
  [P.top,P.bot].forEach(S => { line(S, [[0.1,h*0.55],[0.92,h*0.55]]); line(S, [[0.42,0.3],[0.42,h*0.7]]); line(S, [[0.68,0.3],[0.68,h*0.7]]); rivets(S, [0.12,h*0.6],[0.9,h*0.6], 40, 0.014); });
  // cowl seams, latches, vents, strake, drain mast
  [0.62,1.7,2.75,3.5].forEach(d => { N.hoop(s0+d,0,2*PI); rivets(N, [s0+d+0.07,0.1],[s0+d+0.07,2*PI-0.1], 70); }); [0.42,-0.42,PI].forEach(a => line(N, [[s0+0.62,a],[s0+3.7,a]], gapM, 0.03)); [0.8,1.3,1.9,2.4,3.0].forEach(d => stick(box(0.16,0.02,0.1,0), steel, N, s0+d, PI, 0.012));
  [1,-1].forEach(k => { panel(N, s0+1.85,1.2*k,s0+2.6,1.75*k, k>0?skinD:skinL); vent(N, s0+3.1, 0.95*k, 0.34, 0.22, 5); panel(N, s0+0.85,2.2*k,s0+1.5,2.6*k, skinL); }); quilt(N, [s0+0.62,s0+1.7,s0+2.75], [0.42,1.3,2.2,PI], (p,q) => (p+q+e)%2 ? skinD : null);
  { const p = N.pt(s0+1.5,-0.85*sd), n = N.nrm(s0+1.5,-0.85*sd), g = new THREE.ExtrudeGeometry(new THREE.Shape([[0.55,-0.03],[-0.55,-0.03],[-0.5,0.26],[-0.2,0.26]].map(v => new THREE.Vector2(v[0],v[1]))),{depth:0.03,bevelEnabled:false}); g.translate(0,0,-0.015); orient(add(g,skinL), p, n, V3(1,0,0)).name = 'strake'; }
  blade(N, s0+2.2, PI, 0.18, 0.2); }));

// ================= T-TAIL =================
const FN = lifting({ name:'fin', O:V3(XN,6.5,0), B:V3(0,1,0), C:V3(0,0,1), n:14, le:[[0,35.2],[7.95,41.3]], te:[[0,44.7],[7.95,46.0]], th:[[0,1.0],[7.95,0.6]] });
const FL = lifting({ name:'dorsalFillet', O:V3(XN,6.75,0), B:V3(0,1,0), C:V3(0,0,1), n:7, le:[[0,30.6],[0.35,32.4],[0.8,34.3],[1.5,36.1],[2.1,36.9]], te:[[0,39.5],[2.1,39.5]], th:[[0,0.85],[0.35,0.62],[1,0.5],[2.1,0.42]] });
const BL = tube({ seg:36, cy:() => 14.45, W:[[40.2,0.02],[40.35,0.16],[41,0.34],[42.4,0.46],[44.5,0.46],[46.2,0.26],[47,0.03]], Ht:[[40.2,0.02],[40.35,0.16],[41,0.34],[42.4,0.47],[44.5,0.47],[46.2,0.25],[47,0.03]] }); BL.skin([40.2,40.24,40.35].concat(stations(40.5,47,0.25)), skin, {cap0:true,cap1:true}).name = 'tailBullet';
const TP = [1,-1].map(sd => { const an = -2*PI/180; return lifting({ name:'tailplane', O:V3(XN,14.5,0), B:V3(0,Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),-Math.sin(an)*sd), n:12, le:[[0,41.2],[8.5,45.0],[8.7,45.2],[8.78,45.6]], te:[[0,45.7],[8.5,47.0],[8.7,47.0],[8.78,46.9]], th:[[0,0.52],[8.5,0.2],[8.7,0.12],[8.78,0.04]] }); });

// ================= SPONSONS AND UNDERCARRIAGE =================
const POD = [1,-1].map(sd => tube({ sd, seg:52, z:() => 2.55, cy:[[14.6,2.95],[17,2.45],[26,2.45],[30,3.2]], W:[[14.6,0.05],[14.8,0.4],[15.4,0.75],[16.6,1.15],[18.5,1.32],[25,1.32],[27.5,0.95],[29.3,0.45],[30,0.06]],
  Ht:[[14.6,0.05],[14.8,0.35],[15.5,0.8],[17,1.2],[25,1.22],[28,0.85],[30,0.08]], Hb:[[14.6,0.05],[14.8,0.38],[15.5,0.82],[17,1.28],[25,1.3],[28,0.95],[30,0.08]], n:[[14.6,2],[17,2.8],[25,2.8],[30,2]] }));
POD.forEach((P,i) => { const sd = i ? -1 : 1, R = 0.63, z = 2.95*sd; P.skin([14.6,14.65,14.75,14.9,15.1].concat(stations(15.4,29.6,0.3),[29.8,30]), skin, {cap0:true,cap1:true}).name = 'sponson';
  [18.9,21.0,23.1].forEach((s,k) => { const x = X(s); [1,-1].forEach(q => { wheel(x, R, z+q*0.36, 0.42, q, 10); const b = add(cyl(R*0.45,R*0.45,0.09,22), steel, x, R, z+q*0.14); b.rotation.x = PI/2; });
    const a = add(cyl(0.085,0.085,0.8,14), white, x, R, z); a.rotation.x = PI/2; rod(V3(x,R-0.12,z), V3(x,1.3,z), 0.1, chrome, 16); rod(V3(x,1.02,z), V3(x,1.5,z), 0.16, white, 18).name = 'mainLeg'; rod(V3(x,R,z), V3(x-0.62,1.28,z), 0.07, white, 12); rod(V3(x,R+0.12,z+0.1), V3(x+0.5,1.25,z+0.1), 0.045, whiteD, 10); hoses([V3(x+0.17,1.3,z),V3(x+0.2,0.95,z),V3(x+0.08,0.7,z)], 2, 0.1);
    patch(P, rectQ(s-0.78,PI-0.52,s+0.78,PI+0.75), darkM, 0.008, 8, 8); loop(P, rectQ(s-0.78,PI-0.52,s+0.78,PI+0.75), whiteD, 0.04);
    [1,-1].forEach(q => door(V3(x, 1.24, z+q*0.72), 1.5, 0.42, q*0.35, 0, 0.035)); });
  // sponson panels, lamps, vents, dispensers
  [15.6,17.2,20.0,22.05,24.3,26.2,28.0].forEach(s => { P.hoop(s,0.1,2.55); rivets(P, [s+0.08,0.2],[s+0.08,2.5], 40, 0.018); }); [0.75,1.25,2.0].forEach(a => line(P, [[15.4,a],[28.6,a]])); quilt(P, [15.6,17.2,20.0,22.05,24.3,26.2,28.0], [0.75,1.25,2.0,2.5], (a,b) => [skinL,null,skinD,null,null][(a*2+b)%5]);
  vent(P, 25.3, 1.62, 1.0, 0.42, 9); vent(P, 16.4, 1.6, 0.7, 0.34, 7); [1.35,1.85].forEach(a => { disc(P,15.12,a,0.15,steel,0.01,0.05); disc(P,15.12,a,0.12,lamp,0.03,0.04); });
  [27.0,27.55].forEach(s => { stick(box(0.44,0.03,0.34,0), darkM, P, s, 1.45, 0.012); for(let q=0;q<3;q++) stick(box(0.02,0.045,0.34,0), steel, P, s-0.13+q*0.13, 1.45, 0.014); }); });
{ const x = X(6.4), R = 0.52; well(F, 4.7, PI-0.24, 7.5, PI+0.24, 8); [1,-1].forEach(k => { wheel(x, R, k*0.3, 0.33, k, 9); door(V3(X(6.0),1.45,k*0.62), 2.5, 0.72, k*0.12, 0, 0.035); const t = add(cyl(0.05,0.05,0.24,12), steel, x+0.03, 1.12, k*0.15); t.rotation.z = PI/2; });
  const a = add(cyl(0.07,0.07,0.68,14), white, x, R, 0); a.rotation.x = PI/2; rod(V3(x,R-0.08,0), V3(x,1.05,0), 0.085, chrome, 16); rod(V3(x,R-0.1,0), V3(x,R+0.18,0), 0.12, white, 14); rod(V3(x,0.92,0), V3(x,1.6,0), 0.13, white, 18).name = 'noseLeg'; rod(V3(x,0.92,0), V3(x,1.0,0), 0.155, whiteD, 18);
  links(x-0.12, 1.0, 0.6, 0, -0.2, 0.028); rod(V3(x,1.15,0), V3(x+1.05,1.55,0), 0.055, white, 12); rod(V3(x,1.25,0.08), V3(x-0.7,1.5,0.08), 0.04, chrome, 10); hoses([V3(x+0.14,1.55,0),V3(x+0.16,0.95,0),V3(x+0.06,0.6,0)]);
  add(box(0.08,0.07,0.44,0.01), whiteD, x+0.15, 1.3, 0); [-0.17,0.17].forEach(z => { const h = add(cyl(0.085,0.055,0.1,18), steel, x+0.22, 1.3, z); h.rotation.z = -PI/2; const l = add(cyl(0.075,0.075,0.014,18), lamp, x+0.273, 1.3, z); l.rotation.z = PI/2; }); }

// ================= SKIN DETAIL =================
F.hoop(1.75,0,2*PI,gapM,0.036); rivets(F, [1.86,0.05],[1.86,2*PI-0.05], 90); [0,1,2,3,4,5].forEach(k => line(F, [[0.45,k*PI/3+0.3],[1.7,k*PI/3+0.3]], gapM, 0.022));
const FR = [5.7,7.6,9.5,11.4,13.4,15.4,17.6,19.8,22.0,24.2,26.4,28.4,30.4,32.4,34.4,36.4,38.4,40.4,42.4,44.2]; FR.forEach(s => { F.hoop(s); rivets(F, [s+0.09,0.03],[s+0.09,2*PI-0.03], 110, 0.018); });
const LA = [0.36,0.8,1.5,1.95,2.5,2.85]; LA.forEach(a => [a,-a].forEach(q => line(F, [[5.7,q],[44.2,q]]))); [0.8,1.95].forEach(a => [a,-a].forEach(q => rivets(F, [5.8,q+0.02],[44,q+0.02], 240, 0.018)));
quilt(F, FR, LA, (a,b) => [skinL,null,null,skinD,null,skinL,null,skinD,null][(a*2+b*5)%9]); quilt(F, FR, LA.map(a => -a).reverse().concat([0,0.36]), (a,b) => [null,skinD,null,skinL,null,null,skinL,null,skinD][(a*4+b*2)%9]);
// cargo ramp and rear doors under the upswept tail
line(F, [[30.6,PI-0.62],[36.2,PI-0.72]], gapM, 0.05); line(F, [[30.6,PI+0.62],[36.2,PI+0.72]], gapM, 0.05); [30.6,36.2].forEach(s => F.hoop(s,PI-0.68,PI+0.68,gapM,0.05)); line(F, [[36.2,PI-0.72],[42.0,PI-0.8]], gapM, 0.045); line(F, [[36.2,PI+0.72],[42.0,PI+0.8]], gapM, 0.045); F.hoop(42.0,PI-0.8,PI+0.8,gapM,0.045); line(F, [[36.2,PI],[42.0,PI]], gapM, 0.045);
for(let k=0;k<7;k++) stick(box(0.3,0.09,0.12,0.02), steel, F, 30.6, PI-0.54+k*0.18, 0.02);
[32.0,33.4,34.8].forEach(s => { F.hoop(s,PI-0.6,PI+0.6); rivets(F, [s+0.09,PI-0.58],[s+0.09,PI+0.58], 40); });
// roof hatches, saddle seams
[7.9,9.8].forEach(s => { panel(F, s,-0.14,s+0.9,0.14, skinL); rivets(F, [s+0.05,-0.12],[s+0.85,-0.12], 12, 0.014); rivets(F, [s+0.05,0.12],[s+0.85,0.12], 12, 0.014); });
[12.4,14.4,16.6,18.8,21.0,23.2,25.4,27.4].forEach(s => { D.hoop(s,-1.4,1.4); rivets(D, [s+0.08,-1.35],[s+0.08,1.35], 60, 0.018); }); [0.5,-0.5].forEach(a => line(D, [[12.0,a],[29,a]])); quilt(D, [12.4,14.4,16.6,18.8,21.0,23.2,25.4,27.4], [-1.3,-0.5,0.5,1.3], (a,b) => [skinD,null,skinL,null,null][(a*3+b)%5]);

[0,1].forEach(i => { const sd = i ? -1 : 1, f = a => sd*a, W = WING[i], T = W.top, Bt = W.bot, H = TP[i];
  // team stripe, unbroken along the hull
  line(F, [[5.9,f(1.36)],[43.4,f(1.36)]], team, 0.26, 0.016);
  // crew and paratroop doors, windows, service panels
  if(sd < 0){ panel(F, 6.4,f(1.56),7.35,f(2.12), skinL); loop(F, rectQ(6.4,f(1.56),7.35,f(2.12)), gapM, 0.05); porthole(F, 6.87, f(1.68), 0.11); stick(box(0.05,0.03,0.2,0), steel, F, 7.2, f(1.84), 0.02); }
  panel(F, 28.75,f(1.52),29.75,f(2.12), skinL); loop(F, rectQ(28.75,f(1.52),29.75,f(2.12)), gapM, 0.05); porthole(F, 29.25, f(1.66), 0.13);
  [8.6,10.5,12.4,27.3].forEach(s => porthole(F, s, f(1.6), 0.13));
  [[3.0,2.1],[4.4,1.7],[4.6,2.3],[8.2,2.2],[11.7,2.2],[13.0,1.75],[31.0,1.9],[33.0,1.62],[35.0,1.95],[39.0,1.62],[41.0,1.9]].forEach(([s,a],k) => { panel(F, s,f(a),s+1.0,f(a+0.24), k%2?skinD:skinL); rivets(F, [s+0.07,f(a+0.025)],[s+0.93,f(a+0.025)], 14, 0.014); rivets(F, [s+0.07,f(a+0.215)],[s+0.93,f(a+0.215)], 14, 0.014); });
  vent(F, 9.0, f(2.3), 0.7, 0.36, 7); vent(F, 37.6, f(1.7), 0.7, 0.3, 7); line(F, [[4.8,f(1.62)],[6.0,f(1.62)]], slime, 0.08, 0.012); line(F, [[37.8,f(1.55)],[39.2,f(1.55)]], slime, 0.08, 0.012);
  { const p = F.pt(5.4,f(1.9)); lampBall(p,0.16,diel,1.5); const q = F.pt(43.6,f(1.6)); lampBall(q,0.2,diel,2.0); }
  // wing skins
  const ch = b => W.te(b)-W.le(b), qs = 1.2; [T,Bt].forEach((S,u) => { edgeBand(S, W, 0.55, skinL, 2.9, 22.1); [6.6,9.6,12.7,15.7,18.9].forEach(b => line(S, [[0.004,b],[0.55/ch(b),b]], gapM, 0.036));
    // flaps in three sections, aileron
    const fc = b => 1-(b<8.2?lerp(2.35,1.95,(b-2.7)/5.5):lerp(1.95,0.8,(b-8.2)/13.6))/ch(b); line(S, stations(2.7,21.8,0.9).map(b => [fc(b),b]), gapM, 0.05); [2.7,8.2,12.6,16.9,21.8].forEach(b => line(S, [[fc(b),b],[0.996,b]], gapM, 0.05));
    line(S, stations(2.9,16.7,1).map(b => [fc(b)+0.09,b])); line(S, [[0.955,17.8],[0.955,20.2]], gapM, 0.03);
    [0.16,0.34,0.52].forEach(t => { line(S, [[t,2.8],[t,22.0]]); rivets(S, [t+0.012,2.9],[t+0.012,21.9], 170, 0.018); }); const rb = [3.0,4.6,6.2,8.0,9.7,11.4,13.1,14.9,16.6,18.3,20.0,21.4]; rb.forEach(b => { line(S, [[0.08,b],[fc(b),b]]); rivets(S, [0.1,b+0.08],[fc(b)-0.02,b+0.08], 40, 0.018); });
    quilt(swap(S), rb, [0.16,0.34,0.52,0.7], (a,b) => [skinL,null,null,skinD,null,null,skinL][(a*3+b*2+u)%7]); band(S, 19.3, 1.3); });
  // spoilers
  [[3.3,4.7],[4.8,6.2],[6.3,7.7],[8.5,9.9],[10.0,11.4],[11.5,12.5],[13.0,14.6],[14.7,16.4]].forEach(([a,b],k) => { const q = [[1-(a<8.2?3.2:2.75)/ch(a)*(a<8.2?1:1-(a-8.2)*0.04),a],[1-(b<8.3?3.1:2.7)/ch(b)*(b<8.3?1:1-(b-8.2)*0.04),b]], e = b => 1-(b<8.2?lerp(2.35,1.95,(b-2.7)/5.5):lerp(1.95,0.8,(b-8.2)/13.6))/ch(b)-0.012; const Q = [q[0],[e(a),a],[e(b),b],q[1]]; patch(T, Q, k%2?skinD:skinL, 0.007, 4, 5); loop(T, Q, gapM, 0.03); });
  [[4.5,1.75,0.3],[10.2,1.6,0.27],[12.6,1.45,0.25],[16.9,1.2,0.2]].forEach(([b,L,h]) => canoe(Bt, b, 0.82, L, h, 0.19));
  [18.2,19.2,20.2,21.2,22].forEach(b => wick(W,b,0.36)); lampBall(W.pt(0.06,22.36,0), 0.1, sd>0?grnL:redL, 2.4); { const m = patch(T, rectQ(0.18,3.3,0.5,3.36), gapM, 0.012, 5, 1); m.name = 'walkway'; line(T, [[0.18,4.4],[0.5,4.4]], gapM, 0.06); }
  [9.5,10.7,11.9].forEach(b => { disc(T,0.3,b,0.13,steel,0.01); }); lampBall(Bt.pt(0.03,5.2), 0.12, lamp, 1);
  // fin with two-piece rudder
  const S = i ? FN.bot : FN.top; edgeBand(S, FN, 0.45, skinL, 1.9, 7.7); [0.2,0.42].forEach(t => { line(S, [[t,0.9],[t,7.6]]); rivets(S, [t+0.012,0.9],[t+0.012,7.5], 80, 0.018); }); line(S, [[0.66,0.8],[0.66,7.4]], gapM, 0.05); [0.8,4.1,7.4].forEach(b => line(S, [[0.66,b],[0.996,b]], gapM, 0.045)); line(S, [[0.83,0.8],[0.83,7.4]], gapM, 0.036); const fr = [0.9,1.8,2.8,3.8,4.8,5.8,6.8,7.5]; fr.forEach(b => { line(S, [[0.06,b],[0.65,b]]); rivets(S, [0.08,b+0.08],[0.64,b+0.08], 44, 0.018); });
  quilt(swap(S), fr, [0.2,0.42,0.65], (a,b) => [skinL,null,skinD,null][(a+b*3)%4]); band(S, 5.7, 1.0); { const L = i?FL.bot:FL.top; line(L, [[0.1,0.4],[0.95,0.4]]); line(L, [[0.12,1.1],[0.95,1.1]]); }
  // tailplane
  [H.top,H.bot].forEach((S,u) => { edgeBand(S, H, 0.34, skinL, 0.7, 8.4); [0.22,0.44].forEach(t => { line(S, [[t,0.6],[t,8.4]]); rivets(S, [t+0.014,0.7],[t+0.014,8.3], 70, 0.018); }); line(S, [[0.68,0.75],[0.68,8.2]], gapM, 0.045); [0.75,4.4,8.2].forEach(b => line(S, [[0.68,b],[0.996,b]], gapM, 0.045)); line(S, [[0.9,1.2],[0.9,3.8]], gapM, 0.026); const r = [0.9,2.0,3.2,4.4,5.6,6.8,8.0]; r.forEach(b => { line(S, [[0.08,b],[0.66,b]]); rivets(S, [0.1,b+0.07],[0.64,b+0.07], 30, 0.018); }); quilt(swap(S), r, [0.22,0.44,0.66], (a,b) => [null,skinD,null,skinL][(a+b+u)%4]); if(!u) band(S, 7.45, 0.8); });
  [4.5,6,7.4,8.4].forEach(b => wick(H,b,0.32)); [0.9,-0.9].forEach(a => line(BL, [[41,a],[46,a]]));
});
[41.4,43,45].forEach(s => BL.hoop(s)); lampBall(V3(X(47),14.45,0), 0.07, lamp, 1); lampBall(V3(X(46.5),6.21,0), 0.07, lamp, 1);
// satcom blister, aerials, beacons
fairing(F, [[8.95,-0.2],[9.75,-0.2],[9.75,0.2],[8.95,0.2]], 0.02, diel); { const m = stick(new THREE.SphereGeometry(1,28,14), diel, F, 11.35, 0, -0.03); m.scale.set(0.95,0.3,0.55); }
[[6.6,0.36],[7.4,0.28],[31.2,0.4],[33.0,0.3]].forEach(([s,h]) => blade(F, s, 0, h, h*1.2)); [[8.6,0.36],[10.2,0.42],[12.0,0.3],[13.6,0.36],[27.0,0.36],[28.6,0.28]].forEach(([s,h]) => blade(F, s, PI, h, h*1.2));
stick(new THREE.SphereGeometry(0.14,16,10), redL, D, 18, 0, 0).scale.y = 0.8; stick(new THREE.SphereGeometry(0.14,16,10), redL, F, 14.6, PI, 0).scale.y = 0.8;
}});
