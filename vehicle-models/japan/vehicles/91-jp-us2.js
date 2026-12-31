// PROPELLER HUBS (x, y, z), model metres, nose +X, ground y=0: inner (7.95, 5.42, +-4.95), outer (7.75, 5.42, +-9.85), 4.1 m across, six blades.
// US-2: 33.5 m long, 33.2 m span, 9.8 m high. Boat hull with chine and step, open rescue doors aft of the wing.
registerVehicle({ id:'jp-us2', name:'ShinMaywa US-2', nation:'Japan', role:'Rescue flying boat', build(K){
const XN = 16.73, X = s => XN - s, SW = 0.034; // s = metres aft of the nose tip
const SKIN = 0x34475a, SKINL = 0x3c5064, SKIND = 0x2e4051, SEAM = 0x1d2b3a, FAST = 0x27384a, GLASS = 0x1f2326, DIEL = 0x8b9294, RADM = 0x2c3034;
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
const PALE = paint(0x8f979a, {flatShading:false, roughness:0.6}), PALEL = paint(0x99a0a2, {flatShading:false, roughness:0.6}), PALED = paint(0x838b8f, {flatShading:false, roughness:0.62}), seamP = M(0x565d61, {flatShading:false, roughness:0.85}), ORANGE = paint(0xc2591f, {flatShading:false, roughness:0.65});
const TAU = PI*2, gear = f => { const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.userData.part = 'gear'; }); };
// ================= HULL: V-bottomed boat with hard chine, main step under the wing, upswept tail =================
const hT = pchip([[0,3.05],[0.08,3.22],[0.35,3.45],[1,3.72],[2.2,4.05],[3.1,4.42],[4.1,4.98],[4.9,5.2],[6.5,5.3],[9,5.34],[20,5.34],[24,5.2],[28,4.98],[31,4.8],[32.8,4.7],[33.2,4.6]]);
const hC = pchip([[0,2.95],[0.35,2.5],[1,2.22],[2.5,1.94],[5,1.72],[8,1.62],[14,1.6],[17,1.62],[17.06,1.9],[20,2.12],[23,2.5],[26,3.05],[29,3.7],[32,4.25],[33.2,4.45]]); // chine height
const hK = pchip([[0,2.9],[0.35,2.16],[1,1.72],[2.5,1.24],[5,0.98],[8,0.92],[14,0.92],[17,0.94],[17.06,1.34],[20,1.6],[23,2.08],[26,2.75],[29,3.5],[32,4.15],[33.2,4.4]]); // keel height
const hW = pchip([[0,0.03],[0.08,0.2],[0.35,0.5],[1,0.88],[2.2,1.2],[3.5,1.45],[5,1.6],[7,1.66],[20,1.66],[24,1.4],[28,0.9],[31,0.48],[33,0.2],[33.2,0.1]]);
const hWc = pchip([[0,0.02],[0.35,0.4],[1,0.8],[2.5,1.32],[5,1.66],[7,1.72],[17,1.7],[17.06,1.56],[20,1.45],[24,1.1],[28,0.62],[31,0.32],[33.2,0.08]]);
const AC = 25*PI/36, hM = s => lerp(hC(s),hT(s),0.55);
const hull = (s,a) => { const u = a<0?a+TAU:a, q = u>PI?-1:1, t = q<0?TAU-u:u, m = hM(s); let y, z;
  if(t <= PI/2){ const c = Math.pow(Math.pow(Math.cos(t),2.3)+Math.pow(Math.sin(t),2.3),-1/2.3); y = m+(hT(s)-m)*Math.cos(t)*c; z = hW(s)*Math.sin(t)*c; }
  else if(t <= AC){ const k = (t-PI/2)/(AC-PI/2); y = lerp(m,hC(s),k); z = lerp(hW(s),hWc(s),k*k); }
  else { const k = (t-AC)/(PI-AC); y = lerp(hC(s),hK(s),k)+Math.sin(k*PI)*0.07; z = hWc(s)*(1-k); }
  return V3(X(s),y,z*q); };
const F = surface(hull, (s,a) => V3(0,Math.cos(a),Math.sin(a))); F.hoop = (s,a0=0,a1=TAU,mat,w) => line(F, stations(a0,a1,0.35).map(a => [s,a]), mat, w);
const SEG = 72, ringPts = (s,i0,i1) => Array.from({length:i1-i0+1}, (_,i) => hull(s,(i0+i)*TAU/SEG+(i===0?1e-5:0)));
const ST = [0,0.03,0.08,0.18,0.35,0.6,0.9,1.3].concat(stations(1.7,16.9,0.38),[17,17.06],stations(17.4,33.0,0.4),[33.2]), WL = 21; // WL = ring index where the pale bottom begins
{ const up = add(loft(ST.map(s => ringPts(s,-WL,WL)), {closed:false}), skin); up.name = 'hullTop'; const lo = add(loft(ST.map(s => ringPts(s,WL,SEG-WL)), {closed:false, hard:[25-WL,36-WL,47-WL]}), PALE); lo.name = 'hullBottom'; }
{ // loft orients itself from the ring centre, which is wrong for half shells: check and turn faces outward
  root.children.slice(-2).forEach((m,k) => { const n = m.geometry.attributes.normal, p = m.geometry.attributes.position; let s = 0; for(let i=0;i<n.count;i++) s += k ? -n.getY(i) : n.getY(i)*(p.getY(i)>4?1:0); if(s<0){ const ix = m.geometry.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i]; ix[i]=ix[i+1]; ix[i+1]=t; } m.geometry.computeVertexNormals(); } }); }
F.pt(0,0); const wA = WL*TAU/SEG;
add(new THREE.SphereGeometry(0.1,14,10), PALE, X(33.2), 4.52, 0).name = 'tailCone'; add(new THREE.SphereGeometry(0.07,12,8), lamp, X(33.33), 4.52, 0);
patch(F, rectQ(0.01,-1.4,1.05,1.4), radM, 0.006, 10, 16); F.hoop(1.07,-1.45,1.45,gapM,0.04);
[1,-1].forEach(q => { const f = a => a*q;
  // spray strip along the chine, white sheer line, rub rail
  { const P = stations(0.7,16.9,0.6).map(s => hull(s,f(AC))), L = P.map((p,i) => p.clone().add(V3(0,-0.09,0.07*q))); for(let i=0;i<P.length-1;i++) rod(L[i],L[i+1],0.035,PALED,6); }
  line(F, stations(0.6,16.95,0.8).map(s => [s,f(AC-0.02)]), seamP, 0.05, 0.02); line(F, stations(17.1,31,0.8).map(s => [s,f(AC-0.02)]), seamP, 0.05, 0.02);
  line(F, stations(1.2,31.5,0.8).map(s => [s,f(wA)]), team, 0.15, 0.018);
  [0.4,0.85,1.3].forEach(a => line(F, [[5.4,f(a)],[31.5,f(a)]])); line(F, [[2.0,f(2.05)],[30,f(2.05)]], seamP); [2.45,2.8].forEach(a => line(F, [[2.2,f(a)],[16.9,f(a)]], seamP));
  [0.85,1.3].forEach(a => rivets(F, [5.6,f(a+0.02)],[31,f(a+0.02)], 200, RV)); [2.05,2.5].forEach(a => rivets(F, [3,f(a+0.02)],[16.6,f(a+0.02)], 110, RV)); rivets(F, [17.4,f(2.05)],[29,f(2.05)], 90, RV);
  // cockpit glazing
  const pane = Q => { patch(F, Q.map(([s,a]) => [s,f(a)]), glassM, 0.008, 8, 8); line(F, [...Q,Q[0]].map(([s,a]) => [s,f(a)]), frameM, 0.06, 0.016); };
  pane([[3.02,0.03],[4.05,0.03],[4.12,0.42],[3.12,0.5]]); pane([[3.16,0.56],[4.16,0.48],[4.4,0.86],[3.48,1.0]]); pane([[3.56,1.06],[4.46,0.92],[4.95,0.96],[4.75,1.24]]); pane([[5.08,0.97],[5.75,0.98],[5.75,1.24],[4.92,1.25]]);
  { const n = F.nrm(3.6,f(0.4)); rod(F.pt(2.98,f(0.2)).addScaledVector(n,0.02), F.pt(3.7,f(0.36)).addScaledVector(n,0.035), 0.014, gapM, 6); }
  { const p = F.pt(2.3,f(1.5)), n = F.nrm(2.3,f(1.5)), e = p.clone().addScaledVector(n,0.17); rod(p,e,0.026,steel,10); rod(e.clone().add(V3(-0.1,0,0)),e.clone().add(V3(0.5,0,0)),0.02,chrome,10,0.011); }
  // cabin portholes and bubble windows
  [7.2,8.6,10.0,11.4,12.8,14.2].forEach(s => porthole(F, s, f(1.36), 0.14)); [[6.3,1.32],[23.3,1.3]].forEach(([s,a]) => { disc(F,s,f(a),0.34,frameM,0.01,0.03,28); const m = stick(new THREE.SphereGeometry(0.28,24,14), glassM, F, s, f(a), -0.02); m.scale.y = 0.6; m.name = 'bubbleWindow'; });
  // OPEN RESCUE DOOR aft of the wing: dark cabin, pale frame, lit seats, door slid forward on rails, folding platform, hoist arm
  { const s0 = 18.0, s1 = 20.0, a0 = 0.92, a1 = 1.86, Q = rectQ(s0,f(a0),s1,f(a1)); patch(F, Q, darkM, 0.02, 8, 8); loop(F, Q, PALEL, 0.11); patch(F, rectQ(s0+0.2,f(1.12),s0+0.75,f(1.8)), bayM, 0.026, 4, 5); patch(F, rectQ(s0+0.95,f(1.45),s1-0.2,f(1.8)), ORANGE, 0.026, 4, 4);
    patch({pt:(s,a) => F.pt(s,a).addScaledVector(F.nrm(s,a),0.09), nrm:F.nrm}, rectQ(s0-2.0,f(a0+0.03),s0-0.12,f(a1-0.04)), skinL, 0.004, 8, 8).name = 'slidDoor'; patch(F, rectQ(s0-2.0,f(a0+0.03),s0-0.12,f(a1-0.04)), skinD, 0.03, 8, 8); { const m = F.pt(s0-1.05,f(1.3)).addScaledVector(F.nrm(s0-1.05,f(1.3)),0.1); orient(add(cyl(0.17,0.17,0.02,20),glassD),m,F.nrm(s0-1.05,f(1.3)),V3(1,0,0)); }
    [a0-0.04,a1+0.03].forEach(a => { const g = stations(s0-2.1,s1+0.1,0.6).map(s => F.pt(s,f(a)).addScaledVector(F.nrm(s,f(a)),0.05)); for(let i=0;i<g.length-1;i++) rod(g[i],g[i+1],0.026,steel,6); });
    const p = F.pt((s0+s1)/2,f(a1+0.06)); add(box(1.7,0.05,0.62,0.01), bayM, p.x, p.y, p.z+q*0.27).name = 'platform'; [-0.7,0.7].forEach(d => rod(V3(p.x+d,p.y,p.z+q*0.52), V3(p.x+d,p.y+0.75,p.z+q*0.02), 0.014, steel, 6)); for(let i=0;i<7;i++) add(box(0.03,0.02,0.56,0), steel, p.x-0.75+i*0.25, p.y+0.03, p.z+q*0.27);
    const h = F.pt(s0+0.35,f(a0-0.14)), t = h.clone().add(V3(0,0.22,q*0.95)); rod(h,t,0.055,whiteD,10); rod(h.clone().add(V3(-0.5,0.02,0)),t,0.03,whiteD,8); const d = add(cyl(0.12,0.12,0.26,14), steel, t.x, t.y-0.02, t.z); d.rotation.z = PI/2; rod(t,t.clone().add(V3(0,-0.62,0)),0.01,gapM,5); add(new THREE.TorusGeometry(0.06,0.02,6,12), ORANGE, t.x, t.y-0.68, t.z); }
  cabinDoor(F, 6.9, 1.5, 2.1, 0.8, f, 0);
  accessPanels(F, f, [[8.4,0.55],[10.4,0.62],[13.2,0.55],[21.6,0.6],[24.6,1.0],[27,0.8]]); vent(F, 21.7, f(1.2), 0.6, 0.3, 6); vent(F, 8.2, f(0.95), 0.6, 0.3, 6);
  // sensor fairing and gear blister along the lower side, wheels retract into it
  lampBall(F.pt(26.4,f(1.6)),0.13,diel,1.8); lampBall(F.pt(5.0,f(1.75)),0.12,diel,1.6); });
[5.3,6.8,8.4,10,11.6,13.2,14.8,16.4,18,19.9,21.4,22.9,24.4,26,27.6,29.2,30.8].forEach(s => { F.hoop(s,-wA,wA); F.hoop(s,wA,TAU-wA,seamP); rivets(F,[s+0.08,-wA],[s+0.08,wA],60,RV); }); [2.4,3.8].forEach(s => F.hoop(s,wA,TAU-wA,seamP)); F.hoop(17.03,AC,TAU-AC,gapM,0.09);
quilt(F, [5.3,6.8,8.4,10,11.6,13.2,14.8,16.4], [-1.3,-0.85,-0.4,0.4,0.85,1.3], (a,b) => [skinL,null,null,skinD,null,null,skinL,skinD][(a*3+b*5)%8]); quilt(F, [21.4,22.9,24.4,26,27.6,29.2], [-1.3,-0.85,-0.4,0.4,0.85,1.3], (a,b) => [null,skinD,null,skinL,null][(a*2+b*3)%5]); quilt(F, [3.8,5.3,6.8,8.4,10,11.6,13.2,14.8,16.4], [2.05,2.18,2.45,2.8], (a,b) => [PALEL,null,PALED,null,null][(a*2+b*3)%5]); quilt(F, [3.8,5.3,6.8,8.4,10,11.6,13.2,14.8,16.4], [-2.8,-2.45,-2.18,-2.05], (a,b) => [null,PALED,null,PALEL,null][(a*2+b*3)%5]);
// the one bright mark: orange rescue band round the rear hull
[1,-1].forEach(q => patch(F, rectQ(24.6,0,25.7,wA*q), ORANGE, 0.02, 4, 20)); [24.6,25.7].forEach(s => F.hoop(s,-wA,wA,PALEL,0.07));

// ================= WING: high, straight, tapered outer panels =================
const WY = 5.62, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,WY,0), B:V3(0,0.012,sd), C:V3(0,1,0), n:16,
  le:[[0,11.0],[5.2,11.0],[15.9,12.35],[16.4,12.6],[16.6,13.0]], te:[[0,16.4],[5.2,16.3],[15.9,15.0],[16.4,14.9],[16.6,14.6]], th:[[0,0.95],[5.2,0.88],[15.9,0.36],[16.4,0.2],[16.6,0.05]] }));
{ const FA = tube({seg:40, cy:() => 5.3, W:[[9.4,0.05],[10.4,0.9],[12,1.5],[16,1.5],[18,0.9],[19.8,0.05]], Ht:[[9.4,0.03],[10.4,0.42],[12,0.74],[16,0.72],[18,0.36],[19.8,0.03]], Hb:() => 0.3, n:() => 2.4}); FA.skin(stations(9.4,19.8,0.4), skin, {cap0:true,cap1:true}).name = 'wingFairing'; [10.6,12,13.6,15.2,16.8,18.2].forEach(s => FA.hoop(s,-1.4,1.4)); [0.5,-0.5].forEach(a => line(FA,[[10.2,a],[18.8,a]])); blade(FA, 12.6, 0, 0.42, 0.5); hatch(FA, 14, 0.2); stick(new THREE.SphereGeometry(0.13,16,10), redL, FA, 16.2, 0, 0).scale.y = 0.8; }
[0,1].forEach(i => { const sd = i ? -1 : 1, W = WING[i];
  wingSkin(W, sd, { b0:1.7, b1:15.7, ail:11.9, cf:[[1.7,1.55],[5.2,1.5],[15.9,0.72]], slat:0.4, slats:[3.4,6.6,8.4,11.4,13.4], flaps:[1.7,4.9,8.6,11.9,15.7], ribs:[2.0,3.4,4.9,6.4,8.0,9.6,11.2,12.6,14.0,15.4], team:[14.7,0.8], sp:0.55, spoilers:[[2.2,4.0],[5.8,7.3],[7.4,8.7],[10.6,11.8]], canoes:[[3.0,1.1,0.17],[7.4,1.0,0.16],[11.7,0.85,0.14]], wicks:[12.6,13.6,14.6,15.6] });
  lampBall(W.pt(0.06,16.5,0), 0.085, sd>0?grnL:redL, 2.4); lampBall(W.bot.pt(0.03,2.6), 0.11, lamp, 1);
  [W.top,W.bot].forEach(S => [14.25,15.15].forEach(b => line(S, [[0.01,b],[0.99,b]], PALEL, 0.07, 0.024)));
  // wing float on a braced pylon
  { const z = 12.7*sd, w = W.pt(0.45,12.7,-1), FL = tube({sd, seg:32, z:() => 12.7, cy:[[10.6,3.0],[11.2,2.86],[12.4,2.78],[14,2.8],[16.1,2.98]], W:[[10.6,0.03],[10.8,0.2],[11.4,0.4],[12.6,0.48],[14,0.42],[15.4,0.2],[16.1,0.03]], Ht:[[10.6,0.03],[10.8,0.14],[11.4,0.32],[12.6,0.38],[14,0.32],[15.4,0.14],[16.1,0.03]], Hb:[[10.6,0.03],[10.8,0.24],[11.4,0.5],[12.9,0.58],[12.95,0.42],[14,0.36],[15.4,0.14],[16.1,0.03]], n:() => 1.75});
    FL.skin([10.6,10.66,10.75,10.9].concat(stations(11.1,12.85,0.25),[12.93,12.97],stations(13.2,15.9,0.3),[16.1]), PALE, {cap0:true,cap1:true}).name = 'float'; patch(FL, rectQ(11.0,-1.35,15.3,1.35), skin, 0.006, 16, 12); line(FL, [[11,1.35],[15.3,1.35]], seamM); line(FL, [[11,-1.35],[15.3,-1.35]], seamM); [11.4,12.2,13.6,14.6].forEach(s => { FL.hoop(s,0,TAU,seamM,0.026); rivets(FL,[s+0.06,0],[s+0.06,TAU],26,0.012); }); 
    lifting({ name:'floatPylon', O:V3(XN,w.y+0.12,z), B:V3(0,-1,0), C:V3(0,0,1), n:4, le:[[0,12.35],[1.95,12.1]], te:[[0,14.35],[1.95,13.75]], th:[[0,0.2],[1.95,0.18]] }); [1,-1].forEach(k => { rod(V3(X(13.0),3.05,z+k*0.1), V3(X(13.2),w.y+0.1,z+k*1.05), 0.035, skin, 8); }); }
});

// ================= FOUR TURBOPROPS, SIX-BLADE PROPELLERS =================
const propM = M(0x2b2e30, {flatShading:false, roughness:0.6}), propT = M(0xa5a49a, {flatShading:false, roughness:0.7});
function scimitar(r0, r1, grow=0){ const ch = pchip([[0.3,0.2],[0.7,0.34],[1.2,0.44],[1.6,0.42],[1.9,0.32],[2.05,0.14]]), sw = pchip([[0.3,0],[0.9,0.04],[1.4,0],[1.8,-0.12],[2.05,-0.28]]), pitch = pchip([[0.3,1.15],[1,0.86],[1.6,0.62],[2.05,0.5]]), th = pchip([[0.3,0.11],[0.8,0.07],[1.5,0.04],[2.05,0.018]]);
  const tt = [0,0.05,0.2,0.45,0.7,1], sect = r => { const c = ch(r)+grow*2, a = pitch(r), T = th(r)+grow*2, pt = (t,k) => { const u = sw(r)+ch(r)*0.42-t*c+grow, w = k*T*0.5*Math.min(1,foil(t)); return V3(u*Math.sin(a)+w*Math.cos(a), r, u*Math.cos(a)-w*Math.sin(a)); }; const p = tt.map(t => pt(t,1)); for(let i=tt.length-1;i>=1;i--) p.push(pt(tt[i],-1)); return p; };
  return loft(stations(r0,r1,0.17).map(sect), {hard:[5,6], cap0:true, cap1:true}); }
const B0 = scimitar(0.3,2.05), B1 = scimitar(1.86,1.98,0.004);
[0,1].forEach(i => [[4.95,8.78],[9.85,8.98]].forEach(([ez,s0]) => { const sd = i ? -1 : 1, z = ez*sd, y = 5.42, W = WING[i];
  const N = tube({sd, seg:36, z:() => ez, cy:[[s0+0.3,y],[s0+1.5,y-0.03],[s0+4,y],[s0+7,y+0.2],[s0+8.3,y+0.3]], W:[[s0+0.3,0.42],[s0+0.7,0.5],[s0+2,0.58],[s0+4,0.58],[s0+6,0.45],[s0+7.6,0.2],[s0+8.3,0.03]], Ht:[[s0+0.3,0.42],[s0+0.7,0.48],[s0+2,0.55],[s0+4,0.6],[s0+6,0.42],[s0+8.3,0.03]], Hb:[[s0+0.3,0.44],[s0+0.5,0.72],[s0+1,0.8],[s0+2.4,0.78],[s0+4,0.62],[s0+6,0.42],[s0+8.3,0.03]], n:() => 2.3});
  N.skin([s0+0.3,s0+0.4,s0+0.5].concat(stations(s0+0.7,s0+8.1,0.3),[s0+8.3]), skin, {cap0:true,cap1:true}).name = 'nacelle';
  { const m = add(new THREE.SphereGeometry(1,22,12), nozD, X(s0+0.42), y-0.55, z); m.scale.set(0.06,0.13,0.3); const r = add(new THREE.TorusGeometry(0.215,0.028,8,28), nozL, X(s0+0.41), y-0.55, z); r.rotation.y = PI/2; r.scale.set(1.42,0.66,1); }
  [1.1,2.1,3.2,4.4].forEach((d,k) => { N.hoop(s0+d,0,TAU,k===2?gapM:seamM,0.03); rivets(N,[s0+d+0.07,0],[s0+d+0.07,TAU],40,0.012); }); [PI/2,-PI/2].forEach(a => line(N,[[s0+0.7,a],[s0+6.4,a]],gapM,0.028)); [1.1,-1.1].forEach(a => { panel(N,s0+1.2,a-0.3,s0+1.95,a+0.15,skinL); vent(N,s0+2.7,a,0.5,0.24,6); }); [2.0,-2.0].forEach(a => { panel(N,s0+1.25,a-0.2,s0+2.0,a+0.2,skinD); });
  { const e = V3(X(s0+4.3), y-0.38, z+0.34*sd), D = V3(-1,-0.2,0.14*sd).normalize(), q = e.clone().addScaledVector(D,0.6); rod(e.clone().addScaledVector(D,-0.5), q, 0.2, burnt, 18, 0.18); rod(q.clone().addScaledVector(D,-0.03), q.clone().addScaledVector(D,0.012), 0.155, nozD, 16); }
  const hx = X(s0), sp = add(lathe([[0,-0.36],[0.4,-0.36],[0.42,-0.3],[0.41,0],[0.36,0.22],[0.26,0.46],[0.13,0.64],[0.04,0.7],[0,0.71]],26), PALEL, hx, y, z); sp.rotation.z = -PI/2; sp.name = 'spinner';
  for(let k=0;k<6;k++){ const a = k*PI/3+0.2; [[B0,propM],[B1,propT]].forEach(([g,m]) => { const o = add(g,m,hx,y,z); o.rotation.x = a; o.name = 'propeller'; }); const c = add(cyl(0.11,0.13,0.05,12), steel, hx, y+Math.cos(a)*0.4, z+Math.sin(a)*0.4); c.rotation.x = a; }
}));

// ================= FIN AND T-TAIL =================
const TY = 9.45, FN = lifting({ name:'fin', O:V3(XN,4.4,0), B:V3(0,1,0), C:V3(0,0,1), n:12, le:[[0,25.4],[0.9,26.1],[5.1,29.5]], te:[[0,32.9],[0.9,33.0],[5.1,33.3]], th:[[0,0.72],[5.1,0.46]] });
const FL2 = lifting({ name:'dorsalFillet', O:V3(XN,5.0,0), B:V3(0,1,0), C:V3(0,0,1), n:8, le:[[0,20.8],[0.4,22.8],[0.9,24.8],[1.5,26.2],[1.9,26.9]], te:[[0,30.5],[1.9,30.5]], th:[[0,0.6],[0.5,0.5],[1.9,0.44]] });
const TP = [1,-1].map(sd => lifting({ name:'tailplane', O:V3(XN,TY,0), B:V3(0,0.01,sd), C:V3(0,1,0), n:10, le:[[0,29.2],[5.9,30.9],[6.1,31.05],[6.2,31.3]], te:[[0,33.0],[5.9,33.3],[6.1,33.3],[6.2,33.2]], th:[[0,0.42],[5.9,0.18],[6.1,0.1],[6.2,0.03]] }));
{ const B = tube({seg:28, cy:() => TY+0.02, W:[[28.6,0.02],[29.1,0.2],[30,0.3],[32,0.29],[33.46,0.04]], Ht:[[28.6,0.02],[29.1,0.18],[30,0.27],[32,0.27],[33.46,0.04]], n:() => 2}); B.skin(stations(28.6,33.46,0.3), skin, {cap0:true,cap1:true}).name = 'tailBullet'; [29.4,30.8,32.4].forEach(s => B.hoop(s)); stick(new THREE.SphereGeometry(0.1,14,8), redL, B, 30.4, 0, 0); }
[0,1].forEach(i => { finSkin(FN, i, { b0:1.0, b1:4.9, team:[4.0,0.55], w:0.4 }); tailSkin(TP[i], { b0:0.4, b1:5.9 }); [3.68,4.32].forEach(b => line(i?FN.bot:FN.top, [[0.01,b],[0.99,b]], PALEL, 0.06, 0.024)); const L = i?FL2.bot:FL2.top; [0.4,1.1].forEach(b => line(L, [[0.12,b],[0.95,b]])); [1.6,2.6,3.6].forEach(b => stick(box(0.5,0.1,0.12,0.03), skin, i?FN.bot:FN.top, 0.67, b, 0.03)); });

// ================= AERIALS, DOME =================
dome(F, 7.4, 0, 0.75, 0.28, 0.42).name = 'satcom'; [[6.2,0.32],[9.0,0.4],[21.0,0.36],[22.4,0.3]].forEach(([s,h]) => blade(F, s, 0, h, h*1.2)); [[9.4,0.04],[21.8,0.04]].forEach(([s,a]) => { const p = F.pt(s,a); rod(p, FN.pt(0.02,4.3,0), 0.008, gapM, 4); }); hatch(F, 5.9, 0.18, 0.6);
{ const p = F.pt(1.9,0); add(cyl(0.2,0.24,0.14,18), skinD, p.x, p.y+0.05, 0); add(new THREE.SphereGeometry(0.19,20,12), radM, p.x, p.y+0.2, 0).name = 'infraredEye'; const w = add(cyl(0.08,0.08,0.02,16), glassD, p.x+0.175, p.y+0.22, 0); w.rotation.z = -PI/2; }

// ================= AMPHIBIOUS UNDERCARRIAGE: twin main wheels swung out from hull-side bays, twin nosewheel =================
[1,-1].forEach(q => { const f = a => a*q; well(F, 14.0, f(1.72), 16.4, f(2.12), 5);
  gear(() => { const x = X(15.3), z = 2.35*q; leg({x,z,R:0.58,W:0.4,dz:0.3,dxs:[0],yTop:2.35,fwd:0.7,side:0.75,r:0.1}); rod(V3(x,2.3,z), V3(x,2.25,1.55*q), 0.13, white, 16); rod(V3(x+0.6,2.32,z*0.92), V3(x+0.6,2.15,1.5*q), 0.07, white, 12); door(V3(x,2.0,1.86*q), 2.1, 0.85, -q*0.35, 0, 0.04); }); });
well(F, 4.0, PI-0.45, 6.2, PI+0.45, 6); gear(() => nose({s:5.1,R:0.4,W:0.26,dz:0.24,yTop:1.1,dw:0.42,dl:1.7,dh:0.5}));
}});
