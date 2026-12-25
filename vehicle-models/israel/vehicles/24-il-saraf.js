// AH-64D Saraf: 15.1 m fuselage, four-blade 14.6 m rotor, 3.68 m to the hub, 4.95 m over the mast radar. s = metres aft of the nose bulkhead. Nose +X, up +Y, right +Z, metres, ground y = 0.
// ROTOR MAST (0.10, 0), HUB y 3.68, axis +Y.  TAIL ROTOR HUB (-9.25, 3.02, -0.44), axis along Z, left side.  GUN MUZZLE (4.79, 0.59, 0)
// ROCKET POD MOUTHS (1.00, 1.10, +-2.18)  HELLFIRE NOSES (0.93, 1.19 and 0.90, +-1.20 and +-1.60)
registerVehicle({ id:'il-saraf', name:'AH-64D Saraf', nation:'Israel', role:'Attack helicopter', build(K){
const XN = 4.7, X = s => XN - s;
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
const SEG = {0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 1:[[0.2,1.6],[0.6,2],[0.6,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }
// ---------------- additions for this pair of helicopters ----------------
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
// ---------------- paint: one dark olive brown ----------------
const skin = paint('#4b4a38', sat(0.8)), skinL = paint('#525140', sat(0.8)), skinD = paint('#3c3b2d', sat(0.84)), under = paint('#474635', sat(0.82)), underD = paint('#3f3e2f', sat(0.8));
const seamM = M(0x1f1e17, sat(0.9)), gapM = M(0x151410, sat(0.9)), fastM = M(0x26251c, smooth);
const white = paint(0x57564a, sat(0.7)), whiteD = paint(0x434238, sat(0.75));
const bladeM = M(0x2f2f2b, sat(0.8)), edgeM = M(0x5d5d59, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0x9a8644, sat(0.8));
const podM = paint(0x4d4c3b, sat(0.75)), capM = M(0x5c5840, smooth), numM = M(0x99978a, sat(0.8)), domeM = paint('#56553f', sat(0.7));

// Hellfire II: 1.63 m long, 178 mm across
function hellfire(x, y, z){ latheX([[-0.815,0],[-0.815,0.06],[-0.79,0.089],[0.52,0.089],[0.62,0.082],[0.7,0.066],[0.765,0.035]], 14, podM, x, y, z); const n = add(new THREE.SphereGeometry(0.062,12,8), glassD, x+0.735, y, z); n.scale.x = 1.1; [0.3,0.5].forEach(k => latheX([[k-0.012,0.088],[k-0.012,0.0915],[k+0.012,0.0915],[k+0.012,0.088]], 14, capM, x, y, z)); lay(cyl(0.05,0.05,0.012,10), darkM, x-0.818, y, z);
  for(let k=0;k<4;k++){ const a = PI/4+k*PI/2; const f = add(finG([[-0.8,0.085],[-0.8,0.155],[-0.66,0.155],[-0.42,0.085]],0.008), skinD, x, y, z); f.rotation.x = a; const g = add(finG([[0.36,0.085],[0.4,0.13],[0.44,0.13],[0.5,0.085]],0.008), skinD, x, y, z); g.rotation.x = a; } }

// ================= FUSELAGE: narrow slab-sided body running into a long boom =================
const fus = hull({
  yt: pchip([[0,1.62],[0.1,1.68],[0.4,1.82],[0.9,1.92],[1.7,2.02],[2.7,2.22],[3.5,2.34],[4.3,2.42],[5.3,2.43],[6.5,2.38],[7.7,2.27],[8.7,2.16],[11.2,2.02],[13.0,1.95],[14.0,1.92]]),
  yb: pchip([[0,1.12],[0.1,1.06],[0.4,0.96],[0.9,0.87],[1.7,0.81],[3.5,0.81],[4.3,0.86],[5.3,0.94],[6.5,1.07],[7.7,1.21],[8.7,1.27],[11.2,1.3],[13.0,1.33],[14.0,1.45]]),
  ym: pchip([[0,1.38],[1.7,1.5],[5.3,1.7],[8.7,1.75],[14.0,1.68]]),
  W: pchip([[0,0.3],[0.1,0.345],[0.4,0.43],[0.9,0.5],[1.7,0.55],[5.3,0.55],[6.5,0.5],[7.7,0.4],[8.7,0.32],[11.2,0.25],[13.0,0.21],[14.0,0.13]]),
  nt: pchip([[0,3.4],[1,4],[6.5,4],[8.7,3.2],[14,2.8]]), nb: pchip([[0,3],[1,3.6],[6.5,3.6],[8.7,3.0],[14,2.6]]) });
fus.mesh(0, 14.0, 0.14, skin, {cap0:true, cap1:true, at:[0.03,0.07,0.2,0.3]});
// transmission deck and the long spine cover over the tail rotor shaft
const cowl = hull({ yt: pchip([[3.55,2.86],[4.0,2.98],[4.6,3.02],[5.6,3.02],[6.5,2.9],[7.3,2.62],[8.0,2.36],[8.4,2.24]]), yb:1.95, ym: pchip([[3.55,2.3],[7,2.3],[8.4,2.1]]), W: pchip([[3.55,0.42],[4.2,0.5],[5.8,0.49],[6.8,0.42],[7.7,0.29],[8.4,0.15]]), nt: pchip([[3.55,3.6],[6.5,3.2],[8.4,2.4]]), nb:2 });
cowl.mesh(3.55, 8.4, 0.13, skin, {cap0:true, cap1:true, name:'cowl'});
const cov = hull({ yt: s => fus.yt(s)+0.09, yb: s => fus.yt(s)-0.06, ym: s => fus.yt(s)-0.02, W:0.12, nt:2.8, nb:2, nu:16 }); cov.mesh(8.25, 12.9, 0.25, skin, {cap0:true, cap1:true, name:'shaftCover'});
// enlarged avionics bays along both sides of the cockpits
const BAY = [1,-1].map(sd => { const h = hull({ yt: pchip([[0.85,1.62],[1.0,1.78],[1.35,1.86],[3.6,1.88],[4.0,1.82],[4.3,1.66]]), yb: pchip([[0.85,1.3],[1.0,1.14],[1.35,1.02],[3.6,1.0],[4.0,1.08],[4.3,1.3]]), ym:1.46, W: pchip([[0.85,0.07],[1.0,0.14],[1.35,0.2],[3.6,0.2],[4.0,0.15],[4.3,0.05]]), nt:4.4, nb:4.4, zc:0.6*sd }); h.mesh(0.85, 4.3, 0.13, skin, {cap0:true, cap1:true, name:'avionicsBay', at:[0.9,1.1,1.2,4.1,4.2]}); return h; });

// ================= FLAT-PLATE CANOPY: gunner in front, pilot stepped up behind =================
// station: [s, sill y, sill half-width, shoulder y, shoulder hw, roof y, roof hw]
const CAN = [[0.66,1.84,0.4,1.92,0.35,1.95,0.27],[1.2,1.92,0.47,2.42,0.4,2.57,0.27],[1.98,2.0,0.5,2.47,0.42,2.62,0.28],[2.5,2.1,0.52,2.82,0.42,2.99,0.28],[3.5,2.2,0.52,2.87,0.43,3.04,0.29],[4.1,2.3,0.5,2.78,0.45,2.96,0.31]];
{ const ring = c => { const R = [[c[5]+0.01,0],[c[5],c[6]],[c[3],c[4]],[c[1],c[2]]]; return [...R.map(([y,z]) => V3(X(c[0]),y,z)), ...R.slice(1).reverse().map(([y,z]) => V3(X(c[0]),y,-z))]; };
  const n = CAN.length-1; for(let i=0;i<n;i++) add(loft([0,1,2,3,4,5,6].map(k => ring(CAN[i].map((v,q) => lerp(v,CAN[i+1][q],k/6)))), {hard:[0,1,2,3,4,5,6], cap0:i===0, cap1:i===n-1}), skin).name = 'canopy'; }
const cp = (i,k,sd) => { const c = CAN[i]; return V3(X(c[0]), c[1+k*2], c[2+k*2]*sd); }, mid = V3(X(2.2),1.9,0);
const FL = (i,j,k0,k1,sd) => facet(cp(i,k0,sd), cp(j,k0,sd), cp(j,k1,sd), cp(i,k1,sd), mid);
const CENTRE = (i,j) => facet(cp(i,2,-1), cp(j,2,-1), cp(j,2,1), cp(i,2,1), mid);
pane(CENTRE(0,1), rectQ(0.07,0.07,0.95,0.93)); pane(CENTRE(1,2), rectQ(0.07,0.09,0.93,0.91)); pane(CENTRE(2,3), rectQ(0.08,0.07,0.93,0.93)); pane(CENTRE(3,4), rectQ(0.06,0.1,0.9,0.9));
[1,-1].forEach((sd,i) => {
  pane(FL(0,1,1,2,sd), [[0.12,0.14],[0.95,0.1],[0.95,0.88],[0.12,0.82]]); pane(FL(0,1,0,1,sd), [[0.24,0.2],[0.94,0.08],[0.94,0.92],[0.3,0.84]]);
  pane(FL(1,2,0,1,sd), rectQ(0.05,0.08,0.95,0.93)); pane(FL(1,2,1,2,sd), rectQ(0.05,0.14,0.95,0.86));
  pane(FL(2,3,0,1,sd), [[0.1,0.08],[0.94,0.08],[0.94,0.92],[0.1,0.9]]); pane(FL(2,3,1,2,sd), rectQ(0.08,0.14,0.94,0.86));
  pane(FL(3,4,0,1,sd), rectQ(0.05,0.08,0.9,0.93)); pane(FL(3,4,1,2,sd), rectQ(0.05,0.14,0.9,0.86));
  const P = FL(1,2,0,1,sd), Q = FL(3,4,0,1,sd);
  pack(() => { [[P,0.02],[P,0.98],[Q,0.02]].forEach(([S,a]) => [0.25,0.75].forEach(b => stick(box(0.05,0.026,0.09,0.006), skinD, S, a, b, 0.012, V3(1,0,0)))); stick(box(0.13,0.025,0.03,0.006), steel, P, 0.5, 0.03, 0.018, F0); stick(box(0.13,0.025,0.03,0.006), steel, Q, 0.4, 0.04, 0.018, F0);
    const m = Q.pt(0.02,0.4); rod(m, m.clone().add(V3(0.08,0.05,0.16*sd)), 0.008, darkM, 6); add(box(0.025,0.15,0.1,0.008), skinD, m.x+0.085, m.y+0.06, m.z+0.19*sd); }, 'canopyFit');
  [P,Q].forEach(S => { rivets(S, [0.0,0.035],[1,0.035], 14, 0.007); rivets(S, [0.0,0.965],[1,0.965], 14, 0.007); });
});
{ const wip = (w) => { const up = V3(0.03,0.03,0), a = w.pt(0.05,0.5), b = w.pt(0.7,0.36); pack(() => { rod(a.clone().add(up), b.clone().add(up), 0.008, darkM, 6); rod(w.pt(0.42,0.22).add(up), w.pt(0.86,0.5).add(up), 0.007, darkM, 5); add(box(0.06,0.06,0.06,0.01), steel, a.x, a.y+0.02, a.z); }, 'wiper'); }; wip(CENTRE(0,1)); wip(CENTRE(2,3)); }

// ================= NOSE SIGHTS: day and night turret, pilot's night eye above =================
pack(() => { const x = 4.78, y = 1.26; lay(cyl(0.3,0.33,0.16,24), skinD, x-0.03, y, 0); add(cyl(0.2,0.2,0.5,22), skinD, x+0.16, y-0.02, 0); add(cyl(0.215,0.215,0.04,22), steel, x+0.16, y+0.2, 0); add(cyl(0.215,0.215,0.04,22), steel, x+0.16, y-0.24, 0); }, 'sightMount');
[[0.235,0.215,0],[-0.235,0.215,1]].forEach(([z,w,k]) => { const x = 4.97, y = 1.24, P = [[-0.19,-0.13],[-0.1,-0.22],[0.14,-0.22],[0.21,-0.16],[0.21,0.15],[0.13,0.22],[-0.08,0.22],[-0.19,0.13]], g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(p[0],p[1]))), {depth:w-0.03, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.02, bevelSegments:2}); g.translate(0,0,-(w-0.03)/2); add(g, skinL, x, y, z).name = 'sight';
  pack(() => { if(k){ add(box(0.03,0.27,0.17,0.008), skinD, x+0.228, y+0.0, z); add(box(0.012,0.22,0.13,0), glassD, x+0.246, y+0.0, z); } else { add(box(0.03,0.13,0.17,0.008), skinD, x+0.228, y+0.08, z); add(box(0.012,0.09,0.13,0), glassD, x+0.246, y+0.08, z); add(box(0.03,0.11,0.12,0.008), skinD, x+0.228, y-0.075, z-0.01); lay(cyl(0.035,0.035,0.012,14), redL, x+0.246, y-0.075, z-0.01); }
    [0.13,-0.13].forEach(a => [0.12,-0.1].forEach(b => { const q = add(cyl(0.01,0.01,0.012,6), steel, x+b, y+a, z+Math.sign(z)*(w/2+0.008)); q.rotation.x = PI/2; })); const h = add(cyl(0.09,0.09,0.03,18), skinD, x, y, z+Math.sign(z)*(w/2+0.012)); h.rotation.x = PI/2; }, 'sightFace'); });
pack(() => { const x = 4.62, y = 1.86; add(cyl(0.13,0.17,0.14,20), skinD, x-0.02, y-0.11, 0); const d = add(lathe([[0,-0.1],[0.12,-0.09],[0.15,-0.02],[0.145,0.06],[0.09,0.12],[0,0.135]],22), skinL, x, y+0.03, 0); d.scale.x = 1.15; add(box(0.06,0.15,0.18,0.012), skinD, x+0.15, y+0.03, 0); add(box(0.012,0.11,0.13,0), glassD, x+0.185, y+0.03, 0); }, 'nightEye');

// ================= ENGINES in outboard nacelles, cooled exhaust boxes =================
const NZ = 0.95, NAC = [1,-1].map(sd => { const h = hull({ yt: pchip([[3.72,2.4],[3.8,2.47],[4.1,2.53],[6.2,2.53],[6.9,2.46],[7.35,2.38]]), yb: pchip([[3.72,1.84],[3.8,1.77],[4.1,1.7],[6.2,1.71],[6.9,1.8],[7.35,1.86]]), ym:2.12, W: pchip([[3.72,0.29],[3.8,0.34],[4.1,0.385],[6.2,0.38],[6.9,0.31],[7.35,0.26]]), nt: pchip([[3.72,2.2],[4.2,3.6],[7.35,4]]), nb: pchip([[3.72,2.2],[4.2,3.6],[7.35,4]]), zc: s => sd*(NZ+0.05*cl01((s-6.4)/0.9)) });
  h.mesh(3.72, 7.35, 0.12, skin, {cap0:true, cap1:true, name:'nacelle', at:[3.75,3.78]});
  pack(() => { const x = X(3.72), z = NZ*sd; const t = add(new THREE.TorusGeometry(0.255,0.035,10,28), skinD, x+0.005, 2.12, z); t.rotation.y = PI/2; lay(cyl(0.245,0.245,0.02,26), darkM, x+0.008, 2.12, z); lay(lathe([[0.1,0],[0.09,0.06],[0.05,0.13],[0,0.15]],18), steel, x+0.01, 2.12, z); for(let k=0;k<12;k++){ const a = k*PI/6; rod(V3(x+0.025,2.12+Math.cos(a)*0.09,z+Math.sin(a)*0.09), V3(x+0.025,2.12+Math.cos(a)*0.24,z+Math.sin(a)*0.24), 0.008, steel, 5); } }, 'intake');
  // engine-to-body fairing
  const f = hull({ yt: pchip([[4.05,2.2],[4.4,2.36],[6.4,2.36],[7.0,2.2]]), yb: pchip([[4.05,1.95],[4.4,1.8],[6.4,1.8],[7.0,1.95]]), ym:2.08, W:0.2, nt:4, nb:4, zc:0.6*sd, nu:16 }); f.mesh(4.05, 7.0, 0.3, skin, {cap0:true, cap1:true, name:'enginePylon'});
  duct([{p:V3(X(7.2),2.12,1.0*sd),d:V3(-1,0,0.05*sd),w:0.265,h:0.27},{p:V3(X(7.5),2.12,1.03*sd),d:V3(-1,0,0.3*sd),w:0.25,h:0.25},{p:V3(X(7.8),2.12,1.15*sd),d:V3(-0.85,0,0.5*sd),w:0.22,h:0.235},{p:V3(X(8.02),2.12,1.29*sd),d:V3(-0.82,0,0.57*sd),w:0.215,h:0.24}], skinD, 5, 0.022, 3);
  pack(() => { [-0.12,-0.04,0.04,0.12].forEach(k => { const m = add(box(0.03,0.014,0.39,0), burnt, X(8.0), 2.12+k*1.3, 1.28*sd); m.rotation.y = sd*0.61; }); const v = add(box(0.03,0.44,0.014,0), burnt, X(8.0), 2.12, 1.28*sd); v.rotation.y = sd*0.61; }, 'exhaustVanes');
  return h; });
[0,1].forEach(i => { const h = NAC[i], S = h.SD[i], A = h.A[i], T = h.TP;
  [4.25,5.15,6.25,6.95].forEach(s => { line(A, stations(0.05,2.9,0.2).map(a => [s,a]), seamM, 0.015); rivets(A, [s+0.05,0.2],[s+0.05,2.8], 24, 0.008); }); line(S, [[4.3,2.12],[7.2,2.12]], seamM, 0.013);
  hatch(S, 4.36,1.85,5.05,2.42, null, 10); hatch(S, 5.26,1.85,6.14,2.42, null, 12); hatch(S, 6.36,1.92,6.86,2.34, skinL, 8); pack(() => { [4.5,4.9,5.45,5.95].forEach(s => latch(S,s,1.92)); hinges(S, [[4.5,2.45],[4.9,2.45],[5.45,2.45],[5.95,2.45]]); [4.75,5.7].forEach(s => { stick(box(0.2,0.012,0.09,0), gapM, S, s, 1.79, 0.008, F0); stick(box(0.18,0.026,0.022,0.004), steel, S, s, 1.82, 0.02, F0); }); }, 'cowlFit');
  pack(() => { vent(T, 6.6, 0, 0.5, 0.3, 8); vent(T, 4.8, 0, 0.36, 0.26, 6); }, 'louvres');
  // cowl number panel: one small team panel that shows from above
  panel(T, 5.35,-0.17,5.72,0.17, team); rivets(T, [5.38,-0.13],[5.69,-0.13], 7, 0.008); rivets(T, [5.38,0.13],[5.69,0.13], 7, 0.008); });

// ================= MAST RADAR AND SATELLITE AERIAL DOME =================
pack(() => { add(cyl(0.085,0.1,0.5,16), steel, 0.1, 4.12, 0); add(lathe([[0.12,-0.02],[0.3,0.0],[0.33,0.05],[0.28,0.09]],26), skinD, 0.1, 4.27, 0); for(let k=0;k<8;k++){ const a = k*PI/4; add(cyl(0.012,0.012,0.03,6), steel, 0.1+Math.cos(a)*0.24, 4.275, Math.sin(a)*0.24); } }, 'radarMount');
{ const m = add(lathe([[0,-0.3],[0.26,-0.29],[0.4,-0.235],[0.49,-0.13],[0.52,0.0],[0.5,0.11],[0.42,0.21],[0.28,0.285],[0.12,0.315],[0,0.32]],36), domeM, 0.1, 4.63, 0); m.name = 'radarDome'; [0.0,-0.13,0.21].forEach((y,k) => add(new THREE.TorusGeometry([0.521,0.491,0.421][k],0.006,5,40), seamM, 0.1, 4.63+y, 0).rotation.x = PI/2); pack(() => { for(let k=0;k<16;k++){ const a = k*PI/8; add(new THREE.SphereGeometry(0.011,6,5), fastM, 0.1+Math.cos(a)*0.515, 4.67, Math.sin(a)*0.515); } }, 'radarBolts'); }
{ const s = 8.5, x = X(s), y0 = fus.yt(s); add(lathe([[0.4,-0.12],[0.4,0.02],[0.385,0.05],[0.37,0.05]],30), skinD, x, y0+0.05, 0).name = 'satcomBase'; const d = add(lathe([[0.365,0.04],[0.37,0.16],[0.35,0.28],[0.29,0.39],[0.19,0.465],[0.08,0.495],[0,0.5]],32), domeM, x, y0+0.05, 0); d.name = 'satcomDome'; add(new THREE.TorusGeometry(0.371,0.006,5,34), seamM, x, y0+0.2, 0).rotation.x = PI/2; pack(() => { for(let k=0;k<12;k++){ const a = k*PI/6; add(cyl(0.01,0.01,0.02,6), steel, x+Math.cos(a)*0.39, y0+0.105, Math.sin(a)*0.39); } [1,-1].forEach(e => add(box(0.5,0.12,0.1,0.02), skinD, x, y0-0.02, e*0.3)); }, 'satcomFit'); }

// ================= STUB WINGS AND WEAPONS =================
const WY = 1.64, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,WY,0.45*sd), B:V3(0,0,sd), C:V3(0,1,0), n:8, le:[[0,4.08],[2.05,4.24],[2.16,4.32]], te:[[0,5.36],[2.05,5.22],[2.16,5.14]], th:[[0,0.25],[2.05,0.17],[2.16,0.1]], mat:skin }));
// M261: nineteen 70 mm rockets
function pod70(x, y, z){ pack(() => {
  latheX([[-0.84,0],[-0.84,0.15],[-0.78,0.185],[-0.62,0.205],[0.72,0.205],[0.82,0.198],[0.83,0.185],[0.815,0]], 20, podM, x, y, z);
  [-0.6,-0.22,0.18,0.62].forEach(k => latheX([[k-0.013,0.204],[k-0.013,0.21],[k+0.013,0.21],[k+0.013,0.204]], 20, skinD, x, y, z));
  const H = [[0,0]]; for(let k=0;k<6;k++) H.push([k*PI/3,0.074]); for(let k=0;k<12;k++) H.push([k*PI/6+0.13,0.147]);
  H.forEach(([a,r]) => { const b = y+Math.cos(a)*r, c = z+Math.sin(a)*r; lay(cyl(0.034,0.034,0.012,8), steel, x+0.817, b, c); lay(cyl(0.029,0.029,0.012,8), darkM, x+0.82, b, c); lay(cyl(0.006,0.024,0.06,7), capM, x+0.84, b, c); lay(cyl(0.024,0.024,0.012,7), darkM, x-0.842, b, c); });
  [-0.24,0.24].forEach(k => { add(box(0.07,0.06,0.05,0.01), steel, x+k, y+0.215, z); [1,-1].forEach(e => rod(V3(x+k,y+0.26,z+e*0.03), V3(x+k,y+0.175,z+e*0.105), 0.01, steel, 6)); });
}, 'rocketPod'); }
[0,1].forEach(i => { const sd = i?-1:1, W = WING[i], x0 = X(4.65);
  { const z = 1.4*sd, x = x0+0.08; pylon(x0, z, 0.86, WY-0.07, 1.42, skinL);
    pack(() => { add(box(1.2,0.05,0.2,0.01), steel, x-0.05, 1.4, z); add(box(1.25,0.56,0.055,0.012), skinD, x-0.05, 1.12, z); [1.32,1.03].forEach(y => { add(box(1.1,0.04,0.46,0.01), skinD, x-0.05, y, z); [1,-1].forEach(e => { add(box(1.28,0.04,0.055,0.006), steel, x-0.05, y-0.03, z+e*0.2); hellfire(x, y-0.13, z+e*0.2); }); }); [-0.45,0,0.45].forEach(k => add(box(0.05,0.5,0.08,0.006), steel, x-0.05+k, 1.13, z)); }, 'missile'); }
  { const z = 2.18*sd; pylon(x0, z, 0.86, WY-0.06, 1.36, skinL); pod70(x0+0.09, 1.1, z); }
  { const p = V3(x0+0.2, WY, 2.63*sd); pack(() => { add(box(0.85,0.1,0.07,0.02), skinD, x0+0.02, WY, 2.61*sd); add(box(0.09,0.05,0.06,0.008), skinD, p.x+0.16, p.y+0.05, p.z-0.02*sd); }, 'wingTip'); add(new THREE.SphereGeometry(0.034,10,8), i?redL:grnL, p.x+0.18, p.y+0.09, p.z-0.02*sd); }
  [W.top,W.bot].forEach(S => { line(S, [[0.74,0.2],[0.74,2.04]], gapM, 0.016); line(S, [[0.2,0.2],[0.2,2.04]]); [0.55,1.05,1.55].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.23,b+0.05],[0.71,b+0.05], 8, 0.008); }); rivets(S, [0.23,0.25],[0.23,2.0], 24, 0.008); rivets(S, [0.71,0.25],[0.71,2.0], 24, 0.008); }); band(W.top, 1.9, 0.11); [0.8,1.6].forEach(b => wick(W,b,0.1));
});

// ================= 30 mm CHIN GUN =================
{ const x = 3.1, y = 0.62; add(lathe([[0,0.26],[0.27,0.26],[0.265,0.13],[0.22,0.05],[0.2,0]],24), skinD, x, y+0.02, 0).name = 'gunRing';
  pack(() => { [1,-1].forEach(e => add(box(0.36,0.2,0.035,0.012), skinL, x+0.02, y-0.01, e*0.125)); const t = add(cyl(0.05,0.05,0.3,14), steel, x+0.06, y-0.03, 0); t.rotation.x = PI/2; add(box(0.62,0.15,0.16,0.02), steel, x-0.04, y-0.03, 0); add(box(0.2,0.09,0.1,0.01), darkM, x-0.2, y+0.05, 0.05); [0,1,2,3,4].forEach(k => add(box(0.045,0.05,0.09,0.004), k%2?steel:darkM, x-0.28-k*0.02, y+0.02+k*0.045, 0.1)); add(box(0.3,0.05,0.07,0.01), skinD, x+0.1, y+0.075, 0); }, 'gun');
  pack(() => { lay(cyl(0.045,0.058,0.34,14), steel, x+0.42, y-0.03, 0); lay(cyl(0.026,0.032,1.0,12), darkM, x+1.05, y-0.03, 0); [0.68,1.05,1.38].forEach(k => lay(cyl(0.036,0.036,0.03,12), steel, x+k, y-0.03, 0)); lay(cyl(0.044,0.044,0.17,12), darkM, x+1.6, y-0.03, 0); [-0.05,0,0.05].forEach(k => add(box(0.018,0.02,0.092,0), nozD, x+1.6+k, y-0.03, 0)); lay(cyl(0.017,0.017,0.012,8), nozD, x+1.682, y-0.03, 0); }, 'gunBarrel'); }

// ================= TAIL: swept fin, low stabilator, scissor tail rotor on the left =================
const FIN = lifting({ name:'fin', O:V3(XN,1.6,0), B:V3(0,1,0), C:V3(0,0,1), n:12, le:[[-0.2,12.75],[0,12.45],[0.3,12.72],[1.62,13.68],[1.8,13.88]], te:[[-0.2,14.2],[0,14.42],[0.3,14.5],[1.62,14.48],[1.8,14.34]], th:[[-0.2,0.24],[0,0.3],[0.3,0.25],[1.62,0.17],[1.8,0.09]] });
[FIN.top,FIN.bot].forEach((S,n) => { line(S, [[0.66,0.35],[0.66,1.62]], gapM, 0.018); line(S, [[0.2,0.3],[0.2,1.6]]); [0.42,0.95,1.3].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.22,b+0.05],[0.64,b+0.05], 11, 0.008); }); rivets(S, [0.23,0.35],[0.23,1.58], 18, 0.008); rivets(S, [0.63,0.35],[0.63,1.58], 18, 0.008); band(S, 1.52, 0.1); hatchF(S,n); });
function hatchF(S,n){ hatch(S, 0.28,0.5,0.58,0.86, skinL, 6); if(n) return; line(S, [[0.72,1.12],[0.9,1.12]], M(0xa9ad8a, smooth), 0.03, 0.013); }
[0.6,1.1,1.5].forEach(b => wick(FIN,b,0.12)); { const p = FIN.pt(0.4,1.8,0); beacon(surface((a,b) => V3(p.x-a,p.y,b), () => V3(0,1,0)), 0, 0, redL, 0.036); const q = FIN.pt(1,0.95,0); add(new THREE.SphereGeometry(0.03,10,8), lamp, q.x, q.y, 0); }
// shaft cover up the leading edge
{ const a = FIN.pt(0.02,0.22,0), b = FIN.pt(0.02,1.45,0); rod(a,b,0.085,skinL,14,0.07).name = 'shaftCover'; pack(() => { add(new THREE.SphereGeometry(0.16,16,12), skinL, a.x+0.02, a.y, 0).scale.set(1.5,1,1); [0.2,0.45,0.7].forEach(t => { const p = a.clone().lerp(b,t), d = b.clone().sub(a).normalize(); const r = add(cyl(0.09,0.09,0.018,14), skinD, p.x, p.y, 0); r.quaternion.setFromUnitVectors(V3(0,1,0), d); }); }, 'shaftFit'); }
[1,-1].forEach(sd => { const W = lifting({ name:'stabilator', O:V3(XN,1.42,0), B:V3(0,0,sd), C:V3(0,1,0), n:8, le:[[0.03,13.92],[1.62,13.98],[1.7,14.04]], te:[[0.03,14.64],[1.62,14.62],[1.7,14.56]], th:[[0.03,0.12],[1.62,0.08],[1.7,0.05]] });
  [W.top,W.bot].forEach(S => { line(S, [[0.68,0.15],[0.68,1.62]], gapM, 0.016); [0.5,0.95,1.35].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.2,b+0.05],[0.63,b+0.05], 7, 0.008); }); rivets(S, [0.2,0.2],[0.2,1.6], 20, 0.008); rivets(S, [0.63,0.2],[0.63,1.6], 20, 0.008); }); [0.8,1.4].forEach(b => wick(W,b,0.09)); });
pack(() => { add(box(0.5,0.17,0.24,0.03), skinD, X(14.2), 1.44, 0); rod(V3(X(14.05),1.5,0.12), V3(X(14.2),1.85,0.12), 0.022, steel, 8); }, 'stabHinge');
const TH = V3(-9.25,3.02,-0.44); pack(() => { const a = add(lathe([[0.17,0],[0.17,0.12],[0.13,0.2],[0.09,0.27],[0,0.28]],18), skinD, TH.x,TH.y,-0.03); a.rotation.x = -PI/2; const b = add(cyl(0.045,0.05,0.16,14), steel, TH.x,TH.y,-0.34); b.rotation.x = PI/2; const c = add(new THREE.SphereGeometry(0.15,16,10), skinD, TH.x,TH.y,0.03); c.scale.z = 0.8; for(let k=0;k<8;k++){ const q = k*PI/4, m = add(cyl(0.01,0.01,0.03,6), steel, TH.x+Math.cos(q)*0.145,TH.y+Math.sin(q)*0.145,-0.15); m.rotation.x = PI/2; } }, 'tailGearbox');
const TR = group(TH.x,TH.y,TH.z); TR.userData.part = 'tail'; TR.name = 'tail';
{ const o = {R:1.38, th:0.032, twist:0.1, droop:0, chord:[[0.3,0.17],[0.42,0.25],[1.38,0.25]], sweep:[[0,0],[1.38,0]]}, bg = bladeGeo(o,0.3,1.38), t1 = bladeGeo(o,1.27,1.36,0.004), le = bladeGeo({...o, chord:o.chord.map(p => [p[0],p[1]*0.15]), sweep:[[0,-0.064],[1.38,-0.064]]},0.5,1.33,0.002);
  const s = add(cyl(0.045,0.045,0.22,14), steel, 0,0,0.03,TR); s.rotation.x = PI/2; const c = add(cyl(0.045,0.08,0.07,14), steel, 0,0,-0.13,TR); c.rotation.x = -PI/2;
  [[0,0.045],[1,0.045],[0.31,-0.045],[1.31,-0.045]].forEach(([k,dz]) => { const J = group(0,0,dz,TR); J.rotation.z = 0.35+k*PI; const Q = group(0,0,0,J); Q.rotation.x = PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(le, edgeM, 0,0,0,Q); add(box(0.34,0.06,0.12,0.012), hubM, 0.17,0,0,Q); add(box(0.11,0.04,0.14,0.01), steel, 0.37,0,-0.01,Q); [0.33,0.41].forEach(x => add(cyl(0.012,0.012,0.055,6), steel, x,0,0.02,Q)); add(cyl(0.01,0.01,0.1,6), steel, 0.2,0.03,0.08,Q); }); [0.045,-0.045].forEach(z => { const h = add(cyl(0.11,0.11,0.06,18), hubM, 0,0,z,TR); h.rotation.x = PI/2; }); }

// ================= MAIN ROTOR =================
const MX = 0.1, HY = 3.68, RT = group(MX,HY,0); RT.userData.part = 'rotor'; RT.name = 'rotor';
mainRotor(RT, { n:4, k:1.1, a0:45, R:7.3, root:1.05, mast:0.64, th:0.06, twist:0.1, droop:0.3, chord:[[1.05,0.36],[1.5,0.533],[6.85,0.533],[7.3,0.32]], sweep:[[1.05,0],[6.85,0],[7.3,0.2]] });
rotorBase(MX, HY, 1.1, 0.64, 3.03);

// ================= UNDERCARRIAGE =================
[1,-1].forEach(sd => { const x = 2.0, R = 0.33, z = 1.04*sd, hz = 0.84*sd; wheelP(x, R, z, 0.22, sd, 8);
  pack(() => { rod(V3(x,R,z), V3(x,R,hz), 0.042, steel, 12); add(new THREE.SphereGeometry(0.075,14,10), whiteD, x,R,hz); rod(V3(x,R,hz), V3(x+0.66,0.95,0.6*sd), 0.052, white, 14, 0.068); add(box(0.34,0.24,0.3,0.05), skinL, x+0.68,0.98,0.54*sd); rod(V3(x+0.02,R+0.05,hz), V3(x+0.0,0.8,0.68*sd), 0.034, chrome, 12); rod(V3(x+0.01,0.66,0.74*sd), V3(x-0.02,1.12,0.55*sd), 0.052, white, 14); [0.3,0.7].forEach(t => { const p = V3(x,R,hz).lerp(V3(x+0.66,0.95,0.6*sd),t); add(box(0.045,0.03,0.045,0.006), steel, p.x,p.y+0.05,p.z); }); rod(V3(x+0.02,R+0.08,hz), V3(x+0.62,1.01,0.62*sd), 0.008, gapM, 6); const b = add(cyl(0.125,0.125,0.03,18), steel, x,R,0.91*sd); b.rotation.x = PI/2; }, 'mainLeg', 'gear'); });
{ const x = -8.35, R = 0.19; wheelP(x, R, 0, 0.13, 1, 6); pack(() => { [1,-1].forEach(e => { add(box(0.07,0.4,0.022,0.006), white, x+0.03, R+0.17, e*0.09); const h = add(cyl(0.035,0.035,0.02,10), steel, x,R,e*0.1); h.rotation.x = PI/2; }); add(box(0.14,0.06,0.21,0.012), whiteD, x+0.03, R+0.38, 0); rod(V3(x+0.03,R+0.4,0), V3(x+0.1,1.36,0), 0.045, white, 12); rod(V3(x+0.05,0.62,0), V3(x+0.08,0.86,0), 0.034, chrome, 12); rod(V3(x+0.07,0.9,0), V3(x+0.45,1.36,0), 0.026, white, 10); links(x-0.03, 0.62, 0.9, 0, -0.08, 0.013); }, 'tailLeg', 'gear'); }

// ================= NOSE FITTINGS, WIRE CUTTERS =================
{ const c = CENTRE(1,2).pt(0.5,0.5), d = CENTRE(3,4).pt(0.95,0.5), P = [[0.08,-0.03],[-0.14,-0.03],[0.0,0.2],[0.05,0.19]]; [c,d].forEach(p => { add(finG(P,0.014), steel, p.x, p.y, 0).name = 'cutter'; }); const r = fus.BT.pt(0.55,0); add(finG([[0.08,0.04],[-0.16,0.04],[0.0,-0.18],[0.05,-0.17]],0.014), steel, r.x, r.y, 0); }
{ const u = fus.BT.pt(0.95,0.2); add(cyl(0.085,0.095,0.06,16), underD, u.x, u.y-0.012, u.z); add(cyl(0.068,0.068,0.015,16), lamp, u.x, u.y-0.046, u.z); }

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i], C = cowl.A[i], B = BAY[i].SD[i], BA = BAY[i].A[i];
  const hoop = (s,a0=0.05,a1=3.1) => line(A, stations(a0,a1,0.17).map(a => [s,a]), seamM, 0.014);
  hoop(0.45,0.05); hoop(4.45,1.4); hoop(6.0,1.6); hoop(7.2,1.4); hoop(8.0,0.6); [9.2,10.3,11.4,12.4].forEach(s => { hoop(s,0.4); rivets(A,[s+0.05,0.5],[s+0.05,1.4],7,0.008); rivets(A,[s+0.05,1.7],[s+0.05,2.8],9,0.008); rivets(A,[s-0.05,1.7],[s-0.05,2.8],9,0.008); });
  const yk = (s,k) => k >= 0 ? lerp(fus.ym(s),fus.yt(s),k) : lerp(fus.ym(s),fus.yb(s),-k), run = (a,b,k,st=0.35) => stations(a,b,st).map(s => [s,yk(s,k)]);
  line(S, run(7.3,12.5,0.55), seamM, 0.013); line(S, run(7.3,12.5,-0.6), seamM, 0.013); rivets(S, [7.3,2.05],[12.4,1.87], 50, 0.007); rivets(S, [8.0,1.42],[12.4,1.44], 44, 0.007);
  // avionics bay doors, steps, louvres
  hatch(B, 1.4,1.12,2.15,1.76, null, 11); hatch(B, 2.25,1.12,3.0,1.76, skinL, 11); hatch(B, 3.1,1.12,3.75,1.76, null, 10); [1.32,2.2,3.05,3.8].forEach(s => line(BA, stations(0.2,2.9,0.2).map(a => [s,a]), seamM, 0.014));
  pack(() => { [1.55,2.0,2.4,2.85,3.25,3.6].forEach(s => latch(B,s,1.2)); hinges(B, [[1.55,1.79],[2.0,1.79],[2.4,1.79],[2.85,1.79],[3.25,1.79],[3.6,1.79]]); [1.8,2.65].forEach(s => { stick(box(0.22,0.012,0.09,0), gapM, B, s, 1.07, 0.008, F0); stick(box(0.2,0.026,0.022,0.004), steel, B, s, 1.1, 0.02, F0); }); vent(B, 3.42, 1.35, 0.4, 0.22, 7); }, 'bayFit');
  hatch(S, 5.5,1.3,6.3,1.75, null, 10); hatch(S, 6.5,1.35,7.1,1.85, skinL, 9); hatch(S, 7.35,1.45,7.9,1.9, null, 8); hatch(S, 4.5,1.0,5.3,1.4, null, 10); pack(() => { [[5.7,1.35],[6.1,1.35],[6.65,1.4],[6.95,1.4],[7.5,1.5],[7.75,1.5],[4.7,1.05],[5.1,1.05]].forEach(([s,y]) => latch(S,s,y)); vent(S, 6.05, 1.95, 0.4, 0.14, 7); }, 'latches');
  // warning sensors, probes, flare blocks
  [[0.62,1.3],[8.15,1.9]].forEach(([s,y]) => { stick(cyl(0.062,0.075,0.045,14), skinD, S, s, y, 0.014); stick(new THREE.SphereGeometry(0.046,12,8), glassD, S, s, y, 0.032); }); { const q = BAY[i].A[i].pt(1.02,1.2); add(cyl(0.05,0.06,0.05,12), skinD, q.x+0.02, q.y, q.z).rotation.z = -1.1; add(new THREE.SphereGeometry(0.042,12,8), glassD, q.x+0.05, q.y+0.02, q.z); }
  pack(() => { const p = BAY[i].TP.pt(1.55,0); add(box(0.1,0.1,0.03,0.006), skinD, p.x, p.y+0.04, p.z); rod(V3(p.x,p.y+0.09,p.z), V3(p.x+0.36,p.y+0.09,p.z), 0.011, steel, 8, 0.008); }, 'pitot');
  flareP(S, 9.75, 1.62, 6, 3); flareP(S, 10.85, 1.62, 6, 3); number(S, '703', sd > 0 ? 12.08 : 11.6, 1.56, sd > 0 ? -0.13 : 0.13, 0.1, numM, 0.026);
  // one slim team stripe per side
  line(S, run(8.35,12.9,0.22,0.25), team, 0.075, 0.0125, 0.12); line(B, [[1.12,1.81],[3.85,1.81]], team, 0.05, 0.0125, 0.12);
  [4.4,5.5,6.6,7.4].forEach(s => { line(C, stations(0.05,1.3,0.17).map(a => [s,a]), seamM, 0.014); rivets(C, [s+0.05,0.15],[s+0.05,1.2], 11, 0.008); }); line(C, stations(3.8,7.6,0.5).map(s => [s,0.62]), seamM, 0.013); rivets(C, [3.9,0.66],[7.6,0.66], 36, 0.008);
  rivets(cov.SD[i], [9.0,fus.yt(9.0)+0.01],[12.7,fus.yt(12.7)+0.01], 34, 0.008); [9.6,10.6,11.6,12.4].forEach(s => line(cov.A[i], [[s,0.02],[s,0.8],[s,1.4]], gapM, 0.016)); pack(() => { [9.3,9.9,10.3,10.9,11.3,11.9].forEach(s => stick(box(0.07,0.025,0.03,0.004), steel, cov.A[i], s, 1.35, 0.008, F0)); }, 'coverLatch');
});
const Tt = cowl.TP, Bb = fus.BT;
pack(() => vent(Tt, 6.75, 0, 0.62, 0.42, 10), 'grille'); pack(() => vent(Tt, 5.75, 0, 0.4, 0.34, 7), 'grille'); aerial(cov.TP, 9.7, 0, 0.24, 0.24); aerial(cov.TP, 11.3, 0, 0.2, 0.2); beacon(cov.TP, 10.5, 0, redL, 0.04);
[[1.9,2.8],[4.4,5.3],[5.5,6.4],[6.6,7.5]].forEach(([a,b]) => { panel(Bb, a,-0.26,b,0.26, null); rivets(Bb,[a+0.05,-0.21],[b-0.05,-0.21],10,0.008); rivets(Bb,[a+0.05,0.21],[b-0.05,0.21],10,0.008); }); beacon(Bb, 4.2, 0, redL, 0.04); aerial(Bb, 7.8, 0, 0.16, 0.22); aerial(Bb, 10.6, 0, 0.18, 0.22); aerial(Bb, 3.4, 0, 0.14, 0.2);
}});
