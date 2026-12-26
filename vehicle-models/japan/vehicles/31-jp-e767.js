// ENGINE CENTRES (x, y, z), model metres, nose +X, ground y=0, before the viewer re-centres the model along x
//   intake lip (8.65, 2.12, +-7.9)   core exhaust (2.82, 2.12, +-7.9)   fan cowl radius 1.37
// ROTODOME: group radar_1, origin on its vertical axis (-5.95, 10.75, 0), radius 4.57
// E-767: 48.5 m long, 47.6 m span, 15.8 m high.
registerVehicle({ id:'jp-e767', name:'Boeing E-767', nation:'Japan', role:'Early warning aircraft', build(K){
const XN = 24.25, X = s => XN - s, SW = 0.034; // s = metres aft of the nose tip
const SKIN = 0x7c8183, SKINL = 0x848a8b, SKIND = 0x72787a, SEAM = 0x565c5f, FAST = 0x676d70, GLASS = 0x1f2326, DIEL = 0x85898a, RADM = 0x4e5558;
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
// ================= FUSELAGE: wide airliner hull with almost no windows =================
const fT = pchip([[0,3.95],[0.05,4.15],[0.3,4.52],[1,5.06],[1.7,5.46],[2.1,5.7],[2.8,6.2],[3.6,6.62],[4.8,7.0],[6.5,7.26],[8.5,7.36],[36,7.36],[40.5,7.2],[44,6.86],[46.2,6.5],[46.9,6.28],[47.2,6.05]]);
const fB = pchip([[0,3.95],[0.05,3.74],[0.3,3.34],[1,2.84],[2,2.44],[4,2.07],[6.5,1.95],[30.5,1.95],[33.5,2.25],[38,3.4],[43,4.82],[46.2,5.6],[46.9,5.82],[47.2,6.02]]);
const fC = pchip([[0,3.95],[2,4.15],[4,4.4],[7,4.65],[31,4.65],[38,5.35],[43,5.86],[47.2,6.04]]);
const F = tube({ seg:76, cy:fC, Ht:s => fT(s)-fC(s), Hb:s => fC(s)-fB(s), n:() => 2.03,
  W:[[0,0.02],[0.05,0.22],[0.3,0.62],[1,1.14],[2,1.62],[3,1.95],[4,2.18],[5.5,2.4],[7.5,2.515],[31.5,2.515],[36,2.25],[40,1.65],[44,0.9],[46.2,0.46],[46.9,0.27],[47.2,0.03]] });
F.skin([0,0.02,0.05,0.1,0.2,0.32,0.5,0.75,1.05,1.4], radM, {cap0:true}).name = 'radome';
F.skin(stations(1.4,7,0.2).concat(stations(7.5,46.5,0.5),[46.7,46.9,47.08,47.2]), skin, {cap1:true}).name = 'fuselage';
const BF = tube({ seg:52, cy:() => 2.75, W:[[13.2,0.3],[15,1.7],[17.5,2.62],[27,2.68],[30,1.9],[32.6,0.4]], Ht:() => 0.6, Hb:[[13.2,0.6],[15,0.85],[17.5,1.08],[27,1.1],[30,0.85],[32.6,0.5]], n:() => 2.8 });
BF.skin(stations(14,32.4,0.4), skin, {cap0:true,cap1:true}).name = 'wingFairing';

// ================= COCKPIT =================
const pane = q => { patch(F, q, glassM, 0.008, 8, 8); line(F, [...q, q[0]], frameM, 0.07, 0.016); };
[1,-1].forEach(sd => { const f = a => a*sd;
  pane([[2.02,f(0.03)],[2.98,f(0.03)],[3.06,f(0.5)],[2.1,f(0.6)]]);
  pane([[2.14,f(0.66)],[3.1,f(0.56)],[3.3,f(0.94)],[2.46,f(1.08)]]);
  pane([[2.56,f(1.13)],[3.38,f(0.99)],[3.8,f(1.02)],[3.45,f(1.25)]]);
  { const n = F.nrm(2.6,f(0.4)), A = F.pt(1.95,f(0.2)).addScaledVector(n,0.02), E = F.pt(2.6,f(0.42)).addScaledVector(n,0.035); rod(A,E,0.014,gapM,6); disc(F,1.93,f(0.2),0.045,gapM,0.02,0.06,10); }
  pitot(F, 2.5, f(1.6)); pitot(F, 2.5, f(1.8)); disc(F,3.6,f(1.72),0.08,steel); stick(box(0.2,0.012,0.13,0), steel, F, 3.9, f(1.6), 0.012); });

// ================= WING: low, strongly swept, broad inner section =================
const wa = -6*PI/180, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,2.75,0), B:V3(0,-Math.sin(wa),Math.cos(wa)*sd), C:V3(0,Math.cos(wa),Math.sin(wa)*sd), n:22,
  le:[[0,14.1],[2.5,15.9],[23.2,30.0],[23.65,30.4],[23.92,31.1]], te:[[0,26.2],[2.5,26.25],[8.3,26.75],[23.2,32.25],[23.65,32.4],[23.92,32.35]], th:[[0,1.6],[2.5,1.45],[8.3,0.88],[23.2,0.3],[23.65,0.18],[23.92,0.05]] }));
[1,-1].forEach((sd,i) => turbofan({W:WING[i],sd,ez:7.9,s0:15.6,y:2.12,k:1.05,wa}));

// ================= TAIL =================
const FN = lifting({ name:'fin', O:V3(XN,6.9,0), B:V3(0,1,0), C:V3(0,0,1), n:14, le:[[0,35.9],[8.5,44.2],[8.8,44.6],[8.92,45.3]], te:[[0,44.4],[8.5,48.2],[8.8,48.3],[8.92,48.2]], th:[[0,0.95],[8.5,0.36],[8.8,0.2],[8.92,0.05]] });
const FL = lifting({ name:'dorsalFillet', O:V3(XN,7.0,0), B:V3(0,1,0), C:V3(0,0,1), n:6, le:[[0,33.6],[0.4,35.0],[0.9,36.4],[1.4,37.2]], te:[[0,40],[1.4,40]], th:[[0,0.7],[0.4,0.55],[1.4,0.45]] });
const TP = [1,-1].map(sd => { const an = 7*PI/180; return lifting({ name:'tailplane', O:V3(XN,5.95,0), B:V3(0,Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),-Math.sin(an)*sd), n:12, le:[[0,38.6],[9.05,45.7],[9.25,45.95],[9.37,46.4]], te:[[0,45.0],[9.05,48.0],[9.25,48.05],[9.37,48.0]], th:[[0,0.62],[9.05,0.2],[9.25,0.12],[9.37,0.04]] }); });

// ================= ROTODOME ON TWO STRUTS: the dish turns, group radar_1 with its origin on the axis =================
const DS = 30.2, DY = 10.75, DR = 4.57, prof = pchip([[0,0.915],[1.4,0.9],[2.6,0.8],[3.5,0.6],[4.15,0.34],[4.45,0.16],[4.57,0]]);
const DISH=group(-5.95,10.75,0);
DISH.name = 'radar_1';
into(DISH, () => { const rs = [0,0.7,1.4,2.0,2.6,3.05,3.5,3.85,4.15,4.32,4.45,4.53,4.57], up = rs.map(r => [r, prof(r)]), lo = rs.slice(0,-1).reverse().map(r => [r,-prof(r)]);
  add(new THREE.LatheGeometry(up.concat(lo).reverse().map(p => new THREE.Vector2(Math.max(p[0],0.0001),p[1])),80), skin, X(DS), DY, 0).name = 'radarDisc';
  // centre beam between two D-shaped radomes, in plan coordinates (u across, v along the beam)
  [1,-1].forEach(k => { const S = surface((u,v) => V3(X(DS)+u, DY+k*prof(Math.min(DR,Math.hypot(u,v))), v), () => V3(0,k,0)), P = surface((r,a) => V3(X(DS)+r*Math.cos(a), DY+k*prof(r), r*Math.sin(a)), () => V3(0,k,0)), h = 0.72;
    [1,-1].forEach(e => { const D = {pt:(p,q) => { const v = -p*Math.sqrt(4.5*4.5-h*h), m = Math.sqrt(Math.max(0,4.5*4.5-v*v)); return S.pt(e*lerp(h,Math.max(h,m),q), v); }, nrm:(p,q) => { const v = -p*Math.sqrt(4.5*4.5-h*h), m = Math.sqrt(Math.max(0,4.5*4.5-v*v)); return S.nrm(e*lerp(h,Math.max(h,m),q), v); }};
      patch(D, rectQ(-0.995,0,0.995,1), radM, 0.012, 40, 18).name = 'radome'; line(S, stations(-4.42,4.42,0.4).map(v => [e*h,v]), gapM, 0.05, 0.02); rivets(S, [e*(h-0.1),-4.35],[e*(h-0.1),4.35], 90, 0.02); [1.7,2.7,3.6].forEach(u => { const v = Math.sqrt(4.45*4.45-u*u); line(S, [[e*u,-v],[e*u,v]], seamM, 0.03, 0.02); }); });
    [-3.3,-2.2,-1.1,0,1.1,2.2,3.3].forEach(v => line(S, [[-h,v],[h,v]], seamM, 0.034)); quilt(S, [-0.7,0,0.7], [-3.3,-2.2,-1.1,0,1.1,2.2,3.3], (a,b) => (a+b)%3 ? null : skinL);
    if(k>0){ [3.55,-3.9].forEach(v => patch(S, rectQ(-0.69,v,0.69,v+0.42), team, 0.016, 6, 3).name = 'teamBar'); disc(S,0,0,0.42,skinD,0.02,0.05,28); [0,1,2,3].forEach(n => disc(P,1.2,n*PI/2+PI/2*0+0.0,0.09,steel,0.03,0.05,12)); }
    line(P, stations(0,2*PI,0.15).map(a => [4.5,a]), gapM, 0.04, 0.012); });
  const col = add(cyl(0.62,0.78,0.34,32), skinD, X(DS), DY-1.02, 0); col.name = 'turntable'; });
[1,-1].forEach(sd => { const B = 0.24*sd, st = lifting({ name:'radarStrut', O:V3(XN,6.75,1.32*sd), B:V3(0,1,-B), C:V3(0,B*sd,sd), n:8, le:[[0,27.0],[0.55,27.8],[3.15,28.75]], te:[[0,33.6],[0.55,32.7],[3.15,31.7]], th:[[0,0.8],[0.55,0.46],[3.15,0.42]] });
  [st.top,st.bot].forEach(S => { [0.85,1.7,2.5].forEach(b => { line(S, [[0.05,b],[0.95,b]]); rivets(S, [0.08,b+0.06],[0.92,b+0.06], 30, 0.014); }); [0.25,0.72].forEach(t => line(S, [[t,0.4],[t,2.9]])); panel(S, 0.36,1.0,0.6,1.5, skinL); }); });
// fixed head joining the struts under the turntable
{ const y = 9.62, g = loft([[-1.75,0.03],[-1.5,0.34],[-0.9,0.7],[0,0.86],[0.9,0.7],[1.5,0.34],[1.75,0.03]].map(([d,w]) => Array.from({length:28},(_,q) => V3(X(DS)+d, y+0.2*Math.cos(q*PI/14), w*Math.sin(q*PI/14)))), {cap0:true,cap1:true}); add(g, skin).name = 'strutHead'; rod(V3(X(DS)+0.6,7.3,0), V3(X(DS)+0.3,9.6,0), 0.09, skinD, 14); rod(V3(X(DS)-0.6,7.3,0), V3(X(DS)-0.3,9.6,0), 0.07, skinD, 14); }

// ================= UNDERCARRIAGE =================
[1,-1].forEach((sd,i) => { const x = X(25.2), z = 4.65*sd; leg({x,z,R:0.58,W:0.42,dz:0.57,dxs:[0.72,-0.72],yTop:3.05,fwd:1.6,side:1.6,r:0.14});
  const W = WING[i], t = s => W.f(s,4.6); patch(W.bot, rectQ(t(24.4),2.9,t(25.8),5.1), darkM, 0.01, 8, 6); loop(W.bot, rectQ(t(24.4),2.9,t(25.8),5.1), whiteD, 0.04); door(V3(x,2.72,z+0.42*sd), 1.3, 1.35, sd*0.08, 0, 0.035); door(V3(x,1.78,1.5*sd), 2.7, 0.85, sd*0.1, 0, 0.035); });
well(F, 4.9, PI-0.2, 7.2, PI+0.2, 7); nose({s:6.1,R:0.47,W:0.3,dz:0.3,yTop:2.05,dw:0.5,dl:2.1,dh:0.7});

// ================= SKIN DETAIL =================
F.hoop(1.4,0,2*PI,gapM,0.036); rivets(F, [1.51,0.05],[1.51,2*PI-0.05], 90); [0,1,2,3,4,5].forEach(k => line(F, [[0.4,k*PI/3+0.3],[1.35,k*PI/3+0.3]], gapM, 0.022));
hullSkin(F, [4.6,6.6,8.6,10.6,12.8,15,17.2,19.4,21.6,23.8,26,28.2,30.4,32.6,34.8,37,39.2,41.4,43.4,45.2], [0.36,0.8,1.62,2.05,2.6], 4.6, 45.4);
[0,1].forEach(i => { const sd = i ? -1 : 1, f = a => sd*a, W = WING[i];
  line(F, [[4.2,f(1.44)],[45.6,f(1.44)]], team, 0.26, 0.016);
  cabinDoor(F, 5.2, 1.2, 1.9, 1.05, f, 1); cabinDoor(F, 35.6, 1.22, 1.88, 1.0, f, 1); [21.0,22.2].forEach(s => cabinDoor(F, s, 1.2, 1.55, 0.55, f, 1)); [7.4,8.4,33.8].forEach(s => porthole(F, s, f(1.28), 0.12)); if(sd>0){ panel(F, 9.4,f(1.85),12.6,f(2.42), skinL); panel(F, 32.9,f(1.9),34.7,f(2.42), skinD); }
  accessPanels(F, f, [[3.6,2.05],[7.6,2.0],[13.4,1.8],[15.2,1.8],[30.6,1.85],[37.6,1.72],[39.6,1.72],[42.0,1.75],[43.6,1.72]]); vent(F, 13.6, f(1.2), 0.9, 0.36, 8); vent(F, 31.6, f(1.15), 0.9, 0.36, 8); vent(F, 41.0, f(2.2), 0.7, 0.3, 7);
  // listening-aerial fairings on the nose flank and tail, belly ventilation scoops
  lampBall(F.pt(3.0,f(2.0)),0.18,diel,1.8); lampBall(F.pt(45.6,f(1.6)),0.2,diel,2); dome(BF, 16.4, f(2.75), 0.9, 0.16, 0.4, skinD);
  wingSkin(W, sd, { b0:3.0, b1:23.0, ail:18.2, cf:[[3.0,2.6],[8.3,1.95],[23,0.62]], slat:0.6, slats:[6.6,9.2,12.6,16,19.4], flaps:[3.0,7.1,9.2,18.2,22.9], ribs:[3.2,4.8,6.4,8.3,10,11.7,13.4,15.1,16.8,18.5,20.2,21.8,22.8], team:[20.6,1.25], sp:1.0, spoilers:[[3.5,5.0],[5.1,6.6],[9.6,11.1],[11.2,12.7],[12.8,14.3],[14.4,15.8],[15.9,17.3]], canoes:[[5.4,1.9,0.34],[10.6,1.7,0.29],[14.4,1.4,0.24],[17.8,1.15,0.2]], wicks:[19,20,21,22,23] });
  lampBall(W.pt(0.06,23.72,0), 0.1, sd>0?grnL:redL, 2.4); lampBall(W.bot.pt(0.03,3.6), 0.13, lamp, 1); line(W.top, [[0.25,3.7],[0.7,3.7]], gapM, 0.06); { const p = W.pt(0.5,23.8,0); rod(p.clone().add(V3(0.6,0,0)), p.clone().add(V3(-1.7,0.03,0)), 0.05, diel, 12, 0.03).name = 'hfProbe'; }
  finSkin(FN, i, { b0:0.9, b1:8.2, team:[6.4,1.0] }); { const L = i?FL.bot:FL.top; [0.4,0.9].forEach(b => line(L, [[0.12,b],[0.95,b]])); } tailSkin(TP[i], { b0:1.5, b1:8.95 });
  [15.6,18,20.6,23.2,26,28.6].forEach(s => { BF.hoop(s,f(1.7),f(PI)); rivets(BF, [s+0.09,f(1.75)],[s+0.09,f(PI)], 30, RV); }); line(BF, [[14.6,f(2.4)],[31,f(2.4)]]);
});
dome(F, 10.2, 0, 1.0, 0.28, 0.5); dome(F, 37.4, 0, 0.8, 0.22, 0.42); [[6.6,0.4],[8.2,0.32],[13.4,0.42],[16.0,0.34],[19.0,0.42],[22.2,0.36],[25.0,0.42]].forEach(([s,h]) => blade(F, s, 0, h, h*1.2)); [[8.4,0.4],[10.4,0.34],[12.2,0.42],[33.0,0.4],[35.0,0.34],[37.0,0.4]].forEach(([s,h]) => blade(F, s, PI, h, h*1.2)); hatch(F, 11.8, 0.14);
stick(new THREE.SphereGeometry(0.14,16,10), redL, F, 17.6, 0, 0).scale.y = 0.8; stick(new THREE.SphereGeometry(0.14,16,10), redL, BF, 21, PI, 0).scale.y = 0.8; disc(F, 46.4, 1.5, 0.22, darkM, 0.01); lampBall(V3(X(47.2),6.04,0), 0.07, lamp, 1);
}});
