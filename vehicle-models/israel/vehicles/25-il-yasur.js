// Sikorsky CH-53 Yas'ur 2025: 20.4 m fuselage, six-blade 22.0 m rotor, 26.9 m with the rotors turning, 7.5 m over the tail rotor. s = metres aft of the nose.
// ROTOR MAST (3.70, 0), HUB y 5.18, axis +Y.  TAIL ROTOR HUB (-9.75, 5.08, -0.66), axis -Z.  Unarmed.
registerVehicle({ id:'il-yasur', name:"CH-53 Yas'ur 2025", nation:'Israel', role:'Heavy transport helicopter', build(K){
const XN = 10.2, X = s => XN - s;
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
const SEG = {0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 1:[[0.2,1.6],[0.6,2],[0.6,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }
// ---------------- lathes along X, fins, packed wheels and flare blocks ----------------
function lay(g, mat, x, y, z){ const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; }     // lathe axis to +X
const latheX = (prof, seg, mat, x=0, y=0, z=0) => lay(lathe(prof.map(([a,r]) => [Math.max(0,r),a]), seg), mat, x, y, z);
function finG(a, d=0.008){ const g = new THREE.ExtrudeGeometry(new THREE.Shape(a.map(p => new THREE.Vector2(p[0],p[1]))), {depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); return g; }
// main legs and castors share a drawn wheel, one mesh per paint
function wheelP(...a){ pack(() => wheel(...a), 'wheel', 'gear'); }
// UV-26 / ASO-2V block of flare tubes on a skin
function flareP(S, s, y, nx, ny){ pack(() => flares(S, s, y, nx, ny), 'flares'); }
// shared metals
const sat = r => ({flatShading:false, roughness:r}), smooth = {flatShading:false};
const glassM = M(0x1d2a2e, {flatShading:false, roughness:0.14, metalness:0.45}), glassD = M(0x131c20, {flatShading:false, roughness:0.12, metalness:0.45});
const steel = M(0x4a4d4a, {flatShading:false, roughness:0.55, metalness:0.4}), hubM = M(0x43443a, {flatShading:false, roughness:0.6, metalness:0.3}), chrome = M(0xc4c7c6, {flatShading:false, roughness:0.25, metalness:0.7});
const tyreM = M(0x1f1c1a, sat(0.92)), grooveM = M(0x0d0d0d, smooth), darkM = M(0x161816, sat(0.95));
const burnt = M(0x35322e, {flatShading:false, roughness:0.7, metalness:0.35}), nozD = M(0x12110f, sat(0.95));
const redL = M(0xa8281e, sat(0.35)), grnL = M(0x1f7a3c, sat(0.35));

// ---------------- paint: dark olive brown ----------------
const skin = paint('#4b4a38', sat(0.8)), skinL = paint('#525140', sat(0.8)), skinD = paint('#3c3b2d', sat(0.84)), under = paint('#474635', sat(0.82)), underD = paint('#3f3e2f', sat(0.8)), walk = paint('#34332a', sat(0.92));
const seamM = M(0x1f1e17, sat(0.9)), gapM = M(0x151410, sat(0.9)), fastM = M(0x26251c, smooth);
const white = paint(0x57564a, sat(0.7)), whiteD = paint(0x434238, sat(0.75));
const bladeM = M(0x2f2f2b, sat(0.8)), edgeM = M(0x5d5d59, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0x9a8644, sat(0.8));
const numM = M(0x99978a, sat(0.8)), dielM = paint('#3a3a33', sat(0.65)), tankM = paint('#504f3d', sat(0.72));

// ================= FUSELAGE: blunt nose, long box cabin, ramp upsweep, deep tail boom in one skin =================
const fus = hull({ nu:32,
  yt: pchip([[0,1.80],[0.05,1.98],[0.2,2.17],[0.5,2.38],[0.95,2.62],[1.5,2.88],[2.1,3.04],[3,3.10],[12.4,3.10],[14.2,3.16],[16.4,3.27],[18.4,3.34],[18.9,3.3]]),
  yb: pchip([[0,1.52],[0.05,1.32],[0.2,1.10],[0.5,0.90],[0.95,0.75],[1.6,0.63],[2.4,0.58],[10.3,0.58],[10.9,0.72],[12,1.24],[13.1,1.68],[14.4,2.02],[16.4,2.36],[18.2,2.62],[18.9,2.85]]),
  ym: pchip([[0,1.66],[1,1.74],[2.4,1.84],[10.4,1.84],[12.4,2.16],[14.4,2.56],[18.9,3.05]]),
  W: pchip([[0,0.10],[0.05,0.42],[0.2,0.72],[0.5,0.98],[0.95,1.17],[1.6,1.29],[2.4,1.34],[11,1.34],[12,1.27],[13.1,1.08],[14.4,0.82],[16.4,0.56],[18.2,0.36],[18.9,0.2]]),
  nt: pchip([[0,2.2],[0.6,2.5],[1.5,3.4],[2.6,5],[12,5],[14.4,3.2],[18.9,2.4]]), nb: pchip([[0,2.2],[0.6,2.5],[1.5,3.2],[2.6,4.6],[11,4.6],[13,3.2],[18.9,2.3]]) });
fus.mesh(0, 18.9, 0.2, skin, {cap0:true, cap1:true, at:[0.015,0.05,0.1,0.15,0.28,0.35]});
// gearbox and rotor pylon fairing on the roof
const cowl = hull({ yt: pchip([[3.3,3.12],[3.6,3.42],[4.2,3.8],[5.0,4.12],[5.9,4.3],[7.1,4.32],[8.0,4.16],[9.4,3.78],[11.2,3.42],[13,3.2],[13.8,3.1]]), yb:2.9, ym: pchip([[3.3,3.05],[5,3.3],[8,3.3],[13.8,3.02]]),
  W: pchip([[3.3,0.3],[3.7,0.62],[4.6,0.86],[6,0.92],[7.6,0.86],[9.2,0.62],[11.2,0.42],[13.8,0.2]]), nt: pchip([[3.3,2.4],[5,3],[8,2.8],[13.8,2.1]]), nb:3.5 });
cowl.mesh(3.3, 13.8, 0.2, skin, {cap0:true, cap1:true, name:'cowl'});
const cov = hull({ yt: s => fus.yt(s)+0.09, yb: s => fus.yt(s)-0.06, ym: s => fus.yt(s)-0.01, W:0.15, nt:2.6, nb:2, nu:16 }); cov.mesh(13.3, 18.2, 0.3, skinL, {cap0:true, cap1:true, name:'shaftCover'});

// ================= COCKPIT GLASS =================
{ const n = stick(new THREE.SphereGeometry(1,20,8,0,2*PI,0,PI/2), dielM, surface((a,b) => V3(X(0.02),1.66+a,b), () => V3(1,0,0)), 0, 0, 0, V3(0,1,0)); n.scale.set(0.26,0.13,0.34); n.name = 'radome'; }
[0,1].forEach(i => { const sd = i?-1:1, S = fus.A[i], Q = fus.SD[i];
  pane(S, [[0.42,0.06],[1.32,0.045],[1.36,0.62],[0.42,0.86]]); pane(S, [[0.42,0.95],[1.30,0.70],[1.18,1.18],[0.56,1.34]]);        // windscreen and quarter light
  pane(S, [[1.42,0.045],[2.02,0.04],[2.02,0.46],[1.42,0.52]]);                                                                    // roof light
  pane(Q, [[1.32,2.02],[2.06,2.02],[2.06,2.62],[1.46,2.58]]);                                                                     // sliding side window
  pane(Q, [[0.52,1.50],[0.98,1.40],[1.06,1.86],[0.60,1.90]]); pane(S, [[0.30,2.02],[0.92,1.95],[0.92,2.55],[0.30,2.68]]);          // lower side light and chin window
  pack(() => { const up = V3(0.04,0.035,0); rod(S.pt(1.26,0.42).clone().add(up), S.pt(0.6,0.34).clone().add(up), 0.011, darkM, 6); stick(cyl(0.04,0.045,0.05,8), steel, S, 1.32, 0.42, 0.02); stick(box(0.13,0.028,0.035,0.006), steel, Q, 2.2, 2.2, 0.02, F0); rod(Q.pt(1.28,1.98).add(V3(0,0,0.02*sd)), Q.pt(2.36,1.98).add(V3(0,0,0.02*sd)), 0.013, steel, 6); }, 'cockpitFit');
  rivets(S, [0.38,0.08],[0.38,1.35], 18, 0.008); rivets(S, [2.09,0.06],[2.09,0.55], 9, 0.008); rivets(Q, [1.3,1.93],[2.3,1.93], 11, 0.008); rivets(Q, [2.12,2.0],[2.12,2.62], 7, 0.008); rivets(S, [0.98,1.95],[0.98,2.6], 8, 0.008);
  pack(() => { stick(box(0.74,0.035,0.66,0.01), skinD, Q, 1.74, 1.58, 0.014, F0); [-1,0,1].forEach(a => [-1,1].forEach(b => stick(cyl(0.015,0.015,0.018,6), steel, Q, 1.74+a*0.31, 1.58+b*0.27, 0.036))); }, 'armour');
  const m = Q.pt(1.15,2.2); pack(() => { rod(m, m.clone().add(V3(0.2,0.05,0.3*sd)), 0.013, darkM, 6); add(box(0.03,0.27,0.17,0.01), skinD, m.x+0.21,m.y+0.06,m.z+0.37*sd); }, 'mirror');
  const q = S.pt(0.5,1.62); pack(() => { const a = q.clone().add(V3(0.05,0.02,0.12*sd)); rod(q,a,0.015,skinD,8); rod(a.clone().add(V3(-0.06,0,0)),a.clone().add(V3(0.46,0,0)),0.012,steel,8,0.007); }, 'pitot'); });

// ================= CREW DOOR, CABIN WINDOWS =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], o = V3(0,0,0.03*sd);
  [4.95,6.35,8.0,9.6].forEach(s => { pane(S, rectQ(s-0.24,1.98,s+0.24,2.46)); pack(() => { [1.92,2.52].forEach(y => rivets(S, [s-0.29,y],[s+0.29,y], 7, 0.008)); [-0.3,0.3].forEach(d => rivets(S, [s+d,1.97],[s+d,2.47], 6, 0.008)); }, 'rivets'); });
  if(!i){ loop(S, rectQ(2.72,0.86,3.82,2.72), gapM, 0.03); line(S, [[2.72,1.70],[3.82,1.70]], gapM, 0.024); pane(S, rectQ(2.98,1.98,3.56,2.46));                      // two-part crew door, right side
    pack(() => { rod(S.pt(2.68,2.8).add(o), S.pt(4.7,2.8).add(o), 0.02, steel, 6); [2.72,3.4,4.05,4.65].forEach(s => stick(box(0.07,0.07,0.05,0.008), skinD, S, s, 2.8, 0.018, F0)); stick(box(0.16,0.028,0.036,0.006), steel, S, 3.66, 1.86, 0.02, F0); [2.9,3.64].forEach(s => stick(cyl(0.03,0.03,0.16,8), skinD, S, s, 0.88, 0.02, V3(0,1,0)).rotateZ(PI/2)); }, 'doorRail'); rivets(S, [2.78,1.63],[3.76,1.63], 11, 0.008); rivets(S, [2.78,0.93],[3.76,0.93], 11, 0.008); [2.78,3.76].forEach(s => { rivets(S, [s,1.0],[s,1.58], 7, 0.008); rivets(S, [s,1.78],[s,2.64], 9, 0.008); }); }
  else { loop(S, rectQ(2.86,1.62,3.72,2.62), gapM, 0.03); pane(S, rectQ(3.0,1.94,3.58,2.46)); rivets(S, [2.92,1.68],[3.66,1.68], 9, 0.008); rivets(S, [2.92,2.56],[3.66,2.56], 9, 0.008); pack(() => { stick(box(0.15,0.028,0.036,0.006), steel, S, 3.28, 1.78, 0.02, F0); hinges(S, [[3.0,2.64],[3.58,2.64]]); }, 'gunHatch'); } });

// ================= ENGINES: long nacelles on the shoulders, barrel dust filters ahead, exhausts turned outwards =================
const EY = 3.52, EZ = 1.40;
const NAC = [1,-1].map(sd => { const h = hull({ nu:24, yt: pchip([[4.0,3.92],[4.35,3.98],[7.0,3.98],[8.2,3.9],[8.7,3.8]]), yb: pchip([[4.0,3.12],[4.35,3.05],[7.2,3.05],[8.7,3.22]]), ym:EY, W: pchip([[4.0,0.39],[4.35,0.45],[7.0,0.45],[8.2,0.40],[8.7,0.31]]), nt:2.7, nb:2.7, zc: s => sd*EZ }); h.mesh(4.0, 8.7, 0.2, skin, {cap0:true, cap1:true, name:'nacelle'}); return h; });
[1,-1].forEach((sd,i) => { const A = NAC[i].A[i], S = NAC[i].SD[i], z = EZ*sd, sg = i?-1:1, h = NAC[i];
  // filter barrel: band of vortex tubes round a flat face with a closed centre
  pack(() => { const x = X(4.05); latheX([[-0.15,0.30],[-0.05,0.43],[0.04,0.505],[0.92,0.505],[1.02,0.475],[1.04,0.43]], 28, skin, x, EY, z); latheX([[0.98,0.44],[0.98,0]], 24, darkM, x, EY, z);
    latheX([[0.98,0.25],[1.04,0.25],[1.12,0.20],[1.17,0.10],[1.18,0]], 20, skinD, x, EY, z); for(let k=0;k<14;k++){ const a = k*PI/7; const v = add(box(0.03,0.2,0.014,0), skinD, x+1.0, EY+Math.cos(a)*0.34, z+Math.sin(a)*0.34); v.rotation.x = a; } latheX([[0.99,0.335],[1.025,0.335],[1.025,0.35],[0.99,0.35]], 24, skinD, x, EY, z);
    for(let r=0;r<5;r++) for(let k=0;k<22;k++){ const a = (k+(r%2)*0.5)*2*PI/22; const d = add(cyl(0.032,0.032,0.012,6), darkM, x+0.2+r*0.135, EY+Math.cos(a)*0.506, z+Math.sin(a)*0.506); d.quaternion.setFromUnitVectors(V3(0,1,0), V3(0,Math.cos(a),Math.sin(a))); }
    [0.1,0.86].forEach(k => latheX([[k-0.02,0.505],[k-0.02,0.518],[k+0.02,0.518],[k+0.02,0.505]], 28, skinD, x, EY, z)); }, 'dustFilter');
  duct([{p:V3(X(8.3),EY,z),d:V3(-1,0,0.05*sd),w:0.34,h:0.34},{p:V3(X(8.75),EY,z+0.06*sd),d:V3(-0.95,0.02,0.3*sd),w:0.31,h:0.32},{p:V3(X(9.1),EY+0.01,z+0.24*sd),d:V3(-0.82,0.04,0.57*sd),w:0.30,h:0.32},{p:V3(X(9.36),EY+0.03,z+0.47*sd),d:V3(-0.74,0.05,0.67*sd),w:0.31,h:0.33}], burnt, 2.4, 0.022, 3);
  // saddle joining the pod to the roof, fire bottles, mounts
  add(box(3.3,0.36,0.62,0.04), skinD, X(6.35), 3.2, 1.08*sd).name = 'nacelleSaddle'; add(box(0.9,0.3,0.5,0.04), skinD, X(3.65), 3.12, 1.02*sd).name = 'filterSaddle';
  [4.5,5.5,6.5,7.5,8.25].forEach(s => { line(A, stations(0.15,2.95,0.15).map(a => [s,a]), seamM, 0.016); rivets(A, [s+0.05,0.2],[s+0.05,2.9], 26, 0.008); });
  hatch(S, 4.62,3.24,5.38,3.82, null, 8); hatch(S, 5.62,3.24,6.38,3.82, skinL, 8); hatch(S, 6.62,3.24,7.38,3.82, null, 8); pack(() => { [4.78,5.22,5.78,6.22,6.78,7.22].forEach(s => { latch(S,s,3.31); }); hinges(S, [[4.75,3.86],[5.25,3.86],[5.75,3.86],[6.25,3.86],[6.75,3.86],[7.25,3.86]]); vent(S, 7.88, 3.55, 0.4, 0.3, 7); vent(A, 5.0, 0.35, 0.4, 0.16, 6); }, 'cowlFit');
  const nl = stick(cyl(0.09,0.09,0.02,14), darkM, A, 6.0, 0.5, 0.004); });

// ================= SPONSONS WITH THE MAIN WHEEL BAYS, BIG EXTERNAL TANKS =================
const SP = [1,-1].map(sd => { const h = hull({ nu:24, yt: pchip([[6.5,1.35],[6.8,1.62],[7.5,1.84],[10.9,1.84],[11.8,1.62],[12.3,1.36]]), yb: pchip([[6.5,1.0],[6.8,0.78],[7.5,0.60],[10.9,0.62],[11.8,0.86],[12.3,1.14]]), ym:1.2, W: pchip([[6.5,0.2],[6.8,0.42],[7.5,0.62],[10.9,0.62],[11.8,0.42],[12.3,0.2]]), nt:3.2, nb:3.2, zc: s => sd*(1.72-0.3*cl01((s-11)/1.3)) }); h.mesh(6.5, 12.3, 0.2, skin, {cap0:true, cap1:true, name:'sponson'}); return h; });
[1,-1].forEach((sd,i) => { const A = SP[i].A[i], S = SP[i].SD[i], tz = 3.02*sd, ty = 1.30;
  [7.1,8.0,8.9,9.8,11.1].forEach(s => { line(A, stations(0.2,2.95,0.15).map(a => [s,a]), seamM, 0.016); rivets(A, [s+0.05,0.3],[s+0.05,2.9], 22, 0.008); }); hatch(S, 7.25,0.86,7.85,1.5, null, 6); hatch(S, 11.2,0.98,11.62,1.4, null, 4); pack(() => { [7.4,7.7].forEach(s => latch(S,s,0.92)); stick(cyl(0.07,0.07,0.014,14), steel, A, 7.6, 0.35, 0.008); stick(cyl(0.07,0.07,0.014,14), steel, A, 9.4, 0.35, 0.008); }, 'latches');
  patch(SP[i].TP, rectQ(7.2,-0.34,11.0,0.34), walk, 0.006, 16, 6); flareP(S, 11.35, 1.5, 5, 2);
  // dark wheel bay round the leg
  patch(SP[i].BT, rectQ(9.95,-0.42,11.05,0.42), darkM, 0.006, 6, 6);
  // tank: 4.9 m long, 0.96 m across, on a stub pylon
  const T = surface((x,a) => V3(X(x), ty+0.48*Math.cos(a), tz+0.48*sd*Math.sin(a)), (x,a) => V3(0,Math.cos(a),sd*Math.sin(a)));
  latheX([[-2.45,0],[-2.42,0.06],[-2.2,0.17],[-1.75,0.32],[-1.2,0.43],[-0.6,0.48],[1.1,0.48],[1.6,0.43],[2.05,0.31],[2.3,0.19],[2.42,0.08],[2.45,0]], 28, tankM, X(9.0), ty, tz).name = 'tank';
  pack(() => { [[-0.62,0.48],[0.25,0.48],[1.12,0.48]].forEach(([k,r]) => latheX([[k-0.025,r],[k-0.025,r+0.012],[k+0.025,r+0.012],[k+0.025,r]], 28, skinD, X(9.0), ty, tz)); for(let k=0;k<3;k++){ const a = PI/2+sd*0+k*2*PI/3+0.5; const g = finG([[-1.75,0.32],[-2.28,0.5],[-2.46,0.5],[-2.42,0.05]], 0.02), m = add(g, tankM, X(9.0), ty, tz); m.rotation.x = a; } add(cyl(0.07,0.075,0.05,12), steel, X(8.35), ty+0.485, tz); }, 'tankBands');
  [7.3,7.9,9.6,10.4].forEach(s => rivets(T, [s === 7.3 ? 8.45 : s === 7.9 ? 8.7 : s === 9.6 ? 9.55 : 9.1,0.3],[s === 7.3 ? 8.45 : s === 7.9 ? 8.7 : s === 9.6 ? 9.55 : 9.1,2.9], 18, 0.008)); line(T, [[8.0,1.1],[9.55,1.1]], seamM);
  pack(() => { const P = [[1.15,0.0],[1.0,0.17],[-0.95,0.17],[-1.25,0.0],[-0.95,-0.12],[1.0,-0.12]]; const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), {depth:0.42,bevelEnabled:true,bevelThickness:0.01,bevelSize:0.02,bevelSegments:1}); g.translate(0,0,-0.21); add(g, skin, X(9.0), 1.36, 2.42*sd); [-0.7,0,0.7].forEach(k => [0.12,-0.12].forEach(b => { const c = add(cyl(0.016,0.016,0.02,6), steel, X(9.0)+k, 1.36+0.2, 2.42*sd+b); })); [0.85,-0.85].forEach(k => add(box(0.12,0.1,0.14,0.012), steel, X(9.0)+k, 1.36, 2.62*sd)); rod(V3(X(8.3),1.42,2.3*sd), V3(X(8.3),1.6,2.75*sd), 0.02, steel, 6); }, 'tankPylon');
  const p = S.pt(6.95,1.25); add(new THREE.SphereGeometry(0.042,12,8), i?redL:grnL, p.x+0.04,p.y,p.z).name = 'navLight'; });

// ================= REFUELLING PROBE along the right side of the nose =================
pack(() => { const y = 1.06, z = 1.5; lay(cyl(0.085,0.085,2.3,16), skinL, X(1.55), y, z); lay(cyl(0.062,0.062,2.6,14), steel, X(-0.35), y, z); lay(cyl(0.075,0.075,0.08,14), whiteD, X(0.4), y, z); lay(cyl(0.05,0.066,0.2,14), chrome, X(-1.72), y, z); lay(cyl(0.05,0.05,0.12,12), darkM, X(-1.85), y, z); lay(cyl(0.085,0.05,0.16,14), skinD, X(2.76), y, z);
  [0.62,1.5,2.5].forEach(s => { add(box(0.12,0.16,Math.max(0.12,z-fus.wide(s,y)+0.06),0.012), skinD, X(s), y, (z+fus.wide(s,y))/2-0.02); lay(cyl(0.1,0.1,0.07,16), skinD, X(s), y, z); }); }, 'probe').forEach(m => m.name = 'refuelProbe');

// ================= REAR RAMP AND UPPER DOOR =================
[0,1].forEach(i => { const S = fus.SD[i], A = fus.A[i], lo = s => lerp(fus.yb(s),fus.ym(s),0.24); line(S, stations(10.35,13.3,0.25).map(s => [s,lo(s)]), gapM, 0.034); rivets(S, [10.5,lo(10.5)+0.09],[13.2,lo(13.2)+0.07], 30, 0.008); line(A, stations(1.75,3.1,0.12).map(a => [13.35,a]), gapM, 0.03);
  pack(() => { [10.8,11.4,12.0,12.6,13.1].forEach(s => latch(S,s,lo(s)+0.05)); }, 'latches'); const p = S.pt(11.9,lo(11.9)+0.35), q = S.pt(10.75,1.2); });
line(fus.BT, [[10.32,-1.1],[10.32,1.1]], gapM, 0.036); line(fus.BT, [[12.2,-0.85],[12.2,0.85]], gapM, 0.03);
pack(() => { [-0.85,-0.3,0.3,0.85].forEach(z => stick(cyl(0.035,0.035,0.22,8), skinD, fus.BT, 10.32, z, 0.018).rotateX(PI/2)); stations(10.6,13.1,0.25).forEach(s => stick(box(0.05,0.022,fus.W(s)*1.05,0.004), skinD, fus.BT, s, 0, 0.011, F0)); }, 'rampRibs');

// ================= TAIL PYLON, STABILISER ON THE RIGHT, TAIL ROTOR ON THE LEFT =================
const FIN = lifting({ name:'fin', O:V3(XN,2.8,0), B:V3(0,1,0), C:V3(0,0,1), n:12, le:[[0,16.4],[0.55,17.35],[2.35,19.1],[2.62,19.5]], te:[[0,18.7],[0.55,19.45],[2.35,20.42],[2.62,20.36]], th:[[0,0.62],[0.55,0.52],[2.35,0.40],[2.62,0.14]] });
[FIN.top,FIN.bot].forEach(S => { line(S, [[0.70,0.62],[0.70,2.4]], gapM, 0.022); line(S, [[0.2,0.62],[0.2,2.35]]); [0.75,1.3,1.85].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.08,b+0.05],[0.94,b+0.05], 18, 0.008); }); rivets(S, [0.23,0.68],[0.23,2.3], 20, 0.008); rivets(S, [0.67,0.68],[0.67,2.3], 20, 0.008); band(S, 2.14, 0.13); });
{ const S = FIN.top; hatch({pt:S.pt,nrm:S.nrm}, 0.28,0.84,0.60,1.22, null, 6); hatch(S, 0.28,1.38,0.60,1.76, null, 5); hatch(FIN.bot, 0.28,0.84,0.60,1.22, null, 6); pack(() => vent(FIN.bot, 0.42, 1.58, 0.12, 0.26, 4), 'louvres'); }
[0.9,1.5,2.1].forEach(b => wick(FIN,b,0.14)); { const p = FIN.pt(0.5,2.62,0); beacon(surface((a,b) => V3(p.x-a,p.y,b), () => V3(0,1,0)), 0, 0, redL, 0.05); const q = FIN.pt(1,1.7,0); add(new THREE.SphereGeometry(0.038,12,8), lamp, q.x, q.y, 0).name = 'tailLight'; }
{ const W = lifting({ name:'stabiliser', O:V3(XN,4.98,0), B:V3(0,0.03,1), C:V3(0,1,0), n:8, le:[[0.05,18.95],[2.95,19.3],[3.05,19.42]], te:[[0.05,20.2],[2.95,20.15],[3.05,20.05]], th:[[0.05,0.2],[2.95,0.12],[3.05,0.05]], mat:skin });
  [W.top,W.bot].forEach(S => { line(S, [[0.68,0.3],[0.68,2.9]], gapM, 0.018); line(S, [[0.2,0.3],[0.2,2.9]]); [0.9,1.6,2.3].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.1,b+0.05],[0.9,b+0.05], 9, 0.008); }); rivets(S, [0.23,0.35],[0.23,2.85], 26, 0.008); }); [1.2,2.0,2.8].forEach(b => wick(W,b,0.12));
  pack(() => { rod(W.pt(0.35,1.55,-1), V3(X(19.0),4.12,0.16), 0.034, white, 10); add(box(0.16,0.09,0.09,0.01), skinD, W.pt(0.35,1.55,-1).x, W.pt(0.35,1.55,-1).y-0.02, W.pt(0.35,1.55,-1).z); add(box(0.2,0.14,0.07,0.01), skinD, X(19.0), 4.12, 0.2); }, 'strut'); }
const TH = V3(X(19.95),5.08,-0.66); pack(() => { const a = add(lathe([[0.3,0],[0.3,0.18],[0.24,0.3],[0.17,0.42],[0,0.43]],22), skinD, TH.x,TH.y,-0.08); a.rotation.x = -PI/2; const b = add(cyl(0.08,0.085,0.24,14), steel, TH.x,TH.y,-0.54); b.rotation.x = PI/2; const c = add(new THREE.SphereGeometry(0.26,18,12), skinD, TH.x,TH.y,0.06); c.scale.z = 0.8; for(let k=0;k<10;k++){ const q = k*PI/5, m = add(cyl(0.015,0.015,0.03,6), steel, TH.x+Math.cos(q)*0.26,TH.y+Math.sin(q)*0.26,-0.27); m.rotation.x = PI/2; } }, 'tailGearbox');
const TR = group(TH.x,TH.y,TH.z); TR.userData.part = 'tail'; TR.name = 'tail';
{ const o = {R:2.44, th:0.05, twist:0.1, droop:0, chord:[[0.52,0.28],[0.72,0.39],[2.44,0.39]], sweep:[[0,0],[2.44,0]]}, bg = bladeGeo(o,0.52,2.44), t1 = bladeGeo(o,2.02,2.14,0.004), t2 = bladeGeo(o,2.32,2.42,0.004), le = bladeGeo({...o, chord:o.chord.map(p => [p[0],p[1]*0.15]), sweep:[[0,-0.099],[2.44,-0.099]]},0.85,2.4,0.002);
  const s = add(cyl(0.07,0.07,0.32,14), steel, 0,0,0.03,TR); s.rotation.x = PI/2; const h = add(cyl(0.2,0.2,0.13,20), hubM, 0,0,0,TR); h.rotation.x = PI/2; const c = add(cyl(0.13,0.07,0.11,14), steel, 0,0,-0.115,TR); c.rotation.x = PI/2;
  [0,1,2,3].forEach(k => { const J = group(0,0,0,TR); J.rotation.z = PI/2+0.35+k*PI/2; const Q = group(0,0,0,J); Q.rotation.x = PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(t2, tipM, 0,0,0,Q); add(le, edgeM, 0,0,0,Q); add(box(0.5,0.1,0.17,0.014), hubM, 0.33,0,0,Q); add(box(0.19,0.065,0.23,0.012), steel, 0.62,0,-0.01,Q); [0.57,0.68].forEach(x => add(cyl(0.018,0.018,0.085,6), steel, x,0,0.03,Q)); add(cyl(0.016,0.016,0.2,6), steel, 0.3,-0.06,0.13,Q); }); }
// tail skid under the boom
pack(() => { rod(V3(X(17.6),2.62,0), V3(X(18.0),1.92,0), 0.04, white, 10); rod(V3(X(18.4),2.72,0), V3(X(18.0),1.92,0), 0.03, steel, 8); add(box(0.36,0.035,0.15,0.01), steel, X(18.0), 1.905, 0); }, 'tailSkid');

// ================= MAIN ROTOR: six blades =================
const MX = X(6.5), HY = 5.18, RT = group(MX,HY,0); RT.userData.part = 'rotor'; RT.name = 'rotor';
mainRotor(RT, { n:6, k:1.62, a0:8, R:11.01, root:1.5, mast:0.8, th:0.078, twist:0.12, droop:0.5, chord:[[1.5,0.44],[2.2,0.66],[11.01,0.66]], sweep:[[1.5,0],[11.01,0]] });
rotorBase(MX, HY, 1.62, 0.8, 4.33);

// ================= UNDERCARRIAGE: twin wheels, nose leg and two legs from the sponsons =================
[1,-1].forEach((sd,i) => { const x = X(10.5), R = 0.37, z = 1.76*sd; [1,-1].forEach(k => wheelP(x, R, z+k*0.22, 0.24, k, 8));
  pack(() => { const a = add(cyl(0.05,0.05,0.5,12), steel, x,R,z); a.rotation.x = PI/2; add(new THREE.SphereGeometry(0.095,14,10), whiteD, x,R,z); rod(V3(x,R,z), V3(x+0.03,0.72,z), 0.06, chrome, 14); rod(V3(x+0.025,0.6,z), V3(x+0.08,1.0,z), 0.09, white, 16); rod(V3(x,R+0.02,z), V3(x+0.62,0.8,z), 0.045, white, 12); add(box(0.2,0.12,0.18,0.015), skinD, x+0.62,0.76,z); links(x-0.08, R+0.05, 0.66, z, -0.13, 0.02); [0.33,-0.33].forEach(k => { const d = add(box(1.05,0.3,0.022,0.006), skin, x+0.02, 0.52, z+k*1.42); d.rotation.x = k*0.5; }); [-0.35,0.35].forEach(k => [1,-1].forEach(e => rod(V3(x+k,0.62,z+e*0.36), V3(x+k,0.5,z+e*0.45), 0.014, steel, 6))); }, 'mainLeg', 'gear'); });
{ const x = X(2.35), R = 0.33; patch(fus.BT, rectQ(1.75,-0.34,2.95,0.34), darkM, 0.006); [1,-1].forEach(k => wheelP(x, R, 0.2*k, 0.2, k, 6));
  pack(() => { const a = add(cyl(0.045,0.045,0.4,10), steel, x,R,0); a.rotation.x = PI/2; add(cyl(0.08,0.08,0.14,12), whiteD, x,R,0).rotation.x = PI/2; rod(V3(x,R,0), V3(x+0.02,0.56,0), 0.05, chrome, 12); rod(V3(x+0.015,0.46,0), V3(x+0.05,0.75,0), 0.08, white, 14); links(x-0.07, R+0.03, 0.55, 0, -0.12, 0.018); [1,-1].forEach(k => { const d = add(box(1.12,0.3,0.022,0.006), skin, x-0.0, 0.46, 0.39*k); d.rotation.x = -k*0.14; [-0.4,0.4].forEach(e => rod(V3(x+e,0.6,0.3*k), V3(x+e,0.5,0.38*k), 0.013, steel, 6)); }); const l = lay(cyl(0.06,0.045,0.06,14), skinD, x+0.12, 0.62, 0); lay(cyl(0.05,0.05,0.012,14), lamp, x+0.155, 0.62, 0); }, 'noseLeg', 'gear'); }

// ================= ROOF WORKING DECKS, COWL PANELS =================
panel(cowl.TP, 8.55,-0.24,9.25,0.24, team); rivets(cowl.TP, [8.6,-0.2],[9.2,-0.2], 9, 0.008); rivets(cowl.TP, [8.6,0.2],[9.2,0.2], 9, 0.008);
[0,1].forEach(i => { const sd = i?-1:1, A = cowl.A[i], S = cowl.SD[i], T = cowl.TP;
  [4.3,5.2,7.7,8.45,9.35,10.4,11.6].forEach(s => { line(A, stations(0.04,1.45,0.13).map(a => [s,a]), seamM, 0.016); rivets(A, [s+0.05,0.1],[s+0.05,1.4], 14, 0.008); });
  hatch(S, 9.5,3.2,10.25,3.5, null, 9); hatch(S, 8.62,3.3,9.25,3.72, skinL, 8); hatch(S, 10.55,3.16,11.4,3.32, null, 10); pack(() => { [9.65,10.1,8.75,9.1].forEach(s => latch(S,s,3.36)); vent(T, 5.0, 0.44*sd, 0.55, 0.3, 8); vent(T, 7.95, 0.42*sd, 0.42, 0.28, 7); vent(A, 9.9, 0.5, 0.4, 0.14, 6);
    [3.75,4.3].forEach(s => { const p = A.pt(s,0.9), q = A.pt(s+0.3,0.9), N = A.nrm(s,0.9).multiplyScalar(0.06); rod(p,p.clone().add(N),0.011,steel,5); rod(q,q.clone().add(N),0.011,steel,5); rod(p.clone().add(N),q.clone().add(N),0.011,steel,5); }); }, 'deckFit');
  patch(fus.TP, rectQ(9.4,sd*0.72,12.0,sd*1.1), walk, 0.007, 12, 3); });
// oil cooler intake ahead of the mast
pack(() => { const x = X(3.98), y = 3.72; add(box(0.05,0.34,0.86,0.02), skinD, x+0.12, y, 0); add(box(0.02,0.26,0.76,0), darkM, x+0.15, y, 0); for(let k=0;k<6;k++) add(box(0.03,0.014,0.76,0), steel, x+0.155, y-0.11+k*0.044, 0); add(box(0.5,0.34,0.8,0.03), skin, x-0.12, y, 0); }, 'coolerIntake');

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i];
  const hoop = (s,a0,a1) => line(A, stations(a0,a1,0.12).map(a => [s,a]), seamM, 0.015);
  [2.5,4.25,5.65,7.1,8.8,10.25].forEach(s => { hoop(s, 0.75, 3.1); rivets(A, [s+0.05,0.8],[s+0.05,3.05], 34, 0.008); }); [11.6,12.7,13.7,14.7,15.7,16.7].forEach(s => { hoop(s, 0.3, 3.1); rivets(A, [s+0.05,0.35],[s+0.05,3.05], 28, 0.008); });
  [1.72,2.66].forEach(y => { line(S, [[3.95,y],[11.4,y]], seamM, 0.013); rivets(S, [4.0,y+0.05],[11.3,y+0.05], 80, 0.008); }); line(S, [[4.0,0.98],[6.6,0.98]], seamM, 0.013); rivets(S, [4.0,1.03],[6.5,1.03], 30, 0.008); rivets(S, [2.5,2.9],[12.3,2.94], 105, 0.008);
  [0.9,1.4,2.1,2.6].forEach(a => rivets(A, [13.8,a],[18.0,a], 48, 0.008));
  hatch(S, 4.35,1.1,5.1,1.6, skinL, 9); hatch(S, 5.75,1.1,6.4,1.6, null, 8); hatch(S, 11.0,2.05,11.52,2.5, null, 6); hatch(S, 11.75,2.0,12.55,2.45, skinL, 9); hatch(S, 2.2,0.95,2.6,1.45, null, 5); pack(() => { [4.5,4.95].forEach(s => latch(S,s,1.17)); [11.9,12.4].forEach(s => latch(S,s,2.07)); vent(S, 11.26, 2.72, 0.4, 0.16, 7); [[4.12,1.15],[4.12,1.95],[4.12,2.4],[4.12,2.85]].forEach(([s,y]) => { stick(box(0.24,0.012,0.10,0), gapM, S, s, y, 0.008, F0); stick(box(0.22,0.03,0.024,0.004), steel, S, s, y+0.03, 0.02, F0); }); stick(cyl(0.055,0.055,0.012,12), steel, S, 2.4, 2.35, 0.006); }, 'fittings');
  // boom: one slim stripe, number, flare blocks, towel-rail aerial on the left
  const yk = s => lerp(fus.ym(s),fus.yt(s),0.22); line(S, stations(12.9,17.3,0.25).map(s => [s,yk(s)]), team, 0.095, 0.0125, 0.12);
  number(S, '057', sd > 0 ? 15.55 : 14.62, 2.4, sd > 0 ? -0.2 : 0.2, 0.125, numM, 0.035); flareP(S, 13.95, 2.42, 6, 3); flareP(S, 16.55, 2.72, 5, 2);
  if(i) pack(() => { const y0 = 2.92, p = s => S.pt(s,fus.yt(s)-0.24).add(V3(0,0.03,-0.13)); rod(p(13.1),p(16.9),0.016,steel,8); [13.1,14.05,15.0,15.95,16.9].forEach(s => { rod(S.pt(s,fus.yt(s)-0.24), p(s), 0.016, skinD, 8); stick(box(0.1,0.02,0.07,0.004), skinD, S, s, fus.yt(s)-0.24, 0.008, F0); }); }, 'towelRail');
  rivets(cov.SD[i], [13.5,fus.yt(13.5)+0.05],[18.0,fus.yt(18)+0.05], 46, 0.008); [14.3,15.3,16.3,17.3].forEach(s => line(cov.A[i], [[s,0.02],[s,0.8],[s,1.4]], gapM, 0.02));
  // missile warning sensors, landing lamps
  [[S,0.62,2.06],[S,17.7,3.0]].forEach(([Q,s,y]) => { stick(cyl(0.085,0.1,0.06,14), skinD, Q, s, y, 0.02); stick(new THREE.SphereGeometry(0.062,12,8), glassD, Q, s, y, 0.045); });
  const u = fus.BT.pt(1.3,0.62*sd); add(cyl(0.1,0.11,0.07,14), underD, u.x,u.y-0.02,u.z); add(cyl(0.08,0.08,0.015,14), lamp, u.x,u.y-0.058,u.z); });
// small screwed plates scattered over the sides
[0,1].forEach(i => { const S = fus.SD[i], C = cowl.SD[i]; [[2.35,1.7],[4.6,1.82],[5.4,2.84],[6.9,2.25],[7.4,2.5],[8.6,2.3],[10.0,2.3],[10.6,2.8],[13.3,2.3],[15.2,2.62],[17.0,2.75]].forEach(([s,y]) => { stick(box(0.19,0.01,0.13,0), skinL, S, s, y, 0.007, F0); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q]) => stick(cyl(0.009,0.009,0.008,6), fastM, S, s+p*0.08, y+q*0.05, 0.013)); }); });
const Bb = fus.BT, Tt = cov.TP;
[[3.2,4.5],[4.7,6.0],[6.2,7.5],[7.7,9.0],[9.2,10.2]].forEach(([a,b]) => { panel(Bb, a,-0.55,b,0.55, null); rivets(Bb,[a+0.05,-0.5],[b-0.05,-0.5],13,0.008); rivets(Bb,[a+0.05,0.5],[b-0.05,0.5],13,0.008); }); beacon(Bb, 6.1, 0, redL, 0.05); aerial(Bb, 5.35, 0.2, 0.2, 0.28); aerial(Bb, 9.1, -0.2, 0.2, 0.28); aerial(Bb, 14.6, 0, 0.24, 0.3);
pack(() => { const p = Bb.pt(6.85,0); add(cyl(0.08,0.1,0.06,12), steel, p.x,p.y-0.02,0); add(new THREE.TorusGeometry(0.055,0.016,6,16), steel, p.x,p.y-0.08,0); }, 'cargoHook');
// satellite dome behind the pylon, beacons, blade aerials, wire cutters
{ const p = cowl.TP.pt(11.9,0); const d = add(new THREE.SphereGeometry(0.34,22,10,0,2*PI,0,PI/2), dielM, p.x, p.y-0.03, 0); d.scale.y = 0.72; d.name = 'satDome'; add(cyl(0.36,0.38,0.07,22), skinD, p.x, p.y-0.05, 0); rivets(surface((a,b) => V3(p.x+0.37*Math.cos(b), p.y-0.045+a, 0.37*Math.sin(b)), (a,b) => V3(Math.cos(b),0,Math.sin(b))), [0,0],[0,2*PI], 18, 0.008); }
beacon(cowl.TP, 10.6, 0, redL, 0.055); aerial(cowl.TP, 13.0, 0, 0.32, 0.32); aerial(Tt, 14.7, 0, 0.34, 0.32); aerial(Tt, 16.6, 0, 0.26, 0.28); stick(cyl(0.12,0.13,0.05,18), skinL, fus.TP, 2.75, 0, 0.02);
{ const p = fus.TP.pt(2.35,0); add(finG([[0.07,-0.03],[-0.28,-0.03],[-0.05,0.24],[0.03,0.23]],0.016), steel, p.x,p.y,0).name = 'cutter'; }
}});
