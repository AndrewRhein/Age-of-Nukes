// Fuji AH-1S Cobra (JGSDF): 13.6 m body, two-blade 13.4 m rotor, 4.1 m high, body under 1 m wide. s = metres aft of the nose.
// ROTOR HUB CENTRE (1.75, 3.56, 0), axis +Y.  TAIL ROTOR CENTRE (-6.45, 2.80, 0.36), axis +Z.  GUN MUZZLE (6.79, 0.53, 0)
registerVehicle({ id:'jp-ah1s', name:'Fuji AH-1S Cobra', nation:'Japan', role:'Attack helicopter', build(K){
const XN = 6.7, X = s => XN - s, SEED = 7331, TILE = 6.6;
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
// a row of flush fastener heads as one mesh
function rivets(S, p0, p1, n, r=0.011){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.007), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
    for(let j=0;j<6;j++){ const c = Math.cos(j*PI/3)*r, s = Math.sin(j*PI/3)*r; pos.push(P.x+T.x*c+B.x*s, P.y+T.y*c+B.y*s, P.z+T.z*c+B.z*s); uv.push(0,0); }
    for(let j=1;j<5;j++) idx.push(k,k+j,k+j+1); }
  return add(geom(pos,uv,idx), fastM);
}
function rod(a, b, r, mat, seg=10, r2=r, par=root){ const d = b.clone().sub(a), m = add(cyl(r2,r,d.length(),seg), mat, 0,0,0, par); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m; }
function lathe(prof, seg=32){ return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0],p[1])), seg); }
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
function wick(W, b, L=0.16){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.006, gapM, 5); }
function wheel(x, R, z, W, sd, bolts){
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=6;i++){ const a = -PI/2+PI/2*i/6; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=6;i++){ const a = PI/2*i/6; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,32), tyreM, x, R, z); t.rotation.x = PI/2; t.name = 'tyre';
  [-0.22,0,0.22].forEach(k => add(new THREE.TorusGeometry(R-0.003,0.006,5,36), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.85],[0,e*0.88]],24), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.012,0.012,0.02,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.015,10), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.47); h.rotation.x = PI/2; }
}
function aerial(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
// ---------------- body sections: superellipse halves above and below the widest line ----------------
const fn = f => typeof f === 'function' ? f : () => f;
const rr = (a,n) => Math.pow(Math.pow(Math.abs(Math.cos(a)),n)+Math.pow(Math.abs(Math.sin(a)),n), -1/n);
function hull(c){
  const yt = fn(c.yt), yb = fn(c.yb), ym = fn(c.ym), W = fn(c.W), nt = fn(c.nt), nb = fn(c.nb), zc = fn(c.zc||0), nu = c.nu||28;
  const at = (s,a,sd,d=0) => { const up = Math.abs(a) <= PI/2, r = rr(a, up?nt(s):nb(s)), H = Math.max(0.002,(up ? yt(s)-ym(s) : ym(s)-yb(s))-d); return V3(X(s), ym(s)+H*r*Math.cos(a), zc(s)+sd*Math.max(0.002,W(s)-d)*r*Math.sin(a)); };
  const ring = (s,d=0) => { const r = []; for(let i=0;i<=nu;i++) r.push(at(s,PI*i/nu,1,d)); for(let i=nu-1;i>0;i--) r.push(at(s,PI*i/nu,-1,d)); return r; };
  const wide = (s,y) => { const up = y >= ym(s), H = up ? yt(s)-ym(s) : ym(s)-yb(s), n = up?nt(s):nb(s), h = Math.min(0.999,Math.abs(y-ym(s))/H); return W(s)*Math.pow(1-Math.pow(h,n),1/n); };
  const tall = (s,z,up) => { const n = up?nt(s):nb(s), h = Math.min(0.999,Math.abs(z)/W(s)), H = up ? yt(s)-ym(s) : yb(s)-ym(s); return ym(s)+H*Math.pow(1-Math.pow(h,n),1/n); };
  const A  = [1,-1].map(sd => surface((s,a) => at(s,a,sd), (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))));   // (s, angle from the top)
  const SD = [1,-1].map(sd => surface((s,y) => V3(X(s),y,zc(s)+sd*wide(s,y)), () => V3(0,0,sd)));          // (s, height)
  const TP = surface((s,z) => V3(X(s),tall(s,z,true),zc(s)+z), () => V3(0,1,0)), BT = surface((s,z) => V3(X(s),tall(s,z,false),zc(s)+z), () => V3(0,-1,0));
  const skin3 = (s0,s1,st,mat,o={}) => { const l = new Set(stations(s0,s1,st)); (o.at||[]).forEach(v => l.add(v)); const m = add(loft([...l].sort((a,b)=>a-b).map(s => ring(s)), {hard:o.hard?[nu/2,nu*1.5]:[], cap0:o.cap0, cap1:o.cap1}), mat); m.name = o.name||'body'; return m; };
  return {ring, at, wide, A, SD, TP, BT, mesh:skin3, yt, yb, ym, W};
}
// window: glass let into a dark rubber seal with a slim raised frame
function pane(S, q, mat=glassM){ patch(S, q, mat, 0.006, 8, 6); loop(S, q, gapM, 0.026); }
// duct swept along a list of {p, d, w, h}: outer skin, lip, dark bore
function duct(P, mat, n=2.6, wall=0.02, deep=2){
  const rg = (k,g) => { const o = P[k], d = o.d.clone().normalize(), z = V3(0,0,0).crossVectors(d,V3(0,1,0)).normalize(), y = V3(0,0,0).crossVectors(z,d); return Array.from({length:28},(_,i) => { const a = 2*PI*i/28, r = rr(a,n); return o.p.clone().addScaledVector(z,(o.w-g)*r*Math.sin(a)).addScaledVector(y,(o.h-g)*r*Math.cos(a)); }); };
  const L = P.length-1; add(loft(P.map((_,k) => rg(k,0)), {cap0:true}), mat).name = 'duct'; add(loft([rg(L,0),rg(L,wall)]), burnt);
  add(loft(Array.from({length:deep},(_,k) => rg(L-k,wall)), {inward:true, cap1:true}), nozD);
}
// ---------------- rotor blade: thin aerofoil along +X, leading edge -Z, drooping, swept tip ----------------
function bladeGeo(o, r0, r1, grow=0){
  const ch = plin(o.chord), sw = plin(o.sweep), n = Math.max(2,Math.round((r1-r0)/0.3)), rs = new Set(Array.from({length:n+1},(_,i) => lerp(r0,r1,i/n))); o.chord.concat(o.sweep).forEach(p => { if(p[0]>r0 && p[0]<r1) rs.add(p[0]); });
  const pt = (r,t,k) => { const c = ch(r)+grow*2, th = o.th*Math.min(1,0.55+0.45*c/o.chord[1][1])+grow*2, tw = o.twist*(0.5-r/o.R), z = (t-0.3)*c, y = k*th*0.5*foil(t); return V3(r, y-z*tw-o.droop*Math.pow(r/o.R,2), z+sw(r)); };
  return loft([...rs].sort((a,b)=>a-b).map(r => { const p = tL.map(t => pt(r,t,1)); for(let i=tL.length-1;i>=1;i--) p.push(pt(r,tL[i],-1)); return p; }), {hard:[tL.length-1,tL.length], cap0:true, cap1:true});
}
// fixed half of the controls: lower swashplate, servo rams, mast fairing
function rotorBase(x, yh, k, mast, yDeck){
  const ys = yh-mast+0.16; add(cyl(0.27*k,0.25*k,0.04,26), steel, x, ys-0.045, 0);
  add(lathe([[0.17*k,0.16],[0.2*k,0.08],[0.33*k,0.01],[0.46*k,-0.05]],28), skinD, x, yDeck, 0).name = 'mastFairing';
  for(let i=0;i<3;i++){ const a = 0.5+i*2*PI/3, c = Math.cos(a), s = Math.sin(a), P = V3(x+c*0.36*k,yDeck-0.02,s*0.36*k), Q = V3(x+c*0.245*k,ys-0.05,s*0.245*k); rod(P,Q,0.018*k,chrome,10); rod(P,P.clone().lerp(Q,0.55),0.032*k,steel,12); }
}
// stick a bolt-on box, light or fitting on a side skin with x along the body
const F0 = V3(1,0,0);
function beacon(S,a,b,mat,r=0.05){ stick(cyl(r*1.25,r*1.35,0.025,16), skinD, S,a,b,0.008); const m = stick(new THREE.SphereGeometry(r,16,10), mat, S,a,b,0.02); m.scale.y = 1.2; }
function flares(S, s, y, nx=5, ny=3){ stick(box(nx*0.055+0.05,0.05,ny*0.055+0.05,0.008), skinD, S, s, y, 0.022, F0); const g = box(0.038,0.012,0.038,0); for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) stick(g, darkM, S, s+(i-(nx-1)/2)*0.055, y+(j-(ny-1)/2)*0.055, 0.05, F0); }
function hinges(S, list, mat=skinD){ const g = box(0.09,0.022,0.045,0.006); list.forEach(([s,y]) => stick(g, mat, S, s, y, 0.01, F0)); }
function latch(S, s, y){ stick(box(0.09,0.008,0.05,0), gapM, S, s, y, 0.006, F0); stick(box(0.06,0.014,0.018,0), steel, S, s, y, 0.014, F0); }
// screwed access panel in side coordinates
function hatch(S, s0,y0,s1,y1, mat, n=8){ panel(S, s0,y0,s1,y1, mat); const e = 0.03, v = Math.max(3,Math.round(n*Math.abs(y1-y0)/Math.abs(s1-s0))); rivets(S,[s0+e,y0+e],[s1-e,y0+e],n,0.008); rivets(S,[s0+e,y1-e],[s1-e,y1-e],n,0.008); rivets(S,[s0+e,y0+e],[s0+e,y1-e],v,0.008); rivets(S,[s1-e,y0+e],[s1-e,y1-e],v,0.008); }
function lay(g, mat, x, y, z){ const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; }     // lathe axis to +X
const flat = (a, d=0.012) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(a.map(p => new THREE.Vector2(p[0],p[1]))), {depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); return g; };
const tubeOn = (pts, r, seg=24, n=12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), seg, r, n);

// ---------------- JGSDF helicopter camouflage: green, brown and black patches with soft sprayed edges ----------------
// one tile covers TILE metres; project() lays it over every painted part from vehicle space, so patches run on across joints
const CAMO = (() => { const GRN = [62,69,50], BRN = [81,67,50], BLK = [37,38,36], N = 512;
  let s = SEED; const r = () => (s = (s*16807)%2147483647)/2147483647, sm = t => t*t*(3-2*t);
  const field = (a,b) => { const L = Array.from({length:a*b},r); return (x,y) => { const u = x/N*a, v = y/N*b, i = Math.floor(u), j = Math.floor(v), p = sm(u-i), q = sm(v-j), k = (c,d) => L[(d%b)*a+(c%a)]; return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q; }; };
  const layer = part => { const A = field(6,7), B = field(13,15), C = field(46,46), f = (x,y) => A(x,y)*0.76+B(x,y)*0.2+C(x,y)*0.04, all = []; for(let y=0;y<N;y+=8) for(let x=0;x<N;x+=8) all.push(f(x,y)); all.sort((a,b)=>a-b); const cut = all[Math.floor(all.length*(1-part))]; return (x,y) => sm(cl01((f(x,y)-cut)/0.024+0.5)); };
  const brown = layer(0.36), black = layer(0.25), tone = field(20,20), cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N,N);
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const a = brown(x,y), b = black(x,y), w = 0.94+0.09*tone(x,y)+0.03*r(), i = (y*N+x)*4; for(let k=0;k<3;k++) im.data[i+k] = lerp(lerp(GRN[k],BRN[k],a),BLK[k],b)*w; im.data[i+3] = 255; }
  g.putImageData(im,0,0); const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; tex.repeat.set(1/TILE,1/TILE);
  const mk = (k,ro) => { const m = paint(0xffffff, {flatShading:false, roughness:ro, map:tex}); m.color.setRGB(k,k,k); return m; };
  const project = () => { const v = new THREE.Vector3(); root.updateMatrixWorld(true); root.traverse(o => { if(!o.isMesh || o.material.map !== tex) return; const q = o.geometry = o.geometry.clone(), p = q.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); uv[i*2] = v.x-v.y*0.5; uv[i*2+1] = v.z-v.y; } q.setAttribute('uv', new THREE.BufferAttribute(uv,2)); }); };
  return {mk, project}; })();
// ---------------- paint ----------------
const smooth = {flatShading:false}, sat = r => ({flatShading:false, roughness:r});
const skin = CAMO.mk(1,0.82), skinL = CAMO.mk(1.16,0.82), skinD = CAMO.mk(0.76,0.84);
const seamM = M(0x272b25, sat(0.9)), gapM = M(0x1c1f1b, sat(0.9)), fastM = M(0x363c33, smooth);
const glassM = M(0x1d2a2e, {flatShading:false, roughness:0.14, metalness:0.45}), glassD = M(0x131c20, {flatShading:false, roughness:0.12, metalness:0.45});
const steel = M(0x4a4d4a, {flatShading:false, roughness:0.55, metalness:0.4}), hubM = M(0x5a5e58, {flatShading:false, roughness:0.6, metalness:0.3}), chrome = M(0xc4c7c6, {flatShading:false, roughness:0.25, metalness:0.7});
const olive = paint(0x4d5446, sat(0.7)), oliveD = paint(0x414739, sat(0.75)), white = olive, whiteD = oliveD;
const tyreM = M(0x1d1d1d, sat(0.92)), grooveM = M(0x0d0d0d, smooth), darkM = M(0x161816, sat(0.95));
const bladeM = M(0x2d302d, sat(0.8)), edgeM = M(0x5d605c, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0xa98f3a, sat(0.8));
const burnt = M(0x35322e, {flatShading:false, roughness:0.7, metalness:0.35}), nozD = M(0x12110f, sat(0.95));
const redL = M(0xa8281e, sat(0.35)), grnL = M(0x1f7a3c, sat(0.35)), slime = M(0x8f9378, smooth);

// ================= FUSELAGE: very narrow slab-sided body, slim tail boom =================
const fus = hull({
  yt: pchip([[0.42,1.44],[0.6,1.52],[1.0,1.66],[1.5,1.74],[3,1.86],[5,1.95],[7,1.95],[7.8,1.93],[9,1.93],[11.5,2.0],[12.6,2.05],[13.1,2.06]]),
  yb: pchip([[0.42,0.98],[0.6,0.9],[1,0.8],[1.8,0.68],[3,0.62],[6.0,0.62],[7.0,0.84],[7.8,1.12],[9,1.28],[11.5,1.54],[12.6,1.68],[13.1,1.86]]),
  ym: pchip([[0.42,1.2],[1.5,1.24],[3,1.28],[6,1.32],[7.8,1.52],[9,1.6],[13.1,1.96]]),
  W: pchip([[0.42,0.23],[0.6,0.28],[1,0.35],[1.8,0.43],[3,0.48],[6,0.48],[7,0.43],[7.8,0.37],[9,0.31],[11.5,0.2],[12.6,0.14],[13.1,0.05]]),
  nt: pchip([[0.42,2.3],[1.5,2.8],[7,3],[9,2.4],[13.1,2.2]]), nb: pchip([[0.42,2.2],[1.5,2.6],[3,3.2],[6,3.2],[9,2.4],[13.1,2.2]]) });
fus.mesh(0.42, 13.1, 0.12, skin, {cap0:true, cap1:true, name:'fuselage'});

// ================= FLAT-PLATE CANOPY: seven flat panes, gunner in front, pilot raised behind =================
const cT = plin([[1.12,1.69],[1.7,2.09],[1.78,2.12],[2.52,2.26],[2.6,2.29],[3.0,2.51],[3.08,2.54],[3.9,2.63],[4.15,2.63]]), cL = plin([[1.12,1.48],[1.8,1.54],[4.15,1.7]]);
const cW = plin([[1.12,0.23],[1.75,0.28],[2.6,0.3],[4.15,0.33]]), cB = s => fus.wide(s,cL(s))+0.01;
const canS = [1,-1].map(sd => surface((s,v) => V3(X(s), lerp(cL(s),cT(s)-0.06,v), sd*lerp(cB(s),cW(s),v)), () => V3(0,0.3,sd)));     // (s, 0 sill to 1 roof edge)
const canT = surface((s,z) => V3(X(s), cT(s)+0.012*(1-Math.abs(z)/cW(s)), z), () => V3(0,1,0));                                       // (s, z)
{ const st = [...new Set(stations(1.12,4.15,0.16).concat([1.7,1.78,2.52,2.6,3.0,3.08,3.9]))].sort((a,b)=>a-b);
  const ring = s => { const x = X(s), y = cT(s), w = cW(s), h = [[cB(s),cL(s)],[w,y-0.06],[w-0.05,y]]; return [...h.map(p => V3(x,p[1],p[0])), V3(x,y+0.012,0), ...h.reverse().map(p => V3(x,p[1],-p[0]))]; };
  add(loft(st.map(ring), {hard:[0,1,2,4,5,6], cap0:true, cap1:true}), skin).name = 'canopy'; }
[0,1].forEach(i => { const S = canS[i], sd = i?-1:1;
  pane(S, [[1.46,0.52],[1.72,0.42],[1.76,0.95],[1.62,0.95]]);                 // front quarter
  pane(S, [[1.8,0.4],[2.5,0.38],[2.5,0.95],[1.84,0.95]]);                     // gunner's side
  pane(S, [[2.62,0.36],[2.94,0.32],[3.0,0.95],[2.66,0.95]]);                  // windscreen quarter
  pane(S, [[3.02,0.32],[3.82,0.3],[3.82,0.95],[3.06,0.95]]);                  // pilot's door
  pane(canT, [[1.8,0.03*sd],[2.46,0.03*sd],[2.46,0.235*sd],[1.8,0.215*sd]]); pane(canT, [[3.12,0.03*sd],[3.82,0.03*sd],[3.82,0.265*sd],[3.12,0.25*sd]]);
  line(S, [[1.78,0.3],[2.55,0.27],[2.57,0.98]], gapM, 0.014); line(S, [[2.99,0.25],[3.88,0.22],[3.88,0.98]], gapM, 0.014);
  [[1.9,0.33],[2.42,0.32],[3.12,0.27],[3.76,0.25]].forEach(([s,v]) => stick(box(0.1,0.026,0.04,0.006), skinD, S, s, v, 0.01, F0));
  [[2.2,0.33],[3.45,0.26]].forEach(([s,v]) => stick(box(0.13,0.022,0.03,0.006), steel, S, s, v, 0.018, F0));
  [[[1.84,0.975],[2.5,0.975],14],[[3.06,0.975],[3.84,0.975],16],[[1.8,0.36],[2.5,0.34],14],[[3.02,0.285],[3.84,0.265],16],[[2.53,0.42],[2.53,0.92],9],[[3.85,0.36],[3.85,0.92],12]].forEach(([a,b,n]) => rivets(S,a,b,n,0.007)); });
pane(canT, [[1.2,-0.17],[1.68,-0.215],[1.68,0.215],[1.2,0.17]]); pane(canT, [[2.63,-0.235],[2.98,-0.25],[2.98,0.25],[2.63,0.235]]);
{ const p = canT.pt(1.2,0.04).add(V3(0.015,0.02,0)), q = canT.pt(1.62,-0.08).add(V3(0.012,0.022,0)); rod(p,q,0.007,darkM,6); add(box(0.05,0.04,0.05,0.008), steel, p.x,p.y-0.02,p.z); rod(canT.pt(1.42,-0.15).add(V3(0.012,0.02,0)), canT.pt(1.66,0.02).add(V3(0.012,0.022,0)), 0.006, darkM, 5); }

// ================= ROTOR PYLON AND ENGINE COWL =================
const dog = hull({ yt: pchip([[3.86,2.56],[4.15,2.7],[4.6,2.8],[5.2,2.82],[6.0,2.74],[6.8,2.58],[7.35,2.44]]), yb:1.6, ym:1.95, W: pchip([[3.86,0.36],[4.3,0.43],[5.4,0.46],[6.4,0.42],[7.1,0.33],[7.35,0.28]]), nt: pchip([[3.86,3.2],[5,2.8],[7.35,2.4]]), nb:2.4 });
dog.mesh(3.86, 7.35, 0.11, skin, {cap0:true, cap1:true, name:'pylonFairing'});
const cov = hull({ yt: s => fus.yt(s)+0.085, yb: s => fus.yt(s)-0.06, ym: s => fus.yt(s)-0.02, W:0.085, nt:2.6, nb:2, nu:16 });
cov.mesh(7.6, 12.3, 0.2, skinL, {cap0:true, cap1:true, name:'shaftCover'});
// single large exhaust, turned up over the boom, with its cooling shroud
duct([{p:V3(X(7.05),2.27,0),d:V3(-1,0.05,0),w:0.27,h:0.26},{p:V3(X(7.45),2.3,0),d:V3(-1,0.14,0),w:0.275,h:0.27},{p:V3(X(7.8),2.37,0),d:V3(-1,0.24,0),w:0.265,h:0.265},{p:V3(X(8.15),2.47,0),d:V3(-1,0.32,0),w:0.26,h:0.26}], oliveD, 2, 0.022, 3);
[[7.42,2.295,0.14],[7.72,2.35,0.21],[8.06,2.445,0.3]].forEach(([s,y,a]) => { const t = add(new THREE.TorusGeometry(0.268,0.013,6,32), steel, X(s),y,0); t.rotation.set(0,PI/2,0); t.rotation.order = 'ZYX'; t.rotation.z = -a; });
[-1,1].forEach(k => rod(V3(X(7.75),1.95,0.1*k), V3(X(7.85),2.16,0.12*k), 0.016, steel, 8));
// infra-red jammer behind the mast
{ const x = X(6.62), y = dog.yt(6.62); add(cyl(0.12,0.14,0.08,20), oliveD, x,y+0.01,0); add(cyl(0.1,0.11,0.2,12), glassD, x,y+0.14,0); [0,1,2,3,4,5].forEach(k => { const a = k*PI/3; rod(V3(x+Math.cos(a)*0.107,y+0.04,Math.sin(a)*0.107), V3(x+Math.cos(a)*0.1,y+0.24,Math.sin(a)*0.1), 0.007, steel, 5); }); add(cyl(0.075,0.11,0.035,20), oliveD, x,y+0.255,0); }
// D-shaped side air intakes with particle screens
const NAC = [1,-1].map(sd => { const h = hull({ yt: pchip([[4.78,2.5],[5,2.55],[5.8,2.5],[6.6,2.34]]), yb: pchip([[4.78,2.02],[5,1.97],[5.8,2.0],[6.6,2.12]]), ym:2.26, W: pchip([[4.78,0.15],[5,0.18],[5.8,0.15],[6.6,0.04]]), nt:2.6, nb:2.6, zc:0.42*sd });
  h.mesh(4.78, 6.6, 0.11, skin, {cap1:true, name:'intake'}); add(loft([h.ring(4.78),h.ring(4.75,0.012),h.ring(4.78,0.028)]), skinL); add(loft([h.ring(4.78,0.028),h.ring(4.92,0.04),h.ring(5.1,0.05)], {inward:true, cap1:true}), darkM);
  for(let k=0;k<5;k++) add(box(0.012,0.012,0.2,0), steel, X(4.84), 2.1+k*0.08, 0.44*sd); for(let k=0;k<3;k++) add(box(0.012,0.42,0.012,0), steel, X(4.84), 2.26, (0.38+k*0.07)*sd); return h; });

// ================= STUB WINGS AND WEAPONS =================
const WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,1.52,0.4*sd), B:V3(0,0,sd), C:V3(0,1,0), n:6, le:[[0,4.5],[1.1,4.78],[1.175,4.86]], te:[[0,5.72],[1.1,5.56],[1.175,5.5]], th:[[0,0.21],[1.1,0.13],[1.175,0.05]] }));
const tube1 = lathe([[0,-0.004],[0.027,-0.004],[0.033,0.01],[0.033,-0.03]],12), bore = cyl(0.026,0.026,0.012,10), noseR = cyl(0.004,0.02,0.05,10);
const podG = lathe([[0,-0.72],[0.12,-0.72],[0.17,-0.66],[0.19,-0.5],[0.19,0.7],[0.18,0.715],[0,0.715]],28), ringG = lathe([[0.19,-0.02],[0.197,-0.02],[0.197,0.02],[0.19,0.02]],28);
const towG = lathe([[0,-0.74],[0.075,-0.74],[0.092,-0.72],[0.092,0.72],[0.1,0.73],[0.1,0.78],[0.082,0.78],[0.08,0.6],[0,0.6]],22), towCap = lathe([[0,0],[0.079,0.0],[0.07,0.02],[0,0.045]],20), towR = lathe([[0.092,-0.025],[0.102,-0.025],[0.102,0.025],[0.092,0.025]],22);
const misD = M(0x5c5a40, smooth);
[0,1].forEach(i => { const sd = i?-1:1, W = WING[i];
  // inner: 19-tube 70 mm rocket pod
  { const z = 0.83*sd, y = 1.08, x = X(5.0); const g = flat([[0.36,1.46],[0.28,1.26],[-0.34,1.26],[-0.42,1.46]],0.07); add(g, skin, X(5.1),0,z).name = 'pylon'; lay(podG, olive, x,y,z).name = 'rocketPod'; [-0.42,0.02,0.46].forEach(k => lay(ringG, oliveD, x+k,y,z)); [-0.3,0.1].forEach(k => { add(box(0.07,0.05,0.12,0.01), steel, x+k,y+0.195,z); rod(V3(x+k,y+0.23,z-0.1),V3(x+k,y+0.14,z-0.125),0.01,steel,6); rod(V3(x+k,y+0.23,z+0.1),V3(x+k,y+0.14,z+0.125),0.01,steel,6); add(box(0.03,0.025,0.21,0.004), steel, x+k,y+0.23,z); });
    const H = [[0,0]]; for(let k=0;k<6;k++){ const a = k*PI/3; H.push([Math.cos(a)*0.068,Math.sin(a)*0.068]); } for(let k=0;k<12;k++){ const a = k*PI/6+0.26; H.push([Math.cos(a)*0.133,Math.sin(a)*0.133]); }
    H.forEach(([a,b]) => { lay(tube1, steel, x+0.722,y+a,z+b); lay(bore, darkM, x+0.716,y+a,z+b); lay(noseR, misD, x+0.73,y+a,z+b); }); lay(cyl(0.11,0.11,0.02,20), darkM, x-0.72,y,z); }
  // outer: four TOW tubes, two over two, in their clamp frames
  { const z = 1.38*sd, x = X(4.98), y = 1.12; const g = flat([[0.34,1.48],[0.3,1.36],[-0.36,1.36],[-0.42,1.48]],0.09); add(g, skin, X(5.12),0,z).name = 'pylon'; add(box(0.86,0.06,0.16,0.012), oliveD, x-0.08,y+0.235,z); add(box(1.0,0.4,0.03,0.006), oliveD, x-0.05,y,z); add(box(1.0,0.03,0.4,0.006), oliveD, x-0.05,y,z);
    [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b],n) => { const yy = y+a*0.107, zz = z+b*0.107; lay(towG, olive, x,yy,zz).name = 'towTube'; lay(towCap, misD, x+0.62,yy,zz); [-0.5,-0.05,0.42].forEach(k => lay(towR, oliveD, x+k,yy,zz)); lay(cyl(0.062,0.062,0.02,16), darkM, x-0.74,yy,zz); add(box(0.12,0.03,0.05,0.006), steel, x-0.55,yy+a*0.1,zz); });
    [-0.5,-0.05,0.42].forEach(k => { add(box(0.05,0.05,0.42,0.008), steel, x+k,y+0.205,z); add(box(0.05,0.03,0.3,0.006), steel, x+k,y-0.205,z); [1,-1].forEach(e => add(box(0.05,0.3,0.025,0.006), steel, x+k,y,z+e*0.21)); }); }
  [W.top,W.bot].forEach(S => { line(S, [[0.72,0.1],[0.72,1.1]], gapM, 0.018); line(S, [[0.28,0.12],[0.28,1.1]]); [0.43,0.86].forEach(b => line(S, [[0.06,b],[0.96,b]])); rivets(S,[0.31,0.15],[0.31,1.08],18,0.008); rivets(S,[0.69,0.15],[0.69,1.08],18,0.008); });
  patch(W.top, rectQ(0.32,0.47,0.68,0.82), skinL); patch(W.top, rectQ(0.3,0.12,0.94,0.4), skinD); band(W.top, 0.98, 0.17);
  { const p = W.pt(0.3,1.17,0), l = add(new THREE.SphereGeometry(0.04,12,8), i?redL:grnL, p.x,p.y,p.z+0.012*sd); l.scale.x = 1.8; } wick(W,0.6,0.1); wick(W,1.05,0.1);
});

// ================= NOSE: stabilised TOW sight, chin gun =================
{ const x = X(0.3), y = 1.2; lay(lathe([[0.2,-0.22],[0.235,-0.1],[0.225,0.02],[0.19,0.07],[0,0.08]],28), skinD, x,y,0);
  add(lathe([[0,-0.26],[0.12,-0.255],[0.215,-0.215],[0.25,-0.14],[0.255,0],[0.25,0.14],[0.215,0.215],[0.12,0.255],[0,0.26]],32), skin, x+0.02,y,0).name = 'sight';
  add(box(0.09,0.31,0.36,0.02), skinD, x+0.23,y+0.01,0); add(box(0.012,0.23,0.17,0), glassD, x+0.277,y+0.02,-0.07); add(box(0.012,0.13,0.1,0), glassD, x+0.277,y+0.065,0.1); lay(cyl(0.035,0.035,0.02,16), glassD, x+0.275,y-0.07,0.1);
  [[0.15,-0.07],[-0.11,-0.07]].forEach(([h,z]) => add(box(0.014,0.016,0.2,0), steel, x+0.278,y+0.0+h,z)); [1,-1].forEach(k => { const c = add(cyl(0.075,0.085,0.03,18), oliveD, x+0.02,y,k*0.255); c.rotation.x = k*PI/2; [0,1,2,3].forEach(j => { const a = j*PI/2+0.7, b = add(cyl(0.01,0.01,0.014,6), steel, x+0.02+Math.cos(a)*0.055,y+Math.sin(a)*0.055,k*0.272); b.rotation.x = PI/2; }); });
  add(new THREE.TorusGeometry(0.255,0.006,5,36), seamM, x+0.02,y+0.13,0).rotation.x = PI/2; add(new THREE.TorusGeometry(0.255,0.006,5,36), seamM, x+0.02,y-0.13,0).rotation.x = PI/2; }
{ const x = X(1.45), y = 0.53; add(lathe([[0.27,0.2],[0.29,0.12],[0.285,0.02],[0.24,-0.02],[0,-0.03]],30), skinD, x,0.66,0).name = 'turretRing'; add(cyl(0.2,0.17,0.1,26), oliveD, x,0.6,0);
  [1,-1].forEach(k => { add(box(0.34,0.22,0.03,0.01), oliveD, x+0.02,y+0.02,k*0.145); const p = add(cyl(0.055,0.055,0.03,16), steel, x+0.05,y,k*0.17); p.rotation.x = PI/2; });
  lay(cyl(0.115,0.125,0.4,20), darkM, x-0.03,y,0); lay(cyl(0.13,0.13,0.05,20), steel, x+0.14,y,0); add(box(0.24,0.12,0.16,0.012), steel, x-0.24,y+0.02,0); lay(cyl(0.085,0.1,0.16,18), steel, x+0.24,y,0);
  // three 20 mm barrels, clamped together
  [0,1,2].forEach(k => { const a = k*2*PI/3+PI/2, dy = Math.sin(a)*0.042, dz = Math.cos(a)*0.042; lay(cyl(0.017,0.021,1.2,12), darkM, x+0.9,y+dy,dz).name = 'gunBarrel'; lay(cyl(0.022,0.022,0.09,12), darkM, x+1.485,y+dy,dz); lay(cyl(0.011,0.011,0.008,10), nozD, x+1.532,y+dy,dz); });
  [0.42,0.85,1.36].forEach(k => lay(cyl(0.074,0.074,0.035,20), steel, x+k,y,0)); lay(cyl(0.013,0.013,1.0,8), steel, x+0.85,y,0);
  const A = V3(x-0.12,0.58,0.16), B = V3(x-0.5,0.74,0.2), n = 9; for(let k=0;k<n;k++){ const p = A.clone().lerp(B,k/(n-1)), m = add(box(0.042,0.05,0.1,0.006), k%2?steel:darkM, p.x,p.y,p.z); m.rotation.z = -0.4; } }
// air-data arm on the right canopy frame, pitot on the left nose
{ const p = canS[0].pt(3.92,0.6), q = p.clone().add(V3(0.05,0.1,0.36)); rod(p,q,0.018,oliveD,10,0.014); add(new THREE.SphereGeometry(0.035,14,10), steel, q.x,q.y,q.z); rod(q.clone().add(V3(-0.12,0,0)), q.clone().add(V3(0.2,0,0)), 0.012, steel, 10, 0.007); [0.3,-0.3].forEach(a => { const f = add(box(0.07,0.07,0.006,0), steel, q.x-0.11,q.y+a*0.1,q.z); f.rotation.x = a; }); }
{ const p = fus.SD[1].pt(0.95,1.42), q = p.clone().add(V3(0.03,0.02,-0.07)); rod(p,q,0.011,steel,8); rod(q,q.clone().add(V3(0.28,0,0)),0.009,chrome,8,0.005); }

// ================= FIN, VENTRAL FIN, ELEVATORS =================
const FIN = lifting({ name:'fin', O:V3(XN,1.86,0), B:V3(0,1,0), C:V3(0,0,1), n:9, le:[[0,11.45],[0.25,12.05],[1.2,12.82],[1.32,13.0]], te:[[0,13.12],[1.2,13.6],[1.32,13.55]], th:[[0,0.25],[0.4,0.19],[1.2,0.13],[1.32,0.05]] });
const VEN = lifting({ name:'ventral', O:V3(XN,1.95,0), B:V3(0,-1,0), C:V3(0,0,1), n:4, le:[[0,12.1],[0.42,12.45],[0.5,12.58]], te:[[0,13.15],[0.42,13.05],[0.5,12.98]], th:[[0,0.16],[0.42,0.1],[0.5,0.05]] });
[FIN.top,FIN.bot].forEach(S => { line(S, [[0.22,0.3],[0.22,1.2]]); line(S, [[0.78,0.28],[0.78,1.2]], gapM, 0.018); [0.42,0.82,1.14].forEach(b => { line(S, [[0.06,b],[0.97,b]]); rivets(S,[0.24,b+0.035],[0.74,b+0.035],11,0.008); }); patch(S, rectQ(0.26,0.85,0.74,1.11), skinL); rivets(S,[0.25,0.35],[0.25,1.16],14,0.008); rivets(S,[0.75,0.35],[0.75,1.16],14,0.008); band(S, 0.6, 0.22); line(S, [[0.4,1.23],[0.75,1.23]], slime, 0.035); }); [0.5,0.9,1.2].forEach(b => wick(FIN,b,0.12));
[VEN.top,VEN.bot].forEach(S => { line(S, [[0.12,0.26],[0.95,0.26]]); rivets(S,[0.16,0.3],[0.9,0.3],10,0.008); });
rod(V3(X(12.75),1.52,0), V3(X(13.2),1.14,0), 0.024, steel, 12, 0.018).name = 'tailSkid'; rod(V3(X(13.18),1.155,0), V3(X(13.4),1.12,0), 0.02, steel, 10);
const TP = [1,-1].map(sd => lifting({ name:'elevator', O:V3(XN,1.76,0), B:V3(0,0,sd), C:V3(0,1,0), n:5, le:[[0.05,9.92],[1.0,10.02],[1.07,10.1]], te:[[0.05,10.72],[1.0,10.68],[1.07,10.62]], th:[[0.05,0.12],[1.0,0.08],[1.07,0.03]] }));
TP.forEach(W => { [W.top,W.bot].forEach(S => { line(S, [[0.7,0.28],[0.7,1.0]], gapM, 0.015); line(S, [[0.05,0.6],[0.96,0.6]]); rivets(S,[0.2,0.32],[0.2,1.0],13,0.008); rivets(S,[0.66,0.32],[0.66,1.0],13,0.008); }); band(W.top, 0.87, 0.17); wick(W,0.7,0.1); wick(W,1.0,0.1); });

// ================= MAIN ROTOR: two wide blades on a flat door-hinge hub =================
const RT=group(1.75,3.56,0);
RT.userData.part='rotor'; RT.name = 'rotor';
{ const H = RT, o = {R:6.705, th:0.082, twist:0.1, droop:0.24, chord:[[0.95,0.5],[1.35,0.7],[5.7,0.7],[6.705,0.32]], sweep:[[0.95,0],[5.7,0],[6.705,0.06]]}, A = (g,m,x,y,z,p=H) => add(g,m,x,y,z,p), mast = 0.82;
  A(cyl(0.07,0.085,mast,22), steel, 0,-mast/2,0); A(cyl(0.12,0.12,0.2,24), hubM, 0,0.02,0); A(cyl(0.085,0.105,0.09,20), steel, 0,0.155,0); A(cyl(0.05,0.05,0.07,6), steel, 0,0.225,0); A(lathe([[0.1,-0.24],[0.15,-0.22],[0.15,-0.16],[0.1,-0.12]],24), steel, 0,0,0);
  const ys = -mast+0.18; A(cyl(0.23,0.23,0.035,26), hubM, 0,ys,0); A(cyl(0.15,0.15,0.09,22), steel, 0,ys+0.02,0); A(cyl(0.12,0.12,0.12,20), hubM, 0,-0.4,0);
  const plan = (P, h) => loft(P.map(([x,w,k]) => Array.from({length:20},(_,i) => { const a = 2*PI*i/20, r = rr(a,5); return V3(x, h*(k||1)*r*Math.cos(a), w*r*Math.sin(a)); })), {cap0:true,cap1:true});
  const yoke = plan([[-0.02,0.14],[0.2,0.16],[0.34,0.25],[0.7,0.27]],0.038), grip = plan([[0.42,0.2,0.8],[0.5,0.24],[0.9,0.26],[1.1,0.25],[1.42,0.17,0.62]],0.062), B0 = bladeGeo(o,0.95,o.R), LE = bladeGeo({...o, chord:o.chord.map(p => [p[0],p[1]*0.12]), sweep:o.sweep.map(p => [p[0],p[1]-plin(o.chord)(p[0])*0.265])},1.5,o.R-0.05,0.002), T1 = bladeGeo(o,o.R-0.55,o.R-0.43,0.0025), T2 = bladeGeo(o,o.R-0.12,o.R-0.02,0.0025), joints = [0.3,0.5,0.7,0.85].map(f => bladeGeo(o,o.R*f,o.R*f+0.018,0.0022)), dbl = bladeGeo(o,1.4,1.95,0.004);
  const bolt = cyl(0.016,0.016,0.03,6), big = cyl(0.04,0.04,0.17,14);
  [0,1].forEach(b => { const J = group(0,0,0,H); J.rotation.y = (24+b*180)*PI/180;
    A(yoke, hubM, 0,0,0,J); A(grip, steel, 0,0,0,J); A(B0, bladeM, 0,0,0,J).name = 'blade'; A(dbl, bladeM, 0,0,0,J); A(LE, edgeM, 0,0,0,J); A(T1, tipM, 0,0,0,J); A(T2, tipM, 0,0,0,J); joints.forEach(g => A(g, seamM, 0,0,0,J));
    A(big, steel, 1.05,0,0,J); A(cyl(0.055,0.055,0.13,14), hubM, 1.05,0,0,J); [0.52,0.64,0.76,0.88].forEach(x => [-0.19,0.19].forEach(z => A(bolt, steel, x,0.066,z,J))); [0.24,0.34].forEach(x => [-0.1,0.1].forEach(z => A(bolt, steel, x,0.045,z,J)));
    rod(V3(0.58,0,0.27), V3(1.5,-0.012,0.43), 0.02, steel, 10, 0.02, J).name = 'dragBrace'; A(box(0.1,0.07,0.09,0.012), steel, 0.6,0,0.25,J); A(box(0.12,0.06,0.1,0.012), steel, 1.48,-0.012,0.42,J); rod(V3(0.95,-0.004,0.335), V3(1.15,-0.008,0.37), 0.03, chrome, 10, 0.03, J);
    A(box(0.16,0.055,0.22,0.012), steel, 0.5,-0.01,-0.3,J); const p = V3(0.46,-0.02,-0.38), q = V3(0.17,ys+0.02,-0.16); rod(q,p,0.017,steel,10,0.017,J); rod(q.clone().lerp(p,0.3),q.clone().lerp(p,0.72),0.026,chrome,10,0.026,J); [p,q].forEach(v => A(new THREE.SphereGeometry(0.03,12,8), steel, v.x,v.y,v.z,J));
    A(box(0.5,0.008,0.07,0), bladeM, 4.6,-o.droop*Math.pow(4.6/o.R,2)+0.001,0.505,J); });
  rod(V3(0.09,-0.4,0), V3(0.2,-0.52,0), 0.016, steel, 8, 0.016, H); rod(V3(0.2,-0.52,0), V3(0.18,ys+0.02,0), 0.016, steel, 8, 0.016, H); }
rotorBase(1.75, 3.56, 0.86, 0.82, 2.78);

// ================= TAIL ROTOR on the right of the fin =================
{ const g = add(cyl(0.115,0.14,0.24,20), skinD, -6.45,2.80,0.12); g.rotation.x = PI/2; g.name = 'gearbox'; const c = add(new THREE.SphereGeometry(0.14,18,12), skinD, -6.45,2.80,-0.02); c.scale.z = 0.95; for(let k=0;k<8;k++){ const a = k*PI/4, b = add(cyl(0.012,0.012,0.02,6), steel, -6.45+Math.cos(a)*0.108,2.80+Math.sin(a)*0.108,0.245); b.rotation.x = PI/2; } }
const TR1=group(-6.45,2.80,0.36);
TR1.userData.part='tail'; TR1.name = 'tail';
{ const o = {R:1.295, th:0.032, twist:0.1, droop:0, chord:[[0.24,0.2],[0.4,0.29],[1.295,0.29]], sweep:[[0,0],[1.295,0]]}, bg = bladeGeo(o,0.24,1.295), t1 = bladeGeo(o,1.13,1.22,0.002), le = bladeGeo({...o,chord:[[0.24,0.03],[0.4,0.034],[1.295,0.034]],sweep:[[0,-0.075],[1.295,-0.075]]},0.45,1.1,0.003), sh = add(cyl(0.045,0.05,0.24,16), steel, 0,0,-0.03,TR1); sh.rotation.x = PI/2;
  const h = add(cyl(0.08,0.08,0.07,20), hubM, 0,0,0,TR1); h.rotation.x = PI/2; const e = add(cyl(0.028,0.045,0.07,14), steel, 0,0,0.07,TR1); e.rotation.x = PI/2; const xh = add(cyl(0.025,0.025,0.16,10), steel, 0,0,0.1,TR1); xh.rotation.set(PI/2,0,0);
  [0,1].forEach(b => { const J = group(0,0,0,TR1); J.rotation.z = (118+b*180)*PI/180; const Q = group(0,0,0,J); Q.rotation.x = PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(le, edgeM, 0,0,0,Q); add(box(0.34,0.052,0.13,0.012), steel, 0.2,0,0,Q); [0.26,0.33].forEach(x => [-0.035,0.035].forEach(z => add(cyl(0.012,0.012,0.07,8), steel, x,0,z,Q))); rod(V3(0.02,0.07,0.16),V3(0.24,0.1,0.05),0.01,steel,6,0.01,J); }); }

// ================= SKIDS =================
[1,-1].forEach(sd => { const z = 1.03*sd, g = tubeOn([V3(X(5.95),0.06,z),V3(X(5),0.06,z),V3(X(3.6),0.06,z),V3(X(2.55),0.06,z),V3(X(2.25),0.1,z),V3(X(2.02),0.22,z),V3(X(1.94),0.36,z)],0.045,36,14); add(g, olive, 0,0,0).name = 'skid';
  [[5.95,0.06],[1.94,0.36]].forEach(([s,y]) => add(new THREE.SphereGeometry(0.046,14,10), olive, X(s),y,z)); [2.9,3.75,4.6,5.45].forEach(s => add(box(0.6,0.026,0.07,0.004), steel, X(s),0.013,z)); [3.1,5.35].forEach(s => { lay(cyl(0.06,0.06,0.24,18), oliveD, X(s),0.062,z); [-0.08,0.08].forEach(k => lay(cyl(0.066,0.066,0.025,18), steel, X(s)+k,0.062,z)); });
  // raked cross tubes in streamlined fairings
  [3.1,5.35].forEach(s => { const t = tubeOn([V3(0,0.68,0.2*sd),V3(0,0.66,0.42*sd),V3(0,0.52,0.68*sd),V3(0,0.3,0.9*sd),V3(0,0.08,z)],0.042,24,14); t.scale(1.7,1,1); add(t, olive, X(s),0,0).name = 'crossTube'; });
  add(box(0.2,0.02,0.12,0.006), steel, X(3.6),0.115,z); rod(V3(X(3.6),0.06,z),V3(X(3.6),0.12,z),0.03,steel,8); });

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i], D = dog.SD[i];
  const hoop = (s,a0=0.05,a1=3.1,m=seamM) => line(A, stations(a0,a1,0.17).map(a => [s,a]), m, 0.015);
  hoop(0.68); hoop(1.1,0.3); hoop(2.6,1.35); hoop(4.15,1.3); hoop(5.95,1.2); hoop(7.0,0.9); hoop(7.75,0.3); [8.6,9.7,10.95,11.95].forEach(s => { hoop(s,0.35); rivets(A,[s+0.05,0.5],[s+0.05,1.45],8,0.008); rivets(A,[s+0.05,1.7],[s+0.05,2.8],9,0.008); rivets(A,[s-0.05,1.7],[s-0.05,2.8],9,0.008); });
  const yk = (s,k) => k >= 0 ? lerp(fus.ym(s),fus.yt(s),k) : lerp(fus.ym(s),fus.yb(s),-k), run = (a,b,k,st=0.35) => stations(a,b,st).map(s => [s,yk(s,k)]);
  line(S, run(0.75,7.6,-0.1), seamM, 0.013); rivets(S,[1.2,1.17],[7.4,1.4],70,0.007);
  // nose electronics, ammunition bay, battery, hydraulics, fuel, aft equipment
  hatch(S,0.78,1.02,1.06,1.34,skinD,5); hatch(S,1.18,1.0,1.75,1.4,skinL,9); latch(S,1.3,1.05); latch(S,1.62,1.05); hatch(S,1.84,0.82,2.52,1.14,null,10); latch(S,2.0,0.87); latch(S,2.38,0.87); hatch(S,1.84,1.26,2.52,1.46,skinL,10); hatch(S,2.7,0.8,3.4,1.12,skinD,10); hatch(S,2.72,1.28,3.38,1.55,null,10); hatch(S,3.5,0.8,4.08,1.55,skinL,9); latch(S,3.6,0.9); latch(S,3.6,1.45);
  hatch(S,4.25,0.8,4.95,1.22,null,10); hatch(S,5.1,0.8,5.85,1.22,skinL,10); hatch(S,6.05,1.0,6.85,1.4,skinD,10); latch(S,6.2,1.06); latch(S,6.7,1.06); hatch(S,6.05,1.52,6.88,1.82,skinL,10); hatch(S,7.1,1.35,7.65,1.75,null,8);
  stick(cyl(0.075,0.075,0.012,20), skinD, S, 5.98,1.74, 0.006); stick(cyl(0.05,0.05,0.012,16), steel, S, 5.98,1.74, 0.012); vent(S,4.6,1.78,0.32,0.12,6); vent(S,6.45,0.92,0.3,0.1,6);
  [[2.2,0.74],[3.15,0.72],[3.3,1.62]].forEach(([s,y]) => { stick(box(0.2,0.01,0.07,0), gapM, S, s,y, 0.004, F0); stick(box(0.18,0.02,0.02,0.004), steel, S, s,y+0.025, 0.012, F0); });
  flares(S,8.95,1.52,6,3); stick(cyl(0.05,0.065,0.05,16), skinD, S, 11.4,1.7, 0.02); stick(new THREE.SphereGeometry(0.036,14,10), glassD, S, 11.4,1.7, 0.045); stick(cyl(0.045,0.06,0.05,16), skinD, S, 0.9,1.0, 0.02); stick(new THREE.SphereGeometry(0.032,14,10), glassD, S, 0.9,1.0, 0.045);
  // cowl doors, latches, screens
  hatch(D,4.02,2.05,4.62,2.42,skinL,8); hatch(D,5.4,2.6,6.15,2.7,skinD,9); [4.75,5.95,6.85].forEach(s => line(dog.A[i], stations(0.03,1.5,0.15).map(a => [s,a]), seamM, 0.015)); line(dog.A[i], [[4.8,0.42],[6.85,0.42]], gapM, 0.015); hinges(dog.A[i], [[5.05,0.4],[5.55,0.4],[6.2,0.4],[6.65,0.4]]); latch(D,4.12,2.1); latch(D,4.5,2.1); rivets(dog.A[i],[4.85,0.36],[6.8,0.36],30,0.008); vent(D,6.45,2.05,0.42,0.18,7); vent(D,4.3,2.52,0.3,0.1,5);
  line(NAC[i].A[i], stations(0.1,2.9,0.2).map(a => [5.12,a]), seamM, 0.014); hatch(NAC[i].SD[i],5.22,2.12,5.9,2.4,skinL,9);
  // team stripe: one slim run along the boom to the fin
  line(S, run(7.95,12.2,0.3,0.25), team, 0.1, 0.01, 0.12); line(S, run(10.5,11.1,-0.35), slime, 0.035, 0.01); line(S, [[2.75,1.2],[3.3,1.2]], slime, 0.035, 0.01);
  rivets(cov.SD[i],[7.7,1.955],[12.2,2.045],36,0.008); [8.4,9.3,10.2,11.1].forEach(s => line(cov.A[i], [[s,0.02],[s,0.8],[s,1.4]], gapM, 0.018));
  rod(S.pt(7.9,1.75), S.pt(9.9,1.8).add(V3(0,0,0.03*sd)), 0.006, gapM, 5); });
const Dt = dog.TP, Bb = fus.BT;
panel(Dt,5.5,-0.2,6.2,0.2,team); rivets(Dt,[5.54,-0.17],[6.16,-0.17],12,0.008); rivets(Dt,[5.54,0.17],[6.16,0.17],12,0.008); vent(Dt,7.0,0,0.36,0.3,7);
beacon(cov.TP,8.7,0,redL,0.045); aerial(cov.TP,9.6,0,0.24,0.26); aerial(cov.TP,11.4,0,0.16,0.22);
// laser spot tracker ahead of the mast
{ const p = Dt.pt(4.08,0); lay(lathe([[0,-0.2],[0.09,-0.16],[0.115,-0.05],[0.11,0.08],[0.075,0.15]],22), skinD, p.x+0.04,p.y+0.05,0); lay(new THREE.SphereGeometry(0.076,18,12), glassD, p.x+0.18,p.y+0.05,0); }
[[1.95,2.9],[3.4,4.4],[4.55,5.2],[5.5,6.3]].forEach(([a,b]) => { panel(Bb,a,-0.24,b,0.24); rivets(Bb,[a+0.04,-0.2],[b-0.04,-0.2],10,0.008); rivets(Bb,[a+0.04,0.2],[b-0.04,0.2],10,0.008); }); beacon(Bb,6.5,0,redL,0.045); aerial(Bb,7.4,0,0.18,0.24); aerial(Bb,9.2,0,0.16,0.22);
{ const p = Bb.pt(2.45,0.18); add(cyl(0.085,0.095,0.06,18), skinD, p.x,p.y-0.02,0.18); add(cyl(0.07,0.07,0.02,18), lamp, p.x,p.y-0.055,0.18); }
// wire cutters over and under the cockpit
{ const p = canT.pt(3.05,0); add(flat([[0.02,-0.03],[-0.24,-0.03],[-0.03,0.15],[0.01,0.14]]), skinD, p.x+0.05,p.y,0); const q = Bb.pt(1.95,0); add(flat([[-0.16,0.03],[0.14,0.03],[0.02,-0.2],[-0.02,-0.2]]), skinD, q.x,q.y,0); }
{ const p = FIN.pt(0.96,1.26,0); add(new THREE.SphereGeometry(0.032,12,8), lamp, p.x+0.02,p.y,p.z); const q = FIN.pt(0.4,1.3,0); rod(q, q.clone().add(V3(-0.06,0.22,0)), 0.008, gapM, 6, 0.004); }
CAMO.project();
}});
