// Mil Mi-8AMTSh transport helicopter: 18.4 m fuselage, five-blade 21.3 m rotor, 5.65 m over the tail rotor. s = metres aft of the nose.
// ROTOR MAST (4.0, 0), HUB y 4.55, axis +Y.  TAIL ROTOR HUB (-8.80, 3.70, -0.52), axis -Z.  ROCKET POD MUZZLES (2.30, 1.82, +-2.45) and (2.30, 1.82, +-3.20)
registerVehicle({ id:'ru-mi8', name:'Mil Mi-8AMTSh', nation:'Russia', role:'Armed transport helicopter', build(K){
const XN = 9.2, X = s => XN - s;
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
  const skin3 = (s0,s1,st,mat,o={}) => { const l = new Set(stations(s0,s1,st)); (o.at||[]).forEach(v => l.add(v)); const m = add(loft([...l].sort((a,b)=>a-b).map(s => ring(s)), {hard:o.hard?[nu/2,nu*1.5]:[], cap0:o.cap0, cap1:o.cap1}), mat); m.name = o.name||'body'; return m; };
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
// ---------------- camouflage laid on the skins ----------------
function hsh(i,j,k){ let h = Math.imul(i,374761393) ^ Math.imul(j,668265263) ^ Math.imul(k,1274126177); h = Math.imul(h ^ (h>>>13), 1103515245); h ^= h>>>16; return (h>>>0)/4294967296; }
function noise(x,y,z,lin){ const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), S = t => lin ? t : t*t*(3-2*t), u = S(x-xi), v = S(y-yi), w = S(z-zi); let r = 0;
  for(let a=0;a<2;a++) for(let b=0;b<2;b++) for(let c=0;c<2;c++) r += hsh(xi+a,yi+b,zi+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w); return r; }
function sheet(quads, S, mat, lift, cls){ if(!quads.length) return; const pos = [], uv = [], idx = [];
  quads.forEach(q => { const b = pos.length/3, C = S.pt(...q[0]).add(S.pt(...q[2])).multiplyScalar(0.5); let nn = null; q.forEach(([a,c]) => { const N = S.nrm(a,c); nn = nn||N; const p = S.pt(a,c).addScaledVector(N,lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3); });
    for(let i=1;i<q.length-1;i++) idx.push(b,b+i,b+i+1); const A = V3(...pos.slice(b*3,b*3+3)), E = V3(...pos.slice(b*3+3,b*3+6)), F = V3(...pos.slice(b*3+6,b*3+9)); if(E.sub(A).cross(F.sub(A)).dot(nn) < 0) for(let i=0;i<q.length-2;i++){ const k = idx.length-3*(q.length-2)+i*3, t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; } });
  // smooth normals straight from the skin
  const g = geom(pos,uv,idx), n = g.attributes.normal; let i = 0; quads.forEach(q => q.forEach(([a,c]) => { const N = S.nrm(a,c); if(N.lengthSq() > 0.5) n.setXYZ(i,N.x,N.y,N.z); i++; })); const m = add(g, mat); m.name = 'camo'; m.castShadow = false; return m; }
// hard-edged colour areas: field(s,b) above level[i] is painted mats[i]
function areas(S, s0, s1, ds, b0, b1, db, map, fields, mats){ const ns = Math.ceil((s1-s0)/ds), nb = Math.ceil((b1-b0)/db);
  fields.forEach((f,k) => { const Q = [], g = Array.from({length:ns+1},(_,i) => Array.from({length:nb+1},(_,j) => { const s = lerp(s0,s1,i/ns), b = lerp(b0,b1,j/nb); return [s,b,f(s,b)]; }));
    for(let i=0;i<ns;i++) for(let j=0;j<nb;j++){ const c = [g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]], q = []; c.forEach((p,n) => { const o = c[(n+1)%4]; if(p[2] > 0) q.push(p); if((p[2] > 0) !== (o[2] > 0)){ const t = p[2]/(p[2]-o[2]); q.push([lerp(p[0],o[0],t),lerp(p[1],o[1],t)]); } });
      if(q.length > 2){ const m = q.map(p => map(p[0],p[1])); if(Math.max(...m.map(p => p[0]))-Math.min(...m.map(p => p[0])) > 1e-3) Q.push(m); } }
    sheet(Q, S, mats[k], 0.0035+0.0015*k); }); }
const onWing = W => (s,b) => [Math.max(0.004, Math.min(0.994, W.f(s,b))), b];
const SEG = {0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 1:[[0.2,1.6],[0.6,2],[0.6,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }
// ---------------- additions for this pair of helicopters ----------------
// hull skin in two paints: top wraps over the back down to the belt angle, low carries on under the belly
function twoTone(h, s0, s1, st, belt, top, low, o={}){
  const l = new Set(stations(s0,s1,st)); (o.at||[]).forEach(v => l.add(v)); const S = [...l].sort((a,b) => a-b), n = o.n||30;
  const at = (s,a) => { a = Math.atan2(Math.sin(a),Math.cos(a)); return h.at(s,Math.abs(a),a<0?-1:1); };
  const half = (a0,a1,mat,name) => { const g = loft(S.map(s => Array.from({length:n+1},(_,i) => at(s, lerp(a0(s),a1(s),i/n)))), {closed:false}), nr = g.attributes.normal;
    S.forEach((s,i) => [0,n].forEach(j => { const a = j ? a1(s) : a0(s), w = Math.atan2(Math.sin(a),Math.cos(a)), N = h.A[w<0?1:0].nrm(s,Math.abs(w)); if(N.lengthSq() > 0.5) nr.setXYZ(i*(n+1)+j,N.x,N.y,N.z); }));
    const m = add(g, mat); m.name = name; };
  half(s => -belt(s), belt, top, 'body'); half(belt, s => 2*PI-belt(s), low, 'belly');
  [[s0,o.cap0,0],[s1,o.cap1,1]].forEach(([s,c,k]) => { if(c) add(loft(k ? [h.ring(s-0.01,0.004),h.ring(s,0.004)] : [h.ring(s,0.004),h.ring(s+0.01,0.004)], {cap0:!k, cap1:!!k}), top); });
}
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
// PZU dust separator: collar, annular slot, domed face with its ribs
function pzu(x, y, z, R, mat, ribM){ pack(() => {
  latheX([[-0.55,0],[-0.55,R*0.94],[-0.5,R],[-0.04,R],[0,R*0.965],[0,0]], 26, mat, x, y, z);
  latheX([[-0.02,0],[-0.02,R*0.9],[0.09,R*0.9],[0.09,0]], 22, darkM, x, y, z);
  const D = [[0.07,0],[0.07,R*0.9],[0.1,R*0.99],[0.17,R],[0.28,R*0.94],[0.38,R*0.8],[0.46,R*0.6],[0.51,R*0.36],[0.53,R*0.2]]; latheX([...D,[0.53,0]], 26, mat, x, y, z);
  for(let k=0;k<10;k++){ const a = k*PI/5; lay(cyl(0.012,0.012,0.12,5), steel, x+0.03, y+Math.cos(a)*R*0.95, z+Math.sin(a)*R*0.95); D.slice(3,-1).forEach((p,i) => { const q = D[i+4]; rod(V3(x+p[0]+0.004,y+Math.cos(a)*p[1],z+Math.sin(a)*p[1]), V3(x+q[0]+0.004,y+Math.cos(a)*q[1],z+Math.sin(a)*q[1]), 0.006, ribM, 4); }); }
  [[0.17,R],[0.38,R*0.8],[0.51,R*0.36]].forEach(([k,r]) => latheX([[k-0.01,r-0.012],[k-0.01,r+0.005],[k+0.01,r+0.003],[k+0.01,r-0.012]], 26, ribM, x, y, z));
  latheX([[0.5,R*0.19],[0.56,R*0.17],[0.59,R*0.08],[0.595,0]], 14, steel, x, y, z);
  [-0.12,-0.42].forEach(k => latheX([[k-0.012,R],[k-0.012,R+0.007],[k+0.012,R+0.007],[k+0.012,R]], 26, ribM, x, y, z));
}, 'pzu'); }
// main legs and castors share a drawn wheel, one mesh per paint
function wheelP(...a){ pack(() => wheel(...a), 'wheel'); }
// UV-26 / ASO-2V block of flare tubes on a skin
function flareP(S, s, y, nx, ny){ pack(() => flares(S, s, y, nx, ny), 'flares'); }
// shared metals
const sat = r => ({flatShading:false, roughness:r}), smooth = {flatShading:false};
const glassM = M(0x1d2a2e, {flatShading:false, roughness:0.14, metalness:0.45}), glassD = M(0x131c20, {flatShading:false, roughness:0.12, metalness:0.45});
const steel = M(0x4a4d4a, {flatShading:false, roughness:0.55, metalness:0.4}), hubM = M(0x5a5e58, {flatShading:false, roughness:0.6, metalness:0.3}), chrome = M(0xc4c7c6, {flatShading:false, roughness:0.25, metalness:0.7});
const tyreM = M(0x1f1c1a, sat(0.92)), grooveM = M(0x0d0d0d, smooth), darkM = M(0x161816, sat(0.95));
const burnt = M(0x35322e, {flatShading:false, roughness:0.7, metalness:0.35}), nozD = M(0x12110f, sat(0.95));
const redL = M(0xa8281e, sat(0.35)), grnL = M(0x1f7a3c, sat(0.35));

// ---------------- paint: dark green with quiet brown areas over pale blue ----------------
const skin = paint(0x3e4b33, sat(0.82)), skinL = paint(0x46533b, sat(0.82)), skinD = paint(0x353e2d, sat(0.84)), brown = paint(0x433c2e, sat(0.84)), under = paint(0x8ea4ae, sat(0.8)), underD = paint(0x788c95, sat(0.8));
const seamM = M(0x23281e, sat(0.9)), gapM = M(0x191c16, sat(0.9)), fastM = M(0x2c3326, smooth);
const white = paint(0x68726f, sat(0.7)), whiteD = paint(0x4a5348, sat(0.75));
const bladeM = M(0x3a3e3b, sat(0.8)), edgeM = M(0x5d605c, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0xa08a3c, sat(0.8));
const podM = paint(0x57604a, sat(0.75)), capM = M(0x5c5a40, smooth), numM = M(0x9a9c88, sat(0.8));
const shape = (s,b,o) => noise(s/1.55+o, b/0.8+3.3, o*1.7)*0.75+noise(s/0.7+o*3, b/0.4+9, 4.5)*0.25;
const camo = (S, s0, s1, b1, ds, o, part=0.33) => { const g = (s,b) => shape(s,b*(S.sd||1),o), mem = {}, mean = s => mem[s] || (mem[s] = [-1.4,-0.7,0,0.7,1.4].reduce((t,k) => t+[0.3,0.9,1.5].reduce((q,b) => q+g(s+k,b),0),0)/15), f = (s,b) => g(s,b)-mean(s), v = []; for(let i=0;i<40;i++) for(let j=0;j<12;j++) v.push(f(lerp(s0,s1,i/39),b1*j/11)); v.sort((a,b) => b-a); const lv = v[Math.floor(v.length*part)]; areas(S, s0, s1, ds, 0, b1, 0.075, (s,b) => [s,b], [(s,b) => f(s,b)-lv], [brown]); };

// ================= CABIN: round nose, straight sides, clamshell tail =================
const fus = hull({
  yt: pchip([[0,1.57],[0.05,1.72],[0.15,1.92],[0.4,2.21],[0.8,2.51],[1.3,2.77],[1.9,2.94],[2.6,3.0],[9.6,3.0],[10.7,2.98],[11.5,2.9]]),
  yb: pchip([[0,1.49],[0.05,1.33],[0.15,1.12],[0.4,0.87],[0.8,0.70],[1.3,0.61],[1.9,0.57],[2.6,0.55],[9.3,0.55],[9.9,0.66],[10.5,0.94],[11,1.36],[11.3,1.76],[11.5,2.2]]),
  ym: pchip([[0,1.53],[0.8,1.66],[1.9,1.77],[9.4,1.78],[10.1,1.9],[10.7,2.1],[11.5,2.52]]),
  W: pchip([[0,0.05],[0.05,0.27],[0.15,0.47],[0.4,0.77],[0.8,1.01],[1.3,1.17],[1.9,1.24],[2.6,1.25],[9.5,1.25],[10.1,1.21],[10.7,1.06],[11.1,0.86],[11.4,0.62],[11.5,0.48]]),
  nt: pchip([[0,2],[0.8,2.2],[1.4,2.6],[2.4,3.5],[9.5,3.5],[11.5,2.4]]), nb: pchip([[0,2],[0.8,2.2],[1.4,2.7],[2.4,3.4],[9.4,3.4],[11.5,2.3]]) });
const belt = s => 2.02 + 0.05*Math.sin(s*0.9);
twoTone(fus, 0, 11.5, 0.16, belt, skin, under, {cap0:true, cap1:true, at:[0.015,0.04,0.09,0.24,0.32], n:36});
fus.A[1].sd = -1.3; fus.A.forEach((S,i) => camo(S, 0.9, 11.4, 1.96, 0.16, 11));
// engine deck: twin engines ahead, gearbox and fan hump, tapering to the boom
const cowl = hull({ yt: pchip([[2.1,3.72],[2.3,3.84],[2.6,3.9],[4.4,3.94],[5.4,3.96],[6.2,3.84],[7,3.62],[8.4,3.42],[10,3.26],[11.2,3.12],[12,3.0]]), yb:2.7, ym: pchip([[2.1,3.3],[6,3.3],[9,3.08],[12,2.8]]),
  W: pchip([[2.1,0.95],[2.4,1.05],[3,1.08],[5,1.07],[6,0.98],[7,0.82],[8.4,0.68],[10,0.52],[11.2,0.42],[12,0.3]]), nt: pchip([[2.1,3.2],[6,2.9],[8,2.4],[12,2.1]]), nb:3.5 });
cowl.mesh(2.1, 12, 0.16, skin, {cap0:true, cap1:true, name:'cowl'}); cowl.A[1].sd = -1.4; cowl.A.forEach(S => camo(S, 2.15, 11.8, 1.5, 0.2, 23));
// tail boom
const boom = hull({ yt: pchip([[10.2,3.04],[11.2,3.05],[14.2,3.13],[17.6,3.23],[18.0,3.18]]), yb: pchip([[10.2,1.95],[11.2,1.96],[14.2,2.31],[17.6,2.67],[18.0,2.8]]), ym: pchip([[10.2,2.48],[11.2,2.5],[14.2,2.72],[17.6,2.95],[18,2.99]]), W: pchip([[10.2,0.6],[11.2,0.55],[14.2,0.4],[17.6,0.27],[18,0.17]]), nt:2.1, nb:2.1 });
twoTone(boom, 10.2, 18, 0.2, s => 2.05, skin, under, {cap1:true, n:26}); boom.A[1].sd = -1.2; boom.A.forEach(S => camo(S, 11.55, 17.8, 1.98, 0.2, 37));
const cov = hull({ yt: s => boom.yt(s)+0.07, yb: s => boom.yt(s)-0.06, ym: s => boom.yt(s)-0.02, W:0.12, nt:2.6, nb:2, nu:16 }); cov.mesh(11.6, 17.0, 0.25, skinL, {cap0:true, cap1:true, name:'shaftCover'});

// ================= COCKPIT GLASS =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.A[i];
  pane(S, [[0.24,0.07],[0.93,0.045],[0.93,1.02],[0.24,1.1]]); pane(S, [[1.0,0.045],[1.42,0.045],[1.42,0.62],[1.0,0.7]]);         // windscreen, roof light
  pane(S, [[1.02,0.82],[1.2,0.78],[1.2,1.44],[1.02,1.44]]); pane(S, [[1.27,0.8],[1.86,0.86],[1.86,1.46],[1.27,1.45]]);           // sliding side window
  pane(S, [[0.36,1.95],[0.84,1.86],[0.84,2.5],[0.36,2.62]]); pane(S, [[0.3,1.32],[0.88,1.3],[0.88,1.66],[0.32,1.72]]);          // chin and side lights
  pack(() => { const a = 1.12, p = S.pt(1.56,a), b = stick(new THREE.SphereGeometry(1,16,10,0,2*PI,0,PI/2), glassM, S, 1.56, a, 0, F0); b.scale.set(0.25,0.09,0.21); const g = new THREE.TorusGeometry(1,0.05,5,24); g.rotateX(PI/2); const r = stick(g, skinD, S, 1.56, a, 0.01, F0); r.scale.set(0.26,0.3,0.22);
    const up = V3(0.03,0.03,0), w0 = S.pt(0.9,0.5), w1 = S.pt(0.42,0.32); rod(w0.clone().add(up),w1.clone().add(up),0.009,darkM,6); stick(cyl(0.035,0.035,0.05,8), steel, S, 0.92, 0.5, 0.02);
    [[1.3,0.74],[1.8,0.78]].forEach(([s,q]) => stick(box(0.1,0.03,0.05,0.008), skinD, S, s, q, 0.012, F0)); stick(box(0.12,0.025,0.03,0.006), steel, S, 1.95, 1.3, 0.02, F0); }, 'cockpitFit');
  rivets(S, [0.965,0.08],[0.965,1.5], 20, 0.007); rivets(S, [1.48,0.05],[1.48,0.7], 9, 0.007); rivets(S, [1.93,0.7],[1.93,1.5], 10, 0.007); rivets(S, [0.98,0.755],[1.9,0.8], 12, 0.007);
  // bolted armour on the crew side, mirror
  const Q = fus.SD[i]; pack(() => { [[1.32,1.36,0.62],[1.98,1.4,0.5]].forEach(([s,y,L]) => { stick(box(L,0.03,0.52,0.008), skinD, Q, s, y, 0.012, F0); [-1,0,1].forEach(a => [-1,1].forEach(b => stick(cyl(0.014,0.014,0.016,6), steel, Q, s+a*(L/2-0.05), y+b*0.21, 0.034))); }); }, 'armour');
  const m = S.pt(1.1,1.3); pack(() => { rod(m, m.clone().add(V3(0.22,0.04,0.26*sd)), 0.012, darkM, 6); add(box(0.03,0.24,0.15,0.01), skinD, m.x+0.23,m.y+0.04,m.z+0.32*sd); }, 'mirror');
});

// ================= CABIN WINDOWS, DOORS, CLAMSHELLS =================
const tor = (r,t) => { const g = new THREE.TorusGeometry(r,t,6,22); g.rotateX(PI/2); return g; }, PG = cyl(0.175,0.175,0.03,20), PF = tor(0.185,0.02);
const port = (S,s,y) => { pack(() => { stick(PG, glassM, S, s, y, 0.0, F0); stick(PF, skinD, S, s, y, 0.01, F0); for(let k=0;k<10;k++){ const a = k*PI/5; stick(cyl(0.007,0.007,0.008,5), fastM, S, s+Math.cos(a)*0.23, y+Math.sin(a)*0.23, 0.011); } }, 'window'); };
[0,1].forEach(i => { const S = fus.SD[i], d0 = i ? 2.76 : 2.9, d1 = i ? 3.74 : 3.66; (i ? [4.5,5.2,6.6,7.4,8.2,9.0] : [4.5,5.2,6.6,7.4,8.2,9.0]).forEach(s => port(S, s, 2.02)); port(S, (d0+d1)/2, 2.06);
  loop(S, rectQ(d0,0.86,d1,2.5), gapM, 0.028); rivets(S, [d0+0.05,0.92],[d1-0.05,0.92], 11, 0.008); rivets(S, [d0+0.05,2.44],[d1-0.05,2.44], 11, 0.008); [d0+0.05,d1-0.05].forEach(s => rivets(S, [s,0.98],[s,2.4], 16, 0.008)); line(S, [[d0,1.62],[d1,1.62]], seamM);
  pack(() => { [2.58,0.79].forEach(y => { rod(S.pt(d0-0.05,y).add(V3(0,0,(i?-1:1)*0.03)), S.pt(d1+(i?1.0:0.8),y).add(V3(0,0,(i?-1:1)*0.03)), 0.018, steel, 6); [d0,d1,d1+0.7].forEach(s => stick(box(0.06,0.06,0.05,0.008), skinD, S, s, y, 0.015, F0)); }); stick(box(0.16,0.025,0.035,0.006), steel, S, d1-0.12, 1.5, 0.02, F0); stick(box(0.5,0.05,0.2,0.01), skinD, S, (d0+d1)/2, 0.68, 0.07, F0); }, 'doorRail');
  // clamshell door joint and hinges
  line(fus.A[i], stations(0.4,3.1,0.12).map(a => [9.62,a]), gapM, 0.026); line(fus.A[i], [[9.66,3.13],[10.4,3.13],[11.4,3.13]], gapM, 0.03); pack(() => { [1.05,1.45,1.95,2.45].forEach(y => stick(cyl(0.03,0.03,0.16,8), skinD, S, 9.62, y, 0.015, V3(0,1,0)).rotateZ(PI/2)); }, 'clamHinge'); hatch(S, 9.85,1.12,10.4,1.62, null, 7);
});

// ================= ENGINES: dust separators, fan, exhaust mixers, APU =================
[1,-1].forEach((sd,i) => { pzu(X(1.98), 3.4, 0.55*sd, 0.445, skinL, skinD);
  duct([{p:V3(5.05,3.4,0.8*sd),d:V3(-0.35,0,1*sd),w:0.27,h:0.25},{p:V3(4.92,3.4,1.12*sd),d:V3(-0.7,0,0.8*sd),w:0.29,h:0.27},{p:V3(4.6,3.38,1.38*sd),d:V3(-1,0,0.35*sd),w:0.3,h:0.29},{p:V3(4.1,3.35,1.46*sd),d:V3(-1,-0.02,0.03*sd),w:0.31,h:0.31},{p:V3(3.1,3.31,1.47*sd),d:V3(-1,-0.02,0.02*sd),w:0.31,h:0.31},{p:V3(2.75,3.28,1.5*sd),d:V3(-1,-0.05,0.2*sd),w:0.28,h:0.28},{p:V3(2.45,3.24,1.6*sd),d:V3(-0.85,-0.1,0.55*sd),w:0.27,h:0.27},{p:V3(2.3,3.21,1.71*sd),d:V3(-0.75,-0.12,0.7*sd),w:0.28,h:0.28}], skinD, 2.6, 0.018, 3);
  pack(() => { [4.05,3.65,3.2].forEach(x => { const m = add(new THREE.TorusGeometry(0.312,0.012,5,26), skinL, x, 3.35-(4.1-x)*0.04, 1.465*sd); m.rotation.y = PI/2; }); [3.85,3.05].forEach(x => { rod(V3(x,3.2,1.2*sd), V3(x,3.1,0.88*sd), 0.03, steel, 6); }); for(let k=0;k<7;k++) add(box(0.03,0.2,0.02,0), darkM, 3.45+k*0.055, 3.3, (1.785)*sd); }, 'mixerBands'); });
{ const f = [[-0.78,0],[-0.7,0.14],[-0.45,0.27],[-0.1,0.33],[0.35,0.345],[0.4,0.33],[0.39,0.29],[0.3,0.28],[0.3,0]]; latheX(f.slice(0,7), 26, skin, 6.55, 3.82, 0); pack(() => { lay(cyl(0.285,0.285,0.02,24), darkM, 6.86, 3.82, 0); for(let k=-3;k<=3;k++) add(box(0.02,0.014,2*Math.sqrt(0.0812-(k*0.078)**2),0), steel, 6.93, 3.82+k*0.078, 0); lay(cyl(0.07,0.07,0.05,12), steel, 6.9, 3.82, 0); }, 'fan'); }
{ const T = cowl.TP; tubeOn([V3(1.6,3.45,0.3),V3(1.5,3.5,0.55),V3(1.38,3.46,0.8)], 0.095, burnt, 12, 8); add(cyl(0.075,0.075,0.02,12), nozD, 1.37,3.458,0.812).quaternion.setFromUnitVectors(V3(0,1,0), V3(-0.4,-0.13,0.9).normalize()); }
[0,1].forEach(i => { const sd = i?-1:1, A = cowl.A[i], S = cowl.SD[i], T = cowl.TP;
  [2.5,3.6,5.3,6.7,8.3,9.9].forEach(s => { line(A, stations(0.04,1.5,0.13).map(a => [s,a]), seamM, 0.016); rivets(A, [s+0.05,0.1],[s+0.05,1.45], 14, 0.008); }); line(A, stations(2.5,9.9,0.5).map(s => [s,0.62]), seamM, 0.014); rivets(A, [2.6,0.66],[9.8,0.66], 60, 0.008);
  hatch(S, 2.62,3.08,3.5,3.6, skinL, 11); hatch(S, 5.42,3.08,6.55,3.5, null, 13); hatch(S, 7.0,3.05,8.1,3.3, skinL, 13); pack(() => { [2.75,3.35,5.6,6.35,7.2,7.9].forEach(s => latch(S,s,3.13)); hinges(S, [[2.8,3.64],[3.3,3.64],[5.7,3.54],[6.3,3.54]]); }, 'cowlFit');
  pack(() => { vent(T, 5.0, 0.52*sd, 0.6, 0.3, 9); vent(S, 6.85, 3.4, 0.2, 0.2, 4); [2.35,2.9,3.8].forEach(s => { const p = A.pt(s,0.85), q = A.pt(s+0.28,0.85), N = A.nrm(s,0.85).multiplyScalar(0.06); rod(p,p.clone().add(N),0.01,steel,5); rod(q,q.clone().add(N),0.01,steel,5); rod(p.clone().add(N),q.clone().add(N),0.01,steel,5); }); }, 'deckFit'); });
panel(cowl.TP, 7.1,-0.22,7.8,0.22, team); rivets(cowl.TP, [7.15,-0.18],[7.75,-0.18], 10, 0.008); rivets(cowl.TP, [7.15,0.18],[7.75,0.18], 10, 0.008);

// ================= EXTERNAL TANKS =================
[1,-1].forEach((sd,i) => { const z = 1.6*sd, y = 1.12, S = surface((x,a) => V3(X(x), y+0.44*Math.cos(a), z+0.41*sd*Math.sin(a)), (x,a) => V3(0,Math.cos(a),sd*Math.sin(a)));
  const t = latheX([[-0.55,0],[-0.5,0.16],[-0.38,0.31],[-0.2,0.405],[0.05,0.44],[2.45,0.44],[2.68,0.405],[2.86,0.31],[2.96,0.16],[3.0,0]], 26, i?skin:skin, 0, y, z); t.scale.x = 1; t.scale.z = 0.93; t.name = 'tank'; camo(Object.assign(S,{sd:i?-1.5:1}), 6.8, 9.1, 3.05, 0.25, 51, 0.25);
  pack(() => { [0.15,0.95,1.75,2.4].forEach(x => { const s = latheX([[x-0.03,0.44],[x-0.03,0.452],[x+0.03,0.452],[x+0.03,0.44]], 26, skinD, 0, y, z); s.scale.z = 0.93; [1.5,0.76].forEach(b => add(box(0.08,0.07,0.24,0.01), skinD, x, b, 1.32*sd)); }); add(cyl(0.065,0.07,0.05,12), steel, 1.35, y+0.45, z+0.03*sd); add(cyl(0.02,0.02,0.06,6), steel, 0.5, y-0.45, z); rod(V3(2.75,1.3,1.5*sd), V3(2.9,1.45,1.2*sd), 0.03, steel, 8); rod(V3(-0.3,1.3,1.5*sd), V3(-0.4,1.4,1.2*sd), 0.03, steel, 8); }, 'tankStraps');
  line(S, [[6.55,0.9],[9.05,0.9]], seamM); line(S, [[6.55,2.3],[9.05,2.3]], seamM); [7.0,8.2].forEach(s => rivets(S, [s,0.5],[s,2.6], 16, 0.008)); });
{ const h = latheX([[-0.35,0.12],[-0.3,0.19],[0.35,0.2],[0.5,0.15],[0.52,0.11]], 18, skinL, 3.35, 1.3, 1.36); h.name = 'heater'; add(cyl(0.11,0.11,0.02,14), darkM, 3.855, 1.3, 1.36).rotation.z = PI/2; }

// ================= OUTRIGGERS AND ROCKET PODS =================
const OX = 1.45, OY = 2.38;
[1,-1].forEach((sd,i) => { const W = lifting({ name:'outrigger', O:V3(XN,OY,1.15*sd), B:V3(0,0,sd), C:V3(0,1,0), n:8, le:[[0,7.38],[2.72,7.42],[2.8,7.5]], te:[[0,8.16],[2.72,8.12],[2.8,8.04]], th:[[0,0.17],[2.72,0.13],[2.8,0.07]], mat:skin });
  [W.top,W.bot].forEach(S => { [0.55,1.65,2.45].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.15,b+0.05],[0.85,b+0.05], 7, 0.008); }); line(S, [[0.68,0.1],[0.68,2.7]]); rivets(S, [0.3,0.15],[0.3,2.68], 28, 0.008); }); patch(W.top, rectQ(0.32,0.62,0.64,1.58), brown); band(W.top, 2.56, 0.13);
  pack(() => { [1.75,1.12].forEach(x => { rod(V3(x,OY-0.04,2.2*sd), V3(x,1.72,1.24*sd), 0.036, white, 10); add(box(0.13,0.12,0.08,0.01), skinD, x,1.71,1.24*sd); add(box(0.1,0.07,0.1,0.01), skinD, x,OY-0.07,2.2*sd); }); rod(V3(1.75,2.05,1.72*sd), V3(1.12,2.05,1.72*sd), 0.02, steel, 6); add(box(0.95,0.26,0.05,0.012), skinD, OX, OY, 1.25*sd); }, 'braces');
  [2.45,3.2].forEach(z => { pylon(OX, z*sd, 0.9, OY-0.06, 2.13, skinL); b8(OX, 1.82, z*sd, podM, skinD, capM); });
  { const p = V3(OX+0.12,OY,3.97*sd); add(new THREE.SphereGeometry(0.035,12,8), i?redL:grnL, p.x,p.y,p.z); } });

// ================= FIN, STABILISER, TAIL ROTOR =================
const FIN = lifting({ name:'fin', O:V3(XN,2.72,0), B:V3(0,1,0), C:V3(0,0,1), n:10, le:[[0,16.3],[0.32,16.9],[0.62,17.26],[1.18,17.68],[1.32,17.86]], te:[[0,17.95],[0.15,18.22],[0.6,18.36],[1.18,18.34],[1.32,18.2]], th:[[0,0.4],[0.5,0.32],[1.18,0.24],[1.32,0.1]] });
[FIN.top,FIN.bot].forEach((S,i) => { S.sd = 1; areas(S, 16.9, 18.36, 0.1, 0.5, 1.28, 0.1, onWing(FIN), [(s,b) => shape(s,b,61+i)-0.5], [brown]); line(S, [[0.62,0.45],[0.62,1.25]], gapM, 0.018); [0.56,0.92].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.1,b+0.05],[0.9,b+0.05], 12, 0.008); }); rivets(S, [0.58,0.5],[0.58,1.2], 10, 0.008); band(S, 0.74, 0.12); });
[1,-1].forEach((sd,i) => { const W = lifting({ name:'tailplane', O:V3(XN,2.62,0), B:V3(0,0,sd), C:V3(0,1,0), n:6, le:[[0.15,14.98],[1.4,15.08],[1.47,15.16]], te:[[0.15,15.86],[1.4,15.78],[1.47,15.7]], th:[[0.15,0.13],[1.4,0.09],[1.47,0.04]] });
  [W.top,W.bot].forEach(S => { line(S, [[0.6,0.4],[0.6,1.4]]); [0.75,1.1].forEach(b => line(S, [[0.05,b],[0.97,b]])); rivets(S, [0.2,0.4],[0.2,1.38], 12, 0.008); }); patch(W.top, rectQ(0.06,0.76,0.95,1.09), brown); wick(W,0.9,0.1); wick(W,1.38,0.1); });
{ const g = new THREE.Group(), x = -8.80, y = 3.70; pack(() => { const a = add(lathe([[0.2,0],[0.2,0.12],[0.16,0.2],[0.12,0.26],[0,0.27]],20), skinD, x,y,-0.04); a.rotation.x = -PI/2; const b = add(cyl(0.055,0.06,0.2,14), steel, x,y,-0.38); b.rotation.x = PI/2; const c = add(new THREE.SphereGeometry(0.17,16,10), skinD, x,y,0.04); c.scale.z = 0.75; for(let k=0;k<8;k++){ const q = k*PI/4, m = add(cyl(0.012,0.012,0.03,6), steel, x+Math.cos(q)*0.17,y+Math.sin(q)*0.17,-0.17); m.rotation.x = PI/2; } }, 'tailGearbox'); }
const TR = group(-8.80,3.70,-0.52); TR.userData.part = 'tail'; TR.name = 'tail';
{ const o = {R:1.95, th:0.036, twist:0.1, droop:0, chord:[[0.42,0.2],[0.58,0.27],[1.95,0.27]], sweep:[[0,0],[1.95,0]]}, bg = bladeGeo(o,0.42,1.95), t1 = bladeGeo(o,1.62,1.74,0.004), t2 = bladeGeo(o,1.86,1.93,0.004), le = bladeGeo({...o, chord:o.chord.map(p => [p[0],p[1]*0.15]), sweep:[[0,-0.069],[1.95,-0.069]]},0.7,1.9,0.002);
  const s = add(cyl(0.05,0.05,0.26,14), steel, 0,0,0.02,TR); s.rotation.x = PI/2; const h = add(cyl(0.13,0.13,0.1,18), hubM, 0,0,0,TR); h.rotation.x = PI/2; const c = add(cyl(0.05,0.09,0.08,14), steel, 0,0,-0.085,TR); c.rotation.x = -PI/2;
  [0,1,2].forEach(k => { const J = group(0,0,0,TR); J.rotation.z = PI/2+k*2*PI/3; const Q = group(0,0,0,J); Q.rotation.x = PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(t2, tipM, 0,0,0,Q); add(le, edgeM, 0,0,0,Q); add(box(0.42,0.07,0.11,0.012), hubM, 0.27,0,0,Q); add(box(0.14,0.045,0.16,0.01), steel, 0.5,0,-0.02,Q); add(cyl(0.03,0.03,0.13,10), steel, 0.2,0,0,Q); [0.46,0.54].forEach(x => add(cyl(0.013,0.013,0.06,6), steel, x,0,0.02,Q)); add(cyl(0.012,0.012,0.17,6), steel, 0.24,-0.05,0.09,Q); }); }
// tail bumper
pack(() => { rod(V3(-7.15,2.62,0), V3(-7.45,1.98,0), 0.032, white, 10); rod(V3(-7.75,2.7,0), V3(-7.45,1.98,0), 0.024, steel, 8); add(box(0.3,0.03,0.12,0.01), steel, -7.45, 1.97, 0); }, 'tailSkid');

// ================= MAIN ROTOR =================
const RT = group(4.0,4.55,0); RT.userData.part = 'rotor'; RT.name = 'rotor';
mainRotor(RT, { n:5, k:1.2, a0:10, R:10.65, root:1.15, mast:0.58, th:0.064, twist:0.12, droop:0.42, chord:[[1.15,0.36],[1.65,0.52],[10.65,0.52]], sweep:[[1.15,0],[10.65,0]] });
rotorBase(4.0, 4.55, 1.2, 0.58, 3.98);

// ================= UNDERCARRIAGE =================
[1,-1].forEach((sd,i) => { const x = 3.3, R = 0.43, z = 2.25*sd; wheelP(x, R, z, 0.28, sd, 8); const hz = 2.02*sd;
  pack(() => { rod(V3(x,R,z), V3(x,R,hz-0.04*sd), 0.05, steel, 12); add(new THREE.SphereGeometry(0.095,14,10), whiteD, x,R,hz); rod(V3(x,R+0.04,hz), V3(x+0.02,1.36,1.66*sd), 0.048, chrome, 12); rod(V3(x+0.015,1.12,1.755*sd), V3(x+0.06,2.32,1.27*sd), 0.078, white, 14); add(box(0.3,0.24,0.12,0.02), skinD, x+0.06,2.33,1.27*sd); [0.52,-0.52].forEach(d => { rod(V3(x,R,hz), V3(x+d,0.68,0.78*sd), 0.045, white, 12); add(box(0.2,0.12,0.16,0.015), skinD, x+d,0.68,0.78*sd); }); rod(V3(x+0.05,R+0.12,hz), V3(x+0.12,2.1,1.38*sd), 0.009, gapM, 6); const b = add(cyl(0.16,0.16,0.03,18), steel, x,R,2.095*sd); b.rotation.x = PI/2; [1.3,1.95].forEach(y => { const t = (y-1.12)/1.2, m = add(cyl(0.088,0.088,0.05,14), skinD, x+0.015+0.045*t,y,lerp(1.755,1.27,t)*sd); m.rotation.x = -0.385*sd; }); }, 'mainLeg'); });
{ const x = 7.45, R = 0.3; [1,-1].forEach(k => wheelP(x, R, 0.19*k, 0.17, k, 6));
  pack(() => { const a = add(cyl(0.035,0.035,0.36,10), steel, x,R,0); a.rotation.x = PI/2; add(cyl(0.065,0.065,0.14,12), whiteD, x,R,0).rotation.x = PI/2; rod(V3(x,R,0), V3(x+0.03,0.6,0), 0.045, chrome, 12); rod(V3(x+0.025,0.46,0), V3(x+0.05,0.86,0), 0.075, white, 14); rod(V3(x,0.36,0), V3(x-0.72,0.6,0), 0.034, white, 10); add(box(0.2,0.1,0.2,0.015), skinD, x-0.74,0.58,0); links(x+0.06, R+0.02, 0.56, 0, 0.12, 0.017); }, 'noseLeg'); }

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i];
  const hoop = (H,s,a0,a1) => line(H, stations(a0,a1,0.13).map(a => [s,a]), seamM, 0.015);
  [2.35,4.1,4.85,5.6,6.3,7.0,7.8,8.6].forEach(s => { hoop(A, s, 0.7, 3.1); rivets(A, [s+0.05,0.75],[s+0.05,1.45], 9, 0.008); rivets(A, [s+0.05,1.7],[s+0.05,3.05], 14, 0.008); }); hoop(A,1.99,0.5,3.1);
  [2.36,1.7,1.3].forEach(y => { line(S, [[3.95,y],[9.55,y]], seamM, 0.013); rivets(S, [4.0,y+0.05],[9.5,y+0.05], 52, 0.007); }); line(S, [[2.05,1.72],[d(i),1.72]], seamM, 0.013); rivets(S, [2.42,2.62],[9.5,2.62], 70, 0.007); rivets(S, [9.75,2.4],[11.2,2.6], 16, 0.008);
  hatch(S, 2.06,1.8,2.62,2.3, skinL, 7); latch(S,2.2,1.86); hatch(S, 4.95,1.36,5.55,1.66, skinL, 8); hatch(S, 8.68,1.36,9.45,1.66, skinD, 9); latch(S,8.85,1.41); latch(S,9.3,1.41); hatch(S, 0.5,1.22,0.95,1.44, i?null:skinL, 6);
  // flare blocks on the rear cabin, steps to the engine deck, static ports
  flareP(S, 9.15, 2.5, 6, 2); pack(() => { [[2.28,1.35],[2.28,2.45],[2.28,2.78]].forEach(([s,y]) => { stick(box(0.24,0.012,0.09,0), gapM, S, s, y, 0.008, F0); stick(box(0.22,0.028,0.022,0.004), steel, S, s, y+0.03, 0.02, F0); }); stick(cyl(0.05,0.05,0.012,12), steel, S, 2.65, 1.45, 0.006); stick(cyl(0.05,0.05,0.012,12), steel, S, 2.65, 1.2, 0.006); }, 'steps');
  number(S, '53', sd > 0 ? 10.36 : 9.86, 2.0, sd > 0 ? -0.2 : 0.2, 0.125, numM, 0.034);
  // boom: frames, one slim stripe, flare blocks, wire aerial
  const B = boom.A[i], Q = boom.SD[i], yk = s => lerp(boom.ym(s),boom.yt(s),0.28); [11.75,12.7,13.7,14.7,16.1,17.0].forEach(s => { hoop(B, s, 0.25, 3.1); rivets(B, [s+0.05,0.3],[s+0.05,1.3], 9, 0.008); rivets(B, [s+0.05,1.75],[s+0.05,2.95], 9, 0.008); }); [0.8,2.0].forEach(a => rivets(B, [11.85,a],[16.9,a], 56, 0.007));
  line(Q, stations(11.7,16.9,0.25).map(s => [s,yk(s)]), team, 0.085, 0.0125, 0.12); hatch(Q, 12.85,2.42,13.45,2.66, skinL, 7); flareP(Q, 14.2, 2.62, 6, 3);
  rivets(cov.SD[i], [11.7,3.075],[16.9,3.235], 46, 0.008); [12.6,13.6,14.6,15.6].forEach(s => line(cov.A[i], [[s,0.02],[s,0.8],[s,1.4]], gapM, 0.018));
  [[0.72,1.52],[11.35,2.42]].forEach(([s,y]) => { if(s < 1) return; stick(cyl(0.07,0.085,0.05,14), skinD, S, s, y, 0.015); stick(new THREE.SphereGeometry(0.052,12,8), glassD, S, s, y, 0.036); });
  // pitot tubes and landing lamps
  const q = S.pt(0.62,2.0); pack(() => { const a = q.clone().add(V3(0.05,0.05,0.12*sd)); rod(q,a,0.014,skinD,8); rod(a.clone().add(V3(-0.06,0,0)),a.clone().add(V3(0.5,0,0)),0.011,steel,8,0.007); }, 'pitot');
  const u = fus.BT.pt(1.7,0.55*sd); add(cyl(0.09,0.1,0.07,14), underD, u.x,u.y-0.02,u.z); add(cyl(0.072,0.072,0.015,14), lamp, u.x,u.y-0.058,u.z);
});
// small screwed plates, stringer rivets and fittings
[0,1].forEach(i => { const S = fus.SD[i], A = fus.A[i], C = cowl.SD[i]; [[2.2,1.08],[4.3,1.05],[5.75,2.32],[7.35,2.34],[9.2,1.08],[9.95,2.68],[10.6,2.35],[10.75,1.95]].forEach(([s,y]) => { stick(box(0.17,0.01,0.12,0), skinL, S, s, y, 0.007, F0); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q]) => stick(cyl(0.008,0.008,0.008,6), fastM, S, s+p*0.07, y+q*0.045, 0.013)); });
  [2.35,2.6,2.85].forEach(a => rivets(A, [2.45,a],[9.5,a], 70, 0.008)); [10.2,10.75].forEach(s => rivets(A, [s,0.6],[s,2.9], 24, 0.008)); [3.95,4.35,5.0].forEach(s => rivets(C, [s,3.05],[s,3.6], 8, 0.008)); });
function d(i){ return i ? 2.74 : 2.88; }
const Bb = fus.BT, Bt = boom.BT, Tt = boom.TP;
// weather radar thimble, sight ball under the chin, wire cutter
{ const n = add(new THREE.SphereGeometry(0.2,20,14), skinD, 9.1,1.5,0); n.scale.x = 0.85; n.name = 'radome'; pack(() => { const x = 8.35, y = 0.6, z = -0.42; add(cyl(0.12,0.16,0.16,16), underD, x,y+0.14,z); add(new THREE.SphereGeometry(0.17,18,12), skinD, x,y,z); add(box(0.03,0.13,0.1,0.008), skinD, x+0.15,y+0.01,z-0.03); add(box(0.01,0.1,0.07,0), glassD, x+0.168,y+0.01,z-0.03); lay(cyl(0.035,0.035,0.03,10), glassD, x+0.15,y+0.01,z+0.075); }, 'sight');
  const p = fus.TP.pt(1.62,0); add(finG([[0.05,-0.03],[-0.24,-0.03],[-0.05,0.17],[0.02,0.16]],0.012), skinD, p.x+0.05,p.y,0); }
[[2.4,3.5],[3.7,5.0],[5.2,6.5],[6.7,8.0],[8.2,9.3]].forEach(([a,b]) => { panel(Bb, a,-0.5,b,0.5, null); rivets(Bb,[a+0.05,-0.45],[b-0.05,-0.45],13,0.008); rivets(Bb,[a+0.05,0.45],[b-0.05,0.45],13,0.008); }); beacon(Bb, 6.6, 0, redL, 0.05); aerial(Bb, 5.1, 0, 0.18, 0.24); aerial(Bt, 12.3, 0, 0.2, 0.26); add(box(1.0,0.12,0.4,0.04), skinD, X(13.35), boom.yb(13.35)+0.0, 0).name = 'doppler';
beacon(cowl.TP, 9.2, 0, redL, 0.05); aerial(cowl.TP, 10.3, 0, 0.26, 0.26); aerial(Tt, 13.1, 0, 0.3, 0.26); aerial(Tt, 16.4, 0, 0.24, 0.24);
{ const a = Tt.pt(12.2,0.1), t = a.clone().add(V3(0,0.42,0.02)), e = FIN.pt(0.1,1.05,0); pack(() => { rod(a,t,0.014,steel,6); rod(t,e,0.005,gapM,5); }, 'wireAerial'); const p = FIN.pt(0.98,0.75,0); add(new THREE.SphereGeometry(0.034,12,8), lamp, p.x,p.y,p.z); }
}});
