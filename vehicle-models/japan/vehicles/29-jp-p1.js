// ENGINE CENTRES (x, y, z), model metres, nose +X, ground y=0, before the viewer re-centres the model along x
//   inner engines: intake lip (6.95, 1.84, +-4.95)  core exhaust (3.12, 1.84, +-4.95)     outer: lip (5.25, 2.10, +-8.75)  exhaust (1.42, 2.10, +-8.75)
// WEAPON LAUNCH POINTS: bomb bay centre (9.15, 1.25, 0), doors x 6.9..11.4; wing missile noses (2.24, 2.66, +-11.2) (1.44, 2.86, +-12.9) (0.70, 3.05, +-14.5)
// P-1: 38.0 m long, 35.4 m span, 12.1 m high.
registerVehicle({ id:'jp-p1', name:'Kawasaki P-1', nation:'Japan', role:'Maritime patrol bomber', build(K){
const XN = 19, X = s => XN - s, SW = 0.034; // s = metres aft of the nose tip
const SKIN = 0x60676b, SKINL = 0x686f73, SKIND = 0x575e62, SEAM = 0x3f454a, FAST = 0x4d5358, GLASS = 0x1f2326, DIEL = 0x72787a, RADM = 0x4c5256;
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

const RV = 0.018; // fastener head radius
function into(G, f){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.position.sub(G.position); G.add(m); }); }
// ---------------- high-bypass turbofan on a wing pylon; k scales everything ----------------
const fanBlades = (() => { const l = []; for(let i=0;i<30;i++){ const g = box(0.03,0.72,0.17,0); g.rotateY(0.62); g.translate(0,0.66,0); g.rotateX(i*2*PI/30); l.push(g); } return merge(l); })();
const guideVanes = (() => { const l = []; for(let i=0;i<32;i++){ const g = box(0.24,0.26,0.02,0); g.translate(0,0.92,0); g.rotateX(i*2*PI/32); l.push(g); } return merge(l); })();
const spinner = turned([[0,-0.1],[0.32,-0.1],[0.31,0.05],[0.24,0.28],[0.12,0.48],[0.03,0.57],[0,0.58]],28);
function turbofan(o){ const {W,sd,ez,s0,y,k,wa} = o, z = ez*sd, S = d => s0+d*k, R = r => r*k, cw = [[0,1.1],[0.1,1.17],[0.4,1.25],[1.2,1.3],[2.4,1.28],[3.4,1.15],[3.95,1.03]].map(p => [S(p[0]),R(p[1])]);
  const N = tube({ sd, seg:56, z:() => ez, cy:() => y, W:cw, Ht:cw, Hb:cw.map(p => [p[0],p[1]*0.985]) });
  N.skin([0,0.03,0.08,0.16,0.28,0.45].map(S).concat(stations(S(0.7),S(3.95),0.22*k)), skin).name = 'fanCowl';
  add(loft([N.ring(S(0)),N.ring(S(-0.04),R(0.025)),N.ring(S(-0.045),R(0.06)),N.ring(S(-0.01),R(0.1)),N.ring(S(0.12),R(0.14))]), nozL).name = 'lip'; patch(N, rectQ(S(0.02),0,S(0.26),2*PI-0.001), nozL, 0.003, 4, 56);
  const mk = (d,r) => Array.from({length:48},(_,q) => V3(X(S(d)), y+R(r)*Math.cos(2*PI*q/48), z+R(r)*Math.sin(2*PI*q/48)));
  add(loft([mk(0.1,0.965),mk(0.45,0.95),mk(0.95,1.0)], {inward:true}), ductM); add(loft([mk(0.95,1.0),mk(1.4,1.0)], {inward:true, cap1:true}), darkM);
  const unit = (g,m,d) => { const q = add(g, m, X(S(d)), y, z); q.scale.set(k,k,k); return q; }; unit(fanBlades, fanM, 1.12).name = 'fan'; unit(spinner, whiteD, 1.05).name = 'spinner';
  // bypass slot, core cowl, exhaust pipe and plug
  const ax = (prof,mat,d,seg=44) => { const m = add(lathe(prof.map(p => [R(p[0]),R(p[1])]),seg), mat, X(S(d)), y, z); m.rotation.z = PI/2; return m; };
  add(loft([N.ring(S(3.95)),N.ring(S(3.94),R(0.03)),N.ring(S(3.4),R(0.1))]), nozL); add(loft([mk(3.85,1.0),mk(3.0,1.02),mk(2.95,1.02)], {inward:true, cap1:true}), nozD); unit(guideVanes, steel, 3.4);
  ax([[0.86,-0.9],[0.84,0],[0.78,0.4],[0.66,0.95],[0.6,1.2]], skinD, 3.75).name = 'coreCowl'; ax([[0.6,0],[0.55,0.3],[0.5,0.62],[0.475,0.62]], nozM, 4.93).name = 'nozzle';
  add(loft([mk(5.55,0.475),mk(5.15,0.5),mk(4.95,0.5)], {inward:true, cap1:true}), nozD); ax([[0.3,-0.5],[0.29,0.1],[0.2,0.5],[0.06,0.85],[0,0.87]], burnt, 5.25, 24);
  [[4.17,0.825],[4.65,0.69]].forEach(([d,r]) => { const t = add(new THREE.TorusGeometry(R(r),0.012,6,44), seamM, X(S(d)), y, z); t.rotation.y = PI/2; });
  // pylon from the cowl spine to the wing underside
  const b = ez/Math.cos(wa), le = W.le(b), yw = W.pt(0.3,b,-1).y+0.2, h = Math.max(0.35*k, yw-(y+R(0.78))), P = lifting({ name:'pylon', O:V3(XN,y+R(0.78)+h,z), B:V3(0,-1,0), C:V3(0,0,1), n:4, le:[[0,le+0.15],[h*0.42,S(1.9)],[h,S(1.0)]], te:[[0,le+(W.te(b)-le)*0.62],[h*0.5,S(5.9)],[h,S(4.6)]], th:[[0,0.42*k],[h,0.4*k]] });
  [P.top,P.bot].forEach(q => { line(q, [[0.1,h*0.55],[0.92,h*0.55]]); [0.42,0.68].forEach(t => line(q, [[t,h*0.15],[t,h*0.7]])); rivets(q, [0.12,h*0.6],[0.9,h*0.6], 40, 0.014); });
  // cowl seams, latches, vents, strakes, drain mast
  [0.62,1.7,2.85,3.6].forEach(d => { N.hoop(S(d),0,2*PI); rivets(N, [S(d)+0.07,0.1],[S(d)+0.07,2*PI-0.1], 70, 0.014); }); [0.42,-0.42,PI].forEach(a => line(N, [[S(0.62),a],[S(3.85),a]], gapM, 0.03)); [0.8,1.3,1.9,2.4,3.0].forEach(d => stick(box(0.16*k,0.02,0.1*k,0), steel, N, S(d), PI, 0.012));
  [1,-1].forEach(q => { panel(N, S(1.85),1.2*q,S(2.7),1.75*q, q>0?skinD:skinL); vent(N, S(3.22), 0.95*q, 0.34*k, 0.22*k, 5); panel(N, S(0.85),2.2*q,S(1.5),2.6*q, skinL);
    const p = N.pt(S(1.5),-0.85*sd*q), n = N.nrm(S(1.5),-0.85*sd*q), g = new THREE.ExtrudeGeometry(new THREE.Shape([[0.55,-0.03],[-0.55,-0.03],[-0.5,0.24],[-0.2,0.24]].map(v => new THREE.Vector2(v[0]*k,v[1]*k))),{depth:0.03,bevelEnabled:false}); g.translate(0,0,-0.015); orient(add(g,skinL), p, n, V3(1,0,0)).name = 'strake'; });
  quilt(N, [S(0.62),S(1.7),S(2.85)], [0.42,1.3,2.2,PI], (p,q) => (p+q)%2 ? skinD : null); blade(N, S(2.2), PI, 0.18*k, 0.2*k); return N; }
// ---------------- undercarriage leg: one or more twin axles ----------------
function leg(o){ const {x,z,R,W,dz,dxs,yTop,fwd=1,side=0,r=0.1} = o, sd = z>=0?1:-1, y1 = R+0.72*r/0.1, bog = dxs.length>1;
  dxs.forEach(dx => { [1,-1].forEach(q => { wheel(x+dx, R, z+q*dz, W, q, 10); const b = add(cyl(R*0.45,R*0.45,0.1,22), steel, x+dx, R, z+q*(dz-W/2-0.02)); b.rotation.x = PI/2; }); const a = add(cyl(r*0.75,r*0.75,2*dz+0.08,14), white, x+dx, R, z); a.rotation.x = PI/2; });
  if(bog){ const L = dxs[0]-dxs[dxs.length-1]; add(box(L+0.24,r*1.9,r*1.8,0.03), white, x+(dxs[0]+dxs[dxs.length-1])/2, R+0.04, z).name = 'bogie'; rod(V3(x-L*0.4,R+0.12,z), V3(x-r,y1+0.1,z), r*0.35, white, 8); dxs.forEach(dx => { if(Math.abs(dx)>0.1) hoses([V3(x,R+0.16,z), V3(x+dx,R+0.12,z)], 2, 0.2); }); }
  rod(V3(x,R,z), V3(x,y1+0.15,z), r, chrome, 18); rod(V3(x,R-0.04,z), V3(x,R+0.28,z), r*1.45, white, 16); rod(V3(x,y1,z), V3(x,yTop,z), r*1.5, white, 20).name = 'mainLeg'; [y1,(y1+yTop)/2].forEach(y => rod(V3(x,y,z), V3(x,y+0.09,z), r*1.75, whiteD, 20));
  links(x-r*1.4, y1+0.05, R+0.16, z, -0.24, r*0.33); rod(V3(x,y1+0.2,z), V3(x+fwd,yTop-0.03,z), r*0.6, white, 12); rod(V3(x,y1+0.3,z+0.1), V3(x-fwd*0.7,yTop-0.03,z+0.1), r*0.4, chrome, 10);
  if(side) rod(V3(x,y1+0.25,z), V3(x-0.05,yTop-0.02,z-sd*side), r*0.65, white, 12);
  hoses([V3(x+r*1.8,yTop-0.03,z), V3(x+r*1.8,y1,z), V3(x+r*2.4,(y1+R)/2+0.1,z), V3(x+r,R+0.12,z)]); }
function nose(o){ const {s,R,W,dz,yTop} = o, x = X(s), r = R*0.165; [1,-1].forEach(k => { wheel(x, R, k*dz, W, k, 9); door(V3(x+0.3,yTop-0.1,k*o.dw), o.dl, o.dh, k*0.12, 0, 0.035); const t = add(cyl(0.05,0.05,0.24,12), steel, x+0.03, R+0.6, k*r*1.7); t.rotation.z = PI/2; });
  const a = add(cyl(r*0.85,r*0.85,2*dz+0.08,14), white, x, R, 0); a.rotation.x = PI/2; const y1 = R+0.42; rod(V3(x,R-0.08,0), V3(x,y1+0.12,0), r, chrome, 16); rod(V3(x,R-0.1,0), V3(x,R+0.18,0), r*1.4, white, 14); rod(V3(x,y1,0), V3(x,yTop+0.05,0), r*1.5, white, 18).name = 'noseLeg'; rod(V3(x,y1,0), V3(x,y1+0.08,0), r*1.8, whiteD, 18);
  links(x-r*1.4, y1+0.08, R+0.08, 0, -0.2, 0.028); rod(V3(x,y1+0.25,0), V3(x+0.95,yTop+0.05,0), 0.055, white, 12); rod(V3(x,y1+0.35,0.08), V3(x-0.65,yTop+0.05,0.08), 0.04, chrome, 10); hoses([V3(x+r*1.65,yTop,0),V3(x+r*1.85,y1,0),V3(x+0.06,R+0.08,0)]);
  const yl = Math.min(yTop-0.12, R+0.72); add(box(0.12,0.07,0.44,0.01), whiteD, x+r*1.7, yl, 0); [-0.17,0.17].forEach(z => { const h = add(cyl(0.085,0.055,0.1,18), steel, x+r*1.7+0.08, yl, z); h.rotation.z = -PI/2; const l = add(cyl(0.075,0.075,0.014,18), lamp, x+r*1.7+0.133, yl, z); l.rotation.z = PI/2; }); }
// ---------------- surface finish ----------------
function hullSkin(F, FR, LA, a0, a1){ FR.forEach(s => { F.hoop(s); rivets(F, [s+0.09,0.03],[s+0.09,2*PI-0.03], 110, RV); }); LA.forEach(a => [a,-a].forEach(q => line(F, [[a0,q],[a1,q]]))); [LA[1],LA[3]].forEach(a => [a,-a].forEach(q => rivets(F, [a0+0.1,q+0.02],[a1-0.2,q+0.02], 240, RV)));
  quilt(F, FR, LA, (a,b) => [skinL,null,null,skinD,null,skinL,null,skinD,null][(a*2+b*5)%9]); quilt(F, FR, LA.map(a => -a).reverse().concat([0,LA[0]]), (a,b) => [null,skinD,null,skinL,null,null,skinL,null,skinD][(a*4+b*2)%9]); }
// wing: slats, slotted flaps, aileron, spoilers, spars, ribs, team band
function wingSkin(W, sd, o){ const T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b), cf = plin(o.cf), e = b => 1-cf(b)/ch(b), {b0,b1,ail} = o;
  [T,Bt].forEach((S,u) => { edgeBand(S, W, o.slat, skinL, b0, b1+0.2); o.slats.forEach(b => line(S, [[0.004,b],[o.slat/ch(b),b]], gapM, 0.036));
    line(S, stations(b0,b1,0.9).map(b => [e(b),b]), gapM, 0.05); o.flaps.forEach(b => line(S, [[e(b),b],[0.996,b]], gapM, 0.05)); line(S, stations(b0+0.2,ail-0.2,1).map(b => [lerp(e(b),1,0.42),b])); line(S, [[0.955,ail+0.6],[0.955,ail+2.4]], gapM, 0.03);
    [0.16,0.34,0.52].forEach(t => { line(S, [[t,b0],[t,b1+0.1]]); rivets(S, [t+0.012,b0+0.1],[t+0.012,b1], 170, RV); }); o.ribs.forEach(b => { line(S, [[0.08,b],[e(b),b]]); rivets(S, [0.1,b+0.08],[e(b)-0.02,b+0.08], 40, RV); });
    quilt(swap(S), o.ribs, [0.16,0.34,0.52,0.66], (a,b) => [skinL,null,null,skinD,null,null,skinL][(a*3+b*2+u)%7]); band(S, o.team[0], o.team[1]); });
  o.spoilers.forEach(([a,b],k) => { const f = q => e(q)-(o.sp||1.0)/ch(q), Q = [[f(a),a],[e(a)-0.012,a],[e(b)-0.012,b],[f(b),b]]; patch(T, Q, k%2?skinD:skinL, 0.007, 4, 5); loop(T, Q, gapM, 0.03); });
  o.canoes.forEach(([b,L,h]) => canoe(Bt, b, 0.82, L, h, h*0.65)); o.wicks.forEach(b => wick(W,b,0.36)); [0.35,0.5,0.65].forEach(t => disc(T,0.3,lerp(b0,b1,t),0.13,steel,0.01)); }
function finSkin(FN, i, o){ const S = i ? FN.bot : FN.top, {b0,b1} = o; edgeBand(S, FN, o.w||0.42, skinL, b0+1, b1); [0.2,0.42].forEach(t => { line(S, [[t,b0],[t,b1]]); rivets(S, [t+0.012,b0],[t+0.012,b1-0.1], 80, RV); }); line(S, [[0.67,b0],[0.67,b1]], gapM, 0.05); [b0,(b0+b1)/2,b1].forEach(b => line(S, [[0.67,b],[0.996,b]], gapM, 0.045)); line(S, [[0.84,b0+0.1],[0.84,b1-0.1]], gapM, 0.036);
  const fr = stations(b0+0.1,b1-0.1,1); fr.forEach(b => { line(S, [[0.06,b],[0.65,b]]); rivets(S, [0.08,b+0.08],[0.64,b+0.08], 44, RV); }); quilt(swap(S), fr, [0.2,0.42,0.65], (a,b) => [skinL,null,skinD,null][(a+b*3)%4]); band(S, o.team[0], o.team[1]); }
function tailSkin(H, o){ const {b0,b1} = o; [H.top,H.bot].forEach((S,u) => { edgeBand(S, H, 0.32, skinL, b0, b1); [0.22,0.44].forEach(t => { line(S, [[t,b0],[t,b1]]); rivets(S, [t+0.014,b0+0.1],[t+0.014,b1-0.1], 70, RV); }); line(S, [[0.68,b0],[0.68,b1-0.2]], gapM, 0.045); [b0,b1-0.2].forEach(b => line(S, [[0.68,b],[0.996,b]], gapM, 0.045)); line(S, [[0.9,b0+0.4],[0.9,(b0+b1)/2]], gapM, 0.026);
    const r = stations(b0+0.2,b1-0.4,1.15); r.forEach(b => { line(S, [[0.08,b],[0.66,b]]); rivets(S, [0.1,b+0.07],[0.64,b+0.07], 30, RV); }); quilt(swap(S), r, [0.22,0.44,0.66], (a,b) => [null,skinD,null,skinL][(a+b+u)%4]); if(o.team && !u) band(S, o.team[0], o.team[1]); }); [0.55,0.75,0.95].forEach(t => wick(H,lerp(b0,b1,t),0.32)); }
function cabinDoor(F, s, a0, a1, w, f, win){ panel(F, s,f(a0),s+w,f(a1), skinL); loop(F, rectQ(s,f(a0),s+w,f(a1)), gapM, 0.05); if(win) porthole(F, s+w/2, f(lerp(a0,a1,0.25)), 0.11); stick(box(0.05,0.03,0.2,0), steel, F, s+w*0.82, f(lerp(a0,a1,0.55)), 0.02); }
function accessPanels(F, f, list){ list.forEach(([s,a,w=1.0,h=0.24],k) => { panel(F, s,f(a),s+w,f(a+h), k%2?skinD:skinL); [0.025,h-0.025].forEach(q => rivets(F, [s+0.07,f(a+q)],[s+w-0.07,f(a+q)], 14, 0.014)); }); }
function hatch(F, s, hw, L=0.9){ panel(F, s,-hw,s+L,hw, skinL); [-1,1].forEach(k => rivets(F, [s+0.05,k*hw*0.85],[s+L-0.05,k*hw*0.85], 12, 0.014)); }
function dome(F, s, a, L, h, w, mat=diel){ const m = stick(new THREE.SphereGeometry(1,28,14), mat, F, s, a, -0.03, V3(1,0,0)); m.scale.set(L,h,w); return m; }
function finSet(pts, th, n=4, a0=PI/4){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); return merge(Array.from({length:n}, (_,i) => { const g = new THREE.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false}); g.translate(0,0,-th/2); g.rotateX(a0+i*2*PI/n); return g; })); }
function bar(x0,x1,y,w,h){ const g = box(Math.abs(x1-x0),h,w,0); g.translate((x0+x1)/2,y,0); return g; }
function pylon(s0, s1, y0, y1, z, rake=0.25, th=0.13){ const h = y0-y1; const p = lifting({ name:'pylon', O:V3(XN,y0,z), B:V3(0,-1,0), C:V3(0,0,1), n:3, le:[[0,s0],[h,s0+rake]], te:[[0,s1],[h,s1-rake*0.4]], th:[[0,th],[h,th]], mat:skin });
  [p.top,p.bot].forEach(S => { line(S, [[0.06,h*0.72],[0.94,h*0.72]]); line(S, [[0.3,0.04],[0.3,h*0.95]]); rivets(S, [0.1,h*0.8],[0.9,h*0.8], 12, 0.009); }); return p; }
const misM = paint(0x7b8183, {flatShading:false, roughness:0.55}), misD = M(0x33373a, smooth);
// ================= FUSELAGE: cockpit nose, long tail boom ending in the magnetic detector sting =================
const fT = pchip([[0,2.75],[0.05,2.92],[0.3,3.22],[1,3.68],[1.8,4.05],[2.3,4.28],[3,4.7],[3.7,5.05],[4.6,5.3],[6,5.42],[8,5.45],[24,5.45],[28,5.3],[32,4.92],[34.2,4.58],[35,4.44],[37.6,4.36],[37.88,4.28],[38,4.12]]);
const fB = pchip([[0,2.75],[0.05,2.58],[0.3,2.3],[1,1.88],[2,1.55],[4,1.29],[6,1.25],[21.5,1.25],[24.5,1.55],[28,2.55],[32,3.52],[34.2,3.83],[35,3.9],[37.6,3.93],[37.88,3.98],[38,4.1]]);
const fC = pchip([[0,2.75],[2,2.95],[4,3.22],[7,3.35],[22,3.35],[28,3.92],[32,4.22],[35,4.17],[37.6,4.145],[38,4.11]]);
const F = tube({ seg:72, cy:fC, Ht:s => fT(s)-fC(s), Hb:s => fC(s)-fB(s), n:[[0,2],[5,2.05],[30,2.05],[38,2]],
  W:[[0,0.02],[0.05,0.19],[0.3,0.52],[1,0.95],[2,1.36],[3,1.62],[4,1.78],[5.2,1.9],[7,1.98],[22,1.98],[26,1.76],[30,1.15],[33,0.6],[35,0.29],[37.6,0.215],[37.88,0.14],[38,0.02]] });
F.skin([0,0.02,0.05,0.1,0.2,0.32,0.5,0.75,1.05,1.4,1.75], radM, {cap0:true}).name = 'radome';
F.skin(stations(1.75,6.5,0.2).concat(stations(7,34.6,0.4)), skin).name = 'fuselage';
F.skin(stations(34.6,37.6,0.3).concat([37.74,37.88,37.96,38]), diel, {cap1:true}).name = 'detectorBoom';
// wing box fairing under the belly
const BF = tube({ seg:52, cy:() => 1.95, W:[[10.6,0.3],[12.2,1.45],[14,2.15],[20.5,2.2],[23,1.5],[25,0.4]], Ht:() => 0.5, Hb:[[10.6,0.4],[12.2,0.68],[14,0.88],[20.5,0.9],[23,0.62],[25,0.2]], n:() => 2.7 });
BF.skin(stations(12.6,25,0.35), skin, {cap0:true,cap1:true}).name = 'wingFairing';

// ================= COCKPIT =================
const pane = q => { patch(F, q, glassM, 0.008, 8, 8); line(F, [...q, q[0]], frameM, 0.06, 0.016); };
[1,-1].forEach(sd => { const f = a => a*sd;
  pane([[2.3,f(0.04)],[3.42,f(0.04)],[3.52,f(0.52)],[2.42,f(0.6)]]);
  pane([[2.47,f(0.66)],[3.56,f(0.58)],[3.78,f(1.02)],[2.8,f(1.12)]]);
  pane([[2.92,f(1.17)],[3.86,f(1.07)],[4.18,f(1.1)],[3.86,f(1.4)]]);
  pane([[4.3,f(1.1)],[4.95,f(1.12)],[4.95,f(1.38)],[4.0,f(1.4)]]);
  { const n = F.nrm(3.0,f(0.42)), A = F.pt(2.26,f(0.2)).addScaledVector(n,0.02), E = F.pt(3.0,f(0.42)).addScaledVector(n,0.035); rod(A,E,0.014,gapM,6); disc(F,2.24,f(0.2),0.045,gapM,0.02,0.06,10); }
  pitot(F, 2.05, f(1.62)); pitot(F, 2.05, f(1.88)); disc(F,3.0,f(1.85),0.07,steel); stick(box(0.2,0.012,0.13,0), steel, F, 3.5, f(1.75), 0.012); });

// ================= WING: low, gently swept =================
const wa = -5.5*PI/180, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,2.42,0), B:V3(0,-Math.sin(wa),Math.cos(wa)*sd), C:V3(0,Math.cos(wa),Math.sin(wa)*sd), n:20,
  le:[[0,11.4],[1.7,12.75],[2.9,13.75],[17.1,20.35],[17.55,20.75],[17.78,21.4]], te:[[0,20.9],[1.7,20.95],[6.2,21.25],[17.1,23.0],[17.55,22.98],[17.78,22.85]], th:[[0,1.25],[1.7,1.15],[6.2,0.72],[17.1,0.27],[17.55,0.16],[17.78,0.05]] }));

// ================= FOUR TURBOFANS =================
[[4.95,12.05,1.84],[8.75,13.75,2.1]].forEach(([ez,s0,y]) => [1,-1].forEach((sd,i) => turbofan({W:WING[i],sd,ez,s0,y,k:0.69,wa})));

// ================= TAIL =================
const FN = lifting({ name:'fin', O:V3(XN,4.7,0), B:V3(0,1,0), C:V3(0,0,1), n:14, le:[[0,25.8],[7.0,31.4],[7.3,31.75],[7.42,32.3]], te:[[0,32.9],[7.0,34.4],[7.3,34.4],[7.42,34.25]], th:[[0,0.8],[7.0,0.34],[7.3,0.2],[7.42,0.05]] });
const FL = lifting({ name:'dorsalFillet', O:V3(XN,5.1,0), B:V3(0,1,0), C:V3(0,0,1), n:8, le:[[0,20.6],[0.45,22.9],[0.9,24.9],[1.5,26.6],[2.0,27.5]], te:[[0,30.5],[2.0,30.5]], th:[[0,0.75],[0.4,0.5],[1,0.44],[2.0,0.4]] });
const TP = [1,-1].map(sd => { const an = 5*PI/180; return lifting({ name:'tailplane', O:V3(XN,4.35,0), B:V3(0,Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),-Math.sin(an)*sd), n:12, le:[[0,28.2],[6.3,31.65],[6.5,31.85],[6.6,32.2]], te:[[0,32.3],[6.3,33.75],[6.5,33.75],[6.6,33.65]], th:[[0,0.48],[6.3,0.17],[6.5,0.1],[6.6,0.03]] }); });

// ================= UNDERCARRIAGE =================
[1,-1].forEach((sd,i) => { const x = X(18.9), z = 3.35*sd; leg({x,z,R:0.6,W:0.42,dz:0.36,dxs:[0],yTop:2.45,fwd:1.2,side:1.3,r:0.105});
  const S = WING[i].bot, t = s => WING[i].f(s,3.3); patch(S, rectQ(t(18.2),2.3,t(19.6),3.75), darkM, 0.01, 8, 6); loop(S, rectQ(t(18.2),2.3,t(19.6),3.75), whiteD, 0.04); door(V3(X(18.9),2.3,z+0.62*sd), 1.5, 1.05, sd*0.12, 0, 0.035); door(V3(X(18.9),1.15,0.9*sd), 1.9, 0.62, sd*0.1, 0, 0.035); });
well(F, 4.35, PI-0.27, 6.55, PI+0.27, 7); nose({s:5.55,R:0.42,W:0.27,dz:0.24,yTop:1.36,dw:0.5,dl:1.9,dh:0.6});

// ================= WEAPONS: internal bay in the forward belly, anti-ship missiles outboard =================
line(F, [[7.6,PI],[12.1,PI]], gapM, 0.045); [0.52,-0.52].forEach(a => { line(F, [[7.6,PI+a],[12.1,PI+a]], gapM, 0.06); rivets(F, [7.7,PI+a*0.93],[12.0,PI+a*0.93], 70, 0.014); [8.0,9.2,10.4,11.6].forEach(s => stick(box(0.26,0.05,0.09,0.01), steel, F, s, PI+a, 0.015)); }); [7.6,9.1,10.6,12.1].forEach((s,k) => F.hoop(s,PI-0.52,PI+0.52,k%3?seamM:gapM,k%3?0.03:0.06)); quilt(F, [7.6,9.1,10.6,12.1], [PI-0.52,PI,PI+0.52], (a,b) => (a+b)%2?skinD:skinL);
const A0 = turned([[0,-1.98],[0.12,-1.97],[0.165,-1.75],[0.175,-1.5],[0.175,1.3],[0.165,1.52],[0.125,1.75],[0.065,1.92],[0,1.97]],26), A1 = merge([finSet([[0.5,0.16],[-0.2,0.16],[-0.1,0.6],[0.12,0.6]],0.022), finSet([[-1.55,0.16],[-1.92,0.15],[-1.94,0.43],[-1.72,0.43]],0.02)]), A2 = merge([turned([[0.1765,1.18],[0.177,1.23]],26), turned([[0.1765,-0.62],[0.177,-0.58]],26), turned([[0,-2.0],[0.1,-2.0],[0.11,-1.95]],20), bar(-0.5,-0.4,0.19,0.05,0.07), bar(0.45,0.55,0.19,0.05,0.07)]), AS = turned([[0.126,1.75],[0.066,1.922],[0.001,1.974]],24);
WING.forEach((W,i) => { const sd = i ? -1 : 1; [6.85,11.2,12.9,14.5].forEach((z,n) => { const b = z/Math.cos(wa), le = W.le(b), u = W.pt(0.4,b,-1).y, y = u-0.34; pylon(le+0.1, le+2.5, u+0.14, y, z*sd, 0.3, 0.15); add(box(1.7,0.08,0.15,0.02), skinD, X(le+1.35), y-0.01, z*sd).name = 'ejector';
  if(n===0) return; const c = le+1.1, st = group(X(c),y-0.24,z*sd); [[A0,misM],[A1,misM],[A2,misD],[AS,misD]].forEach(([g,m]) => add(g, m, 0,0,0, st).name = 'missile'); [1,-1].forEach(k => [0.45,-0.55].forEach(d => rod(V3(X(le+1.35)+d,y,z*sd+k*0.06), V3(X(le+1.35)+d,y-0.1,z*sd+k*0.12), 0.018, steel, 6))); }); });

// ================= SKIN DETAIL =================
F.hoop(1.75,0,2*PI,gapM,0.036); rivets(F, [1.86,0.05],[1.86,2*PI-0.05], 80); [0,1,2,3,4,5].forEach(k => line(F, [[0.45,k*PI/3+0.3],[1.7,k*PI/3+0.3]], gapM, 0.022));
hullSkin(F, [5.2,7.6,9.1,10.6,12.1,14,16,18,20,22,24,26,27.8,29.6,31.4,33,34.6], [0.38,0.85,1.62,2.05,2.6], 5.2, 34.5); F.hoop(34.6,0,2*PI,gapM,0.05); [35.6,36.6,37.6].forEach(s => F.hoop(s));
// flat radar arrays on the nose flanks, electronic support dome above the cockpit, satcom and electro-optical turret
dome(F, 5.35, 0, 1.15, 0.36, 0.62).name = 'esmDome'; dome(F, 13.2, 0, 1.25, 0.34, 0.6).name = 'satcom'; [1,-1].forEach(k => { const a = PI/2+0.42; patch(F, rectQ(1.95,k*a,3.6,k*(a+0.42)), radM, 0.012, 8, 6); loop(F, rectQ(1.95,k*a,3.6,k*(a+0.42)), gapM, 0.04); patch(F, rectQ(30.3,k*1.25,32.6,k*1.85), radM, 0.012, 8, 6); loop(F, rectQ(30.3,k*1.25,32.6,k*1.85), gapM, 0.04); });
{ const p = F.pt(3.75,PI); add(cyl(0.36,0.3,0.2,24), skinD, p.x, p.y-0.04, 0).name = 'sensorRing'; add(new THREE.SphereGeometry(0.27,24,16), radM, p.x, p.y-0.2, 0); const w = add(cyl(0.12,0.12,0.02,20), glassD, p.x+0.245, p.y-0.25, 0.05); w.rotation.z = -PI/2-0.25; }
[0,1].forEach(i => { const sd = i ? -1 : 1, f = a => sd*a, W = WING[i];
  line(F, [[4.7,f(1.5)],[33.2,f(1.5)]], team, 0.2, 0.016);
  // big observers' bubble windows, doors, few portholes
  [[5.65,1.28],[25.0,1.28]].forEach(([s,a]) => { disc(F,s,f(a),0.38,frameM,0.01,0.03,28); const m = stick(new THREE.SphereGeometry(0.31,24,14), glassM, F, s, f(a), -0.02); m.scale.y = 0.62; m.name = 'bubbleWindow'; });
  if(sd<0) cabinDoor(F, 7.0, 1.2, 1.95, 0.85, f, 1); else cabinDoor(F, 23.3, 1.2, 1.9, 0.8, f, 1); [9.9,13.0,16.2,21.6].forEach(s => porthole(F, s, f(1.25), 0.12));
  accessPanels(F, f, [[3.9,1.9],[6.4,2.1],[8.5,1.72],[11.0,1.7],[13.6,1.7],[22.4,2.15],[24.6,2.2],[26.6,1.75],[28.6,1.75],[31.0,2.1]]); vent(F, 10.2, f(1.95), 0.7, 0.34, 7); vent(F, 27.2, f(1.95), 0.6, 0.3, 6); line(F, [[4.0,f(1.62)],[4.7,f(1.62)]], slime, 0.08, 0.012);
  lampBall(F.pt(33.4,f(1.6)),0.16,diel,2); lampBall(F.pt(4.6,f(1.95)),0.13,diel,1.6);
  wingSkin(W, sd, { b0:2.3, b1:17.0, ail:13.4, cf:[[2.3,1.95],[6.2,1.6],[17,0.62]], slat:0.42, slats:[3.8,6.4,9.9,13.2], flaps:[2.3,6.3,10.0,13.4,16.9], ribs:[2.5,3.8,5.2,6.4,7.6,9.0,10.4,11.8,13.2,14.6,16.2], team:[15.4,1.0], sp:0.85, spoilers:[[2.7,4.1],[4.2,5.8],[6.6,8.0],[8.1,9.5],[10.2,11.6],[11.7,13.1]], canoes:[[4.0,1.25,0.22],[6.9,1.15,0.2],[10.1,1.0,0.18],[13.3,0.85,0.15]], wicks:[14,15,16,17] });
  lampBall(W.pt(0.06,17.66,0), 0.085, sd>0?grnL:redL, 2.4); lampBall(W.bot.pt(0.03,3.1), 0.11, lamp, 1); [[0.2,2.45],[0.2,3.5]].forEach(([t,b]) => line(W.top, [[t,b],[0.55,b]], gapM, 0.06));
  finSkin(FN, i, { b0:1.2, b1:6.8, team:[5.25,0.85], w:0.36 }); { const L = i?FL.bot:FL.top; [0.4,1.1].forEach(b => line(L, [[0.12,b],[0.95,b]])); } patch(i?FN.bot:FN.top, rectQ(0.01,6.95,0.985,7.28), diel, 0.006); tailSkin(TP[i], { b0:1.0, b1:6.2 });
  [13.5,15.5,17.5,19.5,21.5].forEach(s => BF.hoop(s,f(1.7),f(PI))); line(BF, [[13,f(2.4)],[23.5,f(2.4)]]);
});
// sonobuoy launch tubes under the rear fuselage
for(let a=0;a<5;a++) for(let b=0;b<6;b++){ const s = 22.9+a*0.42, q = PI+(b-2.5)*0.13; disc(F,s,q,0.11,steel,0.008,0.02,16); disc(F,s,q,0.08,darkM,0.014,0.02,14); }
[[7.2,0.4],[9.7,0.3],[15.6,0.4],[18.6,0.34],[20.4,0.42]].forEach(([s,h]) => blade(F, s, 0, h, h*1.2)); [[7.1,0.32],[21.9,0.4],[26.2,0.36],[27.6,0.3]].forEach(([s,h]) => blade(F, s, PI, h, h*1.2)); [8.2,17].forEach(s => hatch(F, s, 0.17));
stick(new THREE.SphereGeometry(0.13,16,10), redL, F, 11.3, 0, 0).scale.y = 0.8; stick(new THREE.SphereGeometry(0.13,16,10), redL, BF, 16.5, PI, 0).scale.y = 0.8; lampBall(FN.pt(1,6.9,0), 0.06, lamp, 1.5);
}});
