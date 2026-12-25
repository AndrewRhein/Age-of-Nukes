// Toufan 2 (AH-1J SeaCobra airframe): 13.6 m fuselage, two-blade 13.4 m rotor, 4.15 m high. s = metres aft of the nose. Nose +X, up +Y, right +Z, metres, ground y = 0.
// ROTOR MAST (0, 0), HUB y 3.92, axis +Y.  TAIL ROTOR HUB (-8.15, 2.86, +0.36), axis along Z, right side.  GUN MUZZLE (5.38, 0.80, 0)
// ROCKET POD MOUTHS (0.72, 1.12, +-0.92)  TOOPHAN BOX MOUTHS (0.62, 1.18, +-1.46)
registerVehicle({ id:'ir-toufan', name:'Toufan 2', nation:'Iran', role:'Attack helicopter', build(K){
const XN = 4.95, X = s => XN - s;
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
  const put = (p,v) => { pos.push(p.x,p.y,p.z); v === undefined ? uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3) : uv.push(p.x, v); };
  // o.wrap: girth measured from the top centre line, so the camouflage runs on round the body
  rings.forEach(r => { let v = []; if(o.wrap){ const h = Mn>>1; v[0] = 0; for(let j=1;j<=h;j++) v[j] = v[j-1]+r[j].distanceTo(r[j-1]); let q = 0; for(let j=Mn-1;j>h;j--){ q -= r[j].distanceTo(r[(j+1)%Mn]); v[j] = q; } }
    r.forEach((p,j) => { put(p,v[j]); if(col[j][0]!==col[j][1]) put(p,v[j]); }); });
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
  const G = geom(pos, uv, idx); G.userData.wrap = !!o.wrap; return G;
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
function patch(S, q, mat, lift=0.008, na=8, nb=5, pw=1){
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
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.0115), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
    for(let j=0;j<6;j++){ const c = Math.cos(j*PI/3)*r, s = Math.sin(j*PI/3)*r; pos.push(P.x+T.x*c+B.x*s, P.y+T.y*c+B.y*s, P.z+T.z*c+B.z*s); uv.push(0,0); }
    for(let j=1;j<5;j++) idx.push(k,k+j,k+j+1); }
  return add(geom(pos,uv,idx), fastM);
}
function rod(a, b, r, mat, seg=10, r2=r, par=root){ const d = b.clone().sub(a), m = add(cyl(r2,r,d.length(),seg), mat, 0,0,0, par); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m; }
function lathe(prof, seg=32){ return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0],p[1])), seg); }
// build in aircraft coordinates, then hand the new parts to a moving group
function into(G, f){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.position.sub(G.position); G.add(m); }); }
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
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.8,r*0.8,0.11,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
function aerial(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
function vent(S, a, b, L, w, n){ stick(box(L,0.012,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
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
  const skin3 = (s0,s1,st,mat,o={}) => { const l = new Set(stations(s0,s1,st)); (o.at||[]).forEach(v => l.add(v)); const m = add(loft([...l].sort((a,b)=>a-b).map(s => ring(s)), {hard:o.hard?[nu/2,nu*1.5]:[], cap0:o.cap0, cap1:o.cap1, wrap:mat===skin}), mat); m.name = o.name||'body'; return m; };
  return {ring, at, wide, A, SD, TP, BT, mesh:skin3, yt, yb, ym, W};
}
// window: glass let into a dark rubber seal with a slim raised frame
function pane(S, q, mat=glassM){ patch(S, q, mat, 0.009, 8, 6); loop(S, q, gapM, 0.022); }
// duct swept along a list of {p, d, w, h}: outer skin, lip, dark bore
function duct(P, mat, n=2.6, wall=0.02, deep=2){
  const rg = (k,g) => { const o = P[k], d = o.d.clone().normalize(), z = V3(0,0,0).crossVectors(d,V3(0,1,0)).normalize(), y = V3(0,0,0).crossVectors(z,d); return Array.from({length:28},(_,i) => { const a = 2*PI*i/28, r = rr(a,n); return o.p.clone().addScaledVector(z,(o.w-g)*r*Math.sin(a)).addScaledVector(y,(o.h-g)*r*Math.cos(a)); }); };
  const L = P.length-1; add(loft(P.map((_,k) => rg(k,0)), {cap0:true}), mat).name = 'duct'; add(loft([rg(L,0),rg(L,wall)]), burnt);
  add(loft(Array.from({length:deep},(_,k) => rg(L-k,wall)), {inward:true, cap1:true}), nozD);
}
// ---------------- rotor blade: thin aerofoil along +X, leading edge -Z, drooping, swept tip ----------------
function bladeGeo(o, r0, r1, grow=0){
  const ch = plin(o.chord), sw = plin(o.sweep), n = Math.max(2,Math.round((r1-r0)/0.3)), rs = new Set(Array.from({length:n+1},(_,i) => lerp(r0,r1,i/n))); o.chord.concat(o.sweep).forEach(p => { if(p[0]>r0 && p[0]<r1) rs.add(p[0]); });
  const pt = (r,t,k) => { const c = ch(r)*(1+grow*4), th = o.th*Math.min(1,0.55+0.45*c/o.chord[1][1])+grow*2, tw = o.twist*(0.5-r/o.R), z = (t-0.3)*c, y = k*th*0.5*foil(t); return V3(r, y-z*tw-o.droop*Math.pow(r/o.R,2), z+sw(r)); };
  return loft([...rs].sort((a,b)=>a-b).map(r => { const p = tL.map(t => pt(r,t,1)); for(let i=tL.length-1;i>=1;i--) p.push(pt(r,tL[i],-1)); return p; }), {hard:[tL.length-1,tL.length], cap0:true, cap1:true});
}
// everything that turns goes into the group H (its origin on the shaft axis, at the hub plate)
function mainRotor(H, o){
  const N = o.n, k = o.k, A = (g,m,x,y,z,p=H) => add(g,m,x,y,z,p), vc = (x,y,z) => V3(x,y,z);
  A(cyl(0.1*k,0.115*k,o.mast,20), steel, 0,-o.mast/2,0); A(lathe([[0,0.1],[0.2,0.1],[0.27,0.07],[0.3,0.04],[0.3,-0.05],[0.24,-0.09],[0,-0.1]].map(p => [p[0]*k,p[1]*k]),30), hubM, 0,0,0);
  A(lathe([[0,0.27],[0.07,0.26],[0.13,0.23],[0.17,0.17],[0.18,0.09]].map(p => [p[0]*k,p[1]*k]),24), skinD, 0,0,0).name = 'hubCap'; A(cyl(0.035*k,0.045*k,0.05,12), steel, 0,0.275*k,0);
  const ys = -o.mast+0.16; A(cyl(0.25*k,0.25*k,0.035,26), hubM, 0,ys,0); A(cyl(0.17*k,0.17*k,0.09,22), steel, 0,ys+0.02,0);
  const bolt = cyl(0.016*k,0.016*k,0.03,6), pin = cyl(0.034*k,0.034*k,0.2*k,12);
  const BG0 = bladeGeo(o, o.root, o.R), LE = bladeGeo({...o, chord:o.chord.map(p => [p[0],p[1]*0.13]), sweep:o.sweep.map((p,i) => [p[0],p[1]-plin(o.chord)(p[0])*0.263])}, o.root+0.5, o.R-0.05, 0.002), T1 = bladeGeo(o, o.R-0.62, o.R-0.5, 0.0025), T2 = bladeGeo(o, o.R-0.12, o.R-0.02, 0.0025);
  const joints = [0.3,0.55,0.78].map(f => bladeGeo(o, o.R*f, o.R*f+0.018, 0.0022)), tab = box(0.5,0.008,0.07,0);
  const cuff = loft([[0.3,0.075,0.07],[0.42,0.1,0.082],[0.62,0.11,0.082],[0.8,0.13,0.066],[1.0,0.17,0.045]].map(([x,w,h]) => Array.from({length:20},(_,i) => { const a = 2*PI*i/20, r = rr(a,3); return vc(x*k,h*k*r*Math.cos(a),w*k*r*Math.sin(a)-0.02*k); })), {cap0:true,cap1:true});
  const damp = cyl(0.036*k,0.036*k,0.34*k,12), dampR = cyl(0.016*k,0.016*k,0.2*k,8);
  for(let b=0;b<N;b++){
    const an = (o.a0+b*360/N)*PI/180, c = Math.cos(an), s = Math.sin(an), J = group(0,0,0,H); J.rotation.y = an;
    A(BG0, bladeM, 0,0,0, J).name = 'blade'; A(LE, edgeM, 0,0,0, J); A(T1, tipM, 0,0,0, J); A(T2, tipM, 0,0,0, J); joints.forEach(g => A(g, seamM, 0,0,0, J));
    const rt = o.R*0.72; A(tab, bladeM, rt, -o.droop*Math.pow(rt/o.R,2)+0.7*plin(o.chord)(rt)*o.twist*0.22, 0.7*plin(o.chord)(rt)+0.02, J);
    A(box(0.3*k,0.075*k,0.15*k,0.012), steel, 0.27*k,0,0, J); A(cuff, hubM, 0,0,0, J); A(pin, steel, 0.4*k,0,0, J);
    [0.86,0.96].forEach(x => [-0.07,0.05].forEach(z => A(bolt, steel, x*k,0.052*k,z*k, J)));
    [[0.2,0.07],[0.2,-0.07]].forEach(([x,z]) => A(bolt, steel, x*k,0.075*k,z*k, J));
    const d = A(damp, darkM, 0.42*k,0.03*k,0.17*k, J); d.rotation.set(0,0.12,PI/2); const e = A(dampR, chrome, 0.2*k,0.03*k,0.15*k, J); e.rotation.set(0,0.12,PI/2); A(box(0.07*k,0.06*k,0.14*k,0.01), steel, 0.6*k,0.02*k,0.13*k, J);
    A(box(0.12*k,0.05*k,0.16*k,0.01), steel, 0.5*k,-0.02*k,-0.16*k, J); const q0 = vc(0.24*k,ys+0.01,-0.09*k), q1 = vc(0.5*k,-0.03*k,-0.22*k); rod(q0,q1,0.014*k,steel,8,0.014*k,J); rod(q0.clone().lerp(q1,0.3),q0.clone().lerp(q1,0.7),0.022*k,chrome,8,0.022*k,J);
  }
  rod(vc(0.1*k,-o.mast*0.32,0), vc(0.2*k,-o.mast*0.5,0), 0.016*k, steel, 8, 0.016*k, H); rod(vc(0.2*k,-o.mast*0.5,0), vc(0.19*k,ys+0.02,0), 0.016*k, steel, 8, 0.016*k, H);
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
function lay(g, mat, x, y, z){ const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; }     // lathe axis to +X
const latheX = (prof, seg, mat, x=0, y=0, z=0) => lay(lathe(prof.map(([a,r]) => [Math.max(0,r),a]), seg), mat, x, y, z);
function finG(a, d=0.008){ const g = new THREE.ExtrudeGeometry(new THREE.Shape(a.map(p => new THREE.Vector2(p[0],p[1]))), {depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); return g; }
function tubeOn(P, r, mat, seg=14, n=16){ return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n, r, seg, false), mat); }
// store pylon hanging from yt to the ejector shoe at yb
function pylon(x, z, L, yt, yb, mat){ const S = new THREE.Shape([[L*0.5,yt+0.05],[L*0.54,lerp(yt,yb,0.45)],[L*0.42,yb],[-L*0.44,yb],[-L*0.52,lerp(yt,yb,0.5)],[-L*0.46,yt+0.05]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(S,{depth:0.05,bevelEnabled:true,bevelThickness:0.018,bevelSize:0.014,bevelSegments:2}); g.translate(0,0,-0.025);
  add(g, mat, x, 0, z).name = 'pylon'; add(box(L*0.72,0.035,0.1,0.01), steel, x, yb, z);
  pack(() => { [-0.28,0.28].forEach(k => add(box(0.05,0.035,0.2,0.008), steel, x+k*L, yb-0.015, z)); [1,-1].forEach(e => [-0.36,-0.12,0.12,0.36].forEach(k => { const b = add(cyl(0.012,0.012,0.012,6), steel, x+k*L, lerp(yt,yb,0.4), z+e*0.045); b.rotation.x = PI/2; })); }, 'pylonFit'); }
// main legs and castors share a drawn wheel, one mesh per paint
function wheelP(...a){ pack(() => wheel(...a), 'wheel', 'gear'); }
// UV-26 / ASO-2V block of flare tubes on a skin
function flareP(S, s, y, nx, ny){ pack(() => flares(S, s, y, nx, ny), 'flares'); }
// flat facet between four corners (glass and frames of a flat-plate canopy)
function facet(p, q, r, t, ref){ const N = q.clone().sub(p).cross(t.clone().sub(p)).normalize(); if(N.dot(p.clone().sub(ref)) < 0) N.negate();
  return surface((a,b) => p.clone().lerp(q,a).lerp(t.clone().lerp(r,a),b), () => N); }
// shared metals
const sat = r => ({flatShading:false, roughness:r}), smooth = {flatShading:false};
const glassM = M(0x1b2a30, {flatShading:false, roughness:0.32, metalness:0.2}), glassD = M(0x131c20, {flatShading:false, roughness:0.12, metalness:0.45});
const steel = M(0x4a4d4a, {flatShading:false, roughness:0.55, metalness:0.4}), hubM = M(0x5a5e58, {flatShading:false, roughness:0.6, metalness:0.3}), chrome = M(0xc4c7c6, {flatShading:false, roughness:0.25, metalness:0.7});
const tyreM = M(0x1f1c1a, sat(0.92)), grooveM = M(0x0d0d0d, smooth), darkM = M(0x161816, sat(0.95));
const burnt = M(0x35322e, {flatShading:false, roughness:0.7, metalness:0.35}), nozD = M(0x12110f, sat(0.95));
const redL = M(0xa8281e, sat(0.35)), grnL = M(0x1f7a3c, sat(0.35));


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
    sheet(Q, S, mats[k], 0.0035+0.0015*k); }); }
const onWing = W => (s,b) => [Math.max(0.004, Math.min(0.994, W.f(s,b))), b];
const FA = {0:[[[0.35,0.95],[0.55,1.15],[0.65,0.85],[0.45,0.75],[0.35,0.95]]], 1:[[[0.2,2],[0.4,1.55],[0.5,0.9],[0.52,0]]], 2:[[[0.05,2],[0.25,1.5],[0.35,0.8],[0.38,0]],[[0.17,1.7],[0.4,1.45],[0.75,1.5],[0.95,2]]], 3:[[[0,2],[0.18,1.5],[0.27,0.8],[0.3,0]],[[0.12,1.7],[0.3,1.5],[0.48,1.6],[0.55,1.95]],[[0.55,1.95],[0.62,1.6],[0.8,1.5],[1,2]]], 7:[[[0,2],[0.3,1.1],[0.5,0],[0.7,1.1],[1,2]]], 8:[[[0,0],[0.3,0.9],[0.5,2],[0.7,0.9],[1,0]]], 9:[[[0.72,1.35],[0.3,1.15],[0.12,1.5],[0.3,1.92],[0.6,1.92],[0.72,1.35],[0.78,0]]]};
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => FA[c].forEach(run => line(S, run.map(([x,y]) => [s+ds*(x+i*1.5), b+db*y]), mat, w, 0.0125, 0.1))); }

// ---------------- paint: sand and brown ----------------
const skin = paint('#b8996b', sat(0.76)), skinL = paint('#bfa276', sat(0.76)), skinD = paint('#6d5c44', sat(0.82)), under = paint('#a88d62', sat(0.8)), underD = paint('#5b4e3b', sat(0.82)), camoA = paint('#644a30', sat(0.78));
const seamM = M(0x43392b, sat(0.88)), gapM = M(0x24201a, sat(0.9)), fastM = M(0x645740, smooth);
const white = paint(0x8d7a59, sat(0.7)), whiteD = paint(0x6d5f46, sat(0.75));
const hubD = M(0x3f423e, {flatShading:false, roughness:0.62, metalness:0.3});
const bladeM = M(0x35332e, sat(0.8)), edgeM = M(0x66645e, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0xa08a48, sat(0.8));
const podM = paint(0x6f6a4c, sat(0.75)), boxM = paint(0x5d5c42, sat(0.78)), capM = M(0x4a4631, smooth), numM = M(0x2b2620, sat(0.8)), warm = M(0x7d5f33, sat(0.7));
// large soft brown patches over sand: field above zero is painted
const FB_ = (s,z) => Math.cos(2*PI*((s*0.9+z*0.75)/3.6+1.05*(noise(s/1.9+14.4, z/1.7+7.7, 5.3)-0.5)+0.52))-0.12+0.7*(noise(s/1.3+31, z/1.3+5, 2.2)-0.5);
const hgt = p => p.z+(1.9-p.y)*0.7*Math.sign(p.z||1);
const paintA = (S,s0,s1,a0,a1,ds=0.09,da=0.07) => areas(S, s0, s1, ds, a0, a1, da, (s,a) => [s,a], [(s,a) => FB_(s, hgt(S.pt(s,a)))], [camoA]);
const paintW = (S,W,b0,b1,sd,o=0) => { const T = u => 0.994*Math.pow(Math.max(0,u),1.7), n = Math.ceil((W.te(b0)-W.le(b0))/0.08)+8; areas(S, 0, 1, 1/n, b0, b1, 0.07, (u,b) => [T(u),b], [(u,b) => FB_(lerp(W.le(b),W.te(b),T(u))+o, b*sd)], [camoA]); };

// ================= FUSELAGE: a body barely a metre wide running into a slim boom =================
const fus = hull({
  yt: pchip([[0,1.36],[0.06,1.46],[0.25,1.6],[0.6,1.74],[1.1,1.86],[2,1.98],[3,2.06],[4.3,2.12],[6,2.12],[7.2,2.08],[8.4,2.07],[10.5,2.16],[12.6,2.28],[13.4,2.3]]),
  yb: pchip([[0,1.2],[0.06,1.1],[0.25,1.0],[0.6,0.93],[1.1,0.88],[2,0.84],[4.5,0.82],[5.6,0.88],[6.6,1.06],[7.6,1.3],[8.4,1.42],[10.5,1.6],[12.6,1.78],[13.4,1.95]]),
  ym: pchip([[0,1.28],[1.1,1.42],[4,1.5],[6.5,1.62],[8.4,1.75],[10.5,1.88],[13.4,2.12]]),
  W: pchip([[0,0.1],[0.06,0.19],[0.25,0.29],[0.6,0.38],[1.1,0.44],[2,0.485],[5.5,0.49],[6.6,0.46],[7.6,0.38],[8.4,0.315],[10.5,0.23],[12.6,0.165],[13.4,0.11]]),
  nt: pchip([[0,2.2],[1,2.8],[2,3.4],[6.5,3.4],[8.4,2.6],[13.4,2.3]]), nb: pchip([[0,2.2],[1,2.6],[2,3],[6.5,3],[8.4,2.5],[13.4,2.3]]) });
fus.mesh(0, 13.4, 0.12, skin, {cap0:true, cap1:true, at:[0.02,0.05,0.09,0.15]});
// engine and gearbox housing behind the pilot, twin-engine hump at the back
const cowl = hull({ yt: pchip([[3.95,2.72],[4.3,2.86],[4.9,2.95],[5.8,2.96],[6.7,2.86],[7.4,2.64],[7.9,2.4]]), yb:1.6, ym: pchip([[3.95,2.2],[5,2.3],[7.4,2.2],[7.9,2.1]]), W: pchip([[3.95,0.4],[4.4,0.49],[5.2,0.62],[6.2,0.63],[7.0,0.54],[7.6,0.41],[7.9,0.3]]), nt: pchip([[3.95,3.2],[5,2.6],[7.9,2.4]]), nb:3 });
cowl.mesh(3.95, 7.9, 0.11, skin, {cap0:true, cap1:true, name:'cowl'});
const pyl = hull({ yt: pchip([[4.25,2.95],[4.5,3.14],[4.9,3.26],[5.3,3.24],[5.9,3.1],[6.5,2.9]]), yb:2.6, ym:2.8, W: pchip([[4.25,0.1],[4.5,0.2],[4.95,0.27],[5.5,0.22],[6.5,0.06]]), nt:2.6, nb:3, nu:20 }); pyl.mesh(4.25, 6.5, 0.12, skin, {cap0:true, cap1:true, name:'mastPylon'});
const cov = hull({ yt: s => fus.yt(s)+0.085, yb: s => fus.yt(s)-0.06, ym: s => fus.yt(s)-0.02, W:0.1, nt:2.8, nb:2, nu:16 }); cov.mesh(7.85, 12.1, 0.25, skin, {cap0:true, cap1:true, name:'shaftCover'});

// ================= FLAT-PLATE CANOPY: gunner in front, pilot a step higher behind =================
// station: [s, sill y, sill half-width, shoulder y, shoulder hw, roof y, roof hw]
const CAN = [[0.98,1.8,0.38,1.84,0.33,1.87,0.25],[1.72,1.9,0.455,2.27,0.4,2.42,0.26],[2.55,1.97,0.475,2.38,0.41,2.53,0.27],[2.98,2.0,0.48,2.6,0.41,2.77,0.265],[3.8,2.07,0.48,2.66,0.42,2.83,0.275],[4.25,2.1,0.47,2.62,0.43,2.8,0.3]];
{ const ring = c => { const Q = [[c[5]+0.01,0],[c[5],c[6]],[c[3],c[4]],[c[1],c[2]]]; return [...Q.map(([y,z]) => V3(X(c[0]),y,z)), ...Q.slice(1).reverse().map(([y,z]) => V3(X(c[0]),y,-z))]; };
  const n = CAN.length-1; for(let i=0;i<n;i++) add(loft([0,1,2,3,4,5,6].map(k => ring(CAN[i].map((v,q) => lerp(v,CAN[i+1][q],k/6)))), {hard:[0,1,2,3,4,5,6], cap0:i===0, cap1:i===n-1}), i === n-1 ? skin : skinD).name = 'canopy'; }
const cp = (i,k,sd) => { const c = CAN[i]; return V3(X(c[0]), c[1+k*2], c[2+k*2]*sd); }, mid = V3(X(2.5),1.9,0);
const FL = (i,j,k0,k1,sd) => facet(cp(i,k0,sd), cp(j,k0,sd), cp(j,k1,sd), cp(i,k1,sd), mid), CENTRE = (i,j) => facet(cp(i,2,-1), cp(j,2,-1), cp(j,2,1), cp(i,2,1), mid);
pane(CENTRE(0,1), rectQ(0.07,0.07,0.95,0.93)); pane(CENTRE(1,2), rectQ(0.06,0.09,0.94,0.91)); pane(CENTRE(2,3), rectQ(0.1,0.07,0.92,0.93)); pane(CENTRE(3,4), rectQ(0.06,0.1,0.93,0.9));
[1,-1].forEach((sd,i) => {
  pane(FL(0,1,1,2,sd), [[0.12,0.14],[0.95,0.1],[0.95,0.88],[0.12,0.82]]); pane(FL(0,1,0,1,sd), [[0.22,0.2],[0.94,0.08],[0.94,0.92],[0.28,0.84]]);
  pane(FL(1,2,0,1,sd), rectQ(0.05,0.08,0.95,0.93)); pane(FL(1,2,1,2,sd), rectQ(0.05,0.14,0.95,0.86));
  pane(FL(2,3,0,1,sd), [[0.1,0.08],[0.92,0.08],[0.92,0.92],[0.1,0.9]]); pane(FL(2,3,1,2,sd), rectQ(0.1,0.14,0.92,0.86));
  pane(FL(3,4,0,1,sd), rectQ(0.05,0.08,0.95,0.93)); pane(FL(3,4,1,2,sd), rectQ(0.05,0.14,0.95,0.86));
  const P = FL(1,2,0,1,sd), Q = FL(3,4,0,1,sd);
  pack(() => { [[P,0.02],[P,0.98],[Q,0.02]].forEach(([S,a]) => [0.25,0.75].forEach(b => stick(box(0.05,0.026,0.09,0.006), steel, S, a, b, 0.012, V3(1,0,0)))); stick(box(0.13,0.025,0.03,0.006), steel, P, 0.5, 0.03, 0.018, F0); stick(box(0.13,0.025,0.03,0.006), steel, Q, 0.4, 0.04, 0.018, F0);
    const m = P.pt(0.02,0.85); rod(m, m.clone().add(V3(0.1,0.05,0.13*sd)), 0.008, darkM, 6); add(box(0.025,0.14,0.09,0.008), darkM, m.x+0.1, m.y+0.06, m.z+0.16*sd); }, 'canopyFit');
  [P,Q].forEach(S => { rivets(S, [0.0,0.035],[1,0.035], 14, 0.007); rivets(S, [0.0,0.965],[1,0.965], 14, 0.007); });
});
{ const w = CENTRE(0,1), up = V3(0.03,0.03,0), a = w.pt(0.05,0.5), b = w.pt(0.7,0.34); pack(() => { rod(a.clone().add(up), b.clone().add(up), 0.008, darkM, 6); rod(w.pt(0.42,0.2).add(up), w.pt(0.86,0.48).add(up), 0.007, darkM, 5); add(box(0.06,0.06,0.06,0.01), steel, a.x, a.y+0.02, a.z); }, 'wiper'); }

// ================= NOSE: stabilised sight ball under a short snout =================
pack(() => { const x = X(0.05), y = 1.24; lay(cyl(0.21,0.24,0.14,26), skinD, x-0.02, y, 0); [1,-1].forEach(e => { add(box(0.2,0.26,0.05,0.02), skinD, x+0.15, y-0.01, e*0.235); const q = add(cyl(0.06,0.06,0.03,16), steel, x+0.18, y-0.02, e*0.268); q.rotation.x = PI/2; }); }, 'sightMount');
{ const x = X(-0.16), y = 1.22; const b = add(new THREE.SphereGeometry(0.215,28,20), skinL, x, y, 0); b.name = 'sightBall'; pack(() => { add(box(0.03,0.2,0.2,0.012), skinD, x+0.195, y+0.02, 0); lay(cyl(0.062,0.062,0.02,20), glassD, x+0.212, y+0.055, 0.045); lay(cyl(0.036,0.036,0.02,16), glassD, x+0.212, y+0.06, -0.055); lay(cyl(0.028,0.028,0.02,14), redL, x+0.212, y-0.045, -0.04); [0.085,-0.085].forEach(a => [0.085,-0.085].forEach(b => lay(cyl(0.008,0.008,0.01,6), steel, x+0.212, y+0.02+a, b))); const s = add(new THREE.TorusGeometry(0.217,0.005,5,36), seamM, x, y, 0); s.rotation.y = 0; }, 'sightFace'); }
pack(() => { rod(V3(X(0.35),1.66,0.12), V3(X(-0.55),1.66,0.12), 0.014, steel, 8, 0.008); add(box(0.12,0.05,0.04,0.008), skinD, X(0.42), 1.67, 0.12); }, 'pitot');

// ================= THREE-BARREL 20 mm CHIN GUN =================
{ const x = X(1.22), y = 0.86; add(lathe([[0,-0.27],[0.12,-0.26],[0.22,-0.2],[0.28,-0.09],[0.3,0.03],[0.31,0.12]],28), underD, x, y, 0).name = 'gunRing'; add(new THREE.TorusGeometry(0.306,0.012,6,32), steel, x, y+0.06, 0).rotation.x = PI/2;
  pack(() => { [1,-1].forEach(e => { add(box(0.44,0.2,0.045,0.015), skinD, x+0.22, y-0.05, e*0.115); const q = add(cyl(0.055,0.055,0.03,16), steel, x+0.26, y-0.06, e*0.14); q.rotation.x = PI/2; }); lay(cyl(0.085,0.095,0.34,18), steel, x+0.3, y-0.06, 0); lay(cyl(0.1,0.1,0.05,18), darkM, x+0.44, y-0.06, 0); add(box(0.2,0.1,0.12,0.015), darkM, x+0.14, y-0.16, 0.05); [0,1,2,3,4].forEach(k => add(box(0.05,0.045,0.1,0.004), k%2?steel:darkM, x+0.02-k*0.03, y-0.17+k*0.02, 0.12)); }, 'gun');
  pack(() => { for(let k=0;k<3;k++){ const a = k*2*PI/3+PI/2, b = y-0.06+Math.sin(a)*0.044, c = Math.cos(a)*0.044; lay(cyl(0.017,0.021,1.24,10), darkM, x+1.06, b, c); lay(cyl(0.022,0.022,0.06,10), steel, x+1.63, b, c); lay(cyl(0.011,0.011,0.012,8), nozD, x+1.662, b, c); } [0.66,1.1,1.5].forEach(d => { lay(cyl(0.078,0.078,0.026,18), steel, x+d, y-0.06, 0); }); lay(cyl(0.012,0.012,1.1,6), steel, x+1.0, y-0.06, 0); }, 'gunBarrel'); }

// ================= TWIN ENGINE: side air scoops, paired exhaust pipes =================
[1,-1].forEach((sd,i) => {
  const zc = 0.6*sd, sc = hull({ yt: pchip([[4.66,2.7],[4.76,2.75],[5.2,2.77],[6.0,2.66],[6.5,2.5]]), yb: pchip([[4.66,2.12],[4.76,2.07],[5.2,2.06],[6.0,2.12],[6.5,2.25]]), ym:2.41, W: pchip([[4.66,0.17],[4.76,0.2],[5.2,0.21],[6.0,0.15],[6.5,0.05]]), nt:2.8, nb:2.8, zc, nu:20 }); sc.mesh(4.66, 6.5, 0.12, skin, {cap0:true, cap1:true, name:'scoop'}); paintA(sc.A[i], 4.67, 6.45, 0.05, 2.7);
  pack(() => { const x = X(4.655), S = sc.ring(4.66,0.03), S2 = sc.ring(4.66,0); add(loft([S2.map(p => p.clone().add(V3(0.015,0,0))), S.map(p => p.clone().add(V3(0.015,0,0)))]), skinD); const q = add(cyl(1,1,0.012,22), darkM, x+0.008, 2.41, zc); q.rotation.z = PI/2; q.scale.set(0.3,1,0.155); for(let k=-3;k<=3;k++) add(box(0.02,0.56-Math.abs(k)*0.05,0.008,0), steel, x+0.018, 2.41, zc+k*0.042); [-0.18,-0.06,0.06,0.18].forEach(k => add(box(0.02,0.008,0.3,0), steel, x+0.02, 2.41+k, zc)); }, 'intake');
  duct([{p:V3(X(7.2),2.5,0.21*sd),d:V3(-1,0.1,0.02*sd),w:0.2,h:0.2},{p:V3(X(7.75),2.6,0.24*sd),d:V3(-1,0.28,0.12*sd),w:0.2,h:0.2},{p:V3(X(8.05),2.71,0.29*sd),d:V3(-0.93,0.36,0.24*sd),w:0.195,h:0.195},{p:V3(X(8.3),2.82,0.365*sd),d:V3(-0.9,0.4,0.32*sd),w:0.19,h:0.19}], burnt, 2, 0.02, 3);
  pack(() => { [[7.55,2.56,0.225,0.206],[7.95,2.67,0.27,0.203]].forEach(([s,y,z,r]) => { const t = add(new THREE.TorusGeometry(r,0.014,6,26), steel, X(s), y, z*sd); t.rotation.y = PI/2; t.rotation.x = 0; t.rotation.order = 'YXZ'; t.rotation.z = -0.25; }); }, 'exhaustBand');
});

// ================= STUB WINGS: rocket pods inboard, Toophan missile boxes outboard =================
const WY = 1.72, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,WY,0.4*sd), B:V3(0,0,sd), C:V3(0,1,0), n:7, le:[[0,4.62],[1.2,4.82],[1.28,4.9]], te:[[0,5.78],[1.2,5.62],[1.28,5.54]], th:[[0,0.24],[1.2,0.16],[1.28,0.09]], mat:skin }));
function pod70(x, y, z){ pack(() => {
  latheX([[-0.76,0],[-0.76,0.15],[-0.7,0.185],[-0.55,0.2],[0.66,0.2],[0.75,0.193],[0.76,0.18],[0.745,0]], 20, podM, x, y, z);
  [-0.5,-0.18,0.18,0.56].forEach(k => latheX([[k-0.013,0.199],[k-0.013,0.206],[k+0.013,0.206],[k+0.013,0.199]], 20, skinD, x, y, z));
  const H = [[0,0]]; for(let k=0;k<6;k++) H.push([k*PI/3,0.074]); for(let k=0;k<12;k++) H.push([k*PI/6+0.13,0.147]);
  H.forEach(([a,r]) => { const b = y+Math.cos(a)*r, c = z+Math.sin(a)*r; lay(cyl(0.033,0.033,0.012,8), steel, x+0.747, b, c); lay(cyl(0.028,0.028,0.012,8), darkM, x+0.75, b, c); lay(cyl(0.006,0.024,0.06,7), warm, x+0.77, b, c); });
  [-0.24,0.24].forEach(k => { add(box(0.07,0.06,0.05,0.01), steel, x+k, y+0.21, z); [1,-1].forEach(e => rod(V3(x+k,y+0.26,z+e*0.03), V3(x+k,y+0.17,z+e*0.1), 0.01, steel, 6)); });
}, 'rocketPod'); }
// four launch boxes, two over two, each with a hinged front cap; the lower inner one stands open with its missile showing
function toophan(x, y, z, sd){ pack(() => {
  add(box(0.92,0.05,0.42,0.01), steel, x-0.02, y+0.285, z); add(box(1.2,0.03,0.045,0.006), steel, x-0.02, y, z);
  [[0.14,0.12],[0.14,-0.12],[-0.14,0.12],[-0.14,-0.12]].forEach(([a,b]) => { const cy = y+a, cz = z+b; add(box(1.42,0.222,0.222,0.05), boxM, x-0.01, cy, cz); [1,-1].forEach(e => { add(box(1.2,0.02,0.012,0), skinD, x, cy+e*0.055, cz+Math.sign(b)*0.113); }); latheX([[0.69,0.113],[0.72,0.113],[0.72,0.1],[0.705,0]], 18, skinD, x, cy, cz); [-0.42,-0.05,0.34].forEach(k => add(box(0.05,0.236,0.236,0.02), skinD, x+k, cy, cz)); lay(cyl(0.092,0.092,0.012,18), darkM, x+0.706, cy, cz); lay(cyl(0.062,0.074,0.05,16), warm, x+0.735, cy, cz); lay(cyl(0.02,0.03,0.06,10), steel, x+0.785, cy, cz); lay(cyl(0.07,0.07,0.02,16), capM, x-0.725, cy, cz); });
  [0.3,-0.3].forEach(k => [1,-1].forEach(e => rod(V3(x+k,y+0.27,z+e*0.19), V3(x+k,y-0.24,z+e*0.245), 0.011, steel, 6))); add(box(0.1,0.12,0.12,0.012), darkM, x-0.45, y+0.33, z); }, 'toophanBox'); }
[0,1].forEach(i => { const sd = i?-1:1, W = WING[i], x0 = X(5.2);
  { const z = 0.92*sd; pylon(x0, z, 0.72, WY-0.09, 1.38, skinL); pod70(x0+0.2, 1.12, z); } { const z = 1.46*sd; pylon(x0, z, 0.72, WY-0.07, 1.5, skinL); toophan(x0+0.1, 1.18, z, sd); }
  { const p = V3(x0+0.18, WY, 1.7*sd); add(box(0.09,0.05,0.05,0.008), skinD, p.x, p.y, p.z-0.02*sd); add(new THREE.SphereGeometry(0.034,10,8), i?redL:grnL, p.x+0.02, p.y+0.035, p.z); }
  paintW(W.top, W, 0.02, 1.27, sd);
  [W.top,W.bot].forEach(S => { line(S, [[0.74,0.12],[0.74,1.2]], gapM, 0.016); line(S, [[0.2,0.12],[0.2,1.2]]); [0.4,0.8].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.23,b+0.05],[0.71,b+0.05], 8, 0.008); }); rivets(S, [0.23,0.2],[0.23,1.18], 14, 0.008); rivets(S, [0.71,0.2],[0.71,1.18], 14, 0.008); }); band(W.top, 1.06, 0.12);
});

// ================= TAIL: swept fin, small tailplanes half way down the boom, two-blade tail rotor on the right =================
const FIN = lifting({ name:'fin', O:V3(XN,2.05,0), B:V3(0,1,0), C:V3(0,0,1), n:12, le:[[-0.12,11.35],[0.12,11.72],[1.34,12.95],[1.48,13.15]], te:[[-0.12,13.5],[0.12,13.42],[1.34,13.68],[1.48,13.58]], th:[[-0.12,0.3],[0.12,0.26],[1.34,0.17],[1.48,0.08]] });
const TH = V3(-8.15,2.86,0.36);
[FIN.top,FIN.bot].forEach((S,n) => { paintW(S, FIN, 0, 1.47, 1, n?3.2:0.9); line(S, [[0.68,0.2],[0.68,1.32]], gapM, 0.018); line(S, [[0.2,0.2],[0.2,1.32]]); [0.32,0.66,1.0].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.22,b+0.05],[0.64,b+0.05], 11, 0.008); }); rivets(S, [0.23,0.2],[0.23,1.28], 16, 0.008); rivets(S, [0.63,0.2],[0.63,1.28], 16, 0.008); band(S, 1.27, 0.1); });
[0.5,0.9,1.3].forEach(b => wick(FIN,b,0.12)); { const q = FIN.pt(1,0.55,0); add(new THREE.SphereGeometry(0.032,10,8), lamp, q.x, q.y, 0); }
{ const a = FIN.pt(0.03,0.1,0), b = V3(TH.x+0.12,TH.y-0.05,0); rod(a,b,0.075,skinL,14,0.062).name = 'shaftCover'; pack(() => { add(new THREE.SphereGeometry(0.14,16,12), skinD, a.x+0.03, a.y, 0).scale.set(1.5,1,1); [0.25,0.6].forEach(t => { const p = a.clone().lerp(b,t), d = b.clone().sub(a).normalize(), r = add(cyl(0.08,0.08,0.018,14), skinD, p.x, p.y, 0); r.quaternion.setFromUnitVectors(V3(0,1,0), d); }); }, 'shaftFit'); }
[1,-1].forEach((sd,i) => { const W = lifting({ name:'stabilizer', O:V3(XN,1.9,0.15*sd), B:V3(0,0,sd), C:V3(0,1,0), n:7, le:[[0,9.55],[0.9,9.75],[0.96,9.82]], te:[[0,10.35],[0.9,10.28],[0.96,10.22]], th:[[0,0.1],[0.9,0.06],[0.96,0.03]] }); paintW(W.top, W, 0.02, 0.95, sd, 1.1);
  [W.top,W.bot].forEach(S => { line(S, [[0.68,0.1],[0.68,0.9]], gapM, 0.016); [0.3,0.6].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.2,b+0.04],[0.63,b+0.04], 7, 0.008); }); rivets(S, [0.2,0.12],[0.2,0.88], 12, 0.008); }); wick(W,0.7,0.09); });
pack(() => { rod(V3(X(13.0),1.95,0), V3(X(13.75),1.52,0), 0.024, steel, 10); rod(V3(X(13.35),2.0,0), V3(X(13.55),1.64,0), 0.016, steel, 8); add(new THREE.SphereGeometry(0.04,10,8), steel, X(13.76), 1.515, 0); }, 'tailSkid');
pack(() => { const a = add(lathe([[0.15,0],[0.15,0.1],[0.12,0.17],[0.08,0.24],[0,0.25]],18), skinD, TH.x,TH.y,0.03); a.rotation.x = PI/2; const b = add(cyl(0.04,0.045,0.14,14), steel, TH.x,TH.y,0.28); b.rotation.x = PI/2; for(let k=0;k<8;k++){ const q = k*PI/4, m = add(cyl(0.01,0.01,0.03,6), steel, TH.x+Math.cos(q)*0.13,TH.y+Math.sin(q)*0.13,0.13); m.rotation.x = PI/2; } }, 'tailGearbox');
const TR = group(TH.x,TH.y,TH.z); TR.userData.part = 'tail'; TR.name = 'tail';
{ const o = {R:1.3, th:0.034, twist:0.05, droop:0, chord:[[0.24,0.2],[0.36,0.29],[1.3,0.29]], sweep:[[0,0],[1.3,0]]}, bg = bladeGeo(o,0.24,1.3), t1 = bladeGeo(o,1.18,1.28,0.004), le = bladeGeo({...o, chord:o.chord.map(p => [p[0],p[1]*0.15]), sweep:[[0,-0.074],[1.3,-0.074]]},0.45,1.25,0.002);
  const s = add(cyl(0.04,0.04,0.2,14), steel, 0,0,-0.02,TR); s.rotation.x = PI/2; const c = add(cyl(0.04,0.07,0.07,14), steel, 0,0,0.08,TR); c.rotation.x = PI/2; const h = add(cyl(0.1,0.1,0.07,18), hubM, 0,0,0,TR); h.rotation.x = PI/2;
  [0,1].forEach(k => { const J = group(0,0,0,TR); J.rotation.z = 1.02+k*PI; const Q = group(0,0,0,J); Q.rotation.x = -PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(le, edgeM, 0,0,0,Q); add(box(0.3,0.06,0.13,0.012), hubM, 0.15,0,0,Q); add(box(0.12,0.045,0.17,0.01), steel, 0.32,0,-0.01,Q); [0.28,0.36].forEach(x => add(cyl(0.012,0.012,0.06,6), steel, x,0,0.03,Q)); add(cyl(0.01,0.01,0.1,6), steel, 0.2,-0.03,0.09,Q); }); }

// ================= MAIN ROTOR: two very broad blades on a teetering hub =================
const MX = 0, HY = 3.92, RT = group(MX,HY,0); RT.userData.part = 'rotor'; RT.name = 'rotor';
{ const A = (g,m,x,y,z,p=RT) => add(g,m,x,y,z,p), o = {R:6.7, th:0.075, twist:0.1, droop:0.2, chord:[[0.98,0.42],[1.3,0.69],[6.7,0.69]], sweep:[[0.98,0],[6.7,0]]}, L = o.chord.map(p => [p[0],p[1]*0.13]);
  A(cyl(0.085,0.095,0.74,20), steel, 0,-0.37,0); A(cyl(0.12,0.15,0.16,22), hubD, 0,0.0,0); A(lathe([[0,0.2],[0.06,0.19],[0.1,0.14],[0.11,0.06]],20), steel, 0,0.02,0); { const t = A(cyl(0.06,0.06,0.5,14), steel, 0,0.02,0); t.rotation.x = PI/2; } [1,-1].forEach(e => A(box(0.2,0.14,0.07,0.015), hubD, 0,0.02,e*0.22));
  A(cyl(0.24,0.24,0.035,26), hubD, 0,-0.56,0); A(cyl(0.15,0.15,0.09,22), steel, 0,-0.54,0);
  const bg = bladeGeo(o,0.98,6.7), le = bladeGeo({...o, chord:L, sweep:[[0.98,-0.12],[6.7,-0.182]]},1.6,6.66,0.002), t1 = bladeGeo(o,6.05,6.2,0.002), t2 = bladeGeo(o,6.56,6.69,0.002), js = [2.2,3.6,5.0].map(r => bladeGeo(o,r,r+0.018,0.0018)), dbl = [[1.02,1.75,0.0045],[1.02,1.5,0.007]].map(([a,b,g]) => bladeGeo(o,a,b,g));
  for(let b=0;b<2;b++){ const J = group(0,0,0,RT); J.rotation.y = 0.62+b*PI; A(bg, bladeM, 0,0,0,J).name = 'blade'; A(le, edgeM, 0,0,0,J); A(t1, tipM, 0,0,0,J); A(t2, tipM, 0,0,0,J); js.forEach(g => A(g, seamM, 0,0,0,J)); dbl.forEach(g => A(g, edgeM, 0,0,0,J));
    A(box(0.62,0.12,0.3,0.03), hubD, 0.36,0.0,0,J); { const m = A(cyl(0.085,0.1,0.52,18), steel, 0.7,0,0,J); m.rotation.z = PI/2; } A(box(0.3,0.14,0.34,0.03), hubD, 1.0,0,0,J); [0.92,1.08].forEach(x => { A(cyl(0.035,0.035,0.2,12), steel, x,0,0.0,J); });
    [1,-1].forEach(e => { rod(V3(0.42,0.02,e*0.2), V3(1.28,0.0,e*0.2), 0.02, steel, 10, 0.02, J); [0.3,0.5,0.62].forEach(x => A(cyl(0.014,0.014,0.14,6), steel, x,0.0,e*0.115,J)); });
    A(box(0.12,0.06,0.3,0.01), steel, 0.6,-0.02,-0.24,J); rod(V3(0.2,-0.55,-0.12), V3(0.6,-0.04,-0.36), 0.016, steel, 8, 0.016, J); rod(V3(0.3,-0.42,-0.18), V3(0.5,-0.17,-0.3), 0.024, chrome, 8, 0.024, J);
    A(box(0.4,0.008,0.07,0), bladeM, 4.6,-0.09,0.5,J); }
  rod(V3(0.09,-0.2,0), V3(0.18,-0.38,0), 0.015, steel, 8, 0.015, RT); rod(V3(0.18,-0.38,0), V3(0.17,-0.54,0), 0.015, steel, 8, 0.015, RT); }
rotorBase(MX, HY, 0.95, 0.74, 3.25);

// ================= SKIDS =================
pack(() => { [1,-1].forEach(sd => { const z = 1.08*sd; tubeOn([V3(X(1.55),0.42,z),V3(X(1.72),0.2,z),V3(X(2.0),0.075,z),V3(X(2.5),0.048,z),V3(X(4.4),0.048,z),V3(X(6.25),0.048,z)], 0.048, white, 40, 12); [2.6,3.5,4.6,5.5].forEach(s => add(box(0.55,0.03,0.09,0.006), steel, X(s), 0.015, z)); [3.05,5.35].forEach(s => { add(cyl(0.062,0.062,0.16,14), whiteD, X(s), 0.05, z).rotation.z = PI/2; tubeOn([V3(X(s),0.06,z),V3(X(s),0.36,0.98*sd),V3(X(s),0.68,0.74*sd),V3(X(s),0.86,0.4*sd),V3(X(s),0.89,0)], 0.043, white, 20, 12); }); { const c = add(cyl(0.05,0.05,0.02,12), steel, X(6.26), 0.048, z); c.rotation.z = PI/2; } }); }, 'skids');

// ================= FITTINGS =================
{ const c = CENTRE(3,4).pt(0.5,0.5), P = [[0.08,-0.03],[-0.14,-0.03],[0.0,0.22],[0.05,0.21]]; add(finG(P,0.014), steel, c.x, c.y, 0).name = 'cutter'; const r = fus.BT.pt(2.1,0); add(finG([[0.08,0.04],[-0.16,0.04],[0.0,-0.2],[0.05,-0.19]],0.014), steel, r.x, r.y, 0); }
{ const u = fus.BT.pt(2.45,0.15); add(cyl(0.085,0.095,0.06,16), underD, u.x, u.y-0.012, u.z); add(cyl(0.068,0.068,0.015,16), lamp, u.x, u.y-0.046, u.z); }

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i], C = cowl.A[i], hoop = (s,a0=0.05,a1=3.1) => line(A, stations(a0,a1,0.17).map(a => [s,a]), seamM, 0.014);
  paintA(A, 0.03, 13.38, 0.02, 2.55); paintA(C, 3.97, 7.88, 0.02, 1.75); paintA(pyl.A[i], 4.27, 6.48, 0.02, 1.7); paintA(cov.A[i], 7.87, 12.08, 0.02, 1.7, 0.09, 0.2);
  patch(A, rectQ(1.0,2.5,7.6,PI), under, 0.0055, 40, 5);
  hoop(0.42); hoop(1.0,1.2); [2.62,3.6,4.5,6.0].forEach(s => hoop(s,1.35)); hoop(7.0,1.5); [7.9,8.9,9.9,10.9,11.9].forEach(s => { hoop(s,0.35); rivets(A,[s+0.05,0.5],[s+0.05,1.4],7,0.008); rivets(A,[s+0.05,1.7],[s+0.05,2.8],9,0.008); rivets(A,[s-0.05,1.7],[s-0.05,2.8],9,0.008); });
  const yk = (s,k) => k >= 0 ? lerp(fus.ym(s),fus.yt(s),k) : lerp(fus.ym(s),fus.yb(s),-k), run = (a,b,k,st=0.35) => stations(a,b,st).map(s => [s,yk(s,k)]);
  line(S, run(7.0,11.8,0.55), seamM, 0.013); line(S, run(7.0,11.8,-0.6), seamM, 0.013); [0.5,-0.55].forEach(k => rivets(S, [7.2,yk(7.2,k)],[11.7,yk(11.7,k)], 50, 0.007));
  hatch(S, 2.72,1.05,3.5,1.6, null, 11); hatch(S, 3.7,1.05,4.4,1.6, null, 10); hatch(S, 1.15,1.1,1.75,1.55, null, 9); hatch(S, 1.9,1.1,2.5,1.6, null, 9); hatch(S, 4.6,1.02,5.4,1.48, null, 10); hatch(S, 5.6,1.1,6.4,1.55, null, 10); hatch(S, 6.6,1.3,7.3,1.75, null, 9);
  pack(() => { [[2.9,1.1],[3.3,1.1],[3.9,1.1],[4.2,1.1],[1.3,1.15],[1.6,1.15],[2.05,1.15],[2.35,1.15],[4.8,1.07],[5.2,1.07],[5.8,1.15],[6.2,1.15],[6.8,1.35],[7.1,1.35]].forEach(([s,y]) => latch(S,s,y)); hinges(S, [[2.9,1.63],[3.3,1.63],[3.9,1.63],[4.2,1.63]]); [2.2,3.0,3.75].forEach((s,k) => { stick(box(0.2,0.012,0.08,0), gapM, S, s, 1.0, 0.008, F0); stick(box(0.18,0.026,0.022,0.004), steel, S, s, 1.03, 0.02, F0); }); vent(S, 5.95, 1.78, 0.4, 0.14, 7); vent(S, 3.25, 1.78, 0.3, 0.12, 6); }, 'latches');
  // engine doors, louvres
  [4.5,5.3,6.1,6.9].forEach(s => { line(C, stations(0.25,1.6,0.17).map(a => [s,a]), seamM, 0.014); rivets(C, [s+0.05,0.3],[s+0.05,1.5], 13, 0.008); }); line(C, stations(4.1,7.5,0.4).map(s => [s,0.62]), seamM, 0.013); rivets(C, [4.2,0.67],[7.5,0.67], 34, 0.008); panel(C, 6.2,0.75,6.8,1.35); pack(() => { [6.3,6.5,6.7].forEach(s => stick(box(0.07,0.02,0.035,0.004), steel, C, s, 1.3, 0.01, F0)); vent(C, 6.5, 0.4, 0.42, 0.18, 8); vent(C, 5.7, 0.36, 0.36, 0.16, 7); vent(C, 7.2, 0.6, 0.3, 0.2, 6); }, 'cowlFit');
  // warning sensors, flare blocks, number
  [[0.5,1.45],[8.05,1.95]].forEach(([s,y]) => { stick(cyl(0.055,0.068,0.045,14), skinD, S, s, y, 0.014); stick(new THREE.SphereGeometry(0.042,12,8), glassD, S, s, y, 0.032); });
  flareP(S, 8.4, 1.7, 6, 3); number(S, '۳۲۷'.replace(/./g, d => d.charCodeAt(0)-1776), sd > 0 ? 11.8 : 11.02, 1.83, sd > 0 ? -0.18 : 0.18, 0.165, numM, 0.036);
  // one slim team stripe per side
  line(S, run(8.15,10.9,0.18,0.25), team, 0.07, 0.0135, 0.12); line(S, stations(1.2,4.2,0.3).map(s => [s,1.72]), team, 0.055, 0.0135, 0.12);
  rivets(cov.SD[i], [8.0,fus.yt(8.0)+0.01],[12.0,fus.yt(12.0)+0.01], 34, 0.008); [8.6,9.6,10.6,11.4].forEach(s => line(cov.A[i], [[s,0.02],[s,0.8],[s,1.4]], gapM, 0.016)); pack(() => { [8.3,8.9,9.3,9.9,10.3,10.9].forEach(s => stick(box(0.07,0.025,0.03,0.004), steel, cov.A[i], s, 1.35, 0.008, F0)); }, 'coverLatch');
});
{ const m = add(lathe([[0.1,0],[0.1,0.05],[0.075,0.12],[0,0.14]],20), camoA, X(7.4), cowl.yt(7.4)-0.03, 0); m.name = 'jammer'; }
const Tt = cowl.TP, Bb = fus.BT; panel(Tt, 6.62,-0.16,6.95,0.16, team); aerial(cov.TP, 9.1, 0, 0.24, 0.24); aerial(cov.TP, 10.9, 0, 0.18, 0.2); beacon(cov.TP, 10.1, 0, redL, 0.04);
[[2.6,3.4],[3.6,4.4],[4.6,5.4],[5.6,6.4]].forEach(([a,b]) => { panel(Bb, a,-0.24,b,0.24, null); rivets(Bb,[a+0.05,-0.19],[b-0.05,-0.19],10,0.008); rivets(Bb,[a+0.05,0.19],[b-0.05,0.19],10,0.008); }); beacon(Bb, 4.5, 0, redL, 0.04); aerial(Bb, 7.2, 0, 0.16, 0.22); aerial(Bb, 9.2, 0, 0.18, 0.22);
}});
