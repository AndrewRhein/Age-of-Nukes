// ENGINE NOZZLE EXIT CENTRES (x, y, z), model metres, nose +X:  right (-5.78, 1.48, 0.40)   left (-5.78, 1.48, -0.40)   exit radius 0.29
// LAUNCH POINTS: wingtip missile noses (0.33, 1.80, +-4.02); rocket pod faces (0.07, 1.46, +-2.90)
// (coordinates as built in this file: ground y=0, before the viewer re-centres the model along x)
registerVehicle({ id:'jp-f1', name:'Mitsubishi F-1', nation:'Japan', role:'Ground attack aircraft', build(K){
// F-1: 17.85 m long with the nose probe, 7.9 m span, 4.45 m high. s = metres aft of the probe tip.
// The two all-moving tailplanes are the 'stab' groups. Stores: tip missiles, rocket pods, 500 lb bombs, centre tank.
const XN = 8.925, X = s => XN - s;
const SKIN = 0x3f4833, SKINL = 0x4c553c, SKIND = 0x333b2b, RAM = 0x434b37, SEAM = 0x262b20, FAST = 0x383f2e, GLASS = 0x23262a;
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
function line(S, P, mat=seamM, w=0.017, lift=0.007, step=0.22){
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
const band = (S, b, w, mat=team) => patch(S, rectQ(0.004,b-w/2,0.992,b+w/2), mat, 0.007, 16, 3, 2);
const loop = (S, q, mat, w) => line(S, [...q, q[0]], mat, w);
function panel(S, a0,b0,a1,b1, mat){ const q = rectQ(a0,b0,a1,b1); if(mat) patch(S, q, mat); loop(S, q); }
// sawtooth joint
function saw(S, p0, p1, off, n, mat=seamM, w=0.017){ const P = []; for(let i=0;i<=2*n;i++){ const t = i/(2*n), k = i%2; P.push([lerp(p0[0],p1[0],t)+k*off[0], lerp(p0[1],p1[1],t)+k*off[1]]); } return line(S, P, mat, w); }
// a row of flush fastener heads as one mesh
function rivets(S, p0, p1, n, r=0.011){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.007), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
    for(let j=0;j<6;j++){ const c = Math.cos(j*PI/3)*r, s = Math.sin(j*PI/3)*r; pos.push(P.x+T.x*c+B.x*s, P.y+T.y*c+B.y*s, P.z+T.z*c+B.z*s); uv.push(0,0); }
    for(let j=1;j<5;j++) idx.push(k,k+j,k+j+1); }
  return add(geom(pos,uv,idx), fastM);
}
function rod(a, b, r, mat, seg=10, r2=r){ const d = b.clone().sub(a), m = add(cyl(r2,r,d.length(),seg), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m; }
function lathe(prof, seg=32){ return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0],p[1])), seg); }
// build in aircraft coordinates, then hand the new parts to a moving group
function into(G, f){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.position.sub(G.position); G.add(m); }); }

// ---------------- paint ----------------
const smooth = {flatShading:false};
const seamM  = M(SEAM, {flatShading:false, roughness:0.85});
const gapM   = M(0x24272a, {flatShading:false, roughness:0.9});
const fastM  = M(FAST, smooth);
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

// ---------------- green and tan scheme, pale grey underneath ----------------
const CBASE = '#3b4331', UNDER = '#74797a', CTONES = [['#5f5440', [
  [[1.9,-1.0],[3.2,-0.6],[4.1,0.2],[3.5,1.2],[2.3,1.0]], [[5.3,-1.6],[6.9,-1.0],[7.3,0.5],[6.2,0.9],[5.2,0.1]], [[7.7,0.3],[9.4,0.7],[10.2,2.0],[9.2,2.9],[7.9,1.9]],
  [[9.3,-2.5],[10.6,-2.1],[11.9,-2.7],[11.8,-4.6],[9.8,-4.6]], [[9.8,-0.9],[11.5,-1.2],[12.8,-0.1],[12.2,1.1],[10.7,0.6]], [[13.6,-0.3],[14.8,0.1],[16.0,-0.5],[16.4,0.9],[15.2,1.6],[13.9,1.0]], [[15.6,-1.2],[17.0,-0.8],[18.2,-1.3],[18.2,-2.6],[16.2,-2.6]], [[10.8,3.1],[11.9,2.8],[11.9,4.6],[10.4,4.6]] ]],
 ['#262d25', [ [[3.4,-1.2],[4.9,-0.9],[5.1,0.3],[4.5,1.2],[3.9,0.5]], [[7.2,-1.9],[8.7,-1.4],[9.4,-0.3],[8.3,0.2],[7.4,-0.4]], [[9.8,1.4],[11.4,0.9],[12.0,2.0],[11.0,2.9],[10.0,2.6]], [[12.2,-1.4],[13.5,-1.0],[13.8,0.3],[12.9,0.7],[12.3,-0.2]], [[15.2,-0.9],[16.6,0.1],[18.2,0.4],[18.2,2.0],[16.6,2.6],[15.6,1.0]], [[8.6,-3.2],[9.7,-2.8],[10.4,-4.6],[8.8,-4.6]] ]]];
function camoMap(base, tones){ // plan view, 20 x 20 m, x forward to the right, +z down; one corner is the underside grey
  const N = 1024, n = 420, mk = q => { const c = document.createElement('canvas'); c.width = c.height = q; return c; }, sm = mk(n), cv = mk(N), g = sm.getContext('2d'), G = cv.getContext('2d'), P = v => (v+10)/20*n;
  g.fillStyle = base; g.fillRect(0,0,n,n); // drawn small, then enlarged smoothly: soft sprayed edges
  tones.forEach(([c, blobs]) => { g.fillStyle = c; blobs.forEach(b => { const q = b.map(p => [P(XN-p[0]),P(p[1])]), m = q.length, mid = (i,j) => [(q[i%m][0]+q[j%m][0])/2,(q[i%m][1]+q[j%m][1])/2];
    g.beginPath(); g.moveTo(...mid(m-1,0)); q.forEach((p,i) => g.quadraticCurveTo(...p, ...mid(i,i+1))); g.closePath(); g.fill(); }); });
  g.fillStyle = UNDER; g.fillRect(0,n*0.86,n,n); G.imageSmoothingEnabled = true; G.imageSmoothingQuality = 'high'; G.drawImage(sm,0,0,N,N); let s = 4711; const r = () => (s = (s*16807)%2147483647)/2147483647, im = G.getImageData(0,0,N,N); for(let i=0;i<im.data.length;i+=4){ const v = 0.95+r()*0.05; im.data[i]*=v; im.data[i+1]*=v; im.data[i+2]*=v; } G.putImageData(im,0,0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t; }
const CAMO = camoMap(CBASE, CTONES);
const painted = (k, r) => { const m = paint(0xffffff, {flatShading:false, roughness:r, metalness:0.02, map:CAMO}); m.color.setRGB(k,k,k); return m; };
const skin = painted(1,0.9), skinL = painted(1.12,0.9), skinD = painted(0.82,0.92), ramM = painted(0.9,0.92);
// after the build: lay the scheme over every painted part in plan; faces that look down take the grey
function project(){ const mm = [skin,skinL,skinD,ramM], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o => { if(!o.isMesh || !mm.includes(o.material)) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), p = g.attributes.position, u = new Float32Array(p.count*2), q = [a,b,c];
    for(let i=0;i<p.count;i+=3){ q.forEach((v,k) => v.fromBufferAttribute(p,i+k).applyMatrix4(o.matrixWorld)); n.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); const low = n.y < -0.42;
      q.forEach((v,k) => { u[(i+k)*2] = (v.x+10)/20; u[(i+k)*2+1] = low ? 0.05 : 1-(v.z+0.7*(v.y-2.1)+10)/20; }); }
    g.setAttribute('uv', new THREE.BufferAttribute(u,2)); o.geometry = g; }); }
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

// ---------------- exhaust nozzle: overlapping petals with serrated lips, axis along x ----------------
function nozzle(s0, s1, y, z, r0, r1){
  const n = 15, seg = n*4, L = s1-s0, rr = t => r0 + (r1-r0)*Math.pow(t,1.5) + 0.02*Math.sin(t*PI);
  const mk = (f, tooth) => t => Array.from({length:seg}, (_,i) => { const a = 2*PI*i/seg, k = (i%4)/4, tr = Math.abs(k-0.5)*2, r = f(t) + (tooth ? 0.009*(1-tr) : 0), sx = s0 + L*t + (t>0.97 ? -0.018*tr : 0); return V3(X(sx), y+r*Math.cos(a), z+r*Math.sin(a)); });
  const out = mk(rr, true), inn = mk(t => rr(t)-0.022-0.05*(1-t), false);
  add(loft([0,0.12,0.13,0.25,0.38,0.5,0.62,0.74,0.86,0.98].map(out)), nozM).name = 'nozzle';
  add(loft([out(0.98), inn(0.98)], {inward:false}), nozL);
  add(loft([0.98,0.7,0.4,0.1].map(inn), {inward:true}), nozD);
  for(let i=0;i<n;i++){ const a = 2*PI*(i)/n, D = V3(0,Math.cos(a),Math.sin(a)), P = t => V3(X(s0+L*t),y,z).addScaledVector(D, rr(t)+0.005);
    [[0.14,0.36],[0.36,0.6],[0.6,0.93]].forEach(([a0,a1]) => { const A = P(a0), E = P(a1), m = add(box(A.distanceTo(E)+0.01,0.012,0.014,0), nozD); orient(m, A.clone().add(E).multiplyScalar(0.5), D, E.clone().sub(A)); });
    const a2 = 2*PI*(i+0.5)/n, D2 = V3(0,Math.cos(a2),Math.sin(a2)), A = V3(X(s0+L*0.16),y,z).addScaledVector(D2, rr(0.16)+0.004), E = V3(X(s0+L*0.8),y,z).addScaledVector(D2, rr(0.8)+0.004), m = add(box(A.distanceTo(E),0.012,0.02,0), nozL); orient(m, A.clone().add(E).multiplyScalar(0.5), D2, E.clone().sub(A)); }
  const xt = s0 - 0.35, ax = (g, mat, s) => { const m = add(g, mat, X(s), y, z); m.rotation.z = PI/2; return m; };
  ax(lathe([[r0-0.04,-0.45],[r0-0.09,0.3]].map(p => p), 32), nozD, xt+0.3).material = nozD;
  ax(cyl(r0-0.06,r0-0.06,0.03,28), burnt, xt); ax(cyl(0.16,0.03,0.4,18), burnt, xt+0.2);
  [0.2,0.32].forEach(r => { const t = add(new THREE.TorusGeometry(r,0.016,6,28), nozD, X(xt+0.05), y, z); t.rotation.y = PI/2; });
  for(let i=0;i<12;i++){ const a = 2*PI*i/12, D = V3(0,Math.cos(a),Math.sin(a)), c = V3(X(xt+0.04),y,z); rod(c.clone().addScaledVector(D,0.12), c.clone().addScaledVector(D,r0-0.08), 0.011, nozD, 5); }
  const ring = add(new THREE.TorusGeometry(r0+0.002,0.016,8,40), nozL, X(s0+0.02), y, z); ring.rotation.y = PI/2;
}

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
  const q = []; if(!teeth) q.push([L/2,0],[L/2-0.06,-H],[-L/2+0.06,-H],[-L/2,0]); else { for(let j=0;j<=2*teeth;j++) q.push([L/2-(j%2)*0.07, -H*j/(2*teeth)]); for(let j=2*teeth;j>=0;j--) q.push([-L/2+(j%2)*0.07, -H*j/(2*teeth)]); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(q.map(p => new THREE.Vector2(p[0],p[1]))), {depth:th, bevelEnabled:false}); g.translate(0,0,-th/2);
  const m = add(g, skin, P.x, P.y, P.z); m.rotation.x = tilt; m.name = 'gearDoor';
  const side = P.z >= 0 ? -1 : 1, off = V3(0,0,side*(th/2+0.004)).applyAxisAngle(V3(1,0,0),tilt), dn = V3(0,-1,0).applyAxisAngle(V3(1,0,0),tilt);
  const inn = add(box(L-0.22,H-0.12,0.012,0), bayM); inn.position.copy(P).addScaledVector(dn,H/2).add(off); inn.rotation.x = tilt;
  [-0.32,0,0.32].forEach(k => { const r = add(box(0.03,H-0.14,0.03,0), whiteD); r.position.copy(P).addScaledVector(dn,H/2).addScaledVector(off,1.3); r.position.x += k*L; r.rotation.x = tilt; const h = add(box(0.08,0.09,0.06,0.01), steel); h.position.copy(P); h.position.x += k*L; });
}
function mainGear(s, z, R, W, sd, yTop){
  const x = X(s), lz = (z-W/2-0.13)*sd; wheel(x, R, z*sd, W, sd, 9);
  [0,1,2].forEach(i => { const b = add(cyl(R*0.42,R*0.42,0.022,22), i%2?whiteD:steel, x, R, sd*(z-W/2+0.01-0.03*i)); b.rotation.x = PI/2; });
  const ax = add(cyl(0.055,0.06,0.3,14), white, x, R, sd*(z-W/2-0.04)); ax.rotation.x = PI/2;
  rod(V3(x,R-0.06,lz), V3(x,R+0.42,lz), 0.058, chrome, 16); rod(V3(x,R-0.1,lz), V3(x,R+0.1,lz), 0.085, white, 14);
  rod(V3(x,R+0.36,lz), V3(x,yTop,lz), 0.085, white, 18).name = 'mainLeg'; rod(V3(x,R+0.34,lz), V3(x,R+0.42,lz), 0.1, whiteD, 18); rod(V3(x,yTop-0.22,lz), V3(x,yTop-0.12,lz), 0.105, whiteD, 18);
  links(x-0.09, R+0.42, R+0.06, lz, -0.17, 0.024);
  rod(V3(x+0.02,R+0.62,lz), V3(x+0.85,yTop+0.02,lz-sd*0.05), 0.036, white, 10); rod(V3(x+0.4,(R+0.62+yTop)/2,lz-sd*0.02), V3(x+0.1,yTop,lz-sd*0.02), 0.024, whiteD, 8);
  rod(V3(x,R+0.55,lz), V3(x-0.05,yTop+0.03,lz-sd*0.42), 0.034, white, 10); rod(V3(x-0.1,yTop-0.18,lz), V3(x-0.55,yTop+0.03,lz), 0.045, whiteD, 12); rod(V3(x-0.05,yTop-0.2,lz), V3(x-0.32,yTop-0.08,lz), 0.024, chrome, 8);
  [0.05,-0.05].forEach(k => { rod(V3(x+0.09,yTop,lz+k), V3(x+0.09,R+0.5,lz+k), 0.008, gapM, 5); rod(V3(x+0.09,R+0.5,lz+k), V3(x+0.13,R+0.28,lz+k*1.4), 0.008, gapM, 5); rod(V3(x+0.13,R+0.28,lz+k*1.4), V3(x+0.04,R+0.06,lz+sd*0.06), 0.008, gapM, 5); });
  [0.75,0.55].forEach(k => { const c = add(box(0.05,0.03,0.14,0), steel, x+0.085, lerp(R+0.42,yTop,k), lz); });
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

// ---------------- canopy ----------------
function canopy(c){
  const pt = (s,q,g=0) => { const w = c.w(s)+g, yb = c.base(s,w)-0.03, yt = c.top(s)+g, a = (1-q)*PI/2, cs = Math.cos(a), sn = Math.max(0,Math.sin(a)); return V3(X(s), yb+(yt-yb)*Math.pow(sn,0.92), w*Math.sign(cs)*Math.pow(Math.abs(cs),0.92)); };
  const st = stations(0,1,1/22).map(t => lerp(c.s0,c.s1,Math.pow(t,1.35)));
  add(loft(st.map(s => Array.from({length:29},(_,i) => pt(s,-1+i/14))), {closed:false}), glassM).name = 'canopy';
  const S = surface((s,q) => pt(s,q), (s,q) => V3(0.1,1,1.2*q));
  const at = (s,q) => [s,q];
  [1,-1].forEach(k => line(S, stations(c.s0+0.12,c.s1-0.05,0.25).map(s => at(s,k*0.93)), frameM, 0.075, 0.006));
  const arch = (s,w,m) => line(S, stations(-0.93,0.93,0.155).map(q => at(s,q)), m, w, 0.007, 0.1);
  arch(c.s1-0.08, 0.13, frameM); c.bows.forEach(s => arch(s, 0.075, frameM));
  return S;
}
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
// faceted sensor window with frame
function sensor(S, a, b, r=0.07){ stick(cyl(r*1.35,r*1.4,0.014,6), skinD, S, a, b, 0.005); stick(cyl(r,r,0.012,6), glassD, S, a, b, 0.012); }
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
function finSet(pts, th, n=4, a0=PI/4){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); return merge(Array.from({length:n}, (_,i) => { const g = new THREE.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false}); g.translate(0,0,-th/2); g.rotateX(a0+i*2*PI/n); return g; })); }
function bar(x0,x1,y,w,h){ const g = box(Math.abs(x1-x0),h,w,0); g.translate((x0+x1)/2,y,0); return g; }
// streamlined pylon hanging from y0 to y1
function pylon(s0, s1, y0, y1, z, rake=0.25, th=0.13){ const h = y0-y1; const p = lifting({ name:'pylon', O:V3(XN,y0,z), B:V3(0,-1,0), C:V3(0,0,1), n:3, le:[[0,s0],[h,s0+rake]], te:[[0,s1],[h,s1-rake*0.4]], th:[[0,th],[h,th]], mat:skin });
  [p.top,p.bot].forEach(S => { line(S, [[0.06,h*0.72],[0.94,h*0.72]]); line(S, [[0.3,0.04],[0.3,h*0.95]]); rivets(S, [0.1,h*0.8],[0.9,h*0.8], 12, 0.009); }); return p; }
// alternating worked panels on any skin, each a hair above it
function quilt(S, ss, bs, pick){ for(let i=0;i<ss.length-1;i++) for(let j=0;j<bs.length-1;j++){ const m = pick(i,j); if(m) patch(S, rectQ(ss[i],bs[j],ss[i+1],bs[j+1]), m, 0.003, 5, 4); } }
function lampBall(p, r, mat, sx=1.8){ const m = add(new THREE.SphereGeometry(r,12,8), mat, p.x,p.y,p.z); m.scale.set(sx,0.75,0.8); return m; }
const radM = paint(0x4a4f52, {flatShading:false, roughness:0.7}), bombM = paint(0x4d5346, {flatShading:false, roughness:0.75}), bombD = M(0x2c2f29, smooth), misM = paint(0x737a7c, {flatShading:false, roughness:0.55}), misD = M(0x33373a, smooth), yel = M(0x8f7a2c, smooth);

// ================= FUSELAGE: long slim nose, waisted tail boom above the engines =================
const F = tube({ seg:52, cy:[[1.15,1.84],[3,1.92],[5,1.95],[8,1.9],[12,1.95],[14,2.12],[17.15,2.26]],
  W:[[1.15,0.012],[1.32,0.075],[2,0.235],[2.8,0.36],[4,0.46],[5.5,0.52],[7,0.62],[9,0.78],[11.5,0.82],[13,0.72],[14.3,0.52],[15.5,0.38],[16.7,0.2],[17.15,0.05]],
  Ht:[[1.15,0.012],[1.32,0.075],[2,0.23],[2.8,0.35],[4,0.46],[5.5,0.54],[7,0.6],[10,0.64],[13,0.5],[15,0.36],[16.7,0.2],[17.15,0.05]],
  Hb:[[1.15,0.012],[1.32,0.075],[2,0.23],[2.8,0.36],[4,0.5],[5.5,0.63],[7,0.76],[9,0.84],[12,0.82],[13.4,0.66],[14.4,0.44],[15.5,0.32],[16.7,0.18],[17.15,0.05]],
  n:[[1.15,2],[4,2.1],[6,2.4],[9,3],[13,2.8],[15,2.2],[17.15,2]] });
F.skin([1.15,1.18,1.24,1.32,1.45,1.62,1.85,2.1,2.4,2.7], radM, {cap0:true}).name = 'radome';
F.skin(stations(2.7,17.15,0.2), skin, {cap1:true}).name = 'fuselage';
rod(V3(X(1.25),1.842,0), V3(X(0.65),1.842,0), 0.03, steel, 12, 0.019); rod(V3(X(0.65),1.842,0), V3(X(0),1.842,0), 0.017, chrome, 10, 0.01); rod(V3(X(0.6),1.77,0), V3(X(0.6),1.915,0), 0.006, steel, 6); rod(V3(X(0.68),1.842,-0.08), V3(X(0.68),1.842,0.08), 0.006, steel, 6);

// ================= INTAKES: boxy, fixed, standing off the body behind splitter plates =================
const LIP = 6.35, DU = [1,-1].map(sd => tube({ sd, seg:52, z:[[6.3,0.9],[8,0.84],[11,0.66],[14,0.45]], W:[[6.3,0.24],[7.5,0.3],[9,0.38],[11.5,0.42],[13.2,0.36],[14,0.3]],
  cy:[[6.3,1.94],[9,1.84],[12,1.62],[14,1.5]], Ht:[[6.3,0.36],[8,0.42],[10,0.5],[12,0.5],[14,0.32]], Hb:[[6.3,0.42],[8,0.5],[11,0.56],[13,0.48],[14,0.32]], n:[[6.3,5],[8,4.5],[11,3.4],[14,2.2]],
  sh:(s,y) => 0.2*cl01((2.3-y)/0.8)*cl01(1-(s-6.3)/1.4) }));
DU.forEach((D,i) => { const sd = i ? -1 : 1;
  D.skin(stations(LIP,13.95,0.2), skin, {cap1:true}).name = 'duct';
  add(loft([D.ring(LIP),D.ring(LIP-0.03,0.012),D.ring(LIP,0.03)]), skinL).name = 'lip';
  add(loft([D.ring(LIP,0.03),D.ring(6.65,0.042),D.ring(7.0,0.055)], {inward:true}), ductM); add(loft([D.ring(7.0,0.055),D.ring(7.6,0.09),D.ring(8.2,0.13)], {inward:true, cap1:true}), darkM);
  const sh = new THREE.Shape([[X(6.02),2.33],[X(6.22),1.5],[X(7.3),1.44],[X(7.3),2.33]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.022,bevelEnabled:false}); g.translate(0,0,0.655*sd-0.011);
  add(g, skinL).name = 'splitter'; add(box(1.1,0.72,0.12,0), darkM, X(6.95), 1.9, 0.6*sd); [1.78,2.06].forEach(y => add(box(0.6,0.025,0.12,0), skinD, X(6.45), y, 0.59*sd)); });

// ================= CANOPY, SOLID FAIRING OVER THE OLD REAR SEAT, SPINE =================
const ctop = pchip([[3.65,2.36],[4.0,2.58],[4.4,2.8],[4.9,2.96],[5.4,3.01],[5.9,3.0],[6.5,2.95],[7.3,2.84],[8.4,2.73],[10,2.66],[12.5,2.6],[14.6,2.52]]);
const cw = pchip([[3.65,0.03],[3.9,0.2],[4.35,0.34],[4.9,0.4],[5.6,0.4],[6.4,0.38],[7.3,0.33],[9,0.27],[12,0.2],[14.6,0.13]]);
const CS = canopy({ s0:3.65, s1:5.82, w:cw, top:ctop, base:F.base, bows:[4.42] });
const SP = tube({ cy:s => F.base(s,cw(s))-0.04, W:cw, Ht:s => ctop(s)-F.base(s,cw(s))+0.035, Hb:s => 0.1, n:[[5.7,2.1],[8,2.3],[14.6,2.2]], seg:36 });
SP.skin(stations(5.72,14.6,0.2), skin, {cap0:true, cap1:true}).name = 'spine';

// ================= WINGS: small, shoulder mounted, dogtooth, drooping nine degrees =================
const aw = 9*PI/180, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,2.44,0), B:V3(0,-Math.sin(aw),Math.cos(aw)*sd), C:V3(0,Math.cos(aw),Math.sin(aw)*sd), n:14,
  le:[[0.45,6.75],[0.75,7.0],[1.2,7.92],[2.55,9.14],[2.58,9.02],[3.87,10.2],[3.97,10.36]], te:[[0.45,11.12],[0.75,11.12],[1.2,11.14],[3.87,11.6],[3.97,11.56]], th:[[0.45,0.34],[1.2,0.27],[2.55,0.18],[3.87,0.1],[3.97,0.04]] }));
// ================= FIN, FILLET, VENTRALS =================
const FN = lifting({ name:'fin', O:V3(XN,2.38,0), B:V3(0,1,0), C:V3(0,0,1), n:11, le:[[0,12.35],[1.93,14.8],[2.07,15.1]], te:[[0,16.3],[1.93,16.75],[2.07,16.7]], th:[[0,0.28],[1.93,0.1],[2.07,0.04]] });
const FL = lifting({ name:'dorsalFillet', O:V3(XN,2.45,0), B:V3(0,1,0), C:V3(0,0,1), n:6, le:[[0,10.4],[0.22,11.5],[0.45,12.7],[0.6,13.4]], te:[[0,15],[0.6,15]], th:[[0,0.3],[0.22,0.22],[0.6,0.15]] });
const VEN = [1,-1].map(sd => { const a = 30*PI/180, Bv = V3(0,-Math.cos(a),Math.sin(a)*sd), C = V3(0,Math.sin(a)*sd,Math.cos(a)).multiplyScalar(sd);
  return lifting({ name:'ventral', O:V3(XN,1.3,0.6*sd), B:Bv, C, n:4, le:[[0,12.0],[0.42,12.75],[0.46,12.85]], te:[[0,13.8],[0.42,13.85],[0.46,13.8]], th:[[0,0.09],[0.42,0.04],[0.46,0.02]] }); });
// warning receiver on the fin tip, tail cone light
{ const p = FN.pt(0.72,2.0,0); add(turned([[0,-0.42],[0.05,-0.4],[0.075,-0.3],[0.075,0.25],[0.04,0.42],[0,0.46]],18), radM, p.x-0.12, p.y+0.01, 0).name = 'finPod'; lampBall(V3(X(17.16),2.26,0),0.04,lamp,1); }

// ================= TAILPLANES (all-moving slabs, one group per side) =================
const STAB_R=group(-6.975,2.14,0.42);
STAB_R.userData.part='stab'; STAB_R.name = 'stab_r';
const STAB_L=group(-6.975,2.14,-0.42);
STAB_L.userData.part='stab'; STAB_L.name = 'stab_l';
[1,-1].forEach((sd,i) => into(i ? STAB_L : STAB_R, () => { const an = 15*PI/180;
  const c = lifting({ name:'tailplane', O:V3(XN,2.255,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd), n:9, le:[[0.5,14.55],[2.2,16.35],[2.28,16.55]], te:[[0.5,16.75],[2.2,17.84],[2.28,17.78]], th:[[0.5,0.14],[2.2,0.05],[2.28,0.02]] });
  rod(V3(-6.975,2.14,0.2*sd), V3(-6.975,2.08,0.68*sd), 0.055, steel, 16);
  [c.top,c.bot].forEach(S => { edgeBand(S, c, 0.11, ramM); [0.4,0.72].forEach(t => { line(S, [[t,0.58],[t,2.15]]); rivets(S, [t+0.02,0.6],[t+0.02,2.1], 20); }); [0.95,1.4,1.85].forEach(b => { line(S, [[0.08,b],[0.97,b]]); rivets(S, [0.1,b+0.035],[0.95,b+0.035], 16); }); patch(S, rectQ(0.41,0.97,0.71,1.38), skinD, 0.003); patch(S, rectQ(0.41,1.42,0.71,1.83), skinL, 0.003); });
  [1.3,1.75,2.15].forEach(b => wick(c,b,0.12)); }));

// ================= EXHAUSTS side by side under the tail boom =================
[1,-1].forEach(sd => { const y = 1.48, z = 0.4*sd, rr = s => 0.4-0.045*Math.pow(cl01((s-12.8)/1.25),2);
  add(loft(stations(12.2,14.05,0.18).map(s => Array.from({length:40},(_,i) => V3(X(s), y+rr(s)*Math.cos(2*PI*i/40), z+rr(s)*Math.sin(2*PI*i/40)))), {cap1:true}), steel).name = 'engineBay';
  const hot = add(lathe([[0.362,0],[0.355,0.16],[0.32,0.17]],36), burnt, X(13.98), y, z); hot.rotation.z = PI/2; nozzle(14.05, 14.7, y, z, 0.345, 0.29);
  [13.1,13.6].forEach(s => { const t = add(new THREE.TorusGeometry(rr(s),0.007,5,40), seamM, X(s), y, z); t.rotation.y = PI/2; }); });

// ================= UNDERCARRIAGE =================
function hoses(P, n=2, d=0.05){ for(let i=0;i<n;i++) for(let k=0;k<P.length-1;k++) rod(P[k].clone().add(V3(0,0,(i-(n-1)/2)*d)), P[k+1].clone().add(V3(0,0,(i-(n-1)/2)*d)), 0.008, gapM, 5); }
[0,1].forEach(i => { const sd = i ? -1 : 1, x = X(10.5), R = 0.35, zw = 1.12*sd, top = V3(x+0.05,1.42,0.72*sd), foot = V3(x,R,zw-0.2*sd);
  wheel(x, R, zw, 0.23, sd, 8); [0,1,2].forEach(n => { const b = add(cyl(R*0.42,R*0.42,0.02,22), n%2?whiteD:steel, x, R, zw-sd*(0.1+0.028*n)); b.rotation.x = PI/2; }); const ax = add(cyl(0.045,0.05,0.28,14), white, x, R, zw-0.12*sd); ax.rotation.x = PI/2;
  const at = t => foot.clone().lerp(top,t); rod(at(0), at(0.5), 0.045, chrome, 16); rod(at(0), at(0.12), 0.07, white, 14); rod(at(0.36), at(1), 0.07, white, 18).name = 'mainLeg'; [0.34,0.78].forEach(t => rod(at(t), at(t+0.07), 0.085, whiteD, 18));
  rod(at(0.1).add(V3(-0.06,0,0)), at(0.25).add(V3(-0.21,0,0)), 0.02, white, 8); rod(at(0.25).add(V3(-0.21,0,0)), at(0.4).add(V3(-0.06,0,0)), 0.02, white, 8); rod(at(0.55), V3(x+0.7,1.36,0.68*sd), 0.032, white, 10); rod(at(0.72), V3(x-0.6,1.38,0.68*sd), 0.034, whiteD, 12); rod(at(0.66), V3(x-0.25,1.42,0.7*sd), 0.02, chrome, 8);
  hoses([at(0.98).add(V3(0.08,0,0)), at(0.5).add(V3(0.09,0,0)), at(0.22).add(V3(0.12,0,0)), at(0.04).add(V3(0.06,0,0))]);
  well(DU[i], 9.95, 1.8, 11.2, 2.75, 5); door(V3(X(10.6),1.22,0.42*sd), 1.25, 0.42, -sd*0.1, 0, 0.024); door(V3(X(11.15),1.42,1.06*sd), 0.5, 0.34, sd*0.5, 0, 0.024); door(V3(X(4.75),1.4,0.25*sd), 1.1, 0.34, sd*0.12, 0, 0.024); });
well(F, 4.1, PI-0.42, 5.4, PI+0.42, 6); noseGear(4.95, 0.24, 0.16, false, 1.42, -0.55);

// ================= STORES =================
const GEO = {
  bomb:[turned([[0,-0.95],[0.05,-0.93],[0.085,-0.66],[0.134,-0.2],[0.137,0.3],[0.12,0.58],[0.075,0.82],[0.03,0.95],[0,0.97]],22), finSet([[-0.5,0.05],[-0.92,0.03],[-0.94,0.19],[-0.76,0.19]],0.014), merge([turned([[0,0.93],[0.028,0.93],[0.024,1.0],[0,1.01]],12), bar(-0.2,-0.14,0.155,0.04,0.06), bar(0.18,0.24,0.155,0.04,0.06)])],
  aam:[turned([[0,-1.42],[0.05,-1.41],[0.0635,-1.38],[0.0635,1.1],[0.05,1.25],[0.03,1.36],[0,1.42]],18), finSet([[-0.8,0.06],[-1.4,0.06],[-1.4,0.29],[-1.15,0.29]],0.012), finSet([[1.02,0.055],[0.74,0.06],[0.72,0.21],[0.78,0.21]],0.01), merge([turned([[0.0645,0.6],[0.065,0.64]],18), turned([[0.0645,-0.5],[0.065,-0.46]],18), bar(-0.8,-0.7,0.08,0.03,0.05), bar(0.45,0.55,0.08,0.03,0.05)])],
  pod:[turned([[0.15,-0.82],[0.2,-0.6],[0.203,0.72],[0.198,0.76],[0.185,0.765]],26), turned([[0,0.73],[0.187,0.735]],26), merge([turned([[0.204,0.42],[0.2045,0.44]],26), turned([[0.204,-0.3],[0.2045,-0.28]],26), turned([[0,-0.8],[0.15,-0.82]],22), bar(-0.3,-0.22,0.215,0.05,0.06), bar(0.18,0.26,0.215,0.05,0.06)])] };
const TUBES = merge([[0,1],[0.078,6],[0.148,12]].flatMap(([r,n]) => Array.from({length:n},(_,k) => { const g = cyl(0.033,0.033,0.03,12); g.rotateZ(PI/2); g.translate(0.733, r*Math.cos(2*PI*k/n+(r>0.1?0.26:0)), r*Math.sin(2*PI*k/n+(r>0.1?0.26:0))); return g; })));
function store(k, x, y, z, body, fin, dark){ const st = group(x,y,z), L = GEO[k].length-1; GEO[k].forEach((g,i) => add(g, i===0 ? body : i===L ? dark : fin, 0,0,0, st).name = k); return st; }
const bandG = turned([[0.126,0.48],[0.119,0.55]],22), under = (W,s,z) => { const b = z/Math.cos(aw); return W.pt(W.f(s,b),b,-1).y; };
WING.forEach((W,i) => { const sd = i ? -1 : 1;
  { const p = W.pt(0.5,3.95,0), x = X(10.0); add(box(1.9,0.085,0.075,0.015), skinD, x-0.2, p.y, p.z+0.03*sd).name = 'rail'; const n = add(new THREE.ConeGeometry(0.045,0.26,12), skinD, x+0.88, p.y, p.z+0.03*sd); n.rotation.z = -PI/2; store('aam', X(10.015), 1.8, 4.02*sd, misM, misM, misD).name = 'tipMissile'; add(new THREE.SphereGeometry(0.036,12,8), glassD, X(10.015)+1.385, 1.8, 4.02*sd); [0.4,-0.6].forEach(d => add(box(0.1,0.1,0.09,0), steel, x+d, p.y, p.z+0.07*sd)); }
  // outer: nineteen-tube rocket pod
  { const z = 2.9, u = under(W,10.3,z), y = u-0.24; pylon(9.35,11.0,u+0.08,y,z*sd,0.2,0.09); const P = store('pod', X(9.59), y-0.2, z*sd, misM, darkM, misD); add(TUBES, burnt, 0,0,0, P); [0.3,-0.35].forEach(d => [1,-1].forEach(k => rod(V3(X(9.59)+d,y+0.03,z*sd+k*0.04), V3(X(9.59)+d,y-0.09,z*sd+k*0.14), 0.013, steel, 6))); }
  // inner: four 500 lb bombs on a tandem rack
  { const z = 1.95, u = under(W,9.8,z), y = u-0.24; pylon(8.75,10.9,u+0.1,y,z*sd,0.22,0.11); add(box(3.0,0.11,0.14,0.02), skinD, X(9.4), y-0.02, z*sd).name = 'rack'; [8.42,10.38].forEach(s => [1,-1].forEach(k => { add(bandG, yel, 0,0,0, store('bomb', X(s), y-0.15, z*sd+k*0.2, bombM, bombM, bombD)); [0.22,-0.22].forEach(d => rod(V3(X(s)+d,y-0.03,z*sd+k*0.05), V3(X(s)+d,y-0.06,z*sd+k*0.14), 0.02, steel, 6)); })); } });
// centreline tank
{ const s = 8.9, y = 0.72, g = add(turned([[0,-2.2],[0.05,-2.1],[0.16,-1.6],[0.25,-0.9],[0.27,-0.3],[0.27,0.6],[0.235,1.2],[0.15,1.8],[0.06,2.15],[0,2.24]],30), misM, X(s), y, 0); g.name = 'tank'; pylon(8.2,10.0,1.12,0.93,0,0.15,0.1); add(finSet([[-1.45,0.15],[-2.05,0.05],[-2.1,0.34],[-1.85,0.34]],0.018,2,0), misM, X(s), y, 0);
  [-1.0,-0.2,0.8].forEach(d => { const t = add(new THREE.TorusGeometry(d<-0.5?0.243:d>0.5?0.264:0.271,0.006,5,36), seamM, X(s)+d, y, 0); t.rotation.y = PI/2; }); }

// ================= SKIN DETAIL =================
F.hoop(2.7,0,2*PI,gapM,0.018); [0,1,2,3].forEach(k => line(F, [[1.4,k*PI/2+0.4],[2.6,k*PI/2+0.4]], misD, 0.012)); F.hoop(3.6,0,2*PI); [5.9].forEach(s => F.hoop(s,0.8,2*PI-0.8)); [7.6,9.2,11.6].forEach(s => F.hoop(s,PI-0.6,PI+0.6)); [15.0,15.7,16.4].forEach(s => F.hoop(s)); rivets(F, [2.77,0.1],[2.77,2*PI-0.1], 48, 0.009); line(F, [[5.6,PI],[13,PI]]);
patch(F, rectQ(13.6,PI-1.15,16.9,PI+1.15), nozM, 0.006, 16, 10).name = 'heatShield'; [14.2,14.8,15.4,16.0].forEach(s => F.hoop(s,PI-1.1,PI+1.1,gapM,0.014));
// black glare panel ahead of the windscreen
patch(F, rectQ(2.72,-0.5,3.95,0.5), misD, 0.005, 8, 8).name = 'glare';
[0,1].forEach(i => { const sd = i ? -1 : 1, f = a => sd*a, D = DU[i], W = WING[i], T = W.top, Bt = W.bot;
  [[2.85,1.15,0.7,0.5],[2.85,1.8,0.7,0.5],[3.7,1.75,0.9,0.5],[4.75,1.3,0.95,0.4],[5.05,1.85,0.75,0.5]].forEach(([s,a,w,h],k) => { panel(F, s,f(a),s+w,f(a+h), k%2?skinD:skinL); [0.05,h-0.05].forEach(q => rivets(F, [s+0.05,f(a+q)],[s+w-0.05,f(a+q)], 11, 0.009)); });
  rivets(F, [3.75,f(1.05)],[6.2,f(1.05)], 40, 0.009); line(F, [[3.65,f(1.0)],[7.2,f(1.0)]]);
  // 20 mm gun port low on the left, cooling louvres right
  if(sd<0){ const p = F.pt(5.7,f(2.15)); rod(p.clone().add(V3(0.55,0,0.02)), p.clone().add(V3(-0.5,0,0)), 0.06, skinD, 14); rod(p.clone().add(V3(0.6,0,0.02)), p.clone().add(V3(0.45,0,0.02)), 0.04, darkM, 14); [0,1,2].forEach(k => add(cyl(0.013,0.013,0.1,8), steel, p.x+0.58, p.y+0.02*Math.cos(k*2.09), p.z+0.02+0.02*Math.sin(k*2.09)).rotation.z = PI/2); } else vent(F, 5.3, f(1.5), 0.32, 0.16, 6);
  [[4.6,1.6],[5.3,1.62],[4.95,2.05]].forEach(([s,a]) => stick(box(0.17,0.01,0.08,0), darkM, F, s, f(a), 0.005)); { const p = F.pt(3.2,f(1.4)), n = F.nrm(3.2,f(1.4)); rod(p, p.clone().addScaledVector(n,0.08), 0.01, steel, 8); rod(p.clone().addScaledVector(n,0.08), p.clone().addScaledVector(n,0.08).add(V3(0.17,0,0)), 0.008, chrome, 8); }
  // fairing behind the cockpit: hinged avionics cover
  line(SP, [[5.9,0],[5.9,f(1.35)]], gapM, 0.022); line(SP, [[7.05,0],[7.05,f(1.3)]], gapM, 0.022); rivets(SP, [5.97,f(0.1)],[5.97,f(1.3)], 10, 0.009); [8.2,9.6,11.2].forEach(s => line(SP, [[s,0],[s,f(1.2)]])); line(SP, [[7.1,f(0.72)],[13.8,f(0.72)]]); rivets(SP, [7.2,f(0.8)],[13.6,f(0.8)], 60, 0.009); patch(SP, rectQ(5.94,f(0.03),7.02,f(0.7)), skinL, 0.003); patch(SP, rectQ(8.22,f(0.03),9.58,f(0.68)), skinD, 0.003); vent(SP, 10.4, f(0.85), 0.34, 0.12, 6);
  // duct flanks
  const DF = [7.0,8.0,9.2,10.3,11.6,12.8]; DF.forEach(s => line(D, stations(0.3,3.1,0.25).map(a => [s,a]))); [1.2,2.1].forEach(a => { line(D, [[6.9,a],[13.6,a]]); rivets(D, [7,a+0.05],[13.4,a+0.05], 60, 0.009); }); quilt(D, DF, [1.2,1.65,2.1], (a,b) => [skinL,null,skinD,null,skinL][(a+b*2)%5]); [7.06,8.06,9.26,11.66].forEach(s => rivets(D, [s,1.25],[s,2.05], 12, 0.009));
  // auxiliary intake doors, bleed louvres, scoops
  [6.72,6.72].forEach((s,k) => { stick(box(0.2,0.012,0.13,0), k?darkM:skinD, D, s, 1.35+k*0.4, 0.008); }); vent(D, 12.2, 1.4, 0.36, 0.18, 7); vent(D, 7.5, 0.7, 0.24, 0.14, 5); { const p = F.pt(13.2,f(0.95)), c = add(new THREE.SphereGeometry(1,16,10), skin, p.x,p.y,p.z); c.scale.set(0.36,0.08,0.1); const m = add(cyl(0.055,0.055,0.02,14), darkM, p.x+0.29, p.y+0.025, p.z); m.rotation.z = PI/2; }
  panel(D, 12.9,1.3,13.7,2.0, skinD); panel(F, 14.4,f(0.7),15.3,f(1.2), skinL);
  // wings: leading edge flap, long flap, spoilers, spars, ribs
  const at = (c,b) => [1-c/(W.te(b)-W.le(b)),b]; [T,Bt].forEach((S,u) => { edgeBand(S, W, 0.13, ramM, 1.25, 2.52); edgeBand(S, W, 0.13, ramM, 2.62, 3.85); line(S, [at(0.78,1.15),at(0.42,3.6)], gapM, 0.024); [[1.15,0.78],[2.45,0.59],[3.6,0.42]].forEach(([b,c]) => line(S, [at(c,b),[0.995,b]], gapM, 0.022));
    [0.2,0.42].forEach(t => { line(S, [[t,1.25],[t,2.52]]); line(S, [[t+0.02,2.62],[t+0.02,3.85]]); rivets(S, [t+0.014,1.25],[t+0.014,2.5], 24, 0.009); rivets(S, [t+0.034,2.65],[t+0.034,3.8], 18, 0.009); }); [1.6,2.05,2.95,3.4].forEach(b => { line(S, [[0.06,b],[0.66,b]]); rivets(S, [0.07,b+0.035],[0.65,b+0.035], 22, 0.009); }); line(S, [[0.02,3.83],[0.98,3.83]]);
    patch(S, rectQ(0.21,1.62,0.41,2.03), skinD, 0.003); patch(S, rectQ(0.43,2.08,0.6,2.5), skinL, 0.003); patch(S, rectQ(0.23,2.98,0.43,3.38), skinL, 0.003); band(S, 3.5, 0.32); });
  { const Q = [at(1.12,1.5),at(0.8,1.5),at(0.62,2.7),at(0.92,2.7)].map(p => p); patch(T, Q, skinD, 0.006, 4, 5); loop(T, Q, gapM, 0.02); line(T, [at(0.96,1.5),at(0.77,2.7)], gapM, 0.014); }
  [1.5,2.4,3.3].forEach(b => { const m = stick(new THREE.SphereGeometry(1,16,10), skin, Bt, 0.82, b, 0, V3(-1,0,0)); m.scale.set(0.3,0.05,0.045); }); [2.8,3.3,3.75].forEach(b => wick(W,b,0.13)); lampBall(W.pt(0.05,3.9,0).add(V3(0.02,0.02,0)), 0.036, sd>0?grnL:redL, 2.2); lampBall(Bt.pt(0.05,1.35), 0.05, lamp, 1);
  // fin
  const S = i ? FN.bot : FN.top; edgeBand(S, FN, 0.13, ramM, 0.5, 1.95); [0.3,0.52].forEach(t => { line(S, [[t,0.3],[t,1.92]]); rivets(S, [t+0.014,0.3],[t+0.014,1.85], 26, 0.009); }); line(S, [[0.77,0.18],[0.74,1.6]], gapM, 0.022); [0.18,1.6].forEach(b => line(S, [[0.75,b],[0.995,b]], gapM, 0.022)); [0.5,0.85,1.2,1.7].forEach(b => { line(S, [[0.06,b],[b>1.65?0.98:0.74,b]]); rivets(S, [0.08,b+0.035],[0.72,b+0.035], 24, 0.009); });
  patch(S, rectQ(0.31,0.52,0.51,0.83), skinD, 0.003); patch(S, rectQ(0.53,0.87,0.73,1.18), skinL, 0.003); band(S, 1.44, 0.24); line(i?FL.bot:FL.top, [[0.06,0.3],[0.6,0.3]]); if(!i) [0.6,1.1,1.6].forEach(b => wick(FN,b,0.13));
  [VEN[i].top,VEN[i].bot].forEach(q => { line(q, [[0.1,0.14],[0.97,0.14]]); rivets(q, [0.14,0.18],[0.95,0.18], 14, 0.008); });
  line(F, [[2.78,f(1.32)],[6.15,f(1.32)]], team, 0.09, 0.012, 0.15); line(D, [[6.45,1.27],[13.7,1.27]], team, 0.1, 0.012, 0.15); lampBall(F.pt(16.3,f(1.4)),0.05,radM,2); });
blade(SP, 8.6, 0, 0.2, 0.26); blade(SP, 11.0, 0, 0.13); blade(F, 3.6, PI, 0.13); blade(F, 6.4, PI, 0.18, 0.24); blade(F, 12.6, PI, 0.14); { const p = CS.pt(4.42,0); add(box(0.05,0.05,0.12,0.01), frameM, p.x, p.y+0.015, 0); }
// arrester hook under the tail
{ const a = V3(X(12.7),1.16,0), b = V3(X(15.1),1.22,0); rod(a,b,0.025,steel,10,0.022).name = 'hook'; const h = add(box(0.13,0.1,0.07,0.02), steel, b.x, b.y-0.02, 0); h.rotation.z = 0.3; add(box(0.24,0.14,0.11,0.02), skinD, a.x, 1.2, 0); rod(V3(X(14.9),1.24,0), V3(X(14.9),1.75,0), 0.02, steel, 8); }
stick(new THREE.SphereGeometry(0.06,14,8), redL, SP, 12.0, 0, 0).scale.y = 0.7; stick(new THREE.SphereGeometry(0.05,14,8), redL, F, 11.2, PI, 0).scale.y = 0.7;
project();
}});
