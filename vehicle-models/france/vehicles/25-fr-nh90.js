// NHIndustries NH90 TTH Caiman: 16.13 m fuselage, four-blade 16.3 m rotor, 4.2 m to the rotor head and 5.31 m over the tail rotor. s = metres aft of the nose.
// ROTOR MAST (2.61, 0), HUB y 4.12, axis +Y.  TAIL ROTOR HUB (-7.15, 3.71, -0.50), axis -Z.  Unarmed.
registerVehicle({ id:'fr-nh90', name:'NH90 Caïman', nation:'France', role:'Transport helicopter', build(K){
const XN = 8.0, X = s => XN - s;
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
// B-8V20A: twenty 80 mm tubes, 1.7 m long, 0.52 m across
function b8(x, y, z, mat, ribM, capM){ pack(() => {
  latheX([[-0.86,0],[-0.86,0.19],[-0.8,0.235],[-0.66,0.26],[0.5,0.26],[0.72,0.235],[0.84,0.205],[0.845,0.19],[0.835,0]], 20, mat, x, y, z);
  [-0.62,-0.2,0.2,0.5].forEach(k => latheX([[k-0.014,0.258],[k-0.014,0.265],[k+0.014,0.265],[k+0.014,0.258]], 20, ribM, x, y, z));
  const H = []; for(let k=0;k<7;k++) H.push([k*2*PI/7+0.2,0.075]); for(let k=0;k<13;k++) H.push([k*2*PI/13,0.153]);
  H.forEach(([a,r]) => { const b = y+Math.cos(a)*r, c = z+Math.sin(a)*r; latheX([[-0.03,0.034],[0.02,0.034],[0.012,0.028]], 8, steel, x+0.84, b, c); lay(cyl(0.028,0.028,0.012,8), darkM, x+0.838, b, c); lay(cyl(0.005,0.02,0.05,7), capM, x+0.85, b, c); lay(cyl(0.024,0.024,0.012,7), darkM, x-0.862, b, c); });
  [-0.25,0.25].forEach(k => { add(box(0.08,0.07,0.06,0.01), steel, x+k, y+0.27, z); [1,-1].forEach(e => rod(V3(x+k,y+0.33,z+e*0.04), V3(x+k,y+0.225,z+e*0.13), 0.012, steel, 6)); });
}, 'rocketPod'); }
// main legs and castors share a drawn wheel, one mesh per paint
function wheelP(...a){ pack(() => wheel(...a), 'wheel', 'gear'); }
// UV-26 / ASO-2V block of flare tubes on a skin
function flareP(S, s, y, nx, ny){ pack(() => flares(S, s, y, nx, ny), 'flares'); }
// lay the camouflage on every other camouflaged part in plan or side view, so it runs on from the body
function drape(){
  root.updateMatrixWorld(true); const a = [V3(0,0,0),V3(0,0,0),V3(0,0,0)], n = V3(0,0,0), e = V3(0,0,0);
  root.traverse(o => { if(!o.isMesh || o.material !== skin || o.geometry.userData.wrap) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), q = g.attributes.position, uv = new Float32Array(q.count*2);
    for(let i=0;i<q.count;i+=3){ a.forEach((v,k) => v.fromBufferAttribute(q,i+k).applyMatrix4(o.matrixWorld)); n.copy(a[1]).sub(a[0]).cross(e.copy(a[2]).sub(a[0])).normalize(); const up = Math.abs(n.y) > 0.6;
      a.forEach((v,k) => { uv[(i+k)*2] = v.x; uv[(i+k)*2+1] = up ? v.z : (v.z < 0 ? -1 : 1)*(3-v.y); }); }
    g.setAttribute('uv', new THREE.BufferAttribute(uv,2)); o.geometry = g; });
}
// flat facet between four corners (glass and frames of a flat-plate canopy)
function facet(p, q, r, t, ref){ const N = q.clone().sub(p).cross(t.clone().sub(p)).normalize(); if(N.dot(p.clone().sub(ref)) < 0) N.negate();
  return surface((a,b) => p.clone().lerp(q,a).lerp(t.clone().lerp(r,a),b), () => N); }
// shared metals
const sat = r => ({flatShading:false, roughness:r}), smooth = {flatShading:false};
const glassM = M(0x1d2a2e, {flatShading:false, roughness:0.5, metalness:0.1}), glassD = M(0x131c20, {flatShading:false, roughness:0.12, metalness:0.45});
const steel = M(0x4a4d4a, {flatShading:false, roughness:0.55, metalness:0.4}), hubM = M(0x5a5e58, {flatShading:false, roughness:0.6, metalness:0.3}), chrome = M(0xc4c7c6, {flatShading:false, roughness:0.25, metalness:0.7});
const tyreM = M(0x1f1c1a, sat(0.92)), grooveM = M(0x0d0d0d, smooth), darkM = M(0x161816, sat(0.95));
const burnt = M(0x35322e, {flatShading:false, roughness:0.7, metalness:0.35}), nozD = M(0x12110f, sat(0.95));
const redL = M(0xa8281e, sat(0.35)), grnL = M(0x1f7a3c, sat(0.35));
// ---------------- paint: French army green, brown and black ----------------
const skin = K.camo(['#525c3a','#5b4531','#2b2b25','#525c3a'], {scale:0.9, seed:32, color:new THREE.Color(1,1,1), flatShading:false, roughness:0.8});
const skinL = paint('#525c3a', sat(0.8)), skinD = paint(0x3f472e, sat(0.84)), under = paint('#525c3a', sat(0.82)), underD = paint(0x434b31, sat(0.8));
const seamM = M(0x20241a, sat(0.9)), gapM = M(0x161913, sat(0.9)), fastM = M(0x282d20, smooth);
const white = paint(0x59604a, sat(0.7)), whiteD = paint(0x434a38, sat(0.75));
const bladeM = M(0x2f3230, sat(0.8)), edgeM = M(0x5d605c, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0xa08a3c, sat(0.8));
const podM = paint(0x4b5540, sat(0.75)), capM = M(0x5c5a40, smooth), numM = M(0x9a9c88, sat(0.8));

// ---------------- faceted composite body: flat top, chamfer, leaning upper side, waist line, tucked lower side, flat belly ----------------
function prism(c){
  const yt = fn(c.yt), yb = fn(c.yb), ym = fn(c.ym), W = fn(c.W), zc = fn(c.zc||0), F = c.f, u = c.u||0.72, l = c.l||0.65;     // f: widths of roof edge, shoulder, lower chine, belly edge as parts of W
  const P = s => { const t = yt(s), b = yb(s), m = ym(s), w = W(s); return [[t+0.02*w,0],[t,F[0]*w],[lerp(m,t,u),F[1]*w],[m,w],[lerp(m,b,l),F[2]*w],[b,F[3]*w],[b,0]]; };
  const at = (s,k,v,sd) => { const Q = P(s), a = Q[k], b = Q[k+1]; return V3(X(s), lerp(a[0],b[0],v), zc(s)+sd*lerp(a[1],b[1],v)); };
  const ring = s => { const Q = P(s); return [...Q.map(([y,z]) => V3(X(s),y,zc(s)+z)), ...Q.slice(1,6).reverse().map(([y,z]) => V3(X(s),y,zc(s)-z))]; };
  const wide = (s,y) => { const Q = P(s); for(let k=1;k<5;k++) if(y >= Q[k+1][0]) return lerp(Q[k][1],Q[k+1][1],cl01((y-Q[k][0])/(Q[k+1][0]-Q[k][0]-1e-6))); return Q[5][1]; };
  const tall = (s,z,up) => { const Q = P(s), a = Math.abs(z); if(up){ for(let k=0;k<3;k++) if(a <= Q[k+1][1]) return lerp(Q[k][0],Q[k+1][0],(a-Q[k][1])/(Q[k+1][1]-Q[k][1]+1e-6)); return Q[3][0]; } for(let k=5;k>=3;k--) if(a <= Q[k][1]) return lerp(Q[k+1][0],Q[k][0],(a-Q[k+1][1])/(Q[k][1]-Q[k+1][1]+1e-6)); return Q[3][0]; };
  const mid = s => (yt(s)+yb(s))/2;
  const FC = [1,-1].map(sd => [0,1,2,3,4,5].map(k => surface((s,v) => at(s,k,v,sd), (s,v) => at(s,k,v,sd).sub(V3(X(s),mid(s),zc(s))).setX(0))));                 // one flat face: (s, 0..1 across it)
  const SD = [1,-1].map(sd => surface((s,y) => V3(X(s),y,zc(s)+sd*wide(s,y)), () => V3(0,0,sd)));
  const TP = surface((s,z) => V3(X(s),tall(s,z,true),zc(s)+z), () => V3(0,1,0)), BT = surface((s,z) => V3(X(s),tall(s,z,false),zc(s)+z), () => V3(0,-1,0));
  return {P, FC, SD, TP, BT, yt, yb, ym, W, wide, mesh(s0,s1,st,mat,o={}){ const L = new Set(stations(s0,s1,st)); (o.at||[]).forEach(v => L.add(v)); const m = add(loft([...L].sort((a,b) => a-b).map(ring), {hard:[1,2,3,4,5,7,8,9,10,11], cap0:o.cap0, cap1:o.cap1, wrap:mat===skin}), mat); m.name = o.name||'body'; return m; } };
}
// panel joint round one side of a faceted body, corner to corner, with a rivet row beside it
function frame(H, i, s, k0, k1, riv=true){ for(let k=k0;k<k1;k++){ line(H.FC[i][k], [[s,0],[s,1]], seamM, 0.016); } if(riv) pack(() => { for(let k=k0;k<k1;k++){ const n = Math.max(2, Math.round(H.FC[i][k].pt(s,0).distanceTo(H.FC[i][k].pt(s,1))/0.09)); rivets(H.FC[i][k], [s+0.05,0.06],[s+0.05,0.94], n, 0.008); } }, 'rivets'); }

// ================= CABIN =================
const fus = prism({ f:[0.54,0.84,0.93,0.70],
  yt: pchip([[0,1.36],[0.06,1.47],[0.25,1.6],[0.7,1.78],[1.1,2.03],[1.75,2.48],[2.1,2.62],[2.6,2.7],[8.4,2.72],[9.6,2.7],[10.6,2.66]]),
  yb: pchip([[0,1.2],[0.06,1.06],[0.25,0.92],[0.7,0.74],[1.3,0.6],[2.2,0.52],[8.1,0.52],[8.6,0.66],[9.5,1.12],[10.2,1.5],[10.6,1.68]]),
  ym: pchip([[0,1.28],[0.7,1.3],[2.2,1.36],[8.1,1.38],[9.5,1.78],[10.6,2.12]]),
  W: pchip([[0,0.08],[0.06,0.26],[0.25,0.48],[0.7,0.79],[1.3,1.04],[2.2,1.2],[8.1,1.22],[8.9,1.12],[9.7,0.86],[10.6,0.5]]) });
fus.mesh(0, 10.6, 0.2, skin, {cap0:true, cap1:true, at:[0.03,0.06,0.12,0.18,0.25]});
const boom = prism({ f:[0.5,0.86,0.86,0.5], u:0.6, l:0.6, yt: pchip([[9.4,2.72],[12,2.84],[14.6,2.98],[15.3,2.96]]), yb: pchip([[9.4,1.62],[10.6,1.72],[12.5,2.05],[14.6,2.4],[15.3,2.62]]), ym: pchip([[9.4,2.16],[12.5,2.44],[14.6,2.68],[15.3,2.8]]), W: pchip([[9.4,0.56],[10.6,0.5],[12.5,0.38],[14.6,0.26],[15.3,0.12]]) });
boom.mesh(9.4, 15.3, 0.3, skin, {cap0:true, cap1:true, name:'boom'});
const cov = prism({ f:[0.6,0.9,1,1], yt: s => boom.yt(s)+0.09, yb: s => boom.yt(s)-0.06, ym: s => boom.yt(s), W:0.13 }); cov.mesh(10.9, 14.2, 0.4, skin, {cap0:true, cap1:true, name:'shaftCover'});
// engine and gearbox deck
const cowl = prism({ f:[0.55,0.9,1,1], u:0.6, yt: pchip([[3.0,2.72],[3.4,2.95],[4.1,3.3],[5.0,3.48],[7.0,3.48],[8.2,3.3],[9.6,2.98],[11.2,2.8]]), yb:2.5, ym: pchip([[3.0,2.62],[4.2,2.85],[8,2.85],[11.2,2.66]]), W: pchip([[3.0,0.6],[3.8,0.84],[5.0,0.92],[7.6,0.86],[9.2,0.52],[11.2,0.18]]) });
cowl.mesh(3.0, 11.2, 0.25, skin, {cap0:true, cap1:true, name:'cowl'});

// ================= GLASS AND DOORS =================
[0,1].forEach(i => { const sd = i?-1:1, F = fus.FC[i], S = fus.SD[i];
  pane(F[0], [[0.86,0.06],[1.86,0.06],[1.92,0.95],[0.9,0.95]]); pane(F[1], [[0.94,0.1],[1.94,0.1],[2.0,0.92],[1.06,0.9]]);                 // windscreen and its corner lights
  pane(F[0], [[2.14,0.12],[2.62,0.12],[2.62,0.9],[2.14,0.9]]);                                                                              // roof light
  pane(F[2], [[1.2,0.1],[2.0,0.06],[2.0,0.9],[1.06,0.9]]); pane(F[2], [[2.09,0.06],[2.92,0.06],[2.92,0.9],[2.09,0.9]]);                      // cockpit door and side light
  pane(F[3], [[0.5,0.14],[0.98,0.12],[1.04,0.86],[0.6,0.84]]);                                                                              // chin window
  // cockpit door: joint, hinges, handle, step
  line(F[1], [[2.04,0.9],[3.0,0.9]], gapM, 0.02); line(F[2], [[2.045,0],[2.045,1]], gapM, 0.02); line(F[2], [[3.0,0],[3.0,1]], gapM, 0.02); line(F[3], [[2.045,0],[2.045,1]], gapM, 0.02); line(F[3], [[3.0,0],[3.0,1]], gapM, 0.02); line(F[4], [[2.045,0.02],[3.0,0.02]], gapM, 0.02);
  pack(() => { [0.15,0.85].forEach(v => stick(box(0.05,0.03,0.1,0.006), skinD, F[2], 2.05, v, 0.014, F0)); stick(box(0.05,0.03,0.1,0.006), skinD, F[3], 2.05, 0.6, 0.014, F0); stick(box(0.15,0.025,0.035,0.006), steel, F[3], 2.84, 0.18, 0.02, F0); stick(box(0.42,0.035,0.16,0.01), skinD, F[4], 2.5, 0.6, 0.06, F0); }, 'doorFit');
  rivets(F[3], [2.1,0.94],[2.95,0.94], 10, 0.008); rivets(F[2], [0.98,0.96],[3.0,0.96], 24, 0.007);
  // mirror and wiper
  const q = F[3].pt(1.25,0.1); pack(() => { rod(q, q.clone().add(V3(0.18,0.06,0.24*sd)), 0.012, darkM, 6); add(box(0.03,0.26,0.16,0.01), skinD, q.x+0.19, q.y+0.1, q.z+0.3*sd); const up = V3(0.03,0.035,0); rod(F[0].pt(0.84,0.5).add(up), F[0].pt(1.5,0.3).add(up), 0.01, darkM, 6); stick(cyl(0.035,0.04,0.05,8), steel, F[0], 0.82, 0.5, 0.02); }, 'mirror');
  // sliding cabin door with its rails and square windows
  const d0 = 3.72, d1 = 5.42; [d0,d1].forEach(s => { line(F[2], [[s,0.08],[s,1]], gapM, 0.026); line(F[3], [[s,0],[s,1]], gapM, 0.026); line(F[4], [[s,0],[s,0.12]], gapM, 0.026); }); line(F[2], [[d0,0.08],[d1,0.08]], gapM, 0.026); line(F[4], [[d0,0.12],[d1,0.12]], gapM, 0.026);
  pane(F[2], rectQ(3.92,0.24,4.5,0.8)); pane(F[2], rectQ(4.66,0.24,5.24,0.8)); [[5.86,6.36],[6.72,7.22],[7.58,8.02]].forEach(([a,b]) => pane(F[2], rectQ(a,0.28,b,0.76)));
  pack(() => { [[3.92,4.5],[4.66,5.24],[5.86,6.36],[6.72,7.22],[7.58,8.02]].forEach(([a,b],k) => { const u = k<2?0.17:0.21, w = k<2?0.87:0.83; rivets(F[2], [a-0.05,u],[b+0.05,u], 7, 0.008); rivets(F[2], [a-0.05,w],[b+0.05,w], 7, 0.008); }); rivets(F[2],[d0+0.06,0.14],[d0+0.06,0.96],9,0.008); rivets(F[2],[d1-0.06,0.14],[d1-0.06,0.96],9,0.008); rivets(F[3],[d0+0.06,0.06],[d0+0.06,0.94],6,0.008); rivets(F[3],[d1-0.06,0.06],[d1-0.06,0.94],6,0.008); }, 'rivets');
  pack(() => { const o = V3(0,0,0.03*sd); rod(F[2].pt(d0-0.05,0.03).add(o), F[2].pt(7.3,0.03).add(o), 0.02, steel, 6); rod(F[4].pt(d0-0.05,0.2).add(o), F[4].pt(6.5,0.2).add(o), 0.018, steel, 6); [d0,4.6,5.5,6.4,7.25].forEach(s => stick(box(0.07,0.06,0.05,0.008), skinD, F[2], s, 0.03, 0.02, F0)); stick(box(0.18,0.03,0.04,0.006), steel, F[3], d0+0.2, 0.3, 0.022, F0); stick(box(1.2,0.04,0.2,0.01), skinD, F[4], (d0+d1)/2, 0.62, 0.08, F0); [-0.5,0.5].forEach(k => stick(box(0.05,0.1,0.14,0.006), steel, F[4], (d0+d1)/2+k, 0.6, 0.03, F0)); }, 'doorRail');
  // hoist bracket over the right door
});

// ================= SPONSONS =================
const SP = [1,-1].map(sd => { const h = prism({ f:[0.35,0.8,0.86,0.5], yt: pchip([[6.35,1.2],[6.7,1.42],[7.4,1.5],[8.7,1.46],[9.45,1.24]]), yb: pchip([[6.35,0.86],[6.7,0.68],[7.4,0.6],[8.7,0.62],[9.45,0.92]]), ym: pchip([[6.35,1.03],[7.4,1.04],[9.45,1.08]]), W: pchip([[6.35,0.12],[6.7,0.4],[7.4,0.52],[8.7,0.5],[9.45,0.12]]), zc: s => sd*(1.32-0.2*cl01((s-8.4)/1.1)) }); h.mesh(6.35, 9.45, 0.2, skin, {cap0:true, cap1:true, name:'sponson'}); return h; });
[0,1].forEach(i => { const sd = i?-1:1, F = SP[i].FC[i]; [7.0,7.75,8.55].forEach(s => frame(SP[i], i, s, 1, 5)); pack(() => { [7.2,7.55,7.95,8.35].forEach(s => latch(F[2],s,0.85)); }, 'latches'); hatch(F[2], 7.08,0.14,7.68,0.8, null, 7); hatch(F[2], 7.83,0.14,8.47,0.8, null, 7); stick(cyl(0.06,0.06,0.014,14), steel, F[1], 7.4, 0.5, 0.008);
  pack(() => vent(F[3], 8.95, 0.4, 0.3, 0.16, 5), 'louvres'); const nl = stick(new THREE.SphereGeometry(0.036,12,8), i?redL:grnL, F[3], 6.95, 0.02, 0.015); });

// ================= ENGINES: twin turboshafts behind the mast, screened side intakes, outward exhausts =================
const NAC = [1,-1].map(sd => { const h = prism({ f:[0.5,0.88,0.94,0.7], yt: pchip([[5.55,3.28],[5.75,3.36],[7.2,3.36],[8.3,3.2],[8.75,3.08]]), yb: pchip([[5.55,2.7],[7.6,2.66],[8.75,2.74]]), ym: pchip([[5.55,3.0],[8.75,2.92]]), W: pchip([[5.55,0.34],[5.75,0.42],[7.2,0.42],[8.3,0.34],[8.75,0.24]]), zc: s => sd*(0.78-0.16*cl01((s-7.2)/1.5)) }); h.mesh(5.55, 8.75, 0.2, skin, {cap0:true, cap1:true, name:'nacelle'});
  pack(() => { const x = X(5.52), z = 0.8*sd; add(box(0.14,0.56,0.62,0.03), skinD, x+0.03, 3.0, z); add(box(0.02,0.46,0.52,0), darkM, x+0.105, 3.0, z); for(let k=0;k<7;k++) add(box(0.03,0.012,0.52,0), steel, x+0.112, 2.8+k*0.067, z); for(let k=0;k<7;k++) add(box(0.03,0.46,0.012,0), steel, x+0.114, 3.0, z+(k-3)*0.08); }, 'intake');
  duct([{p:V3(X(7.95),2.98,0.72*sd),d:V3(-1,0,0.15*sd),w:0.27,h:0.25},{p:V3(X(8.35),2.98,0.82*sd),d:V3(-0.9,0.02,0.4*sd),w:0.25,h:0.24},{p:V3(X(8.7),3.0,1.02*sd),d:V3(-0.75,0.06,0.66*sd),w:0.24,h:0.24},{p:V3(X(8.9),3.02,1.22*sd),d:V3(-0.68,0.08,0.72*sd),w:0.245,h:0.245}], skinD, 3, 0.02, 3); return h; });
[0,1].forEach(i => { const sd = i?-1:1, F = NAC[i].FC[i], C = cowl.FC[i];
  [6.1,7.2,8.0].forEach(s => frame(NAC[i], i, s, 1, 4)); hatch(F[2], 6.2,0.12,7.1,0.9, null, 11); hatch(F[2], 7.3,0.12,7.9,0.9, null, 7); pack(() => { [6.35,6.9,7.45,7.75].forEach(s => latch(F[2],s,0.8)); hinges(F[2], [[6.35,0.1],[6.9,0.1],[7.5,0.1]]); vent(F[1], 6.65, 0.5, 0.6, 0.14, 9); vent(F[3], 7.6, 0.4, 0.4, 0.12, 6); }, 'cowlFit');
  [3.8,4.6,5.5,8.6,9.6].forEach(s => frame(cowl, i, s, 0, 2)); hatch(C[2], 3.95,0.15,4.5,0.85, null, 7); hatch(C[2], 4.7,0.15,5.35,0.85, null, 8); pack(() => { [4.05,4.4,4.85,5.2].forEach(s => latch(C[2],s,0.75)); vent(C[1], 4.2, 0.5, 0.4, 0.2, 6); vent(C[0], 7.75, 0.55, 0.6, 0.2, 9); [3.7,4.5,5.1].forEach(s => { const p = C[1].pt(s,0.3), q = C[1].pt(s+0.26,0.3), N = C[1].nrm(s,0.3).multiplyScalar(0.055); rod(p,p.clone().add(N),0.01,steel,5); rod(q,q.clone().add(N),0.01,steel,5); rod(p.clone().add(N),q.clone().add(N),0.01,steel,5); }); }, 'deckFit');
});
panel(cowl.TP, 6.75,-0.2,7.3,0.2, team); rivets(cowl.TP, [6.79,-0.16],[7.26,-0.16], 8, 0.008); rivets(cowl.TP, [6.79,0.16],[7.26,0.16], 8, 0.008);

// ================= FIN, STABILISER, TAIL ROTOR =================
const FIN = lifting({ name:'fin', O:V3(XN,2.55,0), B:V3(0,1,0), C:V3(0,0,1), n:10, le:[[0,13.2],[0.45,14.0],[1.6,14.92],[1.78,15.14]], te:[[0,15.35],[0.45,15.66],[1.6,16.12],[1.78,16.08]], th:[[0,0.5],[0.45,0.36],[1.6,0.26],[1.78,0.1]], mat:skin });
[FIN.top,FIN.bot].forEach(S => { line(S, [[0.72,0.5],[0.72,1.7]], gapM, 0.02); line(S, [[0.2,0.5],[0.2,1.65]]); [0.6,1.05].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.08,b+0.05],[0.68,b+0.05], 14, 0.008); }); rivets(S, [0.23,0.62],[0.23,1.6], 14, 0.008); rivets(S, [0.69,0.62],[0.69,1.6], 14, 0.008); band(S, 1.44, 0.12); });
[0.7,1.2,1.6].forEach(b => wick(FIN,b,0.13)); { const p = FIN.pt(0.5,1.78,0); beacon(surface((a,b) => V3(p.x-a,p.y,b), () => V3(0,1,0)), 0, 0, redL, 0.04); const q = FIN.pt(1,1.1,0); add(new THREE.SphereGeometry(0.034,12,8), lamp, q.x, q.y, 0); }
{ const W = lifting({ name:'stabiliser', O:V3(XN,3.02,0), B:V3(0,0,1), C:V3(0,1,0), n:8, le:[[0.05,14.35],[2.15,14.62],[2.25,14.72]], te:[[0.05,15.3],[2.15,15.3],[2.25,15.24]], th:[[0.05,0.17],[2.15,0.1],[2.25,0.05]], mat:skin });
  [W.top,W.bot].forEach(S => { line(S, [[0.68,0.3],[0.68,2.15]], gapM, 0.016); [0.7,1.4].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.1,b+0.05],[0.9,b+0.05], 8, 0.008); }); rivets(S, [0.2,0.35],[0.2,2.1], 18, 0.008); }); [0.9,1.8].forEach(b => wick(W,b,0.1)); }
const TH = V3(X(15.15),3.71,-0.5); pack(() => { const a = add(lathe([[0.2,0],[0.2,0.14],[0.16,0.22],[0.11,0.3],[0,0.31]],20), skinD, TH.x,TH.y,-0.05); a.rotation.x = -PI/2; const b = add(cyl(0.055,0.06,0.18,14), steel, TH.x,TH.y,-0.4); b.rotation.x = PI/2; const c = add(new THREE.SphereGeometry(0.18,16,10), skinD, TH.x,TH.y,0.06); c.scale.z = 0.8; for(let k=0;k<8;k++){ const q = k*PI/4, m = add(cyl(0.012,0.012,0.03,6), steel, TH.x+Math.cos(q)*0.175,TH.y+Math.sin(q)*0.175,-0.19); m.rotation.x = PI/2; } }, 'tailGearbox');
const TR = group(TH.x,TH.y,TH.z); TR.userData.part = 'tail'; TR.name = 'tail';
{ const o = {R:1.6, th:0.036, twist:0.1, droop:0, chord:[[0.36,0.2],[0.5,0.28],[1.6,0.28]], sweep:[[0,0],[1.6,0]]}, bg = bladeGeo(o,0.36,1.6), t1 = bladeGeo(o,1.46,1.57,0.004), le = bladeGeo({...o, chord:o.chord.map(p => [p[0],p[1]*0.15]), sweep:[[0,-0.071],[1.6,-0.071]]},0.6,1.55,0.002);
  const s = add(cyl(0.05,0.05,0.26,14), steel, 0,0,0.02,TR); s.rotation.x = PI/2; const h = add(cyl(0.15,0.15,0.1,20), hubM, 0,0,0,TR); h.rotation.x = PI/2; const c = add(cyl(0.09,0.05,0.08,14), steel, 0,0,-0.085,TR); c.rotation.x = PI/2;
  [0,1,2,3].forEach(k => { const J = group(0,0,0,TR); J.rotation.z = PI/2+k*PI/2; const Q = group(0,0,0,J); Q.rotation.x = PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(le, edgeM, 0,0,0,Q); add(box(0.36,0.07,0.12,0.012), hubM, 0.24,0,0,Q); add(box(0.13,0.045,0.16,0.01), steel, 0.44,0,-0.01,Q); [0.4,0.48].forEach(x => add(cyl(0.013,0.013,0.06,6), steel, x,0,0.02,Q)); add(cyl(0.012,0.012,0.15,6), steel, 0.22,-0.05,0.09,Q); }); }

// ================= MAIN ROTOR =================
const MX = X(5.39), HY = 4.12, RT = group(MX,HY,0); RT.userData.part = 'rotor'; RT.name = 'rotor';
mainRotor(RT, { n:4, k:1.2, a0:28, R:8.15, root:1.12, mast:0.62, th:0.066, twist:0.12, droop:0.3, chord:[[1.12,0.42],[1.65,0.65],[7.4,0.65],[7.85,0.52],[8.15,0.3]], sweep:[[1.12,0],[7.4,0],[7.85,0.09],[8.15,0.27]] });
rotorBase(MX, HY, 1.2, 0.62, 3.49);

// ================= UNDERCARRIAGE =================
[1,-1].forEach((sd,i) => { const x = X(8.15), R = 0.37, z = 1.62*sd; wheelP(x, R, z, 0.24, sd, 8); const hz = 1.4*sd;
  pack(() => { rod(V3(x,R,z), V3(x,R,hz), 0.045, steel, 12); add(new THREE.SphereGeometry(0.08,14,10), whiteD, x,R,hz); rod(V3(x,R,hz), V3(x+0.58,0.74,1.36*sd), 0.055, white, 14, 0.066); rod(V3(x+0.02,R+0.05,hz), V3(x-0.04,0.8,1.36*sd), 0.04, chrome, 12); rod(V3(x-0.02,0.6,1.38*sd), V3(x-0.06,0.95,1.35*sd), 0.062, white, 14); add(box(0.5,0.05,0.3,0.01), darkM, x+0.15,0.625,1.34*sd); const b = add(cyl(0.14,0.14,0.03,18), steel, x,R,1.485*sd); b.rotation.x = PI/2; add(box(0.8,0.24,0.02,0.006), skinD, x+0.2, 0.62, 1.1*sd); }, 'mainLeg', 'gear'); });
{ const x = X(2.25), R = 0.26; [1,-1].forEach(k => wheelP(x, R, 0.16*k, 0.15, k, 6)); patch(fus.BT, rectQ(1.75,-0.27,2.75,0.27), darkM, 0.006);
  pack(() => { const a = add(cyl(0.035,0.035,0.32,10), steel, x,R,0); a.rotation.x = PI/2; add(cyl(0.06,0.06,0.12,12), whiteD, x,R,0).rotation.x = PI/2; rod(V3(x,R,0), V3(x-0.02,0.5,0), 0.04, chrome, 12); rod(V3(x-0.015,0.4,0), V3(x-0.05,0.7,0), 0.062, white, 14); links(x+0.055, R+0.02, 0.48, 0, 0.1, 0.015); [1,-1].forEach(k => { const d = add(box(0.9,0.26,0.02,0.006), skinD, X(2.25), 0.41, 0.3*k); d.rotation.x = -k*0.15; }); }, 'noseLeg', 'gear'); }

// ================= REAR RAMP =================
[0,1].forEach(i => { const F = fus.FC[i]; line(F[4], stations(8.25,10.35,0.3).map(s => [s,0.45]), gapM, 0.03); rivets(F[4], [8.35,0.56],[10.3,0.56], 24, 0.008); pack(() => { [8.5,9.0,9.5,10.0].forEach(s => latch(F[4],s,0.6)); }, 'latches'); });
line(fus.BT, [[8.22,-0.86],[8.22,0.86]], gapM, 0.03); line(fus.BT, [[9.35,-0.6],[9.35,0.6]], gapM, 0.024); pack(() => { [-0.6,-0.2,0.2,0.6].forEach(z => stick(cyl(0.03,0.03,0.18,8), skinD, fus.BT, 8.22, z, 0.015).rotateX(PI/2)); [8.55,8.8,9.05,9.6,9.85].forEach(s => stick(box(0.04,0.02,fus.W(s)*1.0,0.004), skinD, fus.BT, s, 0, 0.01, F0)); }, 'rampRibs');

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, F = fus.FC[i], S = fus.SD[i], B = boom.FC[i];
  frame(fus, i, 0.42, 0, 6, false); frame(fus, i, 3.4, 0, 6); frame(fus, i, 5.62, 1, 6); frame(fus, i, 6.54, 1, 5); frame(fus, i, 7.4, 1, 3); frame(fus, i, 8.22, 1, 5); frame(fus, i, 9.0, 1, 4); frame(fus, i, 9.8, 1, 4);
  line(F[3], [[3.05,0.03],[3.66,0.03]], seamM, 0.013); line(F[3], [[5.5,0.03],[9.7,0.03]], seamM, 0.013); rivets(F[3], [5.5,0.1],[9.7,0.1], 44, 0.008); rivets(F[1], [3.1,0.9],[9.2,0.9], 62, 0.008); rivets(F[4], [3.05,0.12],[3.66,0.12], 7, 0.008); rivets(F[4], [5.5,0.12],[8.1,0.12], 28, 0.008); rivets(F[2], [5.6,0.93],[8.1,0.93], 28, 0.008);
  hatch(F[3], 1.35,0.2,1.95,0.85, null, 7); hatch(F[3], 5.75,0.2,6.4,0.85, null, 7); hatch(F[2], 3.08,0.2,3.34,0.85, null, 4); hatch(F[2], 8.35,0.25,8.95,0.8, null, 7); hatch(F[4], 1.2,0.2,1.9,0.8, null, 8); pack(() => { [[1.45,0.28],[1.85,0.28],[5.85,0.28],[6.3,0.28]].forEach(([s,v]) => latch(F[3],s,v)); [[3.2,0.35],[3.2,0.75]].forEach(([s,v]) => { stick(box(0.2,0.012,0.09,0), gapM, F[2], s, v, 0.012, F0); }); vent(F[2], 9.35, 0.5, 0.3, 0.16, 5); stick(cyl(0.05,0.05,0.012,14), steel, F[3], 3.55, 0.6, 0.006); }, 'fittings');
  // boom: joints, flare blocks, number, stripe
  [10.75,11.7,12.7,13.7].forEach(s => frame(boom, i, s, 1, 5)); rivets(B[2], [10.8,0.9],[14.2,0.9], 38, 0.007); hatch(B[2], 11.85,0.2,12.5,0.85, null, 7); hatch(B[2], 12.85,0.2,13.5,0.85, null, 7);
  line(B[3], stations(10.2,14.5,0.3).map(s => [s,0.32]), team, 0.085, 0.0125, 0.12); flareP(boom.SD[i], 10.3, 2.38, 6, 3); number(boom.SD[i], '27', sd > 0 ? 11.42 : 10.98, 2.42, sd > 0 ? -0.19 : 0.19, 0.12, numM, 0.032);
  rivets(cov.SD[i], [11.0,2.8],[14.1,2.97], 34, 0.008); [11.6,12.4,13.2].forEach(s => line(cov.TP, [[s,0],[s,0.12*sd]], gapM, 0.018));
  // warning sensors, probes, formation strip
  [[F[3],0.62,0.04],[B[3],14.3,0.35]].forEach(([Q,s,v]) => { stick(cyl(0.07,0.085,0.05,14), skinD, Q, s, v, 0.015); stick(new THREE.SphereGeometry(0.052,12,8), glassD, Q, s, v, 0.036); });
  const q = F[2].pt(0.5,0.6); pack(() => { const a = q.clone().add(V3(0.04,0.03,0.13*sd)); rod(q,a,0.014,skinD,8); rod(a.clone().add(V3(-0.06,0,0)),a.clone().add(V3(0.42,0,0)),0.011,steel,8,0.007); }, 'pitot');
  const u = fus.BT.pt(1.35,0.45*sd); add(cyl(0.085,0.095,0.06,14), underD, u.x,u.y-0.015,u.z); add(cyl(0.068,0.068,0.015,14), lamp, u.x,u.y-0.048,u.z);
  [[F[3],4.5,0.75],[F[3],7.9,0.5],[F[2],5.6,0.5],[B[2],11.0,0.35],[B[2],13.9,0.5]].forEach(([Q,s,v]) => { stick(box(0.16,0.01,0.11,0), skinL, Q, s, v, 0.006, F0); });
});
// infrared sight ball under the nose, rescue hoist over the right door
{ const x = X(0.62), y = 0.66; pack(() => { add(cyl(0.13,0.16,0.14,18), underD, x,y+0.14,0); add(new THREE.SphereGeometry(0.185,20,14), skinD, x,y,0); add(box(0.03,0.14,0.12,0.008), skinD, x+0.165,y+0.01,-0.05); add(box(0.012,0.11,0.09,0), glassD, x+0.182,y+0.01,-0.05); lay(cyl(0.04,0.04,0.03,12), glassD, x+0.168,y+0.01,0.075); }, 'sight'); }
pack(() => { const p = fus.FC[0][1].pt(4.25,0.45); rod(p.clone().add(V3(-0.2,-0.02,0)), V3(p.x-0.05,2.78,1.36), 0.035, skinD, 10); rod(p.clone().add(V3(0.25,-0.02,0)), V3(p.x+0.03,2.78,1.36), 0.03, skinD, 10); lay(cyl(0.12,0.12,0.42,18), skinL, p.x, 2.76, 1.42); [0.215,-0.215].forEach(k => lay(cyl(0.135,0.135,0.025,18), skinD, p.x+k, 2.76, 1.42)); add(cyl(0.012,0.012,0.16,6), steel, p.x, 2.58, 1.42); add(new THREE.SphereGeometry(0.03,8,6), steel, p.x, 2.49, 1.42); }, 'hoist');
const Bb = fus.BT;
[[2.9,4.1],[4.3,5.5],[5.7,6.9],[7.1,8.1]].forEach(([a,b]) => { panel(Bb, a,-0.5,b,0.5, null); rivets(Bb,[a+0.05,-0.45],[b-0.05,-0.45],12,0.008); rivets(Bb,[a+0.05,0.45],[b-0.05,0.45],12,0.008); }); beacon(Bb, 6.98, 0, redL, 0.045); aerial(Bb, 5.6, 0, 0.16, 0.24);
beacon(cowl.TP, 9.4, 0, redL, 0.05); aerial(cowl.TP, 10.2, 0, 0.26, 0.26); aerial(cov.TP, 12.0, 0, 0.26, 0.26); aerial(cov.TP, 13.6, 0, 0.2, 0.22); stick(cyl(0.11,0.12,0.05,18), skinL, fus.TP, 2.85, 0, 0.02);
{ const p = fus.TP.pt(1.98,0); add(finG([[0.06,-0.03],[-0.24,-0.03],[-0.04,0.2],[0.03,0.19]],0.014), steel, p.x,p.y,0).name = 'cutter'; }
drape();
}});
