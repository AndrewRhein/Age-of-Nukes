// Heavy stealth bomber: tailless flying wing, 21 m long, 52.4 m span, 5.0 m high on its wheels. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose.
// BOMB BAY (two closed doors side by side on the belly): centre (x, y, z) = (-0.10, 2.00, 0); each bay 6.0 m long (x 2.90 to -3.10) and 1.58 m wide (|z| 0.10 to 1.68). Drop point (-0.10, 1.80, 0)
// EXHAUST SLOTS: (-4.0, 3.75, +-3.75). LANDING GEAR: everything incl. wells and doors is in one group GEAR, userData.part 'gear'; the belly behind it is closed.
registerVehicle({ id:'heavy-bomber', name:'Heavy stealth bomber', nation:'United States', role:'Extra heavy bomber — stealth flying wing, single fast bomb run', build(K){
const X = s => 10.5 - s, SW = 0.042;
const SKIN = 0x373b3f, SKINL = 0x3d4246, SKIND = 0x313539, RAM = 0x2b2f32, SEAM = 0x1c1f22, FAST = 0x2c3033, GLASS = 0x191f25;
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
function merge(list){ const p = [], n = [], u = []; list.forEach(g0 => { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u,2)); return g; }
const turned = (prof, seg=24) => { const g = lathe(prof, seg); g.rotateZ(-PI/2); return g; };           // [radius, x], x ascending
// alternating worked panels on any skin, each a hair above it
function quilt(S, ss, bs, pick){ for(let i=0;i<ss.length-1;i++) for(let j=0;j<bs.length-1;j++){ const m = pick(i,j); if(m) patch(S, rectQ(ss[i],bs[j],ss[i+1],bs[j+1]), m, 0.003, 5, 4); } }
function disc(S, a, b, r, mat, lift=0.01, h=0.02, seg=20){ return stick(cyl(r,r,h,seg), mat, S, a, b, lift); }
function hoses(P, n=2, d=0.06){ for(let i=0;i<n;i++) for(let k=0;k<P.length-1;k++) rod(P[k].clone().add(V3(0,0,(i-(n-1)/2)*d)), P[k+1].clone().add(V3(0,0,(i-(n-1)/2)*d)), 0.012, gapM, 5); }
function into(G, f){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.position.sub(G.position); G.add(m); }); }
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
// flat bulkhead across a ring of any outline
function bulkhead(r, mat, fwd){ const f = THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(p.z,p.y)), []), pos = [], uv = [], idx = []; r.forEach(p => { pos.push(p.x,p.y,p.z); uv.push(p.z,p.y); });
  f.forEach(t => { const a = r[t[0]], n = r[t[1]].clone().sub(a).cross(r[t[2]].clone().sub(a)); (n.x > 0) === !!fwd ? idx.push(...t) : idx.push(t[0],t[2],t[1]); }); return add(geom(pos,uv,idx), mat); }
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
const under = paint(0x34383c, {flatShading:false, roughness:0.66}), ramM = paint(RAM, {flatShading:false, roughness:0.75}), diel = paint(0x24282b, {flatShading:false, roughness:0.6}), hotM = paint(0x413d38, {flatShading:false, roughness:0.6, metalness:0.3}), hotD = paint(0x383532, {flatShading:false, roughness:0.62, metalness:0.3});
// ================= PLAN VIEW: every edge runs parallel to one of the two leading edges =================
const SL = 0.65, HS = 26.2, CH = 4.5, TIP = 17.03, RND = 0.5, ab = b => b-RND*(1-Math.exp(-b/RND));
const N1 = 4.6, P1 = 6.52, N2 = 14.6, C1 = 22.7; // notch, tooth, outer notch, tip corner
const le = b => SL*Math.max(0, ab(Math.abs(b))) + (Math.abs(b)/HS)*SL*RND, te = plin([[0,20.95],[0.25,20.9],[N1,18.0],[P1,19.24],[N2,14.0],[C1,19.27],[HS,TIP+0.06]]);
const TU = pchip([[0,0.98],[2,0.95],[4,0.85],[6,0.72],[9,0.5],[N2,0.3],[C1,0.14],[HS,0.012]]), TL = pchip([[0,1.0],[1.8,0.98],[3.2,0.9],[5,0.74],[8,0.47],[N2,0.24],[C1,0.12],[HS,0.012]]);
const Y0 = 2.95, cl01 = t => Math.min(1, Math.max(0, t)), sst = t => { t = cl01(t); return t*t*(3-2*t); }, foil = t => Math.min(1, 2.6*Math.sqrt(Math.max(t,0))*(1-t))*(1-0.12*cl01((t-0.2)/0.3)) + 0.05*t;
// raised crew hump on the centre line, shallow exhaust troughs aft of the engine humps
const HC = pchip([[0.8,0],[1.5,0.16],[2.3,0.52],[3.1,0.88],[4,1.04],[5.2,1.08],[8,0.92],[12,0.5],[16.5,0.1],[19.5,0]]), WC = pchip([[0,1.0],[1.6,1.55],[3,2.05],[6,2.35],[12,2.2],[20,1.3]]), ZE = 3.75;
const hump = (s,b) => { const u = b/WC(s), h = Math.abs(u) >= 1 ? 0 : (1-u*u)*(1-u*u); return HC(s)*h; };
const trough = (s,b) => 0.17*sst((s-13.6)/0.7)*sst((18.2-SL*Math.abs(b-N1)-s)/2.2)*sst((1.22-Math.abs(b-ZE))/0.22);
const F1 = (s,b) => cl01((s-le(b))/(te(Math.abs(b))-le(b)));
const yTop = (s,b) => { b = Math.abs(b); return Y0+TU(b)*foil(F1(s,b))+hump(s,b)-trough(s,b); }, yBot = (s,b) => { b = Math.abs(b); return Y0-TL(b)*foil(F1(s,b)); };
const TQ = [0,0.0008,0.002,0.004,0.0065,0.01,0.014,0.019,0.025,0.032,0.04,0.049].concat(stations(0.06,0.3,0.0125), stations(0.32,0.6,0.025), stations(0.62,0.98,0.02), [0.992,1]);
const BQ = [...new Set([0.04,0.09].concat(stations(0,7.2,0.2), stations(7.6,14.2,0.6), [N1,P1,N2-0.01,N2,2.5,2.6,2.7,4.9,5.0], stations(15.2,22.2,0.8), [C1,23.4,24.1,24.8,25.4,25.8,26.05,HS]))].sort((a,b) => a-b).filter((b,i,a) => !i || b-a[i-1] > 0.008);
const SIDE = [1,-1].map(sd => {
  const top = surface((s,b) => V3(X(s), yTop(s,b), sd*b), () => V3(0,1,0)), bot = surface((s,b) => V3(X(s), yBot(s,b), sd*b), () => V3(0,-1,0));
  const half = (fy, m, k) => { const g = loft(BQ.map(b => TQ.map(t => { const s = lerp(le(b),te(b),t); return V3(X(s), fy(s,b), sd*b); })), {closed:false}), n = g.attributes.normal; let u = 0; for(let i=0;i<n.count;i++) u += n.getY(i);
    if(u*k < 0){ const ix = g.index.array; for(let i=0;i<ix.length;i+=3){ const q = ix[i]; ix[i] = ix[i+1]; ix[i+1] = q; } g.computeVertexNormals(); }
    for(let i=0;i<TQ.length;i++){ const x = n.getX(i), y = n.getY(i), l = Math.hypot(x,y)||1; g.attributes.normal.setXYZ(i,x/l,y/l,0); } add(g, m).name = 'wing'; };
  half(yTop, skin, 1); half(yBot, under, -1); return {sd, top, bot}; });

// ================= ENGINE HUMPS WITH BURIED INTAKES AND FLAT EXHAUSTS =================
const L0 = 6.6, L1 = 14.5, hw = pchip([[L0,1.2],[8,1.42],[10.5,1.48],[13,1.3],[L1,1.08]]), hh = pchip([[L0,0.66],[7.4,0.74],[9,0.72],[11,0.54],[13,0.34],[L1,0.27]]), shear = s => SL*(1-2*sst((s-L0-0.6)/(L1-L0-1.2)));
const HU = SIDE.map(({sd}) => { const HP = (s,q,d=0) => { const a = (1-q)*PI/2, cs = Math.cos(a), sn = Math.max(0,Math.sin(a)), w = hw(s)-d, z = w*Math.sign(cs)*Math.pow(Math.abs(cs),0.78), e = s+shear(s)*z, y = yTop(e,ZE+z)-0.03; return V3(X(e), y+(hh(s)+0.03-d)*Math.pow(sn,0.8), sd*(ZE+z)); };
  const qs = stations(-1,1,0.05), st = stations(L0,L1,0.2), inn = (s,d) => qs.map(q => HP(s,q,d));
  add(loft(st.map(s => qs.map(q => HP(s,q))), {closed:false}), skin).name = 'engineHump';
  // swept lip, pale throat, dark duct, floor and a splitter plate that skims off the slow air
  add(loft([inn(L0,0), inn(L0-0.03,0.03), inn(L0,0.06)], {closed:false}), ramM).name = 'intakeLip'; add(loft([inn(L0,0.06), inn(L0+0.4,0.08), inn(L0+0.9,0.13)], {closed:false, inward:true}), ductM); add(loft([inn(L0+0.9,0.13), inn(L0+1.8,0.2)], {closed:false, inward:true}), darkM); bulkhead(inn(L0+1.7,0.2), darkM, true);
  const floor = (s0,s1,m,l,k=0.05) => { const P = stations(0,1,0.125).map(u => stations(-1,1,1/7).map(v => { const z = v*(hw(L0)-k), s = lerp(s0,s1,u)+SL*z; return V3(X(s), yTop(s,ZE+z)+l, sd*(ZE+z)); })), g = loft(P,{closed:false}); if(g.attributes.normal.getY(40) < 0){ const ix = g.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i]; ix[i] = ix[i+1]; ix[i+1] = t; } g.computeVertexNormals(); } return add(g, m); };
  floor(L0-0.75,L0+0.25,ramM,0.014); floor(L0+0.2,L0+1.8,ductM,0.02);
  { const P = [[-1,0.02],[-0.5,-0.24],[0,0.02],[0.5,-0.24],[1,0.02]].map(([v,o]) => { const z = v*(hw(L0)-0.1), s = L0+o+SL*z; return [s,z]; }); for(let i=0;i<4;i++){ const a = P[i], b = P[i+1], A = V3(X(a[0]), yTop(a[0],ZE+a[1])+0.1, sd*(ZE+a[1])), Bp = V3(X(b[0]), yTop(b[0],ZE+b[1])+0.1, sd*(ZE+b[1])); rod(A,Bp,0.022,ramM,8); rod(A, A.clone().add(V3(-0.5,-0.07,0)), 0.018, ramM, 8); } floor(L0+0.05,L0+0.9,ramM,0.1,0.1); }
  // exhaust: flat slot with vanes, glowing-dark throat, heat-stained tiles on the deck behind
  add(loft([inn(L1,0), inn(L1+0.03,0.02), inn(L1,0.05)], {closed:false}), nozL).name = 'exhaust'; add(loft([inn(L1,0.05), inn(L1-0.7,0.06)], {closed:false, inward:true}), nozD); bulkhead(inn(L1-0.68,0.06), darkM, false);
  for(let i=-3;i<=3;i++){ const z = i*0.27, s = L1-0.1-SL*z*1, y = yTop(s,ZE+z); add(box(0.4,0.2*(1-0.05*i*i),0.022,0), nozM, X(s-0.12), y+0.1, sd*(ZE+z)); }
  const S = SIDE[sd>0?0:1].top, s0 = z => L1-0.12-SL*z, s1 = z => Math.min(te(ZE+z)-0.5, 17.75+0*z), n = 8; for(let i=0;i<n;i++){ const a = lerp(-1.02,1.02,i/n), b = lerp(-1.02,1.02,(i+1)/n); [0,1,2].forEach(j => { const g = (z,u) => lerp(s0(z),s1(z),u), u0 = j/3, u1 = (j+1)/3; patch(S, [[g(a,u0),ZE+a],[g(a,u1),ZE+a],[g(b,u1),ZE+b],[g(b,u0),ZE+b]], (i+j)%2 ? hotM : hotD, 0.012, 6, 2); }); }
  [-1.02,1.02].forEach(z => line(S, [[s0(z),ZE+z],[s1(z),ZE+z]], ramM, 0.09, 0.03)); line(S, [[s1(-1.02),ZE-1.02],[s1(1.02),ZE+1.02]], gapM, 0.05, 0.018);
  return surface((s,q) => HP(s,q), (s,q) => V3(0.05,1,1.2*q*sd)); });

// ================= COCKPIT =================
SIDE.forEach(({top:S}) => { const pane = (q,f=0.075) => { patch(S, q, glassM, 0.018, 8, 8); line(S, [...q,q[0]], frameM, f, 0.028, 0.15); };
  pane([[2.0,0.06],[2.82,0.05],[3.02,0.84],[2.42,0.92]]); pane([[2.5,1.0],[3.08,0.94],[3.95,1.36],[3.42,1.46]]); line(S, [[1.86,0.02],[1.86,0.5],[2.3,1.02],[3.3,1.62],[4.15,1.5]], gapM, 0.03); });

// ================= UNDERCARRIAGE: one group, tagged 'gear', so the game can hide it in flight =================
const GEAR=group(0,0,0);
GEAR.userData.part = 'gear'; GEAR.name = 'gear';
const MS = 11.7, MZ = 6.0, NS = 3.9;
into(GEAR, () => { SIDE.forEach(({sd,bot:B}) => { const yb = yBot(MS,MZ);
    leg({x:X(MS), z:MZ*sd, R:0.56, W:0.4, dz:0.36, dxs:[0.64,-0.64], yTop:yb+0.12, fwd:1.15, side:0.75, r:0.13});
    well(B, 10.1, 5.2, 13.3, 6.75, 8); door(V3(X(MS),yBot(MS,6.78)+0.02,6.8*sd), 3.2, 1.25, sd*0.16, 5, 0.05); door(V3(X(MS),yBot(MS,5.17)+0.02,5.15*sd), 3.2, 0.62, -sd*0.3, 5, 0.05);
    well(B, 2.75, 0.02, 5.0, 0.52, 6); });
  nose({s:NS, R:0.44, W:0.28, dz:0.25, yTop:yBot(NS,0)+0.1, dw:0.56, dl:2.2, dh:0.72}); });
GEAR.children.forEach(m => { if(!m.name) m.name = 'gear'; });

// ================= SKIN DETAIL =================
SIDE.forEach(({sd,top:T,bot:U}, i) => { const H = HU[i], EB = 0.6, TB = 0.42, frac = (b,t) => lerp(le(b),te(b),t);
  const NB = [0.02,0.12,0.25,0.4,0.6,0.85,1.15].concat(stations(1.5,25.5,0.6)), TBs = [...new Set([0.02,0.25].concat(stations(0.7,N1,0.65), stations(N1,P1,0.64), stations(P1,N2,0.8), stations(N2,C1,0.9), stations(C1,25.6,0.7)))];
  const rib = (S,L,a,c,m,lift) => { for(let k=0;k<L.length-1;k++) if(L[k+1]-L[k] > 1e-3) patch(S, [[a(L[k]),L[k]],[c(L[k]),L[k]],[c(L[k+1]),L[k+1]],[a(L[k+1]),L[k+1]]], m, lift, 7, 1, 1.6); };
  [T,U].forEach((S,u) => { // edge treatment all round, with its joint
    pack(() => { rib(S, NB, b => le(b)+0.012, b => le(b)+Math.min(EB,(te(b)-le(b))*0.45), ramM, 0.011); rib(S, TBs, b => te(b)-Math.min(TB,(te(b)-le(b))*0.3), b => te(b)-0.02, ramM, 0.011); }, 'edge');
    line(S, NB.filter(b => b < 25).map(b => [le(b)+EB,b])); [[0.05,N1],[N1,P1],[P1,N2],[N2,C1]].forEach(([a,c]) => line(S, stations(a+0.02,c-0.02,0.6).map(b => [te(b)-TB,b]))); [3,6,9,12,15,18,21,24].forEach(b => line(S, [[le(b)+0.02,b],[le(b)+EB,b]], gapM, 0.035));
    // elevons, split drag rudders at the tips, inner flap on the tooth, movable beaver tail
    const hg = (b0,b1,d,m=gapM) => { line(S, stations(b0,b1,0.8).map(b => [te(b)-d,b]), m, 0.055, 0.016); [b0,b1].forEach(b => line(S, [[te(b)-d,b],[te(b)-0.03,b]], m, 0.05, 0.016)); rivets(S, [te(b0+0.1)-d-0.12,b0+0.1], [te(b1-0.1)-d-0.12,b1-0.1], Math.round((b1-b0)/0.2), 0.02); };
    hg(14.95,17.0,1.1); hg(17.05,19.3,1.1); hg(19.4,22.45,1.25); line(S, stations(19.5,22.4,0.6).map(b => [te(b)-0.62,b]), seamM, 0.03, 0.017); hg(9.2,13.9,1.15); hg(6.95,9.1,1.0); if(!u){ line(S, [[18.75,0],[18.75,1.6],[te(1.6)-0.03,1.6]], gapM, 0.055, 0.016); } else line(S, [[18.6,0],[18.6,1.8],[te(1.8)-0.03,1.8]], gapM, 0.05, 0.016);
    // spars, ribs and the outer-wing transport joint
    [0.27,0.5].forEach(t => { line(S, stations(8.2,24.4,1.2).map(b => [frac(b,t),b])); rivets(S, [frac(8.4,t)+0.1,8.4],[frac(14.2,t)+0.1,14.2], 34, 0.018); rivets(S, [frac(15,t)+0.07,15],[frac(24,t)+0.07,24], 50, 0.018); });
    [9.6,11.4,13.1,16.3,18.2,20.4,23.4].forEach((b,k) => { line(S, [[le(b)+EB,b],[te(b)-(b>C1?0.45:1.15),b]]); }); line(S, [[le(14.75)+0.03,14.75],[te(14.75)-0.03,14.75]], gapM, 0.055);
    // broad skin tiles in slightly different tones
    [[9.7,11.3,0.28,0.49,0],[11.5,13.0,0.51,0.72,1],[15.1,16.2,0.28,0.49,1],[18.3,20.3,0.28,0.49,0],[16.4,18.1,0.51,0.7,0],[20.5,22.4,0.28,0.48,1]].forEach(([a,c,t0,t1,k]) => patch(S, [[frac(a,t0),a],[frac(a,t1),a],[frac(c,t1),c],[frac(c,t0),c]], (k+u)%2 ? skinL : skinD, 0.006, 6, 6)); });
  // saw-tooth maintenance covers on the back and belly
  const saw = (S,s0,s1,b0,b1,m,w=0.045) => { const n = Math.max(2,Math.round((b1-b0)/0.5)), d = 0.5*(b1-b0)/n*SL*1.5, P = []; for(let k=0;k<=2*n;k++) P.push([s0-(k%2?d:0),lerp(b0,b1,k/(2*n))]); for(let k=2*n;k>=0;k--) P.push([s1+(k%2?d:0),lerp(b0,b1,k/(2*n))]); if(m) patch(S, rectQ(s0,b0,s1,b1), m, 0.006, 8, 6); loop(S, P, seamM, w); [b0+0.1,b1-0.1].forEach(b => rivets(S, [s0+0.1,b],[s1-0.1,b], Math.max(6,Math.round((s1-s0)/0.18)), 0.018)); };
  saw(T, 5.0,6.3, 0.25,1.25); saw(T, 8.4,10.4, 0.2,1.5, skinL); saw(T, 10.9,12.6, 0.2,1.5); saw(T, 13.2,15.0, 0.2,1.4, skinD); saw(T, 15.6,17.6, 0.25,1.5); saw(T, 9.0,11.0, 5.7,7.0); saw(T, 11.6,13.4, 5.6,7.0, skinL); saw(T, 14.0,15.6, 5.6,6.9); saw(T, 6.4,7.7, 5.9,7.2, skinD); saw(T, 16.0,17.3, 5.7,7.0);
  saw(U, 5.6,6.9, 0.3,1.5, skinL); saw(U, 14.4,16.4, 0.3,1.6); saw(U, 7.2,9.4, 2.3,4.2, skinL); saw(U, 9.9,12.9, 2.3,4.4); saw(U, 13.5,15.8, 2.3,4.4, skinD); saw(U, 16.9,18.2, 0.2,1.2); saw(U, 7.4,9.3, 5.2,6.6); saw(U, 14.0,15.6, 5.4,6.8, skinL);
  // closed gear-door outlines on the belly itself
  loop(U, rectQ(10.1,5.2,13.3,6.75), gapM, 0.03); loop(U, [[2.75,0.02],[5.0,0.02],[5.0,0.52],[2.75,0.52]], gapM, 0.03);
  // ---------- weapons bay: closed double doors with toothed ends, hinges and seals ----------
  { const s0 = 7.6, s1 = 13.6, b0 = 0.1, b1 = 1.68, n = 3, P = []; for(let k=0;k<=2*n;k++) P.push([s0-(k%2?0.24:0),lerp(b0,b1,k/(2*n))]); for(let k=2*n;k>=0;k--) P.push([s1+(k%2?0.24:0),lerp(b0,b1,k/(2*n))]); patch(U, rectQ(s0,b0,s1,b1), skinD, 0.007, 14, 6).name = 'bayDoor'; loop(U, P, gapM, 0.07).name = 'bayDoorSeal';
    line(U, [[s0,(b0+b1)/2],[s1,(b0+b1)/2]], gapM, 0.05); [8.6,9.6,10.6,11.6,12.6].forEach(s => line(U, [[s,b0+0.05],[s,b1-0.05]], seamM, 0.03)); [b0+0.09,b1-0.09,(b0+b1)/2-0.09,(b0+b1)/2+0.09].forEach(b => rivets(U, [s0+0.15,b],[s1-0.15,b], 34, 0.018)); [7.9,9.1,10.1,11.1,12.1,13.3].forEach(s => stick(box(0.26,0.03,0.09,0.008), skinL, U, s, b1+0.02, 0.012, V3(1,0,0))); }
  // engine humps: joints, removable covers, blow-in doors, stripe in the team colour along the outer shoulder
  [7.7,9.0,10.4,11.8,13.2].forEach(s => { line(H, stations(-0.92,0.92,0.115).map((q,k) => [s+(k%2?0.13:0),q])); rivets(H, [s+0.28,-0.8],[s+0.28,0.8], 30, 0.018); }); [-0.34,0.34].forEach(q => line(H, [[7.1,q],[14.1,q]])); patch(H, rectQ(9.2,-0.3,10.25,0.3), skinL, 0.007, 8, 8); patch(H, rectQ(11.95,-0.3,13.05,0.3), skinD, 0.007, 8, 8);
  [-0.17,0.17].forEach(q => { loop(H, rectQ(7.95,q-0.13,8.8,q+0.13), gapM, 0.04); vent(H, 8.38, q, 0.7, 0.32, 9); }); line(H, stations(7.0,14.2,0.4).map(s => [s,0.66]), team, 0.17, 0.035, 0.2);
  // team band across the outer wing, both sides of the aircraft
  patch(T, [[le(17.3)+EB+0.05,17.3],[te(17.3)-1.18,17.3],[te(18.1)-1.18,18.1],[le(18.1)+EB+0.05,18.1]], team, 0.035, 14, 4);
  // air-data ports, sensors, aerial patches, lights, dischargers
  [[1.5,0.35],[1.5,0.7],[2.2,1.15],[2.2,1.45]].forEach(([s,b]) => [T,U].forEach(S => { stick(cyl(0.07,0.07,0.012,16), ramM, S, s, b, 0.008); stick(cyl(0.022,0.022,0.014,10), gapM, S, s, b, 0.013); }));
  [[T,7.2,1.75,0.16],[T,15.2,8.2,0.14],[U,6.2,2.1,0.18],[U,17.2,2.3,0.14]].forEach(([S,s,b,r]) => { stick(cyl(r,r*1.06,0.03,24), diel, S, s, b, 0.01); }); patch(U, rectQ(6.6,3.0,7.0,3.9), diel, 0.008, 5, 5); loop(U, rectQ(6.6,3.0,7.0,3.9), seamM, 0.035); patch(T, [[le(8)+0.75,8],[le(8)+1.2,8],[le(9.2)+1.2,9.2],[le(9.2)+0.75,9.2]], diel, 0.009, 5, 5);
  { const b = 25.2, s = le(b)+0.35, m = stick(new THREE.SphereGeometry(0.07,14,8), sd>0?grnL:redL, T, s, b, 0.0); m.scale.set(2.2,0.6,0.9); } line(T, [[le(21)+0.9,21],[le(22.3)+0.9,22.3]], slime, 0.08, 0.018); line(H, [[13.6,0.1],[14.0,0.1]], slime, 0.06, 0.018);
  [15.6,17.6,19.8,21.6,23.6].forEach(b => rod(V3(X(te(b)-0.05),Y0,sd*b), V3(X(te(b)+0.22),Y0,sd*b), 0.012, gapM, 5)); });
// ---------- centre line: refuelling receptacle, escape hatch panels, beacons, aerials, nose sensor window ----------
{ const [A,Bk] = SIDE, T = A.top, U = A.bot; line(T, [[1.0,0],[1.95,0]]); line(T, [[4.4,0],[18.6,0]]); line(U, [[0.6,0],[2.7,0]]); line(U, [[5.05,0],[18.5,0]], gapM, 0.04);
  SIDE.forEach(({top:S,sd}) => { loop(S, [[4.4,0.16],[5.0,0.16],[5.0,0.95],[4.4,1.0]], gapM, 0.04); rivets(S, [4.5,0.24],[4.5,0.88], 7, 0.018); line(S, [[6.75,0],[6.75,0.34],[7.75,0.34],[7.75,0]], gapM, 0.045); patch(S, rectQ(6.95,0.0,7.5,0.13), darkM, 0.012, 5, 3); line(S, [[6.7,0.4],[7.8,0.4]], whiteD, 0.04, 0.014); });
  stick(new THREE.SphereGeometry(0.1,16,10), redL, T, 9.0+0.0, 0, 0.0).scale.y = 0.6; stick(new THREE.SphereGeometry(0.09,16,10), redL, U, 7.0, 0, 0.0).scale.y = 0.6; blade(U, 5.6, 0, 0.22, 0.32); blade(U, 14.1, 0, 0.2, 0.3); blade(T, 12.8, 0, 0.18, 0.28);
  const y = yBot(1.75,0); const w = add(lathe([[0.3,0.02],[0.29,-0.06],[0.2,-0.15],[0,-0.17]],8), glassD, X(1.75), y+0.03, 0); w.rotation.y = PI/8; const r = add(cyl(0.34,0.36,0.05,8), ramM, X(1.75), y+0.01, 0); r.rotation.y = PI/8; add(new THREE.SphereGeometry(0.05,10,8), lamp, X(20.93), Y0, 0).name = 'tailLight'; }
}});
