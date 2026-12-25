// ENGINE POSITIONS (x, y, z), model metres, nose +X, ground y=0, before the viewer re-centres the model along x
//   propeller hubs (origins of propeller_1..4, axis along x, tip radius 2.05):
//     propeller_1 ( 9.05, 4.52,  4.95)   propeller_2 ( 9.05, 4.52, -4.95)   propeller_3 ( 8.60, 4.36,  9.75)   propeller_4 ( 8.60, 4.36, -9.75)
//   turbine exhausts (radius 0.27): inner ( 2.50, 4.10, +-4.95)   outer ( 2.05, 3.94, +-9.75)
registerVehicle({ id:'cn-kj500', name:'Shaanxi KJ-500', nation:'China', role:'Early warning aircraft', build(K){
// KJ-500: Y-9 airframe, 36 m long, 38 m span, 11.3 m high. s = metres aft of the nose tip.
// Fixed three-array radar disc on two struts behind the wing, four six-blade turboprops, listening arrays on nose and tail flanks.
const XN = 18, X = s => XN - s, SW = 0.028;
const SKIN = 0x686f73, SKINL = 0x70787c, SKIND = 0x60676b, SEAM = 0x474d51, FAST = 0x585f63, GLASS = 0x1f2326, DIEL = 0x787e7f, RADM = 0x565c5f;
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
const fT = pchip([[0,2.6],[0.04,2.78],[0.25,3.1],[0.8,3.46],[1.6,3.78],[2.3,4.02],[2.9,4.5],[3.5,4.93],[4.2,5.2],[5,5.27],[7,5.18],[30,5.18],[33,5.05],[35.2,4.8],[35.8,4.62]]);
const fB = pchip([[0,2.6],[0.04,2.42],[0.25,2.1],[0.8,1.7],[1.6,1.36],[3,1.13],[5,1.08],[21.5,1.08],[23.5,1.35],[27,2.35],[31,3.55],[34,4.2],[35.3,4.47],[35.8,4.58]]);
const fC = pchip([[0,2.6],[1.6,2.66],[3.5,2.95],[6,3.13],[21,3.13],[25,3.55],[29,4.1],[33,4.55],[35.8,4.6]]);
const F = tube({ seg:64, cy:fC, Ht:s => fT(s)-fC(s), Hb:s => fC(s)-fB(s),
  W:[[0,0.02],[0.04,0.19],[0.25,0.55],[0.8,0.96],[1.6,1.34],[2.6,1.66],[3.6,1.86],[5,2.0],[7,2.05],[21,2.05],[25,1.86],[29,1.35],[32.5,0.8],[35.2,0.34],[35.65,0.18],[35.8,0.03]], n:[[0,2],[4,2.08],[36,2.08]] });
F.skin([0,0.02,0.05,0.1,0.18,0.3,0.48,0.7,1.0,1.35,1.6], radM, {cap0:true}).name = 'radome';
F.skin(stations(1.6,5.6,0.16).concat(stations(6,35.2,0.4),[35.45,35.65,35.8]), skin, {cap1:true}).name = 'fuselage';
const D = tube({ seg:48, cy:() => 4.75, W:[[9.6,0.4],[10.6,1.05],[12.2,1.5],[16.4,1.5],[18.6,0.95],[20.4,0.3]], Ht:[[9.6,0.4],[10.8,0.66],[12.4,0.98],[14,1.02],[16,0.94],[18.5,0.62],[20.4,0.4]], Hb:() => 0.4, n:() => 2.4 });
D.skin(stations(9.6,20.4,0.3), skin, {cap0:true,cap1:true}).name = 'wingSaddle';

// ================= COCKPIT =================
const pane = q => { patch(F, q, glassM, 0.007, 8, 8); line(F, [...q, q[0]], frameM, 0.055, 0.014); };
pane([[2.33,-0.19],[3.12,-0.17],[3.12,0.17],[2.33,0.19]]);
[1,-1].forEach(sd => { const f = a => a*sd;
  pane([[2.34,f(0.26)],[3.13,f(0.23)],[3.24,f(0.6)],[2.52,f(0.68)]]);
  pane([[2.58,f(0.75)],[3.3,f(0.67)],[3.52,f(0.98)],[2.98,f(1.08)]]);
  pane([[3.12,f(1.12)],[3.64,f(1.02)],[4.02,f(1.02)],[4.02,f(1.27)]]);
  pane([[4.12,f(1.02)],[4.72,f(1.04)],[4.72,f(1.28)],[4.12,f(1.27)]]);
  pane([[3.5,f(0.2)],[3.86,f(0.2)],[3.92,f(0.5)],[3.58,f(0.52)]]);
  { const n = F.nrm(2.8,f(0.5)), A = F.pt(2.27,f(0.34)).addScaledVector(n,0.02), E = F.pt(2.82,f(0.52)).addScaledVector(n,0.03); rod(A,E,0.011,gapM,6); disc(F,2.25,f(0.34),0.035,gapM,0.02,0.05,10); }
  pitot(F, 1.95, f(1.5), 0.42); pitot(F, 2.1, f(1.8), 0.42); disc(F,2.8,f(1.75),0.06,steel); });

// ================= WING: straight taper, outer panels drooping slightly =================
const wa = 2*PI/180, WY = 4.98, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,WY,0), B:V3(0,-Math.sin(wa),Math.cos(wa)*sd), C:V3(0,Math.cos(wa),Math.sin(wa)*sd), n:20,
  le:[[0,11.55],[5.6,11.75],[18.4,13.6],[18.85,13.8],[19.02,14.25]], te:[[0,16.75],[5.6,16.6],[18.4,15.55],[18.85,15.45],[19.02,15.2]], th:[[0,0.84],[5.6,0.72],[18.4,0.25],[18.85,0.15],[19.02,0.04]] }));

// ================= ENGINES AND PROPELLERS =================
// one scimitar blade: thin twisted loft along +y
const bladeProp = (() => { const pr = [0.2,0.32,0.5,0.8,1.15,1.5,1.8,1.97,2.05], ch = [0.13,0.15,0.23,0.33,0.37,0.35,0.28,0.18,0.06], tw = [1.05,1.0,0.92,0.78,0.64,0.52,0.45,0.42,0.4], th = [0.13,0.1,0.07,0.05,0.036,0.026,0.02,0.014,0.008], sw = [0,0,0.02,0.05,0.05,0.01,-0.07,-0.14,-0.19];
  const all = []; [[0,9]].forEach(([a,b]) => { const rings = pr.slice(a,b).map((r,i) => Array.from({length:14}, (_,k) => { const q = 2*PI*k/14, u = Math.cos(q)*ch[i]/2+sw[i], v = Math.sin(q)*th[i]/2; const c = Math.cos(tw[i]), s = Math.sin(tw[i]); return V3(u*c*1+v*s, r, u*s-v*c); })); all.push(loft(rings, {cap0:true,cap1:true})); });
  const g = []; for(let i=0;i<6;i++){ const c = all[0].clone(); c.rotateX(i*PI/3); g.push(c); } return merge(g); })();
const tipBand = (() => { const g = [], mk = (r,c,w,t,o) => Array.from({length:14}, (_,k) => { const q = 2*PI*k/14, u = Math.cos(q)*(c/2+0.006)+o, v = Math.sin(q)*(t/2+0.005); return V3(u*Math.cos(w)+v*Math.sin(w), r, u*Math.sin(w)-v*Math.cos(w)); });
  const a = loft([mk(1.8,0.28,0.45,0.02,-0.07), mk(1.89,0.23,0.435,0.017,-0.105)], {cap0:true,cap1:true}); for(let i=0;i<6;i++){ const c = a.clone(); c.rotateX(i*PI/3); g.push(c); } return merge(g); })();
const cuffs = (() => { const g = []; for(let i=0;i<6;i++){ const b = cyl(0.085,0.1,0.14,14); b.translate(0,0.29,0); b.rotateX(i*PI/3); g.push(b); } return merge(g); })();
const spin = turned([[0,-0.2],[0.33,-0.2],[0.335,-0.05],[0.315,0.15],[0.25,0.38],[0.15,0.56],[0.05,0.65],[0,0.66]],30), backplate = turned([[0,-0.24],[0.35,-0.24],[0.355,-0.19],[0,-0.19]],30);
const propM = M(0x2c2f31, {flatShading:false, roughness:0.6}), tipM = M(0x9c8f63, smooth);
const propeller_1=group(9.05,4.52,4.95); const propeller_2=group(9.05,4.52,-4.95); const propeller_3=group(8.6,4.36,9.75); const propeller_4=group(8.6,4.36,-9.75);
[propeller_1,propeller_2,propeller_3,propeller_4].forEach((Q,i) => { Q.name = 'propeller_'+(i+1); add(bladeProp, propM, 0,0,0, Q).name = 'blades'; add(tipBand, tipM, 0,0,0, Q); add(cuffs, steel, 0,0,0, Q); add(spin, whiteD, 0,0,0, Q).name = 'spinner'; add(backplate, steel, 0,0,0, Q); });
const NAC = []; [[4.95,8.95,4.52],[9.75,9.4,4.36]].forEach(([ez,s0,y0],e) => [1,-1].forEach((sd,i) => { const z = ez*sd, W = WING[i], y = y0-0.12;
  const N = tube({ sd, seg:48, z:() => ez, cy:[[s0+0.27,y0],[s0+1.5,y0-0.06],[s0+4,y0-0.16],[s0+6.4,y0-0.42]], W:[[s0+0.27,0.52],[s0+0.4,0.57],[s0+1.2,0.62],[s0+3.5,0.6],[s0+5,0.45],[s0+6.4,0.28]],
    Ht:[[s0+0.27,0.52],[s0+0.4,0.57],[s0+1.2,0.62],[s0+2.6,0.68],[s0+5,0.45],[s0+6.4,0.28]], Hb:[[s0+0.27,0.52],[s0+0.4,0.57],[s0+1.2,0.66],[s0+3.5,0.62],[s0+5,0.45],[s0+6.4,0.28]], n:[[s0,2],[s0+3,2.2],[s0+6.4,2]] }); NAC.push(N);
  N.skin([0.27,0.31,0.4,0.55].map(k => s0+k).concat(stations(s0+0.75,s0+6.4,0.22)), skin).name = 'nacelle';
  // annular intake around the spinner
  add(loft([N.ring(s0+0.27),N.ring(s0+0.24,0.02),N.ring(s0+0.25,0.05),N.ring(s0+0.4,0.09)]), nozL).name = 'lip'; const mk = (s,r,yy=y0) => Array.from({length:40},(_,k) => V3(X(s), yy+r*Math.cos(2*PI*k/40), z+r*Math.sin(2*PI*k/40)));
  add(loft([mk(s0+0.3,0.475),mk(s0+0.7,0.42)], {inward:true, cap1:true}), darkM); { const h = add(cyl(0.3,0.33,0.62,28), steel, X(s0+0.45), y0, z); h.rotation.z = PI/2; }
  for(let k=0;k<8;k++){ const a = k*PI/4+0.2, d = V3(0,Math.cos(a),Math.sin(a)), c = V3(X(s0+0.42),y0,z); rod(c.clone().addScaledVector(d,0.28), c.clone().addScaledVector(d,0.5), 0.014, steel, 6); }
  // oil cooler scoop under the chin
  const O = tube({ sd, seg:32, z:() => ez, cy:[[s0+0.55,y0-0.68],[s0+2.8,y0-0.55]], W:[[s0+0.55,0.27],[s0+0.75,0.33],[s0+1.6,0.32],[s0+2.8,0.08]], Ht:() => 0.18, Hb:[[s0+0.55,0.13],[s0+0.75,0.19],[s0+1.6,0.18],[s0+2.8,0.05]], n:() => 2.6 });
  O.skin(stations(s0+0.55,s0+2.8,0.18), skin, {cap1:true}).name = 'oilCooler'; add(loft([O.ring(s0+0.55),O.ring(s0+0.52,0.02),O.ring(s0+0.6,0.045)]), nozL); add(loft([O.ring(s0+0.58,0.035),O.ring(s0+0.9,0.05)], {inward:true, cap1:true}), darkM);
  for(let k=-2;k<=2;k++) add(box(0.02,0.22,0.012,0), steel, X(s0+0.64), y0-0.675, z+k*0.09);
  // jet pipe and heat stain plate
  const yx = y0-0.42; const p = add(lathe([[0.28,-0.3],[0.285,0],[0.27,0.18],[0.245,0.18]],32), nozM, X(s0+6.37), yx, z); p.rotation.z = PI/2; p.name = 'nozzle'; add(loft([mk(s0+6.55,0.245,yx),mk(s0+6.2,0.25,yx)], {inward:true, cap1:true}), nozD);
  patch(N, rectQ(s0+5.6,-1.4,s0+6.38,1.4), burnt, 0.005, 5, 14); [0.62,1.5,2.45,3.4,4.4,5.4].forEach(d => { const a = d>2 ? 1.15 : 0; N.hoop(s0+d,a,2*PI-a); rivets(N, [s0+d+0.06,a+0.05],[s0+d+0.06,2*PI-a-0.05], 44, 0.012); });
  [1.1,-1.1].forEach(a => line(N, [[s0+0.62,a],[s0+5.4,a]], gapM, 0.026)); [2.3,-2.3].forEach(a => line(N, [[s0+0.62,a],[s0+5.4,a]]));
  [1,-1].forEach(k => { vent(N, s0+1.95, 1.5*k, 0.5, 0.2, 6); vent(N, s0+3.9, 2.0*k, 0.4, 0.18, 5); panel(N, s0+0.75,1.35*k,s0+1.4,1.95*k, k>0?skinD:skinL); panel(N, s0+2.6,1.5*k,s0+3.3,2.1*k, k>0?skinL:skinD); [0.9,1.7,2.8].forEach(d => stick(box(0.1,0.014,0.05,0), steel, N, s0+d, 1.1*k, 0.01)); });
  blade(N, s0+3.1, PI, 0.14, 0.16); }));

// ================= RADAR DISC, FIXED, ON TWO STRUTS =================
const DS = 19.3, DY = 7.55, DR = 3.85, prof = pchip([[0,0.6],[1.2,0.59],[2.3,0.53],[3.0,0.42],[3.5,0.27],[3.75,0.13],[3.85,0.0]]);
{ const rs = [0,0.6,1.2,1.8,2.4,2.85,3.2,3.45,3.62,3.74,3.81,3.85], up = rs.map(r => [r, prof(r)]), lo = rs.slice(0,-1).reverse().map(r => [r,-prof(r)*0.92]);
  add(new THREE.LatheGeometry(up.concat(lo).reverse().map(p => new THREE.Vector2(Math.max(p[0],0.0001),p[1])),72), skin, X(DS), DY, 0).name = 'radarDisc';
  const R3 = [1,-0.92].map(k => surface((r,a) => V3(X(DS)+r*Math.cos(a), DY+k*prof(r), r*Math.sin(a)), () => V3(0,Math.sign(k),0)));
  R3.forEach((S,u) => { // darker dielectric rim over the three arrays, split by metal ribs every 120 degrees
    [0,1,2].forEach(k => { const a0 = k*2*PI/3+PI/3+0.055, a1 = a0+2*PI/3-0.11, m = patch(swap(S), [[a0,2.75],[a1,2.75],[a1,3.83],[a0,3.83]], radM, 0.005, 36, 7); m.name = 'arrayWindow'; [a0,a1].forEach(a => line(S, [[1.0,a],[3.82,a]], gapM, 0.03)); [2.75,3.3].forEach(r => line(S, stations(a0,a1,0.12).map(a => [r,a]), seamM, 0.026)); });
    [1.0,1.9].forEach(r => { line(S, stations(0,2*PI,0.15).map(a => [r,a]), seamM, 0.028); rivets(S, [r+0.07,0],[r+0.07,2*PI], 72, 0.013); }); rivets(S, [2.68,0],[2.68,2*PI], 130, 0.013); for(let k=0;k<12;k++){ const a = k*PI/6; line(S, [[1.0,a],[2.72,a]]); }
    if(!u) patch(swap(S), [[0,2.3],[2*PI,2.3],[2*PI,2.52],[0,2.52]], team, 0.008, 72, 2).name = 'teamRing'; });
  // satcom dome, beacon and lifting lugs on the crown
  { const m = add(new THREE.SphereGeometry(1,32,16), diel, X(DS)+0.1, DY+0.57, 0); m.scale.set(0.82,0.26,0.82); m.name = 'satcom'; const t = add(new THREE.TorusGeometry(0.8,0.02,6,40), seamM, X(DS)+0.1, DY+0.6, 0); t.rotation.x = PI/2; }
  [0,1,2,3].forEach(k => { const a = k*PI/2+PI/4; add(box(0.12,0.06,0.05,0), steel, X(DS)+1.45*Math.cos(a), DY+prof(1.45)+0.02, 1.45*Math.sin(a)); }); stick(new THREE.SphereGeometry(0.09,14,8), redL, R3[0], 2.1, PI, 0).scale.y = 0.9;
  [1,-1].forEach(sd => { const L = DY-4.6, tilt = -0.10*sd, st = lifting({ name:'radarStrut', O:V3(XN,4.75,1.18*sd), B:V3(0,1,tilt), C:V3(0,-tilt*sd,1*sd), n:8, le:[[0,17.2],[0.5,17.75],[2.35,18.15]], te:[[0,21.9],[0.5,21.2],[2.35,20.7]], th:[[0,0.62],[0.5,0.42],[2.35,0.4]] });
    [st.top,st.bot].forEach(S => { [0.75,1.5,2.1].forEach(b => { line(S, [[0.05,b],[0.95,b]]); rivets(S, [0.08,b+0.06],[0.92,b+0.06], 26, 0.012); }); line(S, [[0.25,0.3],[0.25,2.25]]); line(S, [[0.72,0.3],[0.72,2.25]]); panel(S, 0.36,0.9,0.6,1.35, skinL); }); });
  // cross bracing between the struts
  [[18.7,5.35,6.95],[20.2,5.35,6.95]].forEach(([s,a,b]) => { rod(V3(X(s),a,1.1),V3(X(s),b,-0.98),0.05,skinD,12); rod(V3(X(s),a,-1.1),V3(X(s),b,0.98),0.05,skinD,12); }); }

// ================= TAIL =================
const FN = lifting({ name:'fin', O:V3(XN,4.9,0), B:V3(0,1,0), C:V3(0,0,1), n:14, le:[[0,27.0],[5.9,31.2],[6.2,31.55],[6.38,32.2]], te:[[0,34.4],[5.9,34.3],[6.2,34.2],[6.38,33.9]], th:[[0,0.78],[5.9,0.32],[6.2,0.2],[6.38,0.05]] });
const FL = lifting({ name:'dorsalFillet', O:V3(XN,4.95,0), B:V3(0,1,0), C:V3(0,0,1), n:8, le:[[0,22.2],[0.32,24.0],[0.8,25.9],[1.5,27.7],[2.1,28.7]], te:[[0,31],[2.1,31]], th:[[0,0.62],[0.32,0.42],[1,0.38],[2.1,0.34]] });
const TP = [1,-1].map(sd => lifting({ name:'tailplane', O:V3(XN,4.72,0), B:V3(0,0,sd), C:V3(0,1,0), n:10, le:[[0,30.2],[5.9,31.75],[6.05,31.9],[6.12,32.2]], te:[[0,34.0],[5.9,33.45],[6.05,33.4],[6.12,33.25]], th:[[0,0.42],[5.9,0.17],[6.05,0.1],[6.12,0.03]] }));
const VS = [1,-1].map(sd => { const a = 0.42, r = lifting({ name:'ventralStrake', O:V3(XN,F.pt(29.5,PI-0.62).y+0.12,F.pt(29.5,PI-0.62).z*sd*0.96), B:V3(0,-Math.cos(a),Math.sin(a)*sd), C:V3(0,Math.sin(a),Math.cos(a)*sd), n:4, le:[[-0.6,27.2],[0,27.8],[0.7,28.9]], te:[[-0.6,31.1],[0,31.0],[0.7,30.7]], th:[[-0.6,0.1],[0,0.1],[0.7,0.06]] }); [r.top,r.bot].forEach(S => { line(S, [[0.06,0.5],[0.95,0.5]]); rivets(S, [0.1,0.57],[0.9,0.57], 20, 0.012); }); return r; });

// ================= SPONSONS AND UNDERCARRIAGE =================
const POD = [1,-1].map(sd => tube({ sd, seg:48, z:() => 1.75, cy:[[11.4,1.95],[13.4,1.72],[17.6,1.72],[20.6,2.1]], W:[[11.4,0.05],[11.6,0.35],[12.2,0.72],[13.4,1.0],[17.2,1.0],[19.2,0.55],[20.6,0.05]],
  Ht:[[11.4,0.05],[11.6,0.3],[12.2,0.6],[13.4,0.86],[17.2,0.86],[19.2,0.52],[20.6,0.05]], Hb:[[11.4,0.05],[11.6,0.32],[12.2,0.6],[13.4,0.8],[17.2,0.8],[19.2,0.48],[20.6,0.05]], n:[[11.4,2],[13.4,2.7],[17.2,2.7],[20.6,2]] }));
POD.forEach((P,i) => { const sd = i ? -1 : 1, x = X(15.3), z = 2.0*sd, R = 0.53; P.skin([11.4,11.44,11.52,11.65,11.85].concat(stations(12.1,20.2,0.27),[20.4,20.6]), skin, {cap0:true,cap1:true}).name = 'sponson'; well(P, 13.9, PI-0.62, 16.7, PI+0.62, 7);
  [0.62,-0.62].forEach(dx => { [1,-1].forEach(k => { wheel(x+dx, R, z+k*0.3, 0.32, k, 9); const b = add(cyl(R*0.45,R*0.45,0.08,22), steel, x+dx, R, z+k*0.13); b.rotation.x = PI/2; }); const a = add(cyl(0.065,0.065,0.68,14), white, x+dx, R, z); a.rotation.x = PI/2; });
  add(box(1.46,0.17,0.15,0.03), white, x, R+0.04, z).name = 'bogie'; rod(V3(x,R,z), V3(x,1.02,z), 0.09, chrome, 18); rod(V3(x,R-0.02,z), V3(x,R+0.24,z), 0.135, white, 16); rod(V3(x,0.88,z), V3(x,1.3,z), 0.14, white, 20).name = 'mainLeg'; rod(V3(x,0.88,z), V3(x,0.96,z), 0.165, whiteD, 20); rod(V3(x,0.95,z), V3(x+0.85,1.1,z), 0.05, white, 12); rod(V3(x,0.98,z+0.08), V3(x-0.8,1.1,z+0.08), 0.045, chrome, 10); links(x-0.12, 0.98, 0.66, z, -0.2, 0.028);
  hoses([V3(x+0.16,1.1,z),V3(x+0.2,0.85,z),V3(x+0.1,0.66,z)]); [1,-1].forEach(k => door(V3(X(15.3),0.98,z+k*0.6), 2.7, 0.36, k*0.4, 0, 0.032));
  [12.6,13.8,15.3,16.8,18.2,19.4].forEach(s => { P.hoop(s,0.1,2.45); rivets(P, [s+0.06,0.2],[s+0.06,2.4], 32, 0.013); }); [0.85,1.7].forEach(a => line(P, [[12.0,a],[19.6,a]])); quilt(P, [12.6,13.8,15.3,16.8,18.2,19.4], [0.85,1.7,2.3], (a,b) => [skinL,null,skinD][(a+b)%3]);
  vent(P, 17.5, 1.45, 0.8, 0.34, 8); vent(P, 13.2, 1.45, 0.6, 0.28, 6); [1.3,1.8].forEach(a => { disc(P,11.86,a,0.12,steel,0.01,0.04); disc(P,11.86,a,0.095,lamp,0.025,0.035); });
  [18.6,19.0].forEach(s => { stick(box(0.32,0.03,0.26,0), darkM, P, s, 1.4, 0.012); for(let q=0;q<3;q++) stick(box(0.018,0.045,0.26,0), steel, P, s-0.1+q*0.1, 1.4, 0.014); }); });
{ const x = X(5.0), R = 0.45; well(F, 3.8, PI-0.27, 6.1, PI+0.27, 7); [1,-1].forEach(k => { wheel(x, R, k*0.25, 0.26, k, 8); door(V3(X(4.9),1.13,k*0.52), 2.0, 0.55, k*0.12, 0, 0.032); const t = add(cyl(0.04,0.04,0.2,12), steel, x+0.03, 0.92, k*0.12); t.rotation.z = PI/2; });
  const a = add(cyl(0.055,0.055,0.56,14), white, x, R, 0); a.rotation.x = PI/2; rod(V3(x,R-0.06,0), V3(x,0.9,0), 0.07, chrome, 16); rod(V3(x,R-0.08,0), V3(x,R+0.15,0), 0.1, white, 14); rod(V3(x,0.78,0), V3(x,1.3,0), 0.105, white, 18).name = 'noseLeg'; rod(V3(x,0.78,0), V3(x,0.85,0), 0.125, whiteD, 18);
  links(x-0.1, 0.84, 0.52, 0, -0.17, 0.024); rod(V3(x,0.95,0), V3(x-0.85,1.2,0), 0.045, white, 12); rod(V3(x,1.0,0.07), V3(x+0.6,1.2,0.07), 0.034, chrome, 10); hoses([V3(x+0.12,1.2,0),V3(x+0.13,0.8,0),V3(x+0.05,0.52,0)]);
  add(box(0.07,0.06,0.34,0.01), whiteD, x+0.12, 1.02, 0); [-0.13,0.13].forEach(z => { const h = add(cyl(0.07,0.045,0.08,18), steel, x+0.18, 1.02, z); h.rotation.z = -PI/2; const l = add(cyl(0.06,0.06,0.012,18), lamp, x+0.223, 1.02, z); l.rotation.z = PI/2; }); }

// ================= SKIN DETAIL =================
F.hoop(1.6,0,2*PI,gapM,0.032); rivets(F, [1.68,0.05],[1.68,2*PI-0.05], 72); [0,1,2,3,4,5].forEach(k => line(F, [[0.4,k*PI/3+0.3],[1.55,k*PI/3+0.3]], gapM, 0.018));
const FR = [5.3,6.8,8.3,9.8,11.4,13.0,14.8,16.6,18.4,20.2,22.0,23.6,25.2,26.8,28.4,30.0,31.6,33.2]; FR.forEach(s => { F.hoop(s); rivets(F, [s+0.075,0.03],[s+0.075,2*PI-0.03], 96); });
const LA = [0.4,0.85,1.5,1.95,2.45,2.82]; LA.forEach(a => [a,-a].forEach(q => line(F, [[5.3,q],[33.2,q]]))); [0.85,1.95].forEach(a => [a,-a].forEach(q => rivets(F, [5.4,q+0.02],[33,q+0.02], 210)));
quilt(F, FR, LA, (a,b) => [skinL,null,null,skinD,null,skinL,null,skinD,null][(a*2+b*5)%9]); quilt(F, FR, LA.map(a => -a).reverse().concat([0,0.4]), (a,b) => [null,skinD,null,skinL,null,null,skinL,null,skinD][(a*4+b*2)%9]);
[10.8,12.4,14.2,16,17.8].forEach(s => { D.hoop(s,-1.4,1.4); rivets(D, [s+0.07,-1.35],[s+0.07,1.35], 46); }); line(D, [[10.4,0.5],[19.4,0.5]]); line(D, [[10.4,-0.5],[19.4,-0.5]]); quilt(D, [10.8,12.4,14.2,16,17.8], [-1.3,-0.5,0.5,1.3], (a,b) => [skinD,null,skinL,null][(a*3+b)%4]);
// belly: sealed ramp outline, long data-link fairing
line(F, [[22.4,PI-0.5],[28.2,PI-0.56]], gapM, 0.036); line(F, [[22.4,PI+0.5],[28.2,PI+0.56]], gapM, 0.036); [22.4,28.2].forEach(s => F.hoop(s,PI-0.53,PI+0.53,gapM,0.036)); { const m = stick(new THREE.SphereGeometry(1,28,14), diel, F, 9.4, PI, -0.02); m.scale.set(1.5,0.3,0.42); }
[0,1].forEach(i => { const sd = i ? -1 : 1, f = a => sd*a, W = WING[i], T = W.top, Bt = W.bot, H = TP[i];
  // team stripe, unbroken from cockpit to tail
  line(F, [[5.0,f(1.2)],[33.0,f(1.2)]], team, 0.21, 0.016);
  // flank listening arrays: nose cheek and the long rear fairing
  { const A = fairing(F, rectQ(6.0,f(1.52),8.2,f(1.98)), 0.13, diel); const B = fairing(F, rectQ(23.0,f(1.42),29.2,f(1.98)), 0.17, diel, 9, 24); [24.2,25.6,27.0,28.2].forEach(s => line(B.S, [[s,f(1.47)],[s,f(1.93)]], seamM, 0.026, 0.012)); line(A.S, [[7.1,f(1.56)],[7.1,f(1.94)]], seamM, 0.026, 0.012); }
  // doors, windows, service panels
  if(sd < 0){ panel(F, 8.6,f(1.46),9.35,f(2.16), skinL); loop(F, rectQ(8.6,f(1.46),9.35,f(2.16)), gapM, 0.042); porthole(F, 8.97, f(1.58), 0.09); stick(box(0.04,0.025,0.16,0), steel, F, 9.22, f(1.8), 0.02); }
  panel(F, 21.6,f(1.46),22.4,f(2.1), skinL); loop(F, rectQ(21.6,f(1.46),22.4,f(2.1)), gapM, 0.042); porthole(F, 22.0, f(1.58), 0.1);
  [10.3,20.9].forEach(s => porthole(F, s, f(1.52), 0.1));
  [[2.6,2.1],[3.7,1.65],[3.8,2.2],[9.9,2.05],[30.0,1.65],[31.8,1.5]].forEach(([s,a],k) => { panel(F, s,f(a),s+0.8,f(a+0.26), k%2?skinD:skinL); rivets(F, [s+0.06,f(a+0.03)],[s+0.74,f(a+0.03)], 12, 0.012); rivets(F, [s+0.06,f(a+0.23)],[s+0.74,f(a+0.23)], 12, 0.012); });
  vent(F, 10.6, f(0.62), 0.6, 0.3, 7); vent(F, 21.0, f(2.3), 0.6, 0.3, 7); vent(F, 26.0, f(0.75), 0.5, 0.24, 6); line(F, [[4.0,f(1.52)],[4.9,f(1.52)]], slime, 0.065, 0.012); line(F, [[30.1,f(1.42)],[31.2,f(1.42)]], slime, 0.065, 0.012);
  { const p = F.pt(1.95,f(2.2)); lampBall(p,0.13,diel,1.5); const q = F.pt(34.4,f(1.5)); lampBall(q,0.15,diel,2.0); }
  // wing
  const ch = b => W.te(b)-W.le(b), fc = b => 1-lerp(1.45,0.62,b/18.4)/ch(b); [T,Bt].forEach((S,u) => { edgeBand(S, W, 0.36, skinL, 1.9, 18.6); [4.2,5.7,9.0,10.5,13.5,16.2].forEach(b => line(S, [[0.004,b],[0.36/ch(b),b]], gapM, 0.03));
    line(S, stations(2.2,18.3,0.9).map(b => [fc(b),b]), gapM, 0.042); [2.2,7.2,11.8,18.3].forEach(b => line(S, [[fc(b),b],[0.996,b]], gapM, 0.042)); line(S, [[0.93,12.2],[0.91,15.0]], gapM, 0.026);
    [0.18,0.36,0.54].forEach(t => { line(S, [[t,2.2],[t,18.5]]); rivets(S, [t+0.014,2.3],[t+0.014,18.4], 150); }); const rb = [2.3,3.7,4.95,6.2,7.4,8.6,9.75,11,12.4,13.8,15.2,16.6,18]; rb.forEach(b => { line(S, [[0.1,b],[fc(b),b]]); rivets(S, [0.12,b+0.07],[fc(b)-0.02,b+0.07], 26); });
    quilt(swap(S), rb, [0.18,0.36,0.54,0.68], (a,b) => [skinL,null,null,skinD,null,null,skinL][(a*3+b*2+u)%7]); band(S, 16.9, 0.95); });
  [3.4,6.8,8.3,11.2].forEach(b => canoe(Bt, b, 0.8, 0.85, 0.16, 0.11)); [13.4,14.6,15.8,17,18.2].forEach(b => wick(W,b,0.28)); lampBall(W.pt(0.08,18.9,0), 0.08, sd>0?grnL:redL, 2.2); [3.0,7.4,12.6].forEach(b => disc(T,0.3,b,0.1,steel,0.01)); line(T, [[0.2,2.6],[0.6,2.6]], gapM, 0.05); lampBall(Bt.pt(0.04,7.3), 0.1, lamp, 1);
  // fin
  const S = i ? FN.bot : FN.top; edgeBand(S, FN, 0.32, skinL, 2.2, 5.9); [0.22,0.44].forEach(t => { line(S, [[t,0.7],[t,5.8]]); rivets(S, [t+0.012,0.7],[t+0.012,5.7], 60); }); line(S, [[0.64,0.6],[0.6,5.75]], gapM, 0.042); [0.6,5.75].forEach(b => line(S, [[0.64-(b-0.6)*0.0078,b],[0.996,b]], gapM, 0.04)); line(S, [[0.9,0.8],[0.88,3.6]], gapM, 0.026); const fr = [0.7,1.5,2.4,3.3,4.2,5.1,5.75]; fr.forEach(b => { line(S, [[0.06,b],[0.62,b]]); rivets(S, [0.08,b+0.07],[0.6,b+0.07], 38); });
  quilt(swap(S), fr, [0.22,0.44,0.6], (a,b) => [skinL,null,skinD,null][(a+b*3)%4]); patch(S, rectQ(0.01,5.85,0.985,6.18), diel, 0.005); band(S, 4.65, 0.8); if(!i) [2,3.4,4.8].forEach(b => wick(FN,b,0.28)); { const L = i?FL.bot:FL.top; line(L, [[0.1,0.36],[0.95,0.36]]); line(L, [[0.12,1.0],[0.95,1.0]]); }
  // tailplane
  [H.top,H.bot].forEach((S,u) => { edgeBand(S, H, 0.26, skinL, 0.9, 5.85); [0.22,0.44].forEach(t => { line(S, [[t,0.8],[t,5.8]]); rivets(S, [t+0.014,0.9],[t+0.014,5.7], 52); }); line(S, [[0.64,0.95],[0.64,5.7]], gapM, 0.04); [0.95,5.7].forEach(b => line(S, [[0.64,b],[0.996,b]], gapM, 0.04)); line(S, [[0.9,1.3],[0.9,3.2]], gapM, 0.024); const r = [1.0,1.9,2.8,3.7,4.6,5.5]; r.forEach(b => { line(S, [[0.08,b],[0.62,b]]); rivets(S, [0.1,b+0.06],[0.6,b+0.06], 26); }); quilt(swap(S), r, [0.22,0.44,0.62], (a,b) => [null,skinD,null,skinL][(a+b+u)%4]); });
  [3.4,4.6,5.6].forEach(b => wick(H,b,0.26));
});
// aerials, beacons, tail light, spine satcom
{ const m = stick(new THREE.SphereGeometry(1,28,14), diel, F, 8.2, 0, -0.03); m.scale.set(0.8,0.26,0.44); }
[[5.6,0.3],[6.8,0.36],[9.4,0.26],[24.0,0.3]].forEach(([s,h]) => blade(F, s, s>23?0.35:0, h, h*1.2)); [[6.7,0.36],[7.4,0.28],[11.6,0.36],[12.6,0.28],[18.6,0.36],[20.0,0.28],[21.4,0.36]].forEach(([s,h]) => blade(F, s, PI, h, h*1.2));
stick(new THREE.SphereGeometry(0.11,16,10), redL, D, 11.6, 0, 0).scale.y = 0.8; stick(new THREE.SphereGeometry(0.11,16,10), redL, F, 13.2, PI, 0).scale.y = 0.8; lampBall(V3(X(35.8),4.6,0), 0.08, lamp, 1.4);
[1,-1].forEach(k => { const a = F.pt(7.6,0.3*k), b = FN.pt(0.03,5.2,0); const a2 = a.clone().add(V3(0,0.25,0)); rod(a,a2,0.018,steel,8); });
}});
