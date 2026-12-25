// Airbus Helicopters Tiger HAD: 14.08 m fuselage, four-blade 13 m rotor, 3.84 m to the hub and 4.32 m over the turning tail rotor. s = metres aft of the nose.
// ROTOR MAST (1.80, 0), HUB y 3.56, axis +Y.  TAIL ROTOR HUB (-6.08, 2.97, 0.42), axis +Z.  GUN MUZZLE (7.07, 0.64, 0)
// ROCKET POD MOUTHS (2.50, 1.42, +-1.04)  HELLFIRE NOSES (2.50, 1.46 and 1.20, +-1.56)  MISTRAL TUBE MOUTHS (2.80, 1.42, +-2.18)
registerVehicle({ id:'fr-tiger', name:'Tigre HAD', nation:'France', role:'Attack helicopter', build(K){
const XN = 7.0, X = s => XN - s;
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

// ================= FUSELAGE: narrow, slab-sided, long slim boom =================
const fus = hull({
  yt: pchip([[0,1.28],[0.05,1.35],[0.2,1.44],[0.6,1.59],[1.0,1.72],[2,1.8],[3,1.88],[4,1.98],[4.6,2.16],[5.5,2.3],[8,2.36],[9.5,2.33],[11.5,2.28],[13.0,2.24]]),
  yb: pchip([[0,1.2],[0.05,1.1],[0.2,1.02],[0.6,0.9],[1.2,0.83],[2.5,0.8],[5.6,0.82],[6.8,0.95],[7.8,1.24],[8.8,1.5],[10,1.66],[13.0,1.86]]),
  ym: pchip([[0,1.25],[0.6,1.28],[2,1.34],[5,1.45],[8,1.82],[10,1.98],[13,2.05]]),
  W: pchip([[0,0.04],[0.05,0.11],[0.2,0.2],[0.6,0.345],[1.2,0.455],[2.5,0.53],[4.5,0.57],[6.5,0.56],[7.6,0.47],[8.8,0.34],[10,0.27],[13.0,0.17]]),
  nt: pchip([[0,2],[0.6,2.6],[1.6,3.8],[6.5,3.8],[8.8,2.8],[13,2.4]]), nb: pchip([[0,2],[0.6,2.4],[1.6,3.2],[6.5,3.2],[8.8,2.6],[13,2.3]]) });
fus.mesh(0, 13.0, 0.14, skin, {cap0:true, cap1:true, at:[0.015,0.04,0.09,0.24,0.32]});
// engine and gearbox deck behind the rear cockpit
const cowl = hull({ yt: pchip([[3.95,2.86],[4.4,2.95],[5.2,2.98],[6.2,2.95],[7.2,2.82],[8.2,2.6],[9.4,2.4],[9.9,2.34]]), yb:1.9, ym: pchip([[3.95,2.2],[7,2.3],[9.9,2.15]]), W: pchip([[3.95,0.4],[4.6,0.47],[6.4,0.46],[7.6,0.38],[9,0.24],[9.9,0.12]]), nt: pchip([[3.95,3.0],[7,2.8],[9.9,2.2]]), nb:2 });
cowl.mesh(3.95, 9.9, 0.14, skin, {cap0:true, cap1:true, name:'cowl'});
const cov = hull({ yt: s => fus.yt(s)+0.07, yb: s => fus.yt(s)-0.06, ym: s => fus.yt(s)-0.02, W:0.1, nt:2.6, nb:2, nu:16 }); cov.mesh(9.7, 12.7, 0.25, skin, {cap0:true, cap1:true, name:'shaftCover'});

// ================= FLAT-PLATE CANOPY: pilot in front, gunner stepped up behind =================
// station: [s, sill y, sill half-width, shoulder y, shoulder hw, roof y, roof hw]
const CAN = [[0.98,1.62,0.37,1.70,0.30,1.725,0.2],[1.86,1.66,0.485,2.14,0.42,2.32,0.25],[2.52,1.70,0.515,2.23,0.445,2.42,0.27],[3.08,1.74,0.535,2.52,0.455,2.79,0.27],[3.98,1.80,0.55,2.62,0.46,2.87,0.29],[4.5,1.9,0.5,2.6,0.44,2.84,0.28]];
{ const ring = c => { const R = [[c[5]+0.012,0],[c[5],c[6]],[c[3],c[4]],[c[1],c[2]]]; return [...R.map(([y,z]) => V3(X(c[0]),y,z)), ...R.slice(1).reverse().map(([y,z]) => V3(X(c[0]),y,-z))]; };
  const n = CAN.length-1; for(let i=0;i<n;i++) add(loft([0,1,2,3,4,5,6].map(k => ring(CAN[i].map((v,q) => lerp(v,CAN[i+1][q],k/6)))), {hard:[0,1,2,3,4,5,6], cap0:i===0, cap1:i===n-1, wrap:true}), skin).name = 'canopy'; }
const cp = (i,k,sd) => { const c = CAN[i]; return V3(X(c[0]), c[1+k*2], c[2+k*2]*sd); }, mid = V3(X(2.6),1.7,0);
const FL = (i,j,k0,k1,sd) => facet(cp(i,k0,sd), cp(j,k0,sd), cp(j,k1,sd), cp(i,k1,sd), mid);
const CENTRE = (i,j) => facet(cp(i,2,-1), cp(j,2,-1), cp(j,2,1), cp(i,2,1), mid);
const glaze = (S,q) => { pane(S, q); };
glaze(CENTRE(0,1), rectQ(0.07,0.07,0.95,0.93)); glaze(CENTRE(1,2), rectQ(0.1,0.09,0.86,0.91)); glaze(CENTRE(2,3), rectQ(0.1,0.07,0.92,0.93)); glaze(CENTRE(3,4), rectQ(0.08,0.12,0.4,0.88));
[1,-1].forEach((sd,i) => {
  glaze(FL(0,1,1,2,sd), [[0.12,0.12],[0.95,0.08],[0.95,0.9],[0.12,0.84]]); glaze(FL(0,1,0,1,sd), [[0.26,0.2],[0.94,0.08],[0.94,0.92],[0.3,0.86]]);   // windscreen quarters
  glaze(FL(1,2,0,1,sd), rectQ(0.06,0.08,0.94,0.93)); glaze(FL(1,2,1,2,sd), rectQ(0.06,0.12,0.94,0.88));                                                // pilot
  glaze(FL(2,3,0,1,sd), [[0.1,0.08],[0.94,0.08],[0.94,0.92],[0.1,0.9]]); glaze(FL(2,3,1,2,sd), rectQ(0.08,0.12,0.94,0.88));                            // gunner's screen
  glaze(FL(3,4,0,1,sd), rectQ(0.05,0.1,0.8,0.93)); glaze(FL(3,4,1,2,sd), rectQ(0.05,0.12,0.66,0.88));                                                  // gunner
  const P = FL(1,2,0,1,sd), Q = FL(3,4,0,1,sd);
  pack(() => { [[P,0.03],[P,0.97],[Q,0.03]].forEach(([S,a]) => [0.25,0.75].forEach(b => stick(box(0.05,0.026,0.09,0.006), skinD, S, a, b, 0.012, V3(1,0,0)))); stick(box(0.13,0.025,0.03,0.006), steel, P, 0.5, 0.03, 0.018, F0); stick(box(0.13,0.025,0.03,0.006), steel, Q, 0.4, 0.04, 0.018, F0);
    const m = P.pt(0.02,0.55); rod(m, m.clone().add(V3(0.08,0.05,0.15*sd)), 0.008, darkM, 6); add(box(0.025,0.15,0.1,0.008), skinD, m.x+0.085, m.y+0.06, m.z+0.18*sd); }, 'canopyFit');
  [P,Q].forEach(S => { rivets(S, [0.0,0.035],[1,0.035], 12, 0.007); rivets(S, [0.0,0.965],[1,0.965], 12, 0.007); });
});
{ const w = CENTRE(0,1), up = V3(0.03,0.03,0), a = w.pt(0.05,0.5), b = w.pt(0.7,0.36); pack(() => { rod(a.clone().add(up), b.clone().add(up), 0.008, darkM, 6); rod(w.pt(0.42,0.22).add(up), w.pt(0.86,0.5).add(up), 0.007, darkM, 5); add(box(0.06,0.06,0.06,0.01), steel, a.x, a.y+0.02, a.z); }, 'wiper'); }

// ================= OSIRIS ROOF SIGHT ahead of the mast =================
{ const x = X(3.72), y = 3.13; pack(() => { add(cyl(0.13,0.17,0.12,22), skinD, x, 2.9, 0); add(cyl(0.15,0.15,0.03,22), steel, x, 2.965, 0); }, 'sightBase');
  add(lathe([[0,-0.17],[0.13,-0.17],[0.19,-0.13],[0.215,-0.05],[0.215,0.07],[0.19,0.14],[0.13,0.185],[0,0.2]],26), skinL, x, y, 0).name = 'sight';
  pack(() => { add(box(0.05,0.2,0.3,0.012), skinD, x+0.195, y+0.01, 0); add(box(0.012,0.14,0.13,0), glassD, x+0.224, y+0.015, -0.065); add(box(0.012,0.09,0.09,0), glassD, x+0.224, y+0.035, 0.075); lay(cyl(0.024,0.024,0.012,10), redL, x+0.224, y-0.045, 0.075); [1,-1].forEach(e => { const c = add(cyl(0.075,0.085,0.03,16), skinD, x, y+0.01, e*0.215); c.rotation.x = e*PI/2; }); add(new THREE.TorusGeometry(0.217,0.006,5,28), seamM, x, y+0.09, 0).rotation.x = PI/2; for(let k=0;k<8;k++){ const a = k*PI/4+0.2; add(cyl(0.01,0.01,0.012,6), steel, x+Math.cos(a)*0.16, y+0.165, Math.sin(a)*0.16); } }, 'sightFace'); }

// ================= ENGINES: twin MTR390, side sand filters, upturned suppressors =================
const NZ = 0.6, NAC = [1,-1].map(sd => { const h = hull({ yt: pchip([[4.72,2.66],[4.9,2.76],[5.6,2.84],[6.8,2.82],[7.6,2.7],[8.2,2.52]]), yb: pchip([[4.72,2.12],[4.9,2.06],[5.6,2.02],[6.8,2.04],[7.6,2.14],[8.2,2.28]]), ym:2.4, W: pchip([[4.72,0.25],[4.9,0.31],[5.6,0.34],[6.8,0.34],[7.6,0.29],[8.2,0.16]]), nt:3.0, nb:3.0, zc: s => sd*(NZ-0.12*cl01((s-7)/1.2)) });
  h.mesh(4.72, 8.2, 0.12, skin, {cap0:true, cap1:true, name:'nacelle'});
  // sand filter: boxed screen on the front and outer face
  pack(() => { const x = X(4.7), z = NZ*sd; add(box(0.16,0.5,0.46,0.03), skinD, x+0.03, 2.39, z); add(box(0.02,0.42,0.38,0), darkM, x+0.115, 2.39, z); for(let k=0;k<7;k++) add(box(0.03,0.012,0.38,0), steel, x+0.122, 2.21+k*0.06, z); for(let k=0;k<5;k++) add(box(0.03,0.42,0.012,0), steel, x+0.124, 2.39, z+(k-2)*0.085); }, 'intake');
  duct([{p:V3(X(7.35),2.52,0.62*sd),d:V3(-1,0.1,0.1*sd),w:0.22,h:0.22},{p:V3(X(7.7),2.6,0.72*sd),d:V3(-0.8,0.35,0.35*sd),w:0.2,h:0.185},{p:V3(X(7.95),2.72,0.86*sd),d:V3(-0.6,0.6,0.5*sd),w:0.185,h:0.165},{p:V3(X(8.1),2.87,0.98*sd),d:V3(-0.55,0.65,0.5*sd),w:0.19,h:0.165}], skinD, 3, 0.018, 3);
  return h; });
[0,1].forEach(i => { const sd = i?-1:1, h = NAC[i], S = h.SD[i], A = h.A[i], T = h.TP;
  [5.05,6.0,7.05].forEach(s => { line(A, stations(0.05,2.7,0.2).map(a => [s,a]), seamM, 0.015); rivets(A, [s+0.05,0.2],[s+0.05,2.6], 22, 0.008); }); line(S, [[4.85,2.4],[7.9,2.4]], seamM, 0.013);
  hatch(S, 5.12,2.16,5.92,2.66, null, 11); hatch(S, 6.1,2.16,6.95,2.66, null, 11); pack(() => { [5.3,5.75,6.25,6.8].forEach(s => latch(S,s,2.22)); hinges(S, [[5.3,2.7],[5.75,2.7],[6.3,2.7],[6.75,2.7]]); }, 'cowlFit');
  pack(() => { vent(S, 7.35, 2.42, 0.36, 0.26, 7); vent(T, 6.5, 0.03*sd, 0.6, 0.2, 10); vent(T, 5.35, 0.03*sd, 0.36, 0.2, 6); }, 'louvres'); });

// ================= STUB WINGS AND WEAPONS =================
const dih = -11*PI/180, WY = 1.98, wy = z => WY+Math.tan(dih)*(Math.abs(z)-0.5), WS = 5.35;
const WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,WY,0.5*sd), B:V3(0,Math.sin(dih),Math.cos(dih)*sd), C:V3(0,Math.cos(dih),-Math.sin(dih)*sd), n:8, le:[[0,4.62],[1.6,4.82],[1.7,4.9]], te:[[0,5.98],[1.6,5.86],[1.7,5.8]], th:[[0,0.27],[1.6,0.17],[1.7,0.11]], mat:skin }));
// Hellfire II: 1.63 m long, 178 mm across
function hellfire(x, y, z){ latheX([[-0.815,0],[-0.815,0.06],[-0.79,0.089],[0.52,0.089],[0.62,0.082],[0.7,0.066],[0.765,0.035]], 14, podM, x, y, z); const n = add(new THREE.SphereGeometry(0.062,12,8), glassD, x+0.735, y, z); n.scale.x = 1.1; [0.3,0.5].forEach(k => latheX([[k-0.012,0.088],[k-0.012,0.0915],[k+0.012,0.0915],[k+0.012,0.088]], 14, capM, x, y, z)); lay(cyl(0.05,0.05,0.012,10), darkM, x-0.818, y, z);
  for(let k=0;k<4;k++){ const a = PI/4+k*PI/2; const f = add(finG([[-0.8,0.085],[-0.8,0.155],[-0.66,0.155],[-0.42,0.085]],0.008), skinD, x, y, z); f.rotation.x = a; const g = add(finG([[0.36,0.085],[0.4,0.13],[0.44,0.13],[0.5,0.085]],0.008), skinD, x, y, z); g.rotation.x = a; } }
[0,1].forEach(i => { const sd = i?-1:1, W = WING[i], x0 = X(WS);
  // inner: 22-tube 68 mm rocket pod
  { const z = 1.04*sd; pylon(x0, z, 0.95, wy(z)-0.08, 1.66, skinL); pod68(x0+0.05, 1.42, z); }
  // middle: four Hellfires on their rail launcher
  { const z = 1.56*sd, x = x0+0.05; pylon(x0, z, 0.8, wy(z)-0.07, 1.62, skinL);
    pack(() => { add(box(1.25,0.045,0.16,0.01), steel, x-0.05, 1.585, z); add(box(1.2,0.44,0.05,0.012), skinD, x-0.05, 1.36, z); [1.5,1.23].forEach(y => { [1,-1].forEach(e => { add(box(1.2,0.035,0.05,0.006), steel, x-0.05, y+0.075, z+e*0.06); hellfire(x, y-0.035, z+e*0.125); add(box(0.08,0.05,0.09,0.008), skinD, x-0.6, y+0.07, z+e*0.09); }); }); [-0.45,0,0.45].forEach(k => add(box(0.05,0.4,0.07,0.006), steel, x-0.05+k, 1.37, z)); }, 'missile'); }
  // tip: two Mistral tubes one over the other
  { const z = 2.18*sd, x = x0+0.12, y = 1.42; pack(() => { add(box(0.8,0.36,0.05,0.012), skinD, x0, 1.5, z-0.1*sd); add(box(0.5,0.12,0.14,0.012), skinD, x0, wy(2.1), z-0.12*sd);
      [0.085,-0.085].forEach(k => { latheX([[-0.95,0],[-0.95,0.056],[-0.92,0.068],[0.9,0.068],[0.93,0.074],[0.97,0.074],[0.97,0.05]], 14, podM, x, y+k, z); [-0.86,-0.3,0.3,0.7].forEach(q => latheX([[q-0.02,0.068],[q-0.02,0.073],[q+0.02,0.073],[q+0.02,0.068]], 14, skinD, x, y+k, z)); lay(cyl(0.01,0.052,0.09,12), glassD, x+0.985, y+k, z); lay(cyl(0.05,0.05,0.012,10), darkM, x-0.952, y+k, z); }); [-0.32,0.32].forEach(q => add(box(0.06,0.34,0.05,0.006), steel, x0+q, y, z-0.06*sd)); }, 'mistral');
    const nl = add(new THREE.SphereGeometry(0.032,10,8), i?redL:grnL, x0+0.32, wy(2.2)+0.05, z-0.02*sd); add(box(0.09,0.05,0.07,0.008), skinD, nl.position.x-0.02, nl.position.y-0.03, nl.position.z-0.03*sd); }
  [W.top,W.bot].forEach(S => { line(S, [[0.72,0.3],[0.72,1.6]], gapM, 0.016); line(S, [[0.2,0.25],[0.2,1.6]]); [0.42,0.95,1.35].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.23,b+0.05],[0.69,b+0.05], 8, 0.008); }); rivets(S, [0.23,0.3],[0.23,1.58], 20, 0.008); rivets(S, [0.69,0.3],[0.69,1.58], 20, 0.008); }); band(W.top, 1.5, 0.11); [0.5,1.1].forEach(b => wick(W,b,0.1));
});
// Telson 22: twenty-two 68 mm rockets
function pod68(x, y, z){ pack(() => {
  latheX([[-0.8,0],[-0.8,0.15],[-0.74,0.185],[-0.6,0.205],[0.62,0.205],[0.78,0.195],[0.79,0.18],[0.775,0]], 20, podM, x, y, z);
  [-0.55,-0.18,0.2,0.56].forEach(k => latheX([[k-0.013,0.204],[k-0.013,0.21],[k+0.013,0.21],[k+0.013,0.204]], 20, skinD, x, y, z));
  const H = [[0,0]]; for(let k=0;k<7;k++) H.push([k*2*PI/7+0.2,0.076]); for(let k=0;k<14;k++) H.push([k*2*PI/14,0.148]);
  H.forEach(([a,r]) => { const b = y+Math.cos(a)*r, c = z+Math.sin(a)*r; lay(cyl(0.029,0.029,0.012,8), steel, x+0.778, b, c); lay(cyl(0.024,0.024,0.012,8), darkM, x+0.781, b, c); lay(cyl(0.005,0.017,0.05,7), capM, x+0.8, b, c); lay(cyl(0.02,0.02,0.012,7), darkM, x-0.802, b, c); });
  [-0.24,0.24].forEach(k => { add(box(0.07,0.06,0.05,0.01), steel, x+k, y+0.215, z); [1,-1].forEach(e => rod(V3(x+k,y+0.26,z+e*0.03), V3(x+k,y+0.175,z+e*0.105), 0.01, steel, 6)); });
}, 'rocketPod'); }

// ================= 30 mm CHIN GUN =================
{ const x = X(1.62), y = 0.665; add(lathe([[0,0.17],[0.24,0.17],[0.235,0.1],[0.2,0.04],[0.19,0]],24), skinD, x, y+0.02, 0).name = 'gunRing';
  pack(() => { [1,-1].forEach(e => add(box(0.36,0.2,0.035,0.012), skinL, x+0.02, y-0.01, e*0.125)); const t = add(cyl(0.05,0.05,0.3,14), steel, x+0.06, y-0.03, 0); t.rotation.x = PI/2; add(box(0.62,0.15,0.16,0.02), steel, x-0.04, y-0.03, 0); add(box(0.2,0.09,0.1,0.01), darkM, x-0.2, y+0.05, 0.05); [0,1,2,3].forEach(k => add(box(0.045,0.05,0.09,0.004), k%2?steel:darkM, x-0.28-k*0.02, y+0.02+k*0.045, 0.1)); add(box(0.3,0.05,0.07,0.01), skinD, x+0.1, y+0.075, 0); }, 'gun');
  pack(() => { lay(cyl(0.045,0.058,0.34,14), steel, x+0.42, y-0.03, 0); lay(cyl(0.026,0.032,1.0,12), darkM, x+1.05, y-0.03, 0); [0.68,1.05,1.38].forEach(k => lay(cyl(0.036,0.036,0.03,12), steel, x+k, y-0.03, 0)); lay(cyl(0.044,0.044,0.17,12), darkM, x+1.6, y-0.03, 0); [-0.05,0,0.05].forEach(k => add(box(0.018,0.02,0.092,0), nozD, x+1.6+k, y-0.03, 0)); lay(cyl(0.017,0.017,0.012,8), nozD, x+1.682, y-0.03, 0); }, 'gunBarrel');
  for(let k=0;k<10;k++){ const a = k*PI/5, b = add(cyl(0.01,0.01,0.012,6), steel, x+Math.cos(a)*0.21, y+0.075, Math.sin(a)*0.21); b.position.y = y+0.09; } }

// ================= NOSE: probes, lights, warning sensors, cutters =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], q = S.pt(0.42,1.34);
  pack(() => { const a = q.clone().add(V3(0.03,0.01,0.1*sd)); rod(q,a,0.013,skinD,8); rod(a.clone().add(V3(-0.06,0,0)),a.clone().add(V3(0.4,0,0)),0.011,steel,8,0.008); rod(a.clone().add(V3(0.4,0,0)),a.clone().add(V3(0.52,0,0)),0.006,chrome,6); }, 'pitot');
  [[0.72,1.12],[9.5,2.12]].forEach(([s,y]) => { stick(cyl(0.062,0.075,0.045,14), skinD, S, s, y, 0.014); stick(new THREE.SphereGeometry(0.046,12,8), glassD, S, s, y, 0.032); });
  stick(cyl(0.04,0.045,0.03,12), skinD, S, 0.95, 1.42, 0.01); stick(cyl(0.03,0.03,0.012,12), glassD, S, 0.95, 1.42, 0.027); });
{ const u = fus.BT.pt(0.95,0); add(cyl(0.085,0.095,0.06,16), underD, u.x, u.y-0.012, 0); add(cyl(0.068,0.068,0.015,16), lamp, u.x, u.y-0.046, 0); }
{ const p = fus.TP.pt(0.62,0); add(finG([[0.1,-0.03],[-0.16,-0.03],[0.02,0.2],[0.07,0.19]],0.014), steel, p.x, p.y, 0).name = 'cutter'; const q = CENTRE(1,2).pt(0.93,0.5); add(finG([[0.08,-0.03],[-0.12,-0.03],[0.0,0.17],[0.05,0.16]],0.014), steel, q.x, q.y, 0); const r = fus.BT.pt(0.5,0); add(finG([[0.08,0.04],[-0.16,0.04],[0.0,-0.16],[0.05,-0.15]],0.014), steel, r.x, r.y, 0); }

// ================= TAIL: swept fin, ventral fin with the wheel, tailplane and end plates =================
const FIN = lifting({ name:'fin', O:V3(XN,2.0,0), B:V3(0,1,0), C:V3(0,0,1), n:10, le:[[0,11.7],[0.35,12.35],[1.62,13.05],[1.76,13.2]], te:[[0,13.3],[0.35,13.55],[1.62,13.98],[1.76,13.96]], th:[[0,0.34],[0.35,0.24],[1.62,0.15],[1.76,0.06]] });
const VEN = lifting({ name:'ventral', O:V3(XN,2.05,0), B:V3(0,-1,0), C:V3(0,0,1), n:8, le:[[0,12.0],[0.5,12.45],[1.0,12.68],[1.12,12.78]], te:[[0,13.4],[0.5,13.45],[1.0,13.38],[1.12,13.28]], th:[[0,0.3],[0.5,0.19],[1.0,0.13],[1.12,0.06]] });
[FIN.top,FIN.bot].forEach(S => { line(S, [[0.7,0.45],[0.7,1.7]], gapM, 0.018); line(S, [[0.18,0.45],[0.18,1.6]]); [0.55,1.25].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.2,b+0.05],[0.66,b+0.05], 10, 0.008); }); rivets(S, [0.21,0.5],[0.21,1.58], 17, 0.008); rivets(S, [0.67,0.5],[0.67,1.58], 17, 0.008); band(S, 1.5, 0.1); });
[VEN.top,VEN.bot].forEach(S => { line(S, [[0.2,0.4],[0.2,1.02]]); line(S, [[0.05,0.72],[0.97,0.72]]); rivets(S, [0.23,0.4],[0.23,1.0], 9, 0.008); });
[0.6,1.0,1.55].forEach(b => wick(FIN,b,0.12)); { const p = FIN.pt(0.6,1.76,0); beacon(surface((a,b) => V3(p.x-a,p.y,b), () => V3(0,1,0)), 0, 0, redL, 0.034); const q = FIN.pt(1,1.3,0); add(new THREE.SphereGeometry(0.03,10,8), lamp, q.x, q.y, 0); }
const TPY = 2.06;
[1,-1].forEach((sd,i) => { const W = lifting({ name:'tailplane', O:V3(XN,TPY,0), B:V3(0,0,sd), C:V3(0,1,0), n:6, le:[[0.08,10.75],[1.62,10.95]], te:[[0.08,11.62],[1.62,11.55]], th:[[0.08,0.13],[1.62,0.08]] });
  [W.top,W.bot].forEach(S => { line(S, [[0.68,0.3],[0.68,1.56]], gapM, 0.016); [0.6,1.1].forEach(b => line(S, [[0.05,b],[0.97,b]])); rivets(S, [0.2,0.3],[0.2,1.55], 14, 0.008); rivets(S, [0.63,0.3],[0.63,1.55], 14, 0.008); });
  const E = lifting({ name:'endplate', O:V3(XN,TPY,1.64*sd), B:V3(0,1,0.12*sd), C:V3(0,-0.12*sd,1), n:8, le:[[-0.5,11.3],[-0.42,11.12],[0,10.72],[0.08,10.74],[0.6,11.24],[0.68,11.36]], te:[[-0.5,11.66],[-0.42,11.74],[0,11.72],[0.6,11.86],[0.68,11.84]], th:[[-0.5,0.03],[-0.42,0.06],[0,0.085],[0.6,0.055],[0.68,0.03]] });
  [E.top,E.bot].forEach(S => { line(S, [[0.68,-0.4],[0.68,0.62]], gapM, 0.016); line(S, [[0.06,0.12],[0.97,0.12]]); line(S, [[0.06,-0.12],[0.97,-0.12]]); rivets(S, [0.62,-0.4],[0.62,0.6], 12, 0.008); }); wick(E,0.55,0.1); wick(E,-0.35,0.1); });
// tail rotor on the right of the fin: composite three-blade, 2.7 m
const TH = V3(X(13.08),2.97,0.42); pack(() => { const a = add(lathe([[0.17,0],[0.17,0.12],[0.13,0.2],[0.09,0.26],[0,0.27]],18), skinD, TH.x,TH.y,0.03); a.rotation.x = PI/2; const b = add(cyl(0.045,0.05,0.16,14), steel, TH.x,TH.y,0.32); b.rotation.x = PI/2; const c = add(new THREE.SphereGeometry(0.15,16,10), skinD, TH.x,TH.y,-0.03); c.scale.z = 0.8; for(let k=0;k<8;k++){ const q = k*PI/4, m = add(cyl(0.01,0.01,0.03,6), steel, TH.x+Math.cos(q)*0.145,TH.y+Math.sin(q)*0.145,0.15); m.rotation.x = PI/2; } }, 'tailGearbox');
const TR = group(TH.x,TH.y,TH.z); TR.userData.part = 'tail'; TR.name = 'tail';
{ const o = {R:1.35, th:0.032, twist:0.1, droop:0, chord:[[0.3,0.17],[0.42,0.24],[1.35,0.24]], sweep:[[0,0],[1.35,0]]}, bg = bladeGeo(o,0.3,1.35), t1 = bladeGeo(o,1.24,1.33,0.004), le = bladeGeo({...o, chord:o.chord.map(p => [p[0],p[1]*0.15]), sweep:[[0,-0.061],[1.35,-0.061]]},0.5,1.3,0.002);
  const s = add(cyl(0.045,0.045,0.2,14), steel, 0,0,-0.04,TR); s.rotation.x = PI/2; const h = add(cyl(0.12,0.12,0.08,18), hubM, 0,0,0,TR); h.rotation.x = PI/2; const c = add(cyl(0.045,0.08,0.07,14), steel, 0,0,0.07,TR); c.rotation.x = PI/2;
  [0,1,2].forEach(k => { const J = group(0,0,0,TR); J.rotation.z = PI/2+k*2*PI/3; const Q = group(0,0,0,J); Q.rotation.x = -PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(le, edgeM, 0,0,0,Q); add(box(0.3,0.06,0.1,0.012), hubM, 0.2,0,0,Q); add(box(0.11,0.04,0.14,0.01), steel, 0.37,0,-0.01,Q); [0.33,0.41].forEach(x => add(cyl(0.012,0.012,0.055,6), steel, x,0,0.02,Q)); add(cyl(0.01,0.01,0.12,6), steel, 0.18,-0.04,0.08,Q); }); }

// ================= MAIN ROTOR =================
const MX = X(5.2), HY = 3.56, RT = group(MX,HY,0); RT.userData.part = 'rotor'; RT.name = 'rotor';
mainRotor(RT, { n:4, k:1.0, a0:22, R:6.5, root:0.95, mast:0.56, th:0.058, twist:0.1, droop:0.2, chord:[[0.95,0.34],[1.4,0.5],[5.95,0.5],[6.5,0.27]], sweep:[[0.95,0],[5.95,0],[6.5,0.2]] });
rotorBase(MX, HY, 1.0, 0.56, 2.99);

// ================= UNDERCARRIAGE =================
[1,-1].forEach(sd => { const x = X(5.05), R = 0.315, z = 1.19*sd, hz = 1.0*sd; wheelP(x, R, z, 0.2, sd, 8);
  pack(() => { rod(V3(x,R,z), V3(x,R,hz), 0.04, steel, 12); add(new THREE.SphereGeometry(0.07,14,10), whiteD, x,R,hz); rod(V3(x,R,hz), V3(x+0.62,0.92,0.66*sd), 0.05, white, 14, 0.066); add(box(0.34,0.24,0.34,0.05), skinL, x+0.66,0.96,0.56*sd); rod(V3(x+0.02,R+0.05,hz), V3(x-0.04,0.86,0.72*sd), 0.032, chrome, 12); rod(V3(x-0.02,0.66,0.82*sd), V3(x-0.08,1.12,0.52*sd), 0.05, white, 14); add(box(0.2,0.16,0.12,0.02), skinD, x-0.08,1.08,0.56*sd); [0.3,0.7].forEach(t => { const p = V3(x,R,hz).lerp(V3(x+0.62,0.92,0.66*sd),t); add(box(0.045,0.03,0.045,0.006), steel, p.x,p.y+0.05,p.z); }); rod(V3(x+0.02,R+0.08,hz), V3(x+0.6,0.99,0.68*sd), 0.008, gapM, 6); const b = add(cyl(0.12,0.12,0.03,18), steel, x,R,1.075*sd); b.rotation.x = PI/2; }, 'mainLeg', 'gear'); });
{ const x = X(12.98), R = 0.19; wheelP(x, R, 0, 0.13, 1, 6); pack(() => { [1,-1].forEach(e => { add(box(0.07,0.4,0.022,0.006), white, x+0.03, R+0.17, e*0.09); const h = add(cyl(0.035,0.035,0.02,10), steel, x,R,e*0.1); h.rotation.x = PI/2; }); add(box(0.14,0.06,0.21,0.012), whiteD, x+0.03, R+0.38, 0); rod(V3(x+0.03,R+0.4,0), V3(x+0.08,1.12,0), 0.045, white, 12); rod(V3(x+0.05,0.62,0), V3(x+0.07,0.8,0), 0.034, chrome, 12); links(x-0.03, 0.62, 0.9, 0, -0.08, 0.013); }, 'tailLeg', 'gear'); }

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i], C = cowl.A[i];
  const hoop = (s,a0=0.05,a1=3.1) => line(A, stations(a0,a1,0.17).map(a => [s,a]), seamM, 0.014);
  hoop(0.8,0.05); hoop(1.72,1.2); hoop(2.6,1.2); hoop(4.1,1.2); hoop(6.3,1.2); hoop(7.4,1.2); hoop(8.4,0.8); [9.4,10.4,11.9].forEach(s => { hoop(s,0.3); rivets(A,[s+0.05,0.45],[s+0.05,1.45],8,0.008); rivets(A,[s+0.05,1.75],[s+0.05,2.8],8,0.008); rivets(A,[s-0.05,1.75],[s-0.05,2.8],8,0.008); });
  [1.76,2.64,4.14,6.34,7.44,8.44].forEach(s => rivets(A, [s,1.9],[s,2.9], 13, 0.008));
  const yk = (s,k) => k >= 0 ? lerp(fus.ym(s),fus.yt(s),k) : lerp(fus.ym(s),fus.yb(s),-k), run = (a,b,k,st=0.35) => stations(a,b,st).map(s => [s,yk(s,k)]);
  line(S, run(0.8,8.4,0.02), seamM, 0.013); rivets(S, [1.2,1.52],[4.3,1.6], 40, 0.007); rivets(S, [1.2,1.12],[4.5,1.12], 40, 0.007);
  // crew steps, avionics and ammunition doors
  hatch(S, 1.05,0.98,1.65,1.24, null, 8); hatch(S, 1.82,0.96,2.52,1.28, null, 9); hatch(S, 2.7,0.96,3.6,1.36, null, 11); hatch(S, 2.7,1.42,3.4,1.64, null, 9); hatch(S, 3.7,1.42,4.45,1.78, skinD, 9); hatch(S, 6.42,1.34,7.3,1.86, null, 10); hatch(S, 7.52,1.62,8.3,2.0, null, 9); hatch(S, 8.55,1.8,9.25,2.1, skinD, 8);
  pack(() => { [[1.2,1.03],[1.5,1.03],[2.0,1.01],[2.35,1.01],[2.9,1.01],[3.4,1.01],[3.85,1.47],[4.3,1.47],[6.6,1.39],[7.1,1.39],[7.7,1.67],[8.1,1.67]].forEach(([s,y]) => latch(S,s,y)); }, 'latches');
  pack(() => { [[2.18,1.4],[3.66,1.14],[4.25,1.2]].forEach(([s,y]) => { stick(box(0.22,0.012,0.09,0), gapM, S, s, y, 0.008, F0); stick(box(0.2,0.026,0.022,0.004), steel, S, s, y+0.03, 0.02, F0); }); vent(S, 6.86, 2.05, 0.34, 0.14, 6); vent(S, 3.05, 1.53, 0.3, 0.12, 6); stick(cyl(0.05,0.05,0.012,14), steel, S, 4.75, 1.35, 0.006); }, 'steps');
  flareP(S, 9.05, 1.68, 6, 3); number(S, '14', sd > 0 ? 10.32 : 9.98, 2.02, sd > 0 ? -0.15 : 0.15, 0.1, numM, 0.028);
  line(S, run(8.65,12.1,-0.12,0.25), team, 0.075, 0.0125, 0.12); line(S, run(1.0,2.0,0.12,0.2), team, 0.05, 0.0125, 0.12);
  [4.9,6.6,8.0,9.0].forEach(s => { line(C, stations(0.05,1.3,0.17).map(a => [s,a]), seamM, 0.014); rivets(C, [s+0.05,0.15],[s+0.05,1.2], 10, 0.008); }); line(C, stations(4.5,9,0.5).map(s => [s,0.62]), seamM, 0.013); rivets(C, [4.6,0.66],[8.9,0.66], 40, 0.008);
  rivets(cov.SD[i], [9.8,2.36],[12.6,2.29], 28, 0.008); [10.4,11.1,11.8].forEach(s => line(cov.A[i], [[s,0.02],[s,0.8],[s,1.4]], gapM, 0.016));
  [[3.3,0.9],[5.6,1.2],[7.9,1.45],[10.9,1.9],[12.0,2.1]].forEach(([s,y]) => { stick(box(0.14,0.01,0.1,0), skinL, S, s, y, 0.006, F0); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q]) => stick(cyl(0.008,0.008,0.008,6), fastM, S, s+p*0.057, y+q*0.037, 0.012)); });
});
const Tt = cowl.TP, Bb = fus.BT, Bt = fus.TP;
panel(Tt, 6.35,-0.16,6.85,0.16, team); rivets(Tt, [6.39,-0.12],[6.81,-0.12], 8, 0.008); rivets(Tt, [6.39,0.12],[6.81,0.12], 8, 0.008); pack(() => vent(Tt, 7.4, 0, 0.6, 0.3, 10), 'grille'); beacon(Tt, 8.3, 0, redL, 0.045); aerial(Tt, 9.0, 0, 0.24, 0.24); aerial(cov.TP, 11.5, 0, 0.2, 0.2); stick(cyl(0.09,0.1,0.05,18), skinL, Tt, 8.65, 0, 0.018);
[[2.2,3.1],[3.3,4.3],[5.4,6.3],[6.5,7.4]].forEach(([a,b]) => { panel(Bb, a,-0.26,b,0.26, null); rivets(Bb,[a+0.05,-0.21],[b-0.05,-0.21],10,0.008); rivets(Bb,[a+0.05,0.21],[b-0.05,0.21],10,0.008); }); beacon(Bb, 4.8, 0, redL, 0.04); aerial(Bb, 8.1, 0, 0.16, 0.22); aerial(Bb, 10.6, 0, 0.18, 0.22);
drape();
}});
