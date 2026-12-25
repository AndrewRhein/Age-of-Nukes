// Il-76 radar aircraft: Il-76MD airframe, 46.6 m long, 50.5 m span, 14.8 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// DISH: group tagged 'G' (name 'rotodome'), origin on its vertical turning axis at x -8.3, y 10.05, radius 5.4.
registerVehicle({ id:'ir-il76', name:'Il-76 Simorgh', nation:'Iran', role:'Airborne early warning and control aircraft', build(K){
const XN = 23.3, X = s => XN - s;
const SKIN = '#b8996b', SKINL = '#b8996b', SKIND = '#a88a5e', BELLY = '#b7bab8', BELLYD = '#a3a7a6', SEAM = 0x5a4a35, FAST = 0x7a684c, GLASS = 0x191f25;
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
function line(S, P, mat=seamM, w=0.03, lift=0.018, step=0.6){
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
function patch(S, q, mat, lift=0.012, na=8, nb=9, pw=1){ if(mat === skinL || mat === skinD) return null;   // no plain plates over the camouflage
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
function rivets(S, p0, p1, n, r=0.014){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.02), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
    for(let j=0;j<6;j++){ const c = Math.cos(j*PI/3)*r, s = Math.sin(j*PI/3)*r; pos.push(P.x+T.x*c+B.x*s, P.y+T.y*c+B.y*s, P.z+T.z*c+B.z*s); uv.push(0,0); }
    for(let j=1;j<5;j++) idx.push(k,k+j,k+j+1); }
  return add(geom(pos,uv,idx), fastM);
}
function rod(a, b, r, mat, seg=10, r2=r){ const d = b.clone().sub(a), m = add(cyl(r2,r,d.length(),seg), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m; }
function lathe(prof, seg=32){ return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0],p[1])), seg); }
// build in aircraft coordinates, then hand the new parts to a moving group
function into(G, f){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.position.sub(G.position); G.add(m); }); }

const stations = (a,b,st) => { const n = Math.max(1,Math.round((b-a)/st)); return Array.from({length:n+1}, (_,i) => a+(b-a)*i/n); };
function wick(W, b, L=0.3){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.012, gapM, 5); }
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
function pod(T, mat, sd=1, seg=28, caps=true){ const c = [1,2,3,4,5].map(k => pchip(T.map(r => [r[0], r[k]===undefined?2:r[k]]))), pt = (s,a) => { const e = 2/c[4](s), C = Math.cos(a), S = Math.sin(a); return V3(X(s), c[0](s)+c[3](s)*Math.sign(C)*Math.pow(Math.abs(C),e), sd*(c[1](s)+c[2](s)*Math.sign(S)*Math.pow(Math.abs(S),e))); };
  const st = stations(T[0][0], T[T.length-1][0], 0.3); const m = add(loft(st.map(s => Array.from({length:seg},(_,i) => pt(s,2*PI*i/seg))), {cap0:caps, cap1:caps}), mat);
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
const FA = {0:[[[0.35,0.95],[0.55,1.15],[0.65,0.85],[0.45,0.75],[0.35,0.95]]], 1:[[[0.2,2],[0.4,1.55],[0.5,0.9],[0.52,0]]], 2:[[[0.05,2],[0.25,1.5],[0.35,0.8],[0.38,0]],[[0.17,1.7],[0.4,1.45],[0.75,1.5],[0.95,2]]], 3:[[[0,2],[0.18,1.5],[0.27,0.8],[0.3,0]],[[0.12,1.7],[0.3,1.5],[0.48,1.6],[0.55,1.95]],[[0.55,1.95],[0.62,1.6],[0.8,1.5],[1,2]]], 7:[[[0,2],[0.3,1.1],[0.5,0],[0.7,1.1],[1,2]]], 8:[[[0,0],[0.3,0.9],[0.5,2],[0.7,0.9],[1,0]]], 9:[[[0.72,1.35],[0.3,1.15],[0.12,1.5],[0.3,1.92],[0.6,1.92],[0.72,1.35],[0.78,0]]]};
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => FA[c].forEach(run => line(S, run.map(([x,y]) => [s+ds*(x+i*1.5), b+db*y]), mat, w, 0.024, 0.1))); }


// ---------------- paint ----------------
const smooth = {flatShading:false}, S_ = (o={}) => Object.assign({flatShading:false}, o);
const seamM = M(SEAM, S_({roughness:0.85})), seamB = M(0x6a7073, S_({roughness:0.85})), gapM = M(0x33383b, S_({roughness:0.9})), fastM = M(FAST, smooth);
const skin = paint(SKIN, S_({roughness:0.62})), skinL = paint(SKINL, S_({roughness:0.6})), skinD = paint(SKIND, S_({roughness:0.66}));
const belly = paint(BELLY, S_({roughness:0.66})), bellyD = paint(BELLYD, S_({roughness:0.68})), diel = paint('#857f70', S_({roughness:0.6})), walk = paint(0x5f5441, S_({roughness:0.85}));
const glassM = M(GLASS, S_({roughness:0.16, metalness:0.45})), glassD = M(0x18222a, S_({roughness:0.15, metalness:0.4})), frameM = paint(0x6d5c44, smooth);
const white = M(0xa9adae, S_({roughness:0.5})), whiteD = M(0x858a8c, S_({roughness:0.55})), chrome = M(0xc9cccd, S_({roughness:0.22, metalness:0.7})), steel = M(0x55595c, S_({roughness:0.5, metalness:0.4}));
const tyreM = M(0x1d1c1b, S_({roughness:0.92})), grooveM = M(0x0d0d0d, smooth), darkM = M(0x15171a, S_({roughness:0.95})), ductM = M(0x4a5054, S_({roughness:0.85}));
const bayM = M(0x767b74, S_({roughness:0.8})), lipM = M(0xb4b8b9, S_({roughness:0.35, metalness:0.5})), nozM = M(0x5a5751, S_({roughness:0.45, metalness:0.5})), nozD = M(0x24211e, S_({roughness:0.85})), burnt = M(0x3f3b37, S_({roughness:0.6, metalness:0.4})), bladeM = M(0x6e7376, S_({roughness:0.4, metalness:0.5}));
const redL = M(0xa8281e, S_({roughness:0.35})), grnL = M(0x1f7a3c, S_({roughness:0.35}));

function hsh(i,j,k){ let h = Math.imul(i,374761393) ^ Math.imul(j,668265263) ^ Math.imul(k,1274126177); h = Math.imul(h ^ (h>>>13), 1103515245); h ^= h>>>16; return (h>>>0)/4294967296; }
function noise(x,y,z,lin){ const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), S = t => lin ? t : t*t*(3-2*t), u = S(x-xi), v = S(y-yi), w = S(z-zi); let r = 0;
  for(let a=0;a<2;a++) for(let b=0;b<2;b++) for(let c=0;c<2;c++) r += hsh(xi+a,yi+b,zi+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w); return r; }
function sheet(quads, S, mat, lift, cls){ if(!quads.length) return; const pos = [], uv = [], idx = [];
  quads.forEach(q => { const b = pos.length/3, C = S.pt(...q[0]).add(S.pt(...q[2])).multiplyScalar(0.5); let nn = null; q.forEach(([a,c]) => { const N = S.nrm(a,c); nn = nn||N; const p = S.pt(a,c).addScaledVector(N,lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3); });
    for(let i=1;i<q.length-1;i++) idx.push(b,b+i,b+i+1); const A = V3(...pos.slice(b*3,b*3+3)), E = V3(...pos.slice(b*3+3,b*3+6)), F = V3(...pos.slice(b*3+6,b*3+9)); if(E.sub(A).cross(F.sub(A)).dot(nn) < 0) for(let i=0;i<q.length-2;i++){ const k = idx.length-3*(q.length-2)+i*3, t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; } });
  // smooth normals straight from the skin
  const g = geom(pos,uv,idx), n = g.attributes.normal; let i = 0; quads.forEach(q => q.forEach(([a,c]) => { const N = S.nrm(a,c); if(N.lengthSq() > 0.5) n.setXYZ(i,N.x,N.y,N.z); i++; })); const m = add(g, mat); m.name = 'camo'; m.castShadow = false; return m; }
function areas(S, s0, s1, ds, b0, b1, db, map, fields, mats){ const ns = Math.ceil((s1-s0)/ds), nb = Math.ceil((b1-b0)/db);
  fields.forEach((f,k) => { const Q = [], g = Array.from({length:ns+1},(_,i) => Array.from({length:nb+1},(_,j) => { const s = lerp(s0,s1,i/ns), b = lerp(b0,b1,j/nb); return [s,b,f(s,b)]; }));
    for(let i=0;i<ns;i++) for(let j=0;j<nb;j++){ const c = [g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]], q = []; c.forEach((p,n) => { const o = c[(n+1)%4]; if(p[2] > 0) q.push(p); if((p[2] > 0) !== (o[2] > 0)){ const t = p[2]/(p[2]-o[2]); q.push([lerp(p[0],o[0],t),lerp(p[1],o[1],t)]); } });
      if(q.length > 2){ const m = q.map(p => map(p[0],p[1])); if(Math.max(...m.map(p => p[0]))-Math.min(...m.map(p => p[0])) > 1e-3) Q.push(m); } }
    sheet(Q, S, mats[k], 0.010); }); }
// ---------------- sand and brown laid on the upper skins, pale grey left underneath ----------------
const camoA = paint('#644a30', S_({roughness:0.7}));
const FB_ = (s,z) => Math.cos(2*PI*((s*0.8+z*0.62)/12.5+1.1*(noise(s/6.2+24.4, z/6.2+37.7, 5.3)-0.5)+0.35))-0.02+0.7*(noise(s/3.844+31, z/3.844+5, 2.2)-0.5);
const hgtB = (p,y0) => p.z+(y0-p.y)*0.7*Math.sign(p.z||1);
const camoBody = (S,s0,s1,a0,a1,y0,ds=0.3,da=0.055) => areas(S, s0, s1, ds, a0, a1, da, (s,a) => [s,a], [(s,a) => FB_(s, hgtB(S.pt(s,a),y0))], [camoA]);
const camoWing = (S,W,b0,b1,sd,o=0,db=0.28) => { const T = u => 0.004+0.99*Math.pow(Math.max(0,Math.min(1,u)),1.8), n = Math.ceil((W.te(b0)-W.le(b0))/0.2)+10; areas(S, 0, 1, 1/n, b0, b1, db, (u,b) => [T(u),b], [(u,b) => FB_(lerp(W.le(b),W.te(b),T(u))+o, b*sd)], [camoA]); };
const numM = M(0x2b2620, S_({roughness:0.8}));
// ---------------- helpers for a big airframe ----------------
// thin rounded aerofoil with its own paint above and below. le/te/th lists over span b
const tL = [0,0.004,0.012,0.025,0.045,0.07,0.1,0.14,0.18,0.23,0.28,0.4,0.52,0.6,0.68,0.76,0.84,0.92,1], foil = t => Math.min(1, 2.6*Math.sqrt(Math.max(t,0))*(1-t)) + 0.05*t;
function lifting(o){
  const le = plin(o.le), te = plin(o.te), T = plin(o.th), B = o.B.clone().normalize(), C = o.C.clone().normalize(), b0 = o.le[0][0], b1 = o.le[o.le.length-1][0];
  const pt = (t,b,k) => { const p = o.O.clone().addScaledVector(B,b).addScaledVector(C, k*T(b)*0.5*foil(t)); p.x -= lerp(le(b),te(b),t); return p; };
  const bs = new Set(o.le.concat(o.te,o.th).map(p => p[0]).filter(b => b>=b0 && b<=b1)); for(let i=0;i<=(o.n||8);i++) bs.add(lerp(b0,b1,i/(o.n||8)));
  const list = [...bs].sort((a,b) => a-b).filter((b,i,a) => i===0 || b-a[i-1] > 0.02), n = tL.length;
  const ring = b => { const r = tL.map(t => pt(t,b,1)); for(let i=n-1;i>=1;i--) r.push(pt(tL[i],b,-1)); return r; };
  const W = {pt, le, te, b0, b1, top: surface((t,b) => pt(t,b,1), () => C), bot: surface((t,b) => pt(t,b,-1), () => C.clone().negate()), f: (s,b) => (s-le(b))/(te(b)-le(b)), ch: b => te(b)-le(b)};
  if(o.matB){ // sheets built on a grid so the two paints meet cleanly on the edges
    [[1,o.mat],[-1,o.matB]].forEach(([k,mat]) => { const pos = [], uv = [], idx = []; list.forEach((b,i) => tL.forEach((t,j) => { const p = pt(t,b,k); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3,p.y*0.5+p.z*0.3); if(i<list.length-1 && j<n-1){ const a = i*n+j; idx.push(a,a+n,a+1, a+1,a+n,a+n+1); } }));
      const g = geom(pos,uv,idx); fixUp(g, k>0?W.top:W.bot, [[0.3,list[0]],[0.3,list[1]]]); add(g,mat).name = o.name; });
    add(loft([list[list.length-1]-0.001,list[list.length-1]].map(ring), {cap1:true}), o.mat).name = o.name;
  } else add(loft(list.map(ring), {hard:[n-1,n], cap0:true, cap1:true}), o.mat||skin).name = o.name||'surface';
  return W;
}
const arc = (a0,a1,n=16) => Array.from({length:n+1}, (_,i) => lerp(a0,a1,i/n));
const hoop = (S, s, a0, a1, mat, w, lift) => line(S, arc(a0,a1,24).map(a => [s,a]), mat, w, lift, 0.5);
const len = (S, s0, s1, a, mat, w, lift) => line(S, stations(s0,s1,1.2).map(s => [s,a]), mat, w, lift, 0.6);
function door(S, s0, s1, a0, a1, mat, w=0.035, seam=seamM){ const q = [...arc(a0,a1,6).map(a => [s0,a]), ...arc(a1,a0,6).map(a => [s1,a])]; if(mat) patch(S, rectQ(s0,a0,s1,a1), mat, 0.012, 4, 8); loop(S, q, seam, w); }
const span = (W, S, t, b0, b1, mat=seamM, w=0.035) => line(S, stations(b0,b1,2.4).map(b => [typeof t === 'function' ? t(b) : t, b]), mat, w, 0.016, 1.2);
const chord = (S, b, t0, t1, mat=seamM, w=0.03) => line(S, stations(t0,t1,0.08).map(t => [t,b]), mat, w, 0.016, 0.8);
function porthole(S, s, a, r=0.15){ stick(cyl(r+0.05,r+0.06,0.03,16), skinD, S, s, a, 0.008); stick(cyl(r,r,0.03,16), glassD, S, s, a, 0.014); }
function whip(S, s, a, h=0.8){ const p = S.pt(s,a), n = S.nrm(s,a); stick(cyl(0.05,0.07,0.06,10), skinD, S, s, a, 0.02); rod(p, p.clone().addScaledVector(n,h).add(V3(-h*0.5,0,0)), 0.02, steel, 6, 0.008); }
function beacon(S, s, a){ stick(cyl(0.12,0.15,0.05,14), skinD, S, s, a, 0.02); stick(new THREE.SphereGeometry(0.1,12,6,0,PI*2,0,PI/2), redL, S, s, a, 0.04); }
function blister(S, s, a, L, w, h, mat){ stick(new THREE.SphereGeometry(1,16,10), mat, S, s, a, 0, V3(-1,0,0)).scale.set(L/2,h,w/2); }
function dispenser(S, s, a, nx, nz, mat){ pack(() => { const p = 0.13; stick(box(nx*p+0.12,0.1,nz*p+0.1,0.02), mat, S, s, a, 0.03); const N = S.nrm(s,a), P = S.pt(s,a).addScaledVector(N,0.085), T = V3(1,0,0).addScaledVector(N,-N.x).normalize(), Bn = V3(0,0,0).crossVectors(T,N);
  for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) orient(add(cyl(0.045,0.045,0.02,8), darkM), P.clone().addScaledVector(T,(i-(nx-1)/2)*p).addScaledVector(Bn,(j-(nz-1)/2)*p), N, T); }, 'dispenser'); }

// ================= FUSELAGE =================
const F = {
  top: pchip([[0,3.36],[0.05,3.53],[0.2,3.71],[0.5,3.95],[1,4.26],[1.6,4.57],[2.3,4.88],[2.9,5.14],[3.25,5.4],[3.75,5.82],[4.3,6.13],[4.9,6.3],[5.7,6.38],[6.8,6.4],[31,6.4],[36,6.42],[40,6.38],[43,6.28],
    [44.6,6.1],[45.5,5.86],[46,5.62],[46.2,5.42]]),
  bot: pchip([[0,3.34],[0.05,3.17],[0.2,2.98],[0.5,2.72],[1,2.42],[1.6,2.13],[2.3,1.9],[3,1.76],[3.7,1.68],[4.6,1.62],[5.6,1.6],[30.5,1.6],[32,1.7],[33.5,2.02],[35.5,2.6],[38,3.32],[40.5,3.98],[43,4.5],
    [44.6,4.78],[45.5,5.0],[46,5.22],[46.2,5.4]]),
  hw: pchip([[0,0.01],[0.05,0.19],[0.2,0.4],[0.5,0.67],[1,1.0],[1.6,1.34],[2.3,1.67],[3,1.92],[3.7,2.11],[4.4,2.25],[5.4,2.36],[6.6,2.4],[31,2.4],[33,2.36],[35,2.22],[37,2.0],[39,1.72],[41,1.38],[43,1.04],
    [44.6,0.78],[45.5,0.5],[46,0.24],[46.2,0.02]]),
  cy: pchip([[0,3.35],[0.5,3.36],[1.5,3.5],[3,3.75],[5.4,3.99],[6.6,4],[30.5,4],[33,4.2],[36,4.62],[39,5.05],[42,5.35],[45,5.42],[46.2,5.41]]),
  end: 46.2 };
const FU = [1,-1].map(sd => surface((s,a) => { const c = Math.cos(a), y = F.cy(s); return V3(X(s), y + c*(c > 0 ? F.top(s)-y : y-F.bot(s)), F.hw(s)*Math.sin(a)*sd); }, (s,a) => V3(0.02,Math.cos(a),Math.sin(a)*sd)));
const FS = FU[0], SPLIT = 1.88;
const fst = [0,0.02,0.05,0.1,0.18,0.3].concat(stations(0.45,5,0.13), [5.3,5.8,6.4,7]).concat(stations(8,30,1.6), stations(30.5,F.end,0.5));
add(loft(fst.map(s => arc(-SPLIT,SPLIT,56).map(a => FS.pt(s,a))), {closed:false}), skin).name = 'fuselage';
add(loft(fst.map(s => arc(SPLIT,PI*2-SPLIT,34).map(a => FS.pt(s,a))), {closed:false}), belly).name = 'fuselage';
// nose cone cap over the weather radar, ground-mapping radar under the chin
add(loft([0,0.02,0.05,0.1,0.18,0.3,0.44].map(s => arc(0,PI*2,44).slice(0,-1).map(a => FS.pt(s,a).addScaledVector(FS.nrm(Math.max(s,0.03),a),0.01)))), diel).name = 'noseCap';
const CHIN = pod([[1.55,2.18,0,0.03,0.03],[1.65,2.13,0,0.36,0.2],[1.95,2.05,0,0.7,0.42],[2.5,1.98,0,0.98,0.62],[3.2,1.95,0,1.12,0.71],[3.9,1.96,0,1.1,0.66],[4.6,2.0,0,0.92,0.54],[5.2,2.04,0,0.62,0.4],[5.7,2.0,0,0.24,0.25],[5.85,1.95,0,0.03,0.05]], diel, 1, 36);
CHIN.mesh.name = 'chinRadome'; hoop(CHIN, 4.75, 1.0, PI*2-1.0, seamB, 0.03); hoop(CHIN, 2.1, 1.0, PI*2-1.0, seamB, 0.03);

[0,1].forEach(i => { const S = FU[i], sd = i ? -1 : 1, pane = (s0,s1,a0,a1,t=0) => { const q = [[s0,a0],[s1,a0],[s1+t,a1],[s0+t,a1]]; patch(S, q, glassM, 0.03, 5, 8); line(S, [...q, q[0]], frameM, 0.05, 0.042, 0.12); };
  // flight-deck glazing: front row, eyebrow row, side panes
  [[0.03,0.36,3.12,3.7,0.03],[0.41,0.72,3.17,3.76,0.1],[0.77,1.06,3.32,3.95,0.22]].forEach(([a0,a1,s0,s1,t]) => pane(s0,s1,a0,a1,t));
  [[0.1,0.36,3.86,4.24,0.02],[0.41,0.68,3.92,4.32,0.06]].forEach(([a0,a1,s0,s1,t]) => pane(s0,s1,a0,a1,t));
  [[3.98,4.62],[4.74,5.38]].forEach(([s0,s1]) => pane(s0,s1,1.08,1.34)); pane(5.5,5.86,1.12,1.32);
  [[0.05,0.6],[0.42,0.62]].forEach(([a,z]) => { const p = S.pt(3.02,a+0.06), q = S.pt(3.42,a+0.2); rod(p.addScaledVector(S.nrm(3.02,a),0.04), q.addScaledVector(S.nrm(3.42,a+0.2),0.03), 0.012, gapM, 6); });
  // navigator's glazing round the lower nose
  [[0.5,0.92],[0.98,1.46],[1.52,2.0],[2.06,2.54]].forEach(([s0,s1],r) => { const cols = r ? [1.42,1.72,2.02,2.32,2.62,2.88,3.12] : [1.42,1.84,2.26,2.68,3.12]; for(let k=0;k<cols.length-1;k++){ if(r > 1 && cols[k] > 2.5) continue; pane(s0,s1,cols[k]+0.022,cols[k+1]-0.022); } });
  // frames and stringer joints
  [2.75,6.1,7.9,9.7,11.5,13.3,15.1,16.9,18.7,20.5,22.3,24.1,25.9,27.7,29.5,31.3,33.1,34.9,36.7,38.5,40.3,42.1,43.8].forEach((s,k) => { hoop(S, s, 0, SPLIT, seamM, k%3?0.026:0.036, 0.015); hoop(S, s, SPLIT, PI, seamB, 0.03, 0.015); if(k%2) rivets(S, [s+0.09,0.05], [s+0.09,SPLIT-0.05], 60, 0.014); });
  [0.55,1.62].forEach(a => { len(S, 6.1, 16.9, a); len(S, 31.3, 43.8, a); }); len(S, 6.1, 43.8, SPLIT, seamB, 0.03); len(S, 6.1, 31.3, 2.55, seamB, 0.03);
  rivets(S, [6.2,0.5], [16.8,0.5], 90, 0.014); rivets(S, [6.2,1.67], [16.8,1.67], 90, 0.014); rivets(S, [31.4,0.5], [43.7,0.5], 100, 0.014);
  // access panels in close tones
  [[7.0,7.7,0.75,0.95,skinL],[8.2,9.2,1.7,1.88,skinD],[10.4,11.2,0.7,0.9,skinD],[12.0,12.7,1.7,1.9,skinL],[13.6,14.7,0.62,0.86,skinL],[15.4,16.5,1.68,1.86,skinD],[32.0,33.0,0.7,0.95,skinD],[35.2,36.2,0.66,0.9,skinL],[37.2,38.2,1.2,1.45,skinD],[39.0,39.9,0.8,1.05,skinL],[41.0,41.8,1.3,1.6,skinD]].forEach(([a,b,c,d,m]) => { door(S, a, b, c, d, m, 0.026); rivets(S, [a+0.07,c+0.02], [b-0.07,c+0.02], 9, 0.013); rivets(S, [a+0.07,d-0.02], [b-0.07,d-0.02], 9, 0.013); });
  [[7.2,8.0,2.15,2.35],[9.9,10.8,2.2,2.45],[12.2,13.0,2.2,2.42],[14.2,15.4,2.15,2.4],[15.8,16.6,2.75,3.0],[11.0,11.9,2.8,3.05]].forEach(([a,b,c,d],k) => door(S, a, b, c, d, k%2?bellyD:null, 0.026, seamB));
  // one crew porthole and a row of flush equipment covers in place of the hold windows
  porthole(S, 7.3, 1.45, 0.13); [9.1,10.4,11.7,13.0,14.3].forEach(s => { door(S, s, s+0.62, 1.34, 1.5, skinD, 0.026); });
  door(S, 33.4, 34.8, 1.42, 1.96, null, 0.045, gapM); stick(box(0.2,0.05,0.07,0.01), darkM, S, 34.55, 1.78, 0.02);
  // crew door on the left with step rail, blank panel on the right
  door(S, 6.3, 7.15, 1.78, 2.36, i ? skinL : null, 0.045, gapM); if(i){ porthole(S, 6.72, 1.92, 0.09); stick(box(0.16,0.05,0.06,0.01), darkM, S, 6.95, 2.08, 0.02); [6.45,7.0].forEach(s => stick(cyl(0.03,0.03,0.1,8), steel, S, s, 1.76, 0.03)); }
  // cargo ramp and clamshell doors under the rising tail
  door(S, 31.3, 35.6, 2.34, PI, null, 0.05, gapM); patch(S, rectQ(35.7,2.3,42.3,2.72), bellyD, 0.012, 12, 5); len(S, 31.3, 42.4, 2.3, gapM, 0.05); len(S, 35.6, 42.4, 2.74, gapM, 0.045); hoop(S, 42.4, 2.3, PI, gapM, 0.05); [37.2,38.8,40.4].forEach(s => hoop(S, s, 2.3, PI, seamB, 0.03));
  for(let k=0;k<5;k++){ stick(box(0.34,0.09,0.12,0.02), belly, S, 36.3+k*1.35, 2.3, 0.03); stick(cyl(0.05,0.05,0.24,8), steel, S, 31.32, 2.42+k*0.15, 0.03).rotateZ(PI/2); }
  // probes, vanes, static ports, lights
  [0.8,1.02].forEach(a => { const p = S.pt(2.75,a), n = S.nrm(2.75,a), q = p.clone().addScaledVector(n,0.16); rod(p,q,0.025,steel,8); rod(q, q.clone().add(V3(0.55,0,0)), 0.02, chrome, 8, 0.012); }); stick(cyl(0.06,0.06,0.02,12), steel, S, 5.95, 1.5, 0.01); stick(box(0.16,0.12,0.02,0), steel, S, 5.94, 1.52, 0.06); [6.0,6.12].forEach(s => stick(cyl(0.03,0.03,0.02,10), darkM, S, s, 1.66, 0.01));
  { stick(box(0.5,0.05,0.36,0.02), bellyD, S, 8.0, 2.5, 0.02); stick(cyl(0.14,0.14,0.03,16), lamp, S, 8.0, 2.5, 0.05); }
  [10.4,34.2].forEach((s,k) => blade(S, s, 0.3, 0.34, 0.4)); blade(S, 9.6, 2.82, 0.3, 0.38); blade(S, 13.6, 2.9, 0.26, 0.36);
  // one slim team stripe along each side, broken only by the wing-root fairing
  line(S, stations(6.3,42.6,0.8).map(s => [s,1.2]), team, 0.17, 0.022, 0.4);
  number(S, '۲۷۱'.replace(/./g, d => d.charCodeAt(0)-1776), sd > 0 ? 9.7 : 7.95, 1.02, sd > 0 ? -0.42 : 0.42, -0.105, numM, 0.09);
});
len(FS, 6.1, 14.6, 0, seamM, 0.03); len(FS, 32.6, 34.2, 0, seamM, 0.03); len(FS, 35.6, 42.4, PI, gapM, 0.045); hoop(FS, 35.6, 2.3, PI*2-2.3, gapM, 0.05); hoop(FS, 31.32, 2.3, PI*2-2.3, gapM, 0.05);
[[8.4,0.45,0.5],[12.4,0.55,0.6],[14.1,0.36,0.44]].forEach(([s,h,L]) => blade(FS, s, 0, h, L)); [[7.6,0.36,0.44],[11.6,0.5,0.55],[15.4,0.34,0.44]].forEach(([s,h,L]) => blade(FS, s, PI, h, L)); whip(FS, 13.2, 0.12, 0.9);
beacon(FS, 11.2, 0); beacon(FS, 14.6, PI); [[6.9,0.16],[10.3,0.14]].forEach(([s,a]) => door(FS, s, s+0.75, -a, a, skinL, 0.035)); { stick(cyl(0.2,0.22,0.05,16), skinD, FS, 6.35, 0, 0.02); stick(new THREE.SphereGeometry(0.17,14,7,0,PI*2,0,PI/2), glassM, FS, 6.35, 0, 0.04); }

// ================= WING-ROOT FAIRING AND GEAR FAIRINGS =================
const DORS = pod([[14.4,6.3,0,0.06,0.08,2],[14.8,6.28,0,0.6,0.3,2],[15.8,6.25,0,1.25,0.56,2.2],[17.2,6.22,0,1.72,0.8,2.4],[19,6.2,0,1.98,0.96,2.6],[22,6.2,0,2.05,1.0,2.7],[26,6.2,0,2.0,0.95,2.6],[29,6.22,0,1.72,0.72,2.4],[31,6.26,0,1.25,0.45,2.2],[32.4,6.32,0,0.62,0.2,2],[33,6.36,0,0.08,0.06,2]], skin, 1, 48);
DORS.mesh.name = 'wingRootFairing'; [16.6,18.8,21.4,24.0,26.6,29.2].forEach(s => { hoop(DORS, s, -1.3, 1.3); rivets(DORS, [s+0.1,-1.15], [s+0.1,1.15], 50, 0.014); }); [0.62,-0.62].forEach(a => len(DORS, 16.6, 29.2, a)); [1,-1].forEach(k => { door(DORS, 19.4, 20.7, k*0.18, k*0.5, skinL, 0.026); door(DORS, 22.2, 23.4, k*0.72, k*0.98, skinD, 0.026); door(DORS, 27.0, 28.4, k*0.2, k*0.52, skinD, 0.026); door(DORS, 24.6,25.7,k*0.2,k*0.46,skinL,0.026); });
beacon(DORS, 21.9, 0); blade(DORS, 25.2, 0, 0.36, 0.45);
const BELLYF = pod([[17.6,1.95,0,0.1,0.1,2.2],[18.4,1.93,0,1.0,0.42,2.6],[20,1.92,0,1.75,0.56,3],[28.4,1.92,0,1.75,0.56,3],[30.4,1.95,0,1.1,0.42,2.6],[31.4,1.98,0,0.1,0.1,2.2]], belly, 1, 40); BELLYF.mesh.name = 'gearFairing';
[19.6,21.4,23.2,25.2,27.0,28.8].forEach(s => hoop(BELLYF, s, 1.75, PI*2-1.75, seamB, 0.03)); len(BELLYF, 19.6, 28.8, PI, gapM, 0.035); [2.6,PI*2-2.6].forEach(a => len(BELLYF, 19.6, 28.8, a, seamB, 0.03));
const LEGS = [22.7,26.1], LZ = 3.02;
const SPON = [1,-1].map(sd => { const S = pod([[17.0,2.86,2.4,0.05,0.05,2],[17.08,2.86,2.42,0.32,0.32,2.1],[17.35,2.84,2.46,0.6,0.58,2.2],[18,2.76,2.56,0.95,0.86,2.4],[19.3,2.66,2.68,1.22,1.06,2.7],[21,2.6,2.74,1.46,1.16,2.9],[27.4,2.6,2.74,1.46,1.16,2.9],[29.6,2.68,2.64,1.24,1.0,2.6],[31.6,2.88,2.4,0.84,0.72,2.3],[33.2,3.1,2.16,0.42,0.38,2],[34.2,3.2,2.0,0.05,0.05,2]], skin, sd, 48); S.mesh.name = 'gearFairing'; return S; });
[0,1].forEach(i => { const S = SPON[i], sd = i ? -1 : 1;
  [18.4,20.4,24.4,28.2,30.0,31.8].forEach((s,k) => { hoop(S, s, 0.1, 3.0, seamB, 0.03); if(k%2) rivets(S, [s+0.09,0.3], [s+0.09,2.7], 40, 0.014); }); len(S, 18.4, 31.8, 1.5, seamB, 0.03); len(S, 18.4, 31.8, 2.6, seamB, 0.03); rivets(S, [18.6,1.45], [31.6,1.45], 100, 0.014);
  [[18.7,19.9,0.7,1.2],[20.7,21.9,0.8,1.3],[24.7,25.8,0.8,1.25],[26.2,27.6,1.75,2.3],[20.8,21.7,1.8,2.3],[28.5,29.6,0.9,1.3]].forEach(([a,b,c,d],k) => { door(S, a, b, c, d, k%2?bellyD:null, 0.026, seamB); rivets(S, [a+0.07,c+0.03],[b-0.07,c+0.03], 9, 0.013); rivets(S, [a+0.07,d-0.03],[b-0.07,d-0.03], 9, 0.013); });
  // auxiliary power unit intake and exhaust on the left, cooling scoop on the right
  vent(S, 18.9, 1.62, 0.8, 0.3, 8); if(i){ stick(cyl(0.2,0.22,0.1,16), steel, S, 20.1, 1.62, 0.04); stick(cyl(0.16,0.16,0.02,16), nozD, S, 20.1, 1.62, 0.1); } else blister(S, 20.0, 1.62, 0.9, 0.34, 0.14, belly);
  dispenser(S, 30.5, 1.55, 8, 4, bellyD); dispenser(S, 29.0, 2.05, 8, 4, bellyD);
  // open wheel bays
  LEGS.forEach(s => { door(S, s-0.8, s+0.8, 2.72, 3.5, null, 0.05, gapM); patch(S, rectQ(s-0.72,2.76,s+0.72,3.46), darkM, 0.014, 6, 6); });
});

// ================= WING =================
const AN = 0.052;
const WING = [1,-1].map(sd => lifting({ name:'wing', mat:skin, matB:belly, O:V3(XN,6.5,0), B:V3(0,-Math.sin(AN),Math.cos(AN)*sd), C:V3(0,Math.cos(AN),Math.sin(AN)*sd), n:10,
  le:[[0.4,17.7],[8,21.5],[24.9,29.95],[25.15,30.15],[25.27,30.45]], te:[[0.4,27.1],[8,28.0],[24.9,33.25],[25.15,33.3],[25.27,33.3]], th:[[0.4,1.18],[8,0.8],[24.9,0.36],[25.15,0.24],[25.27,0.08]] }));
[0,1].forEach(i => { const W = WING[i], T = W.top, Bt = W.bot, sd = i ? -1 : 1, fromTE = d => b => 1-d/W.ch(b), aft = b => 0.7+0.02*(b-8)/17;
  [T,Bt].forEach((S,n) => { const sm = n ? seamB : seamM;
    // slats in bare-metal grey, flap and aileron gaps
    [[2.3,6.0],[6.75,10.2],[11.0,15.4],[15.5,19.9],[20.0,24.6]].forEach(([a,b]) => { const w = x => 0.62/W.ch(x)+0.035; patch(S, [[0.004,a],[w(a),a],[w(b),b],[0.004,b]], n ? bellyD : skinL, 0.012, 8, 10, 2); span(W, S, w, a, b, gapM, 0.04); [a,b].forEach(x => chord(S, x, 0.006, w(x), gapM, 0.035)); });
    span(W, S, aft, 2.2, 24.4, gapM, 0.055); [2.2,7.95,8.1,15.2,15.35,19.8,24.4].forEach(b => chord(S, b, aft(b), 0.995, gapM, 0.045)); [[2.2,7.95],[8.1,15.2]].forEach(([a,b]) => { span(W, S, 0.8, a, b, sm); span(W, S, 0.9, a, b, sm); }); span(W, S, 0.88, 16.2, 18.8, gapM, 0.035); [16.2,18.8].forEach(b => chord(S, b, 0.88, 0.995, gapM, 0.03));
    // spars, ribs, tank covers and fastener rows
    [0.18,0.36,0.54].forEach((t,k) => { span(W, S, t, 2.2, 24.5, sm, k===1?0.026:0.034); for(let j=0;j<3;j++){ const a = 2.4+j*7.4; rivets(S, [t+0.01,a], [t+0.01,a+7.2], 60, 0.014); } });
    [3.7,5.2,6.6,8.0,9.6,11.2,12.8,14.4,16.0,17.6,19.2,20.8,22.4,24.5].forEach((b,k) => { chord(S, b, 0.13, 0.7, sm, k%3 ? 0.026 : 0.036); if(k%2) rivets(S, [0.15,b+0.08], [0.68,b+0.08], 40, 0.014); });
    [[3.0,0.4],[4.5,0.24],[7.3,0.42],[8.9,0.24],[10.4,0.4],[12.0,0.24],[13.6,0.42],[15.2,0.24],[16.9,0.4],[18.4,0.24],[20.0,0.4],[21.6,0.24]].forEach(([b,t],k) => { const d = 0.36/W.ch(b); patch(S, rectQ(t,b,t+d*1.7,b+0.62), n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, rectQ(t,b,t+d*1.7,b+0.62), sm, 0.024); });
  });
  // spoilers and air brakes ahead of the flaps
  for(let k=0;k<8;k++){ const a = 2.5+k*1.58+(k>3?0.12:0), b = a+1.48, q = [[0.585,a],[0.69,a],[0.69,b],[0.585,b]]; loop(T, q, gapM, 0.032); rivets(T, [0.592,a+0.1], [0.592,b-0.1], 10, 0.014); }
  // root walkway, filler caps, dischargers, fuel jettison pipe
  patch(T, rectQ(0.16,2.5,0.56,3.0), walk, 0.012, 6, 3); [5.9,10.8,14.9,20.3].forEach(b => { stick(cyl(0.1,0.1,0.02,12), steel, T, 0.3, b, 0.012); }); [16,17.6,19.2,20.8,22.4,24.0,24.8].forEach(b => wick(W, b, 0.34)); { const p = W.pt(0.96,24.7,-0.6); rod(p, p.clone().add(V3(-0.5,-0.04,0)), 0.035, steel, 8); }
  // flap-track fairings
  [[4.2,0.24],[7.1,0.24],[9.6,0.22],[12.2,0.2],[14.7,0.18]].forEach(([b,r]) => { const te = W.te(b), c = W.pt(0.75,b,-1), e = W.pt(1,b,0), z = Math.abs(c.z), L = W.ch(b)*0.3;
    const P = pod([[te-L-0.7,c.y+0.04,z,0.02,0.02],[te-L-0.2,c.y-0.05,z,r*0.6,r*0.7],[te-L*0.5,c.y-0.14,z,r*0.9,r*1.15],[te,e.y-0.18,z,r*0.85,r*1.1],[te+0.6,e.y-0.2,z,r*0.45,r*0.6],[te+1.0,e.y-0.2,z,0.02,0.02]], belly, sd, 20); P.mesh.name = 'flapTrack'; [te-0.35,te-L*0.7].forEach(s => hoop(P, s, 1.2, 5.0, seamB, 0.026)); });
  [16.8,18.9,21.6,23.6].forEach(b => stick(box(0.8,0.1,0.12,0.03), belly, Bt, 0.72, b, 0.04));
  // slim team panel near the tip, above only
  patch(T, rectQ(0.006,22.75,0.994,23.25), team, 0.024, 18, 3, 2);
  // wing-tip light and landing lamps in the root leading edge
  { const p = W.pt(0.05,25.12,0), l = add(new THREE.SphereGeometry(0.1,12,8), sd>0?grnL:redL, p.x+0.02, p.y, p.z); l.scale.set(2,0.8,0.8); const q = W.pt(0.98,25.1,0); add(new THREE.SphereGeometry(0.05,10,6), lamp, q.x, q.y, q.z); }
  [2.75,3.05].forEach(b => { const p = W.pt(0.012,b,0.2); const l = add(cyl(0.11,0.11,0.05,14), lamp, p.x+0.02, p.y, p.z); l.rotation.z = -PI/2; });
});

// ================= ENGINES: four D-30KP turbofans =================
function engine(i, b){
  const W = WING[i], sd = i ? -1 : 1, z = b*Math.cos(AN), le = W.le(b), s0 = le-4.35, wy = W.pt(0.2,b,-1).y, y = wy-1.72, ringAt = (s,r) => arc(0,PI*2,40).slice(0,-1).map(a => V3(X(s0+s), y+r*Math.cos(a), sd*(z+r*Math.sin(a))));
  const R = [[0.1,0.9],[0.25,0.93],[0.6,0.965],[1.3,0.985],[2.7,0.985],[3.4,0.965],[4.2,0.92],[4.8,0.84],[5.45,0.74],[6.0,0.66]], N = pod(R.map(([s,r]) => [s0+s,y,z,r,r]), skin, sd, 40, false); N.mesh.name = 'nacelle';
  add(loft([[0.1,0.9],[0.04,0.875],[0.005,0.84],[0.0,0.815]].map(([s,r]) => ringAt(s,r))), lipM).name = 'inletLip'; add(loft([[0.0,0.815],[0.02,0.785],[0.1,0.755],[0.25,0.74]].map(([s,r]) => ringAt(s,r)), {inward:true}), lipM);
  add(loft([[0.25,0.74],[0.6,0.745],[1.0,0.76]].map(([s,r]) => ringAt(s,r)), {inward:true}), ductM);
  const disc = (s,r,mat) => { const d = add(cyl(r,r,0.03,32), mat, X(s0+s), y, sd*z); d.rotation.z = PI/2; }; disc(1.0, 0.76, darkM);
  { const c = add(lathe([[0,0.42],[0.05,0.4],[0.14,0.24],[0.22,0]],20), white, X(s0+0.98), y, sd*z); c.rotation.z = -PI/2; }
  pack(() => { for(let k=0;k<31;k++){ const a = k/31*PI*2, m = add(box(0.02,0.54,0.13,0), bladeM, X(s0+0.88), y+Math.cos(a)*0.48, sd*z+Math.sin(a)*0.48); m.rotation.set(a,0,0); m.rotateY(0.6); } }, 'fan');
  // tailpipe with the two reverser buckets folded along it
  add(loft([[5.4,0.757],[5.6,0.727],[6.0,0.668]].map(([s,r]) => ringAt(s,r))), nozM).name = 'nozzle'; add(loft([[6.0,0.668],[6.01,0.63]].map(([s,r]) => ringAt(s,r))), nozM); add(loft([[6.01,0.63],[5.5,0.63],[4.9,0.6]].map(([s,r]) => ringAt(s,r)), {inward:true}), nozD); disc(5.0, 0.6, nozD);
  { const c = add(lathe([[0,0.95],[0.1,0.85],[0.3,0.3],[0.36,0]],20), burnt, X(s0+5.05), y, sd*z); c.rotation.z = PI/2; }
  [0,PI].forEach(o => { const q = [...arc(o-1.22,o+1.22,10).map(a => [s0+4.3,a]), ...arc(o+1.22,o-1.22,10).map(a => [s0+5.92,a])]; patch(N, rectQ(s0+4.3,o-1.22,s0+5.4,o+1.22), skinD, 0.014, 5, 14); loop(N, q, gapM, 0.035); });
  [PI/2,-PI/2].forEach(a => { const P = N.pt(s0+4.4,a); const m = add(new THREE.SphereGeometry(1,16,10), skinL, P.x, P.y, P.z); m.scale.set(1.15,0.15,0.13); m.rotation.y = a*sd > 0 ? -0.1 : 0.1; rod(N.pt(s0+5.0,a), N.pt(s0+5.85,a), 0.035, steel, 8); });
  [0.62,1.4,2.7,3.5,4.22].forEach((s,k) => { hoop(N, s0+s, 0, PI*2, k===3?gapM:seamM, 0.03); if(k!==1) rivets(N, [s0+s+0.07,0], [s0+s+0.07,PI*2], 48, 0.013); }); [PI/2,-PI/2,PI].forEach(a => len(N, s0+0.62, s0+4.2, a)); [1.75,2.15,2.55].forEach(s => stick(box(0.1,0.02,0.16,0), steel, N, s0+s, PI, 0.015));
  [[0.95,1.5,2.45],[-1.5,1.5,2.4],[2.3,2.85,3.35],[-2.4,1.55,2.1]].forEach(([a,c,d],k) => door(N, s0+c, s0+d, a, a+0.42, k%2?skinD:skinL, 0.024)); vent(N, s0+3.1, 2.05, 0.4, 0.22, 5); vent(N, s0+3.1, -2.05, 0.4, 0.22, 5); blister(N, s0+2.0, 2.75, 0.8, 0.26, 0.09, skin); { const p = N.pt(s0+3.9,PI); rod(p, p.clone().add(V3(-0.1,-0.2,0)), 0.03, steel, 8); }
  areas(N, s0+0.12, s0+5.35, 0.2, -1.62, 1.62, 0.09, (s,a) => [s,a], [(s,a) => FB_(s, N.pt(s,a).z)], [camoA]); patch(N, rectQ(s0+0.12,1.72,s0+4.2,PI*2-1.72), belly, 0.009, 18, 16);
  // pylon
  const h = wy-y-0.55, PY = lifting({ name:'pylon', mat:skin, O:V3(XN,y+0.78,sd*z), B:V3(0,1,0), C:V3(0,0,1), n:5, le:[[0,s0+1.15],[0.3,s0+1.7],[h*0.75,le-0.75],[h,le+0.05]], te:[[0,s0+4.9],[0.3,s0+5.3],[h,le+3.6]], th:[[0,0.42],[h,0.36]] });
  [PY.top,PY.bot].forEach(S => { [0.42,0.75].forEach(b => span(PY, S, 0.12, 0.3, h-0.1, seamM, 0.026)); chord(S, 0.4, 0.1, 0.92, seamM, 0.026); [0.35,0.6,0.82].forEach(t => span(PY, S, t, 0.3, h-0.1, seamM, 0.026)); rivets(S, [0.14,0.46], [0.9,0.46], 24, 0.013); stick(box(0.36,0.015,0.1,0), darkM, S, 0.5, 0.62, 0.01); });
}
[0,1].forEach(i => [6.35,10.6].forEach(b => pack(() => engine(i, b), 'engine')));

// ================= FIN AND T-TAIL =================
const FIN = lifting({ name:'fin', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:9, le:[[5.6,33.8],[6.4,34.5],[14.2,40.65]], te:[[5.6,44.2],[6.4,44.3],[14.2,45.25]], th:[[5.6,1.02],[14.2,0.56]] });
const FILL = lifting({ name:'finFillet', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:6, le:[[6.2,30.6],[6.5,31.7],[7.0,33.2],[7.6,34.65],[8.5,36.2]], te:[[6.2,38.5],[6.5,38.6],[7.0,38.8],[7.6,39],[8.5,39.2]], th:[[6.2,0.6],[7.0,0.66],[8.5,0.7]] });
[FIN.top,FIN.bot].forEach(S => { span(FIN, S, 0.7, 6.55, 13.7, gapM, 0.055); span(FIN, S, 0.88, 6.9, 10.4, gapM, 0.035); [6.55,10.6,13.7].forEach(b => chord(S, b, 0.7, 0.995, gapM, 0.045)); [6.9,10.4].forEach(b => chord(S, b, 0.88, 0.995, gapM, 0.03));
  [0.1,0.34,0.52].forEach((t,k) => { span(FIN, S, t, k?7.0:8.3, 13.7, seamM, 0.03); rivets(S, [t+0.012,8.4], [t+0.012,13.6], 50, 0.014); }); [7.7,8.9,10.1,11.3,12.5,13.5].forEach((b,k) => { chord(S, b, k<1?0.34:0.03, 0.7, seamM, 0.03); rivets(S, [k<1?0.36:0.05,b+0.09], [0.68,b+0.09], 36, 0.014); });
  [[7.95,0.38,0.5,skinD],[9.1,0.14,0.3,skinL],[10.3,0.38,0.5,skinL],[11.5,0.16,0.31,skinD],[12.7,0.37,0.5,skinL]].forEach(([b,a,c,m]) => { patch(S, rectQ(a,b,c,b+0.6), m, 0.012, 3, 3); loop(S, rectQ(a,b,c,b+0.6), seamM, 0.024); }); [7.4,9.2,11.6,13.2].forEach(b => stick(box(0.6,0.1,0.12,0.03), skin, S, 0.7, b, 0.03));
  patch(S, rectQ(0.006,12.0,0.68,12.38), team, 0.024, 14, 3, 2); });
[7.4,9.0,11.4,12.8].forEach(b => wick(FIN, b, 0.34));
const BUL = pod([[38.0,14.25,0,0.02,0.02],[38.15,14.25,0,0.17,0.18],[38.6,14.25,0,0.32,0.34],[39.6,14.25,0,0.44,0.47],[41.5,14.25,0,0.5,0.51],[43.8,14.25,0,0.46,0.48],[45.4,14.25,0,0.3,0.32],[46.3,14.25,0,0.12,0.13],[46.6,14.25,0,0.02,0.02]], skin, 1, 32); BUL.mesh.name = 'tailBullet';
add(loft([38.0,38.15,38.35,38.6,38.9].map(s => arc(0,PI*2,28).slice(0,-1).map(a => BUL.pt(s,a).addScaledVector(V3(0,Math.cos(a),Math.sin(a)),0.008)))), diel); [39.8,42.0,44.4,45.5].forEach(s => hoop(BUL, s, 0, PI*2)); beacon(BUL, 41.2, 0); { add(new THREE.SphereGeometry(0.06,10,8), lamp, X(46.55), 14.25, 0); }
const TAILS = []; [1,-1].forEach(sd => { const T = TAILS[sd > 0 ? 0 : 1] = lifting({ name:'tailplane', mat:skin, matB:belly, O:V3(XN,14.25,0), B:V3(0,0,sd), C:V3(0,1,0), n:6, le:[[0.1,39.45],[8.55,44.1],[8.7,44.3]], te:[[0.1,44.35],[8.55,46.2],[8.7,46.2]], th:[[0.1,0.5],[8.55,0.2],[8.7,0.07]] });
  [T.top,T.bot].forEach((S,n) => { const sm = n ? seamB : seamM; span(T, S, 0.7, 0.55, 8.3, gapM, 0.05); [0.55,4.4,8.3].forEach(b => chord(S, b, 0.7, 0.995, gapM, 0.04)); span(T, S, 0.87, 0.55, 3.6, gapM, 0.03); chord(S, 3.6, 0.87, 0.995, gapM, 0.03); [0.1,0.3,0.5].forEach((t,k) => { span(T, S, t, 0.55, 8.4, sm, 0.028); if(k) rivets(S, [t+0.02,0.7], [t+0.02,8.2], 60, 0.014); }); [1.8,3.2,4.6,6.0,7.4,8.4].forEach(b => { chord(S, b, 0.03, 0.7, sm, 0.028); rivets(S, [0.1,b+0.08], [0.68,b+0.08], 24, 0.013); });
    [[2.1,0.12],[4.9,0.33],[6.3,0.12],[3.5,0.33]].forEach(([b,t],k) => { patch(S, rectQ(t,b,t+0.13,b+0.7), n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, rectQ(t,b,t+0.13,b+0.7), sm, 0.024); }); }); [4.9,6.2,7.4,8.4].forEach(b => wick(T, b, 0.28)); [2.4,5.8].forEach(b => stick(box(0.6,0.1,0.12,0.03), belly, T.bot, 0.7, b, 0.03)); });

// ================= MISSION EQUIPMENT =================
// rotodome on two leaning struts
{ const RX = X(31.6), RY = 10.05, PR = [[0,0.98],[1.2,0.965],[2.4,0.9],[3.5,0.76],[4.4,0.56],[5.0,0.37],[5.27,0.22],[5.4,0.05]], hp = pchip(PR), hd = r => -0.88*hp(r);
  const radM = paint('#c4c1b4', S_({roughness:0.6})), radD = paint('#8a8c86', S_({roughness:0.62})), pale = paint('#6f6658', S_({roughness:0.55})), seamR = M(0x55544c, S_({roughness:0.85}));
  [1,-1].forEach(sd => { const st = lifting({ name:'strut', mat:skin, O:V3(XN,6.35,1.55*sd), B:V3(0,Math.cos(0.26),-Math.sin(0.26)*sd), C:V3(0,Math.sin(0.26),Math.cos(0.26)*sd), n:5, le:[[-0.6,29.2],[0.15,29.75],[3.1,30.35]], te:[[-0.6,35.0],[0.15,34.45],[3.1,33.0]], th:[[-0.6,0.8],[0.15,0.52],[3.1,0.44]] });
    [st.top,st.bot].forEach(S => { [0.12,0.5,0.82].forEach(t => span(st, S, t, 0.1, 2.9)); [0.7,1.7].forEach(b => { chord(S, b, 0.03, 0.97); rivets(S, [0.05,b+0.08], [0.94,b+0.08], 34, 0.014); }); patch(S, rectQ(0.2,0.85,0.42,1.55), skinL, 0.012, 3, 3); loop(S, rectQ(0.2,0.85,0.42,1.55), seamM, 0.026); }); });
  add(cyl(1.25,1.05,0.42,28), skinD, RX, RY-0.98, 0).name = 'domeBearing'; add(cyl(1.32,1.32,0.06,28), gapM, RX, RY-0.78, 0);
  const G = group(RX, RY, 0); G.name = 'rotodome'; G.userData.part = 'G';
  into(G, () => { const S = [1,-1].map(k => surface((r,a) => V3(RX+r*Math.cos(a), RY+(k>0?hp(r):hd(r)), r*Math.sin(a)), () => V3(0,k,0))), circ = (n,r,m,w) => line(S[n], arc(0,PI*2,60).map(a => [r,a]), m, w, 0.018, 1);
    const rs = [0,0.4,0.8,1.2,1.8,2.4,3,3.5,4,4.4,4.75,4.95], re = [4.95,5.1,5.2,5.27,5.34,5.38,5.4];
    [rs.map(r => [r,hp(r)]), rs.map(r => [r,hd(r)])].forEach(p => { const g = lathe(p,60); if(p[1][1] > 0){ const x = g.index.array; for(let i=0;i<x.length;i+=3){ const t = x[i]; x[i] = x[i+1]; x[i+1] = t; } } g.computeVertexNormals(); const m = add(g, radM, RX, RY, 0); m.name = 'radome'; });
    { const p = re.map(r => [r,hd(r)]).concat(re.map(r => [r,hp(r)]).reverse()); add(lathe(p,60), pale, RX, RY, 0).name = 'radomeEdge'; }
    [0,1].forEach(n => { [1.0,2.9,4.94].forEach(r => circ(n, r, seamR, 0.04)); // central beam across the dome, dielectric covers either side
      const w = 0.72, Q = surface((x,z) => V3(RX+x, RY+(n?hd:hp)(Math.hypot(x,z)), z), () => V3(0,n?-1:1,0));
      [1,-1].forEach(o => { patch(Q, rectQ(o*1.02,-w,o*4.86,w), radD, 0.012, 14, 4); [w,-w].forEach(z => line(Q, stations(1.02,4.86,0.5).map(x => [o*x,z]), seamR, 0.045, 0.02, 0.6)); [w-0.08,0.08-w].forEach(z => rivets(Q, [o*1.1,z], [o*4.8,z], 44, 0.014)); [2.1,3.4].forEach(x => line(Q, [[o*x,-w],[o*x,w]], seamR, 0.03, 0.02)); });
      for(let k=0;k<12;k++){ const a = PI/12+k*PI/6; if(Math.abs(Math.sin(a)) < 0.3) continue; line(S[n], [[2.9,a],[4.93,a]], seamR, 0.026, 0.016, 0.6); }
      rivets(S[n], [4.88,0], [4.88,PI*2], 110, 0.016); stick(cyl(0.5,0.52,0.05,24), radD, S[n], 0.001, 0, 0.02); });
    for(let k=0;k<4;k++){ const a = PI/4+k*PI/2; stick(box(0.3,0.05,0.12,0.01), steel, S[0], 0.8, a, 0.02); } }); }
// horizontal strakes on the rear of the gear fairings
[0,1].forEach(i => { const sd = i ? -1 : 1, St = lifting({ name:'strake', mat:skin, matB:belly, O:V3(XN,3.15,0), B:V3(0,0.03,sd), C:V3(0,1,-0.03*sd), n:4, le:[[2.0,26.6],[3.9,28.7],[5.6,31.3],[5.75,31.6]], te:[[2.0,34.4],[3.9,34.0],[5.6,33.5],[5.75,33.4]], th:[[2.0,0.34],[5.6,0.12],[5.75,0.05]] });
  [St.top,St.bot].forEach((S,n) => { [0.12,0.5,0.8].forEach(t => span(St, S, t, 3.0, 5.55, n?seamB:seamM, 0.03)); [4.2,4.9].forEach(b => { chord(S, b, 0.04, 0.97, n?seamB:seamM, 0.03); rivets(S, [0.06,b+0.08], [0.94,b+0.08], 24, 0.014); }); }); [4.6,5.4].forEach(b => wick(St, b, 0.26));
  // equipment bays and antenna blisters along the sides, warning receivers fore and aft
  const S = FU[i], P = SPON[i]; [8.6,10.2,11.8,13.4,15.0].forEach((s,k) => blister(S, s, 1.78, 0.95, 0.3, 0.13, skinD)); [35.6,37.0,38.4,39.8].forEach((s,k) => blister(S, s, 0.86, 0.8, 0.3, 0.14, skinD));
  blister(S, 4.4, 1.62, 1.1, 0.4, 0.26, diel); blister(S, 43.9, 1.35, 1.3, 0.44, 0.3, diel); blister(P, 19.4, 1.25, 1.0, 0.5, 0.2, diel); dispenser(S, 41.4, 1.75, 7, 3, skinD); vent(P, 18.9, 0.8, 0.6, 0.26, 6); });
// satellite link covers and antenna row on the spine, cooling intake at the fin root, refuelling probe over the nose
[[8.9,1.7,1.1,0.34],[13.0,1.9,1.2,0.42]].forEach(([s,L,w,h]) => { blister(FS, s, 0, L, w, h, diel); }); [16.0,17.4,28.2,29.0].forEach(s => blade(DORS, s, 0.32, 0.3, 0.36)); [16.0,17.4].forEach(s => blade(DORS, s, -0.32, 0.3, 0.36));
[9.0,10.6,12.6,14.2,16.0].forEach((s,k) => blister(FS, s, PI, 0.9, 0.5, 0.2, k%2?diel:bellyD));
{ const D = pod([[33.7,7.6,0,0.3,0.3],[33.8,7.6,0,0.36,0.36],[34.8,7.6,0,0.42,0.42],[37,7.55,0,0.38,0.38],[39,7.5,0,0.1,0.12]], skin, 1, 28); D.mesh.name = 'finIntake'; const c = add(cyl(0.28,0.28,0.02,24), darkM, X(33.69), 7.6, 0); c.rotation.z = PI/2; hoop(D, 34.3, 0, PI*2); }
{ const p = FS.pt(2.7,0.28), q = p.clone().add(V3(0.5,0.42,0)); rod(p.clone().add(V3(-0.5,-0.05,0)), q, 0.09, skin, 14, 0.075); rod(q, q.clone().add(V3(1.9,0.06,0)), 0.072, skinD, 14, 0.06); rod(q.clone().add(V3(1.9,0.06,0)), q.clone().add(V3(2.12,0.065,0)), 0.085, steel, 14, 0.05); blister(FS, 3.0, 0.3, 1.0, 0.36, 0.16, skin); }

// ================= UNDERCARRIAGE =================
function wheel(x, R, z, W, sd, bolts){ pack(() => {
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=5;i++){ const a = -PI/2+PI/2*i/5; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=5;i++){ const a = PI/2*i/5; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,30), tyreM, x, R, z); t.rotation.x = PI/2; [-0.26,-0.09,0.09,0.26].forEach(k => add(new THREE.TorusGeometry(R-0.006,0.011,5,30), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.95],[0,e]],20), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.02,0.02,0.03,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.02,8), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.46); h.rotation.x = PI/2; } }, 'wheel'); }
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.9,r*0.9,0.18,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
// one leg with four wheels abreast on a common axle
function leg(s, z, R, W, off, yTop, dir){ const x = X(s); [-1,1].forEach(k => off.forEach((o,j) => wheel(x, R, z+k*o, W, k, j ? 10 : 0)));
  const ax = add(cyl(0.085,0.085,off[1]*2+W*0.6,14), white, x, R, z); ax.rotation.x = PI/2; add(box(0.4,0.34,0.24,0.05), white, x, R+0.08, z); [-1,1].forEach(k => off.forEach(o => { const b = add(cyl(R*0.42,R*0.42,W*0.3,20), steel, x, R, z+k*(o-W*0.42)); b.rotation.x = PI/2; }));
  rod(V3(x,R+0.1,z), V3(x,R+0.55,z), 0.1, chrome, 16); rod(V3(x,R+0.42,z), V3(x,yTop,z), 0.16, white, 18).name = 'leg'; rod(V3(x,R+0.4,z), V3(x,R+0.5,z), 0.185, whiteD, 18); links(x-0.14, R+0.62, R+0.12, z, -0.3, 0.045);
  rod(V3(x+dir*0.05,R+0.6,z), V3(x+dir*1.15,yTop,z), 0.07, white, 12); [1,-1].forEach(k => { rod(V3(x+0.17,yTop,z+k*0.09), V3(x+0.18,R+0.4,z+k*0.09), 0.014, gapM, 6); rod(V3(x+0.18,R+0.4,z+k*0.09), V3(x+0.1,R+0.1,z+k*off[0]*0.7), 0.014, gapM, 6); }); }
tag(() => { [1,-1].forEach(sd => LEGS.forEach(s => { leg(s, LZ*sd, 0.65, 0.44, [0.36,0.9], 1.75, 1); const d = add(box(0.05,0.62,1.5,0.02), belly, X(s-0.86), 1.42, LZ*sd); d.rotation.z = 0.25; const e = add(box(1.5,0.5,0.05,0.02), belly, X(s), 1.42, sd*1.72); e.rotation.x = -sd*0.18; }));
  leg(9.0, 0, 0.55, 0.32, [0.27,0.66], 1.9, 1); [1,-1].forEach(sd => { const d = add(box(2.1,0.72,0.05,0.02), belly, X(9.1), 1.42, sd*0.92); d.rotation.x = sd*0.12; [-0.7,0,0.7].forEach(k => { const r = add(box(0.05,0.6,0.05,0), whiteD, X(9.1)+k, 1.42, sd*0.87); r.rotation.x = sd*0.12; }); const l = add(cyl(0.11,0.09,0.1,14), steel, X(8.72), 1.3, sd*0.15); l.rotation.z = -PI/2; const g = add(cyl(0.095,0.095,0.02,14), lamp, X(8.66), 1.3, sd*0.15); g.rotation.z = PI/2; });
  add(box(0.1,0.08,0.4,0.01), whiteD, X(8.82), 1.3, 0); }, 'gear');
[0,1].forEach(i => { patch(FU[i], rectQ(8.0,2.78,10.2,PI), darkM, 0.02, 6, 4); });
// ================= CAMOUFLAGE =================
[0,1].forEach(i => { const sd = i?-1:1, S = FU[i], W = WING[i]; camoBody(S, 2.65, 46.0, 0.001, SPLIT, 4.4); areas(DORS, 14.5, 32.9, 0.3, 0.001, 1.5, 0.05, (s,a) => [s,a*sd], [(s,a) => FB_(s, hgtB(DORS.pt(s,a*sd),4.4))], [camoA]);
  camoWing(W.top, W, 0.5, 25.26, sd, 0, 0.32); camoWing(i ? FIN.bot : FIN.top, FIN, 5.7, 14.18, 1, i?4:0); camoWing(i ? FILL.bot : FILL.top, FILL, 6.21, 8.49, 1, i?4:0, 0.12); camoWing(TAILS[i].top, TAILS[i], 0.15, 8.69, sd); areas(BUL, 39.0, 46.4, 0.2, 0.001, 1.8, 0.12, (s,a) => [s,a*sd], [(s,a) => FB_(s, BUL.pt(s,a*sd).z)], [camoA]);
  const P = SPON[i]; areas(P, 17.1, 34.15, 0.28, -0.6, 1.8, 0.06, (s,a) => [s,a], [(s,a) => FB_(s, hgtB(P.pt(s,a),4.4))], [camoA]); patch(P, rectQ(17.05,1.75,34.15,4.4), belly, 0.009, 50, 16); });
}});
