// Kamov Ka-52 attack helicopter: 14.2 m fuselage, two contra-turning three-blade 14.5 m rotors on one mast, 4.95 m high. s = metres aft of the nose.
// ROTOR MAST (1.55, 0), LOWER HUB y 3.86, UPPER HUB y 4.62, axis +Y.  GUN MUZZLE (4.92, 1.36, 1.24).  No tail rotor: 'tail' is the round tail-cone light.
registerVehicle({ id:'ru-ka52', name:'Kamov Ka-52', nation:'Russia', role:'Attack helicopter', build(K){
const XN = 7.3, X = s => XN - s;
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

// ---------------- paint: very dark blue-grey over light grey-blue ----------------
const skin = paint(0x343f49, sat(0.8)), skinL = paint(0x3d4852, sat(0.8)), skinD = paint(0x2a323a, sat(0.84)), under = paint(0x8a9fac, sat(0.78)), underD = paint(0x70838f, sat(0.8));
const seamM = M(0x1b2025, sat(0.9)), gapM = M(0x14181b, sat(0.9)), fastM = M(0x20262b, smooth);
const white = paint(0x5b666e, sat(0.7)), whiteD = paint(0x474f55, sat(0.75)), radM = paint(0x2b3237, sat(0.7));
const bladeM = M(0x2b2e30, sat(0.8)), edgeM = M(0x5d605c, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0xa08a3c, sat(0.8));
const podM = paint(0x3f4a46, sat(0.75)), tubeM = paint(0x4a5444, sat(0.75)), capM = M(0x4c4a3a, smooth), numM = M(0x9aa2a6, sat(0.8));

// ================= FUSELAGE =================
const fus = hull({
  yt: pchip([[0,1.68],[0.04,1.83],[0.15,1.99],[0.4,2.13],[0.8,2.23],[1.4,2.3],[2.4,2.36],[3.6,2.44],[5,2.62],[6.5,2.7],[8.5,2.7],[10,2.64],[12,2.56],[13.95,2.5]]),
  yb: pchip([[0,1.56],[0.04,1.4],[0.15,1.23],[0.4,1.07],[0.8,0.96],[1.4,0.88],[2.4,0.84],[4,0.84],[6,0.9],[7.4,1.02],[8.6,1.25],[9.8,1.5],[11.2,1.7],[12.6,1.86],[13.95,2.03]]),
  ym: pchip([[0,1.62],[1.4,1.62],[5,1.72],[8,1.86],[10,2.05],[13.95,2.26]]),
  W: pchip([[0,0.06],[0.04,0.24],[0.15,0.42],[0.4,0.62],[0.8,0.78],[1.4,0.91],[2.2,0.99],[3.4,1.02],[5,1.0],[6.3,0.95],[7.4,0.84],[8.6,0.66],[9.8,0.5],[11,0.4],[12.4,0.32],[13.95,0.2]]),
  nt: pchip([[0,2],[0.8,2.2],[2,2.7],[5,3.0],[8,2.6],[10,2.3],[13.95,2]]), nb: pchip([[0,2],[0.8,2.2],[2,2.7],[6,2.8],[8.6,2.4],[13.95,2]]) });
const belt = s => 1.86 + 0.05*Math.sin(s*1.1) - 0.12*cl01((s-7)/3);
twoTone(fus, 0, 13.95, 0.16, belt, skin, under, {cap0:true, cap1:true, at:[0.015,0.04,0.09,0.24,0.32], n:32});
// radome skin over the nose cap
[1,-1].forEach((sd,i) => patch(fus.A[i], [[0.004,0.0],[1.02,0.0],[1.02,belt(1)],[0.004,belt(0)]], radM, 0.004, 26, 16, 2));
[0,1].forEach(i => line(fus.A[i], stations(0.02,3.12,0.14).map(a => [1.02,a]), gapM, 0.022));
// side-by-side cockpit: painted frame hull with the glass let in
const can = hull({ yt: pchip([[1.42,2.2],[1.7,2.42],[2.2,2.73],[2.7,2.96],[3.05,3.07],[3.6,3.14],[4.4,3.16],[5.3,3.1]]), yb:1.8, ym: pchip([[1.42,2.05],[2.4,2.24],[5.3,2.32]]),
  W: pchip([[1.42,0.6],[1.75,0.78],[2.2,0.89],[2.8,0.95],[3.6,0.97],[4.6,0.92],[5.3,0.8]]), nt: pchip([[1.42,2.6],[3,3.0],[5.3,2.8]]), nb:2 });
can.mesh(1.42, 5.3, 0.1, skin, {cap0:true, cap1:true, name:'canopy'});
// gearbox and engine-deck spine
const spine = hull({ yt: pchip([[4.3,3.02],[4.7,3.2],[5.4,3.27],[6.4,3.24],[7.4,3.08],[8.4,2.86],[9.4,2.68],[10,2.6]]), yb:2.2, ym:2.45, W: pchip([[4.3,0.62],[5,0.74],[6.6,0.72],[7.8,0.58],[9,0.38],[10,0.16]]), nt:2.6, nb:2 });
spine.mesh(4.3, 10, 0.14, skin, {cap0:true, cap1:true, name:'spine'});

// ================= GLASS =================
[0,1].forEach(i => { const sd = i?-1:1, S = can.A[i];
  pane(S, [[1.6,0.045],[2.66,0.045],[2.62,0.92],[1.72,0.98]]);                      // windscreen half
  pane(S, [[1.84,1.08],[2.66,1.0],[2.72,1.5],[1.78,1.5]]);                          // quarter light
  pane(S, [[2.82,0.88],[3.72,0.88],[3.72,1.5],[2.86,1.5]]);                         // crew door, front
  pane(S, [[3.84,0.88],[4.5,0.9],[4.36,1.46],[3.84,1.5]]);                          // crew door, rear
  pane(S, [[2.86,0.1],[3.72,0.1],[3.72,0.66],[2.86,0.64]]);                         // roof light
  pack(() => { [[2.8,0.84],[3.78,0.84],[4.55,0.86]].forEach(([s,a]) => stick(box(0.12,0.03,0.05,0.008), skinD, S, s, a, 0.012, F0)); stick(box(0.15,0.025,0.03,0.006), steel, S, 4.62, 1.4, 0.02, F0); }, 'doorFittings');
  rivets(S, [2.84,0.77],[4.5,0.79], 26, 0.007); rivets(S, [2.74,0.1],[2.74,1.45], 20, 0.007); rivets(S, [3.78,0.95],[3.78,1.5], 10, 0.007); line(S, [[2.8,0.72],[4.66,0.74],[4.66,1.52]], gapM, 0.016); line(S, [[3.96,0.02],[3.96,0.7]], seamM);
  // wiper on each windscreen
  const w0 = S.pt(1.64,0.5), w1 = S.pt(2.3,0.32), up = V3(0.02,0.035,0); pack(() => { rod(w0.clone().add(up), w1.clone().add(up), 0.008, darkM, 6); rod(S.pt(1.85,0.22).add(up), S.pt(2.52,0.36).add(up), 0.007, darkM, 5); add(box(0.06,0.05,0.06,0.01), steel, w0.x,w0.y+0.02,w0.z); }, 'wiper');
  // mirror on the door sill, door outline and hand holds down the flank
  const q = S.pt(2.72,1.45); pack(() => { rod(q, q.clone().add(V3(0.16,0.06,0.16*sd)), 0.01, darkM, 6); add(box(0.03,0.17,0.12,0.01), skinD, q.x+0.17,q.y+0.08,q.z+0.2*sd); }, 'mirror');
});

// ================= ENGINES: long shoulder nacelles, dust separators, turned-out exhausts =================
const NZ = 0.93, NAC = [1,-1].map(sd => { const h = hull({ yt: pchip([[5.1,3.0],[5.6,3.06],[6.8,3.06],[7.8,3.0],[8.5,2.86]]), yb: pchip([[5.1,2.26],[5.6,2.2],[6.8,2.19],[7.8,2.26],[8.5,2.4]]), ym: 2.63, W: pchip([[5.1,0.37],[5.7,0.41],[7,0.41],[7.8,0.37],[8.5,0.25]]), nt:2.4, nb:2.4, zc: NZ*sd });
  h.mesh(5.1, 8.5, 0.12, skin, {cap0:true, cap1:true, name:'nacelle'}); pzu(X(5.02), 2.63, NZ*sd, 0.37, skinL, skinD);
  duct([{p:V3(X(7.9),2.62,0.96*sd),d:V3(-1,0,0.05*sd),w:0.28,h:0.29},{p:V3(X(8.35),2.62,1.0*sd),d:V3(-1,0.02,0.16*sd),w:0.265,h:0.27},{p:V3(X(8.7),2.63,1.09*sd),d:V3(-1,0.05,0.4*sd),w:0.245,h:0.25},{p:V3(X(8.98),2.66,1.24*sd),d:V3(-0.85,0.1,0.62*sd),w:0.24,h:0.24},{p:V3(X(9.14),2.69,1.37*sd),d:V3(-0.75,0.13,0.72*sd),w:0.25,h:0.25}], skinD, 2.6, 0.018, 3);
  return h; });
[0,1].forEach(i => { const sd = i?-1:1, h = NAC[i], S = h.SD[i], T = h.TP;
  [5.45,6.7,7.85].forEach(s => line(h.A[i], stations(0.05,2.6,0.2).map(a => [s,a]), seamM, 0.016)); line(S, [[5.2,2.63],[8.2,2.63]], seamM, 0.014);
  hatch(S, 5.55,2.4,6.6,2.86, skinL, 14); hatch(S, 6.8,2.4,7.75,2.86, null, 13); [5.75,6.4,7.0,7.55].forEach(s => latch(S,s,2.48)); hinges(S, [[5.8,2.9],[6.35,2.9],[7.0,2.9],[7.5,2.9]]);
  pack(() => { vent(T, 7.3, 0.06*sd, 0.6, 0.22, 10); vent(S, 8.05, 2.66, 0.26, 0.24, 6); }, 'louvres'); panel(T, 5.6,-0.2,6.55,0.22, skinD); rivets(T, [5.65,-0.16],[6.5,-0.16], 12, 0.008); rivets(T, [5.65,0.18],[6.5,0.18], 12, 0.008);
  const g = stick(finG([[0.1,0],[-0.14,0],[-0.1,0.1],[0.0,0.1]],0.09), skinD, S, 6.72, 2.24, 0, F0); g.name = 'coolerScoop';
});

// ================= STUB WINGS AND WEAPONS =================
const dih = -3*PI/180, WY = 2.06, wy = z => WY+Math.tan(dih)*(Math.abs(z)-0.6);
const WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,WY,0.6*sd), B:V3(0,Math.sin(dih),Math.cos(dih)*sd), C:V3(0,Math.cos(dih),-Math.sin(dih)*sd), n:9, le:[[0,4.55],[0.3,4.88],[2.86,5.06],[2.95,5.12]], te:[[0,6.75],[0.3,6.56],[2.86,6.34],[2.95,6.28]], th:[[0,0.36],[0.4,0.25],[2.86,0.17],[2.95,0.12]], mat:skin }));
[0,1].forEach(i => { const sd = i?-1:1, W = WING[i];
  // inner: B-8 rocket pod; outer: six-round Vikhr launcher; middle: spare rail
  { const z = 1.72*sd; pylon(X(5.72), z, 1.15, wy(z)-0.08, 1.74, skinL); b8(X(5.72), 1.44, z, podM, skinD, capM); }
  { const z = 2.74*sd, x = X(5.7), y = 1.52; pylon(x, z, 1.15, wy(z)-0.07, 1.74, skinL);
    pack(() => { add(box(1.7,0.05,0.12,0.012), steel, x, 1.7, z); [-0.95,0,0.95].forEach(k => { add(box(0.05,0.035,0.46,0.006), skinD, x+k, 1.655, z); add(box(0.05,0.03,0.46,0.006), skinD, x+k, 1.345, z); [1,-1].forEach(e => add(box(0.05,0.33,0.025,0.006), skinD, x+k, 1.5, z+e*0.225)); });
      for(let r=0;r<2;r++) for(let c=-1;c<=1;c++){ const a = y+0.05-r*0.148, b = z+c*0.146; latheX([[-1.4,0],[-1.4,0.06],[-1.37,0.069],[1.36,0.069],[1.4,0.06],[1.4,0]], 14, tubeM, x, a, b); [-1.32,-0.5,0.5,1.32].forEach(k => latheX([[k-0.025,0.069],[k-0.025,0.074],[k+0.025,0.074],[k+0.025,0.069]], 14, skinD, x, a, b)); lay(cyl(0.052,0.052,0.012,12), capM, x+1.402, a, b); lay(cyl(0.04,0.04,0.012,10), darkM, x-1.402, a, b); } }, 'missile'); }
  { const z = 2.24*sd; pylon(X(5.6), z, 0.8, wy(z)-0.07, 1.82, skinL); }
  // wing skin
  [W.top,W.bot].forEach(S => { line(S, [[0.7,0.4],[0.7,2.8]], gapM, 0.018); line(S, [[0.22,0.35],[0.22,2.8]]); [0.75,1.62,2.4].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.25,b+0.05],[0.67,b+0.05], 9, 0.008); }); rivets(S, [0.25,0.4],[0.25,2.78], 32, 0.008); rivets(S, [0.67,0.4],[0.67,2.78], 32, 0.008); });
  patch(W.top, rectQ(0.27,0.8,0.65,1.56), skinL); patch(W.top, rectQ(0.25,0.32,0.66,0.7), skinD); band(W.top, 2.62, 0.16);
  // tip pod: warning sensors fore and aft, UV-26 flare cassettes in the lower half
  { const z = 3.62*sd, y = wy(3.6), x = X(5.62), T = hull({ yt: pchip([[4.72,y+0.06],[4.8,y+0.13],[5,y+0.19],[6.2,y+0.19],[6.45,y+0.12],[6.52,y+0.06]]), yb: pchip([[4.72,y-0.07],[4.8,y-0.14],[5,y-0.21],[6.2,y-0.21],[6.45,y-0.13],[6.52,y-0.07]]), ym:y, W: pchip([[4.72,0.05],[4.8,0.1],[5,0.145],[6.2,0.145],[6.45,0.1],[6.52,0.05]]), nt:3.2, nb:3.2, zc:z, nu:16 }); T.mesh(4.72,6.52,0.1,skinL,{cap0:true,cap1:true,name:'tipPod'});
    pack(() => { [[4.76,1],[6.48,-1]].forEach(([s,e]) => { const q = add(new THREE.SphereGeometry(0.075,14,10), glassD, X(s),y,z); q.scale.x = 0.9; }); [5.3,5.85].forEach(s => { for(let a=0;a<8;a++) for(let b=0;b<3;b++) add(box(0.04,0.012,0.05,0), darkM, X(s)+(a-3.5)*0.055, y-0.212, z+(b-1)*0.075); }); [[5.05],[5.58],[6.12]].forEach(([s]) => add(box(0.03,0.018,0.27,0), skinD, X(s), y-0.21, z)); }, 'tipPodFit');
    line(T.A[i], stations(0.1,3.0,0.2).map(a => [5.08,a]), seamM); line(T.A[i], stations(0.1,3.0,0.2).map(a => [6.14,a]), seamM); hatch(T.SD[i], 5.2,y-0.08,6.0,y+0.1, null, 10); stick(new THREE.SphereGeometry(0.032,10,8), i?redL:grnL, T.SD[i], 4.95, y+0.02, 0.01); wick(W,2.6,0.12); wick(W,1.9,0.12); }
});

// ================= 30 mm GUN on the right flank =================
{ const y = 1.36, z = 1.24, S = fus.SD[0];
  const H = hull({ yt: pchip([[4.35,1.5],[4.6,1.6],[6.1,1.62],[6.5,1.5]]), yb: pchip([[4.35,1.26],[4.6,1.14],[6.1,1.12],[6.5,1.24]]), ym:1.38, W: pchip([[4.35,0.1],[4.7,0.2],[6.1,0.2],[6.5,0.08]]), nt:3.4, nb:3.4, zc:0.98, nu:16 }); H.mesh(4.35, 6.5, 0.12, skin, {cap0:true, cap1:true, name:'gunFairing'}); hatch(H.SD[0], 5.25,1.22,6.2,1.54, skinL, 11); latch(H.SD[0],5.45,1.27); latch(H.SD[0],6.0,1.27);
  pack(() => { add(box(0.95,0.17,0.17,0.02), steel, X(4.95), y, z); add(box(0.34,0.1,0.13,0.012), darkM, X(5.2), y+0.12, z); [0.115,-0.115].forEach(k => add(box(0.2,0.3,0.03,0.01), skinD, X(4.72), y, z+k)); lay(cyl(0.05,0.05,0.27,12), chrome, X(4.72), y, z).rotation.set(PI/2,0,0); add(box(0.26,0.2,0.16,0.015), skinD, X(4.72), y+0.02, 1.1); [0,1,2,3].forEach(k => add(box(0.05,0.04,0.12,0.004), k%2?steel:darkM, X(5.2)-k*0.052, y+0.17-k*0.012, z-0.03-k*0.03)); }, 'gun');
  pack(() => { lay(cyl(0.05,0.066,0.42,14), steel, X(4.3), y, z); lay(cyl(0.029,0.036,1.62,12), darkM, X(3.3), y, z); [2.7,3.3,3.9].forEach(s => lay(cyl(0.039,0.039,0.035,12), steel, X(s), y, z)); lay(cyl(0.046,0.046,0.16,12), darkM, X(2.46), y, z); [0.035,-0.035].forEach(k => add(box(0.014,0.02,0.096,0), nozD, X(2.46)+k, y, z)); lay(cyl(0.019,0.019,0.012,8), nozD, X(2.381), y, z); rod(V3(X(4.35),y-0.075,z), V3(X(3.8),y-0.07,z), 0.016, chrome, 8); add(box(0.05,0.09,0.05,0.006), steel, X(3.82), y-0.035, z); }, 'gunBarrel');
  const p = S.pt(3.6,1.3); patch(S, rectQ(2.5,1.2,4.25,1.52), skinD, 0.006); }     // blast plate

// ================= NOSE: sight ball under the chin, probes, lights =================
{ const x = X(1.35), y = 0.62; add(cyl(0.21,0.27,0.16,22), underD, x, 0.86, 0); const b = add(new THREE.SphereGeometry(0.255,26,18), skinD, x, y, 0); b.name = 'sight';
  pack(() => { add(new THREE.TorusGeometry(0.257,0.007,5,30), seamM, x, y, 0); [1,-1].forEach(k => { const e = add(cyl(0.1,0.13,0.05,16), skinD, x, y, k*0.24); e.rotation.x = k*PI/2; }); add(box(0.05,0.2,0.15,0.012), skinD, x+0.225, y+0.03, -0.07); add(box(0.012,0.16,0.11,0), glassD, x+0.253, y+0.03, -0.07); lay(cyl(0.058,0.058,0.05,14), skinD, x+0.225, y+0.06, 0.1); lay(cyl(0.048,0.048,0.012,14), glassD, x+0.253, y+0.06, 0.1); lay(cyl(0.034,0.034,0.05,10), skinD, x+0.22, y-0.06, 0.09); lay(cyl(0.026,0.026,0.012,10), redL, x+0.248, y-0.06, 0.09); }, 'sightFace'); }
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], q = S.pt(1.0,1.92); pack(() => { const a = q.clone().add(V3(0.03,0.03,0.13*sd)); rod(q,a,0.014,skinD,8); rod(a.clone().add(V3(-0.08,0,0)),a.clone().add(V3(0.5,0,0)),0.012,steel,8,0.009); rod(a.clone().add(V3(0.5,0,0)),a.clone().add(V3(0.68,0,0)),0.006,chrome,6); }, 'pitot');
  [[0.95,1.66],[12.6,2.28]].forEach(([s,y]) => { stick(cyl(0.07,0.085,0.05,14), skinD, S, s, y, 0.015); stick(new THREE.SphereGeometry(0.052,12,8), glassD, S, s, y, 0.036); });
  const u = fus.BT.pt(1.95,0.45*sd); add(cyl(0.08,0.09,0.06,14), underD, u.x, u.y-0.015, u.z); add(cyl(0.064,0.064,0.015,14), lamp, u.x, u.y-0.048, u.z); });
{ const p = can.TP.pt(4.72,0); add(cyl(0.1,0.13,0.1,18), skinD, p.x, p.y+0.03, 0); add(cyl(0.085,0.085,0.09,16), skinL, p.x, p.y+0.12, 0); }   // laser-jammer base behind the canopy

// ================= TAIL: swept fin, tailplane with end plates =================
const FIN = lifting({ name:'fin', O:V3(XN,2.3,0), B:V3(0,1,0), C:V3(0,0,1), n:9, le:[[0,11.2],[0.28,11.75],[1.32,12.82],[1.42,12.98]], te:[[0,13.9],[0.28,14.0],[1.32,14.12],[1.42,14.05]], th:[[0,0.24],[0.4,0.17],[1.32,0.11],[1.42,0.05]] });
const VEN = lifting({ name:'ventral', O:V3(XN,2.15,0), B:V3(0,-1,0), C:V3(0,0,1), n:4, le:[[0,12.6],[0.62,13.3],[0.7,13.42]], te:[[0,13.95],[0.62,13.88],[0.7,13.8]], th:[[0,0.17],[0.62,0.1],[0.7,0.06]] });
[FIN.top,FIN.bot].forEach((S,i) => { line(S, [[0.66,0.32],[0.68,1.38]], gapM, 0.02); line(S, [[0.18,0.4],[0.18,1.3]]); [0.55,1.0].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.2,b+0.05],[0.64,b+0.05], 12, 0.008); }); rivets(S, [0.21,0.42],[0.21,1.3], 15, 0.008); rivets(S, [0.63,0.42],[0.65,1.3], 15, 0.008); band(S, 1.17, 0.11); });
[0.6,1.0,1.3].forEach(b => wick(FIN,b,0.12)); [0.45,0.85,1.22].forEach(b => { const p = FIN.pt(0.67,b,0); add(box(0.08,0.05,0.15,0.01), skinD, p.x,p.y,0); });
{ const p = FIN.pt(0.75,1.42,0); beacon(surface((a,b) => V3(p.x-a,p.y,b), () => V3(0,1,0)), 0, 0, redL, 0.035); }
const TPY = 2.26;
[1,-1].forEach((sd,i) => { const W = lifting({ name:'tailplane', O:V3(XN,TPY,0), B:V3(0,0,sd), C:V3(0,1,0), n:6, le:[[0.1,11.1],[1.62,11.34]], te:[[0.1,12.24],[1.62,12.16]], th:[[0.1,0.15],[1.62,0.1]] });
  [W.top,W.bot].forEach(S => { line(S, [[0.7,0.35],[0.7,1.58]], gapM, 0.018); [0.85,1.25].forEach(b => line(S, [[0.05,b],[0.97,b]])); rivets(S, [0.18,0.4],[0.18,1.55], 14, 0.008); rivets(S, [0.65,0.4],[0.65,1.55], 14, 0.008); });
  const E = lifting({ name:'endplate', O:V3(XN,TPY,1.64*sd), B:V3(0,1,0), C:V3(0,0,1), n:8, le:[[-0.52,11.62],[-0.42,11.38],[0,11.1],[0.1,11.12],[0.66,11.6],[0.74,11.72]], te:[[-0.52,12.2],[-0.42,12.3],[0,12.4],[0.66,12.42],[0.74,12.38]], th:[[-0.52,0.04],[-0.42,0.08],[0,0.1],[0.66,0.07],[0.74,0.04]] });
  [E.top,E.bot].forEach(S => { line(S, [[0.68,-0.4],[0.68,0.66]], gapM, 0.018); line(S, [[0.06,0.12],[0.97,0.12]]); line(S, [[0.06,-0.12],[0.97,-0.12]]); rivets(S, [0.2,0.18],[0.3,0.62], 7, 0.008); rivets(S, [0.63,-0.4],[0.63,0.64], 13, 0.008); }); wick(E,0.6,0.1); wick(E,-0.35,0.1); });
add(box(0.34,0.05,0.09,0.015), steel, X(13.62), 1.445, 0).name = 'tailBumper';
// round tail-cone light: carries the tag the game asks for
const TL = group(X(13.98),2.265,0); TL.userData.part = 'tail'; TL.name = 'tail'; { const c = add(new THREE.SphereGeometry(0.11,16,12), skinD, 0,0,0,TL); c.name = 'tailCone'; add(new THREE.SphereGeometry(0.04,12,8), lamp, -0.085,0,0,TL); }

// ================= COAXIAL ROTORS: one turning group =================
const MX = 1.55, RT = group(MX,4.62,0); RT.userData.part = 'rotor'; RT.name = 'rotor';
const LO = group(0,-0.76,0,RT), BLD = (k,d,a) => ({ n:3, k:1.05, a0:a, R:7.25, root:1.0, mast:0.62, th:0.06, twist:0.1, droop:d, chord:[[1.0,0.36*k],[1.5,0.53*k],[6.75,0.53*k],[7.25,0.28*k]], sweep:[[1.0,0],[6.75,0],[7.25,0.26*k]] });
mainRotor(LO, BLD(1,0.2,0)); mainRotor(RT, {...BLD(-1,0.12,60), mast:0.76});
[0,1,2].forEach(k => { const a = k*2*PI/3+0.35, c = Math.cos(a), s = Math.sin(a); rod(V3(c*0.13,-0.6,s*0.13), V3(c*0.2,-0.46,s*0.2), 0.014, steel, 6, 0.014, RT); });
rotorBase(MX, 3.86, 1.05, 0.62, 3.26);

// ================= UNDERCARRIAGE =================
[1,-1].forEach(sd => { const x = X(6.95), R = 0.37, z = 1.26*sd; wheelP(x, R, z, 0.25, sd, 8); const hz = 1.05*sd;
  pack(() => { rod(V3(x,R,z), V3(x,R,hz), 0.045, steel, 12); add(new THREE.SphereGeometry(0.08,14,10), whiteD, x,R,hz); rod(V3(x,R,hz), V3(x+0.62,0.98,0.76*sd), 0.055, white, 14, 0.068); rod(V3(x+0.02,R+0.06,hz), V3(x-0.02,0.86,0.92*sd), 0.036, chrome, 12); rod(V3(x-0.015,0.7,0.955*sd), V3(x-0.05,1.24,0.8*sd), 0.058, white, 14); [0.3,0.7].forEach(t => { const p = V3(x,R,hz).lerp(V3(x+0.62,0.98,0.76*sd),t); add(box(0.05,0.035,0.05,0.006), steel, p.x,p.y+0.055,p.z); }); rod(V3(x+0.02,R+0.1,hz), V3(x+0.6,1.05,0.78*sd), 0.008, gapM, 6); const b = add(cyl(0.14,0.14,0.03,18), steel, x,R,1.115*sd); b.rotation.x = PI/2; }, 'mainLeg');
  const S = fus.SD[sd>0?0:1]; patch(S, rectQ(6.2,1.06,7.5,1.42), darkM, 0.006); loop(S, rectQ(6.2,1.06,7.5,1.42), whiteD, 0.03); });
{ const x = X(2.2), R = 0.235; [1,-1].forEach(k => wheelP(x, R, 0.145*k, 0.13, k, 6)); patch(fus.BT, rectQ(1.75,-0.27,2.85,0.27), darkM, 0.006);
  pack(() => { const a = add(cyl(0.032,0.032,0.3,10), steel, x,R,0); a.rotation.x = PI/2; add(cyl(0.055,0.055,0.12,12), whiteD, x,R,0).rotation.x = PI/2; rod(V3(x,R,0), V3(x-0.03,0.62,0), 0.036, chrome, 12); rod(V3(x-0.025,0.52,0), V3(x-0.06,0.98,0), 0.058, white, 14); links(x+0.05, R+0.03, 0.56, 0, 0.11, 0.016); rod(V3(x-0.04,0.7,0), V3(x-0.55,0.88,0), 0.026, white, 10);
    [1,-1].forEach(k => { const d = add(box(0.98,0.3,0.022,0.006), under, X(2.3), 0.71, 0.295*k); d.rotation.x = -k*0.12; [-0.3,0.3].forEach(e => add(box(0.05,0.04,0.05,0.006), steel, X(2.3)+e, 0.85, 0.275*k)); }); }, 'noseLeg'); }

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i];
  const hoop = (s,a0=0.05,a1=3.1) => line(A, stations(a0,a1,0.17).map(a => [s,a]), seamM, 0.015);
  hoop(1.62,0.9); hoop(2.86,1.15); hoop(4.72,1.2); hoop(6.0,1.3); hoop(7.7,1.1); hoop(8.7,0.9); [9.8,10.9,12.1,13.1].forEach(s => { hoop(s,0.1); rivets(A,[s+0.05,0.4],[s+0.05,1.45],9,0.008); rivets(A,[s+0.05,1.75],[s+0.05,2.8],9,0.008); rivets(A,[s-0.05,1.75],[s-0.05,2.8],9,0.008); });
  const yk = (s,k) => k >= 0 ? lerp(fus.ym(s),fus.yt(s),k) : lerp(fus.ym(s),fus.yb(s),-k), run = (a,b,k,st=0.35) => stations(a,b,st).map(s => [s,yk(s,k)]);
  line(S, run(1.1,8.6,0.02), seamM, 0.013); rivets(S, [2.95,1.68],[6.0,1.76], 44, 0.007); rivets(S, [1.7,1.36],[1.7,2.05], 9, 0.008);
  // crew door continued below the sill, avionics bays, ammunition and equipment doors
  line(S, [[2.78,2.2],[2.78,1.5],[4.66,1.55],[4.66,2.3]], gapM, 0.018); latch(S,4.45,1.98); if(i) hatch(S, 3.0,1.0,4.3,1.34, skinL, 14); hatch(S, 1.72,1.0,2.6,1.3, i?skinL:null, 10); latch(S,1.95,1.05); latch(S,2.4,1.05);
  hatch(S, 1.72,1.72,2.62,2.06, skinL, 10); latch(S,1.95,1.77); latch(S,2.4,1.77); hatch(S, 4.85,1.44,5.85,1.72, i?skinL:null, 11); hatch(S, 7.75,1.42,8.55,1.86, skinD, 10); latch(S,7.95,1.48); latch(S,8.35,1.48); hatch(S, 8.85,1.72,9.65,2.06, skinL, 10); hatch(S, 10.05,1.98,10.75,2.26, null, 8);
  stick(cyl(0.08,0.08,0.012,18), skinD, S, 7.2, 1.95, 0.006); stick(cyl(0.05,0.05,0.012,14), steel, S, 7.2, 1.95, 0.012); pack(() => { vent(S, 6.6, 1.6, 0.4, 0.16, 7); vent(S, 9.2, 2.3, 0.34, 0.12, 6); }, 'louvres');
  // steps and hand holds up to the crew door
  pack(() => { [[3.1,1.1],[3.1,1.45],[4.0,1.42]].forEach(([s,y]) => { if(!i && s > 2.4) y += 0.24; stick(box(0.24,0.012,0.09,0), gapM, S, s, y, 0.008, F0); stick(box(0.22,0.028,0.022,0.004), steel, S, s, y+0.03, 0.02, F0); }); }, 'steps');
  flareP(S, 11.4, 2.12, 6, 3);
  number(S, '71', sd > 0 ? 9.32 : 8.98, 2.2, sd > 0 ? -0.2 : 0.2, 0.12, numM, 0.034);
  line(S, run(9.75,13.2,0.5,0.25), team, 0.085, 0.0125, 0.12);                          // team stripe along the boom
  const Q = spine.SD[i], P = spine.A[i]; [5.0,7.6,8.6].forEach(s => line(P, stations(0.05,1.4,0.17).map(a => [s,a]), seamM, 0.015)); line(P, [[5.0,0.62],[8.6,0.62]], seamM, 0.014); rivets(P, [5.1,0.66],[8.5,0.66], 36, 0.008); hatch(Q, 7.75,2.62,8.4,2.78, skinL, 7);
  rod(spine.SD[i].pt(8.9,2.55), FIN.pt(0.1,0.75,0), 0.005, gapM, 5);
});
const Tt = spine.TP, Bb = fus.BT;
// stringer rivet runs and small screwed plates over the whole skin
[0,1].forEach(i => { const S = fus.SD[i], A = fus.A[i]; [[1.75,2.75,0.9],[2.95,4.6,1.1],[4.85,5.9,1.1],[6.1,7.55,1.2],[7.85,8.6,1.0]].forEach(([a,b,y]) => rivets(S, [a,y],[b,y+0.02], Math.round((b-a)*8), 0.008)); [1.7,2.94,4.8,6.08,7.78,8.78].forEach(s => rivets(A, [s,1.85],[s,2.9], 14, 0.008)); [10.0,11.0,12.2].forEach(s => [0.7,1.2,2.3].forEach(a => rivets(A, [s,a],[s+0.8,a], 9, 0.008)));
  [[5.05,1.2],[6.15,1.72],[8.7,1.55],[11.05,2.42],[12.4,2.42],[13.35,2.3]].forEach(([s,y]) => { stick(box(0.16,0.01,0.11,0), skinL, S, s, y, 0.006, F0); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q]) => stick(cyl(0.008,0.008,0.008,6), fastM, S, s+p*0.065, y+q*0.042, 0.012)); });
  const N = NAC[i], B = N.A[i]; [5.5,6.65,6.75,7.8].forEach(s => rivets(B, [s,0.2],[s,2.6], 26, 0.008)); [5.62,6.05,6.5].forEach(s => stick(cyl(0.022,0.022,0.012,10), steel, N.TP, s, i?-0.24:0.24, 0.008));
  [[1.5,0.4],[1.5,0.8],[1.5,1.2]].forEach(([s,a]) => stick(cyl(0.012,0.012,0.01,6), steel, can.A[i], s, a, 0.012)); rivets(can.A[i], [4.75,0.1],[4.75,1.4], 18, 0.008); hatch(spine.SD[i], 5.1,2.95,5.9,3.14, skinL, 9); });
panel(Tt, 7.72,-0.21,8.3,0.21, team); rivets(Tt, [7.76,-0.17],[8.26,-0.17], 9, 0.008); rivets(Tt, [7.76,0.17],[8.26,0.17], 9, 0.008); pack(() => vent(Tt, 7.05, 0, 0.7, 0.42, 11), 'grille'); beacon(Tt, 8.65, 0, redL, 0.05); aerial(fus.TP, 10.5, 0, 0.28, 0.26); aerial(fus.TP, 11.3, 0, 0.2, 0.22); stick(cyl(0.1,0.11,0.05,18), skinL, fus.TP, 9.98, 0, 0.02);
[[3.1,4.3],[4.5,5.7],[7.2,8.3],[8.5,9.5]].forEach(([a,b]) => { panel(Bb, a,-0.32,b,0.32, null); rivets(Bb,[a+0.05,-0.27],[b-0.05,-0.27],12,0.008); rivets(Bb,[a+0.05,0.27],[b-0.05,0.27],12,0.008); }); beacon(Bb, 6.4, 0, redL, 0.045); aerial(Bb, 5.95, 0, 0.18, 0.24); aerial(Bb, 9.9, 0, 0.2, 0.24);
}});
