// CH-47C Chinook: 15.5 m fuselage, two 18.3 m three-blade rotors, 30.1 m over both, 5.7 m high. s = metres aft of the nose. Nose +X, up +Y, right +Z, metres, ground y = 0.
// FRONT ROTOR ('rotor') HUB (5.93, 4.66, 0), turns counter-clockwise seen from above.  REAR ROTOR ('rotor2') HUB (-5.93, 5.32, 0), turns clockwise at the same speed.
// The blades of the two rotors pass between each other, so the angles must stay equal and opposite: rotor.y = +w, rotor2.y = -w, both starting from 0.
registerVehicle({ id:'ir-chinook', name:'CH-47C Chinook', nation:'Iran', role:'Heavy transport helicopter', build(K){
const XN = 7.9, X = s => XN - s;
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
  const pt = (r,t,k) => { const c = ch(r)*(1+grow*4), th = o.th*Math.min(1,0.55+0.45*c/o.chord[1][1])+grow*2, tw = o.twist*(0.5-r/o.R), z = (t-0.3)*c, y = k*th*0.5*foil(t); return V3(r, y-z*tw-o.droop*Math.pow(r/o.R,2), (z+sw(r))*(o.hand||1)); };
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
    const rt = o.R*0.72; A(tab, bladeM, rt, -o.droop*Math.pow(rt/o.R,2)+0.7*plin(o.chord)(rt)*o.twist*0.22, (0.7*plin(o.chord)(rt)+0.02)*(o.hand||1), J);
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
const skin = paint('#b8996b', sat(0.76)), skinL = paint('#bfa276', sat(0.76)), skinD = paint('#6d5c44', sat(0.82)), under = paint('#a88d62', sat(0.8)), underD = paint('#5b4e3b', sat(0.82)), camoA = paint('#644a30', sat(0.78)), walk = paint('#5a5140', sat(0.95));
const seamM = M(0x43392b, sat(0.88)), gapM = M(0x24201a, sat(0.9)), fastM = M(0x645740, smooth);
const white = paint(0x8d7a59, sat(0.7)), whiteD = paint(0x6d5f46, sat(0.75)), hubD = M(0x3f423e, {flatShading:false, roughness:0.62, metalness:0.3});
const bladeM = M(0x35332e, sat(0.8)), edgeM = M(0x66645e, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0xa08a48, sat(0.8)), numM = M(0x2b2620, sat(0.8));
// large soft brown patches over sand: field above zero is painted
const FB_ = (s,z) => Math.cos(2*PI*((s*0.85+z*0.7)/5.6+1.15*(noise(s/2.9+24.4, z/2.6+37.7, 5.3)-0.5)+0.3))-0.16+0.75*(noise(s/1.9+31, z/1.9+5, 2.2)-0.5);
const hgt = p => p.z+(2.2-p.y)*0.75*Math.sign(p.z||1);
const paintA = (S,s0,s1,a0,a1,ds=0.13,da=0.06) => areas(S, s0, s1, ds, a0, a1, da, (s,a) => [s,a], [(s,a) => FB_(s, hgt(S.pt(s,a)))], [camoA]);

// ================= FUSELAGE: box cabin, tapered nose, ramp upsweep =================
const fus = hull({ nu:32,
  yt: pchip([[0,1.62],[0.05,1.78],[0.2,1.96],[0.5,2.12],[0.95,2.58],[1.4,2.95],[1.8,3.05],[2.6,3.08],[15.3,3.08]]),
  yb: pchip([[0,1.22],[0.05,1.06],[0.2,0.88],[0.5,0.72],[0.95,0.6],[1.6,0.53],[2.4,0.5],[11.0,0.5],[11.5,0.58],[12.6,1.04],[14.0,1.68],[15.3,2.2]]),
  ym: pchip([[0,1.4],[1,1.55],[2.4,1.7],[11,1.7],[13,2.0],[15.3,2.66]]),
  W: pchip([[0,0.34],[0.05,0.6],[0.2,0.82],[0.5,1.0],[0.95,1.14],[1.6,1.24],[2.4,1.27],[13.4,1.27],[14.5,1.2],[15.3,1.08]]),
  nt: pchip([[0,2.6],[0.6,2.8],[1.5,3.6],[2.6,5],[15.3,5]]), nb: pchip([[0,2.6],[0.6,2.9],[1.5,3.8],[2.6,5.4],[11,5.4],[13,4.4],[15.3,3.6]]) });
fus.mesh(0, 15.3, 0.18, skin, {cap0:true, cap1:true, at:[0.015,0.05,0.1,0.15,0.28,0.38]});
// front pylon over the cockpit, drive tunnel along the roof, tall rear pylon
const fpy = hull({ nu:28, yt: pchip([[1.2,2.7],[1.3,3.12],[1.48,3.6],[1.72,3.98],[2.05,4.14],[2.55,4.1],[3.2,3.84],[3.9,3.5],[4.6,3.3]]), yb:2.5, ym: pchip([[1.2,2.65],[1.6,2.9],[4.6,3.0]]), W: pchip([[1.2,0.36],[1.5,0.55],[2.05,0.66],[3.2,0.6],[4.6,0.44]]), nt: pchip([[1.2,2.6],[2,2.9],[4.6,3.6]]), nb:4 });
fpy.mesh(1.2, 4.6, 0.12, skin, {cap0:true, cap1:true, name:'frontPylon', at:[1.23,1.27]});
const tun = hull({ nu:20, yt: pchip([[4.2,3.32],[10.6,3.32]]), yb:2.95, ym:3.1, W:0.44, nt:3.6, nb:4 }); tun.mesh(4.2, 10.6, 0.3, skin, {cap0:true, cap1:true, name:'tunnel'});
const rpy = hull({ nu:32, yt: pchip([[9.7,3.18],[10.5,3.36],[11.3,3.84],[12.1,4.42],[12.9,4.76],[13.8,4.86],[14.6,4.8],[15.2,4.58],[15.54,4.28]]), yb: pchip([[9.7,2.7],[15.2,2.6],[15.54,2.74]]), ym: pchip([[9.7,3.0],[12,3.3],[15.54,3.4]]), W: pchip([[9.7,0.44],[10.8,0.58],[12.2,0.76],[13.8,0.78],[14.8,0.64],[15.54,0.42]]), nt: pchip([[9.7,3.4],[12,2.9],[15.54,2.8]]), nb:5 });
rpy.mesh(9.7, 15.54, 0.16, skin, {cap0:true, cap1:true, name:'rearPylon', at:[15.45,15.5]});

// ================= COCKPIT GLASS =================
// finely cut glass, so it follows the round nose
function paneF(S, q){ patch(S, q, glassM, 0.016, 18, 18); loop(S, q, gapM, 0.024); line(S, [...q, q[0]], skinD, 0.05, 0.0135); }
[0,1].forEach(i => { const sd = i?-1:1, S = fus.A[i], Q = fus.SD[i];
  paintA(S, 0.01, 15.29, 0.01, 2.45); paintA(fpy.A[i], 1.21, 4.59, 0.01, 1.75, 0.1); paintA(tun.A[i], 4.21, 10.59, 0.01, 1.6, 0.13, 0.12); paintA(rpy.A[i], 9.71, 15.53, 0.01, 1.7, 0.1, 0.045); patch(S, rectQ(2.4,2.45,12.0,PI), under, 0.0055, 50, 6);
  paneF(S, [[0.46,0.05],[1.17,0.045],[1.34,0.74],[0.46,0.84]]); paneF(S, [[0.46,0.94],[1.37,0.82],[1.3,1.14],[0.56,1.3]]);
  paneF(Q, [[1.42,1.72],[2.22,1.72],[2.22,2.5],[1.58,2.46]]); paneF(Q, [[0.66,1.72],[1.28,1.72],[1.42,2.2],[0.98,2.16]]); paneF(S, [[0.16,1.98],[0.62,1.92],[0.62,2.45],[0.16,2.55]]);
  loop(Q, [[1.34,0.86],[2.34,0.86],[2.34,2.62],[1.52,2.58],[1.34,1.9]], gapM, 0.026);
  pack(() => { const up = V3(0.04,0.035,0); rod(S.pt(1.12,0.34).clone().add(up), S.pt(0.55,0.55).clone().add(up), 0.011, darkM, 6); stick(cyl(0.04,0.045,0.05,8), steel, S, 1.14, 0.34, 0.02); stick(box(0.13,0.028,0.035,0.006), steel, Q, 2.18, 1.6, 0.02, F0); hinges(Q, [[1.32,1.2],[1.32,1.6]]); }, 'cockpitFit');
  rivets(S, [0.36,0.08],[0.36,1.3], 18, 0.008); rivets(Q, [1.4,1.64],[2.28,1.64], 11, 0.008); rivets(Q, [2.28,1.7],[2.28,2.52], 9, 0.008); rivets(Q, [1.4,0.92],[2.28,0.92], 11, 0.008);
  const m = Q.pt(1.2,1.95); pack(() => { rod(m, m.clone().add(V3(0.22,0.1,0.3*sd)), 0.013, darkM, 6); add(box(0.03,0.27,0.17,0.01), darkM, m.x+0.23,m.y+0.12,m.z+0.37*sd); }, 'mirror');
  const q = S.pt(0.3,1.5); pack(() => { const a = q.clone().add(V3(0.05,0.02,0.1*sd)); rod(q,a,0.015,skinD,8); rod(a.clone().add(V3(-0.06,0,0)),a.clone().add(V3(0.5,0,0)),0.013,steel,8,0.007); }, 'pitot'); });

// ================= CABIN DOOR, ROUND WINDOWS =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], o = V3(0,0,0.03*sd);
  (i ? [3.3,4.7,6.1,7.5,8.9] : [4.7,6.1,7.5,8.9]).forEach(s => { pack(() => { stick(cyl(0.255,0.265,0.03,26), skinD, S, s, 2.14, 0.008); stick(cyl(0.215,0.215,0.012,26), glassM, S, s, 2.14, 0.026); for(let k=0;k<12;k++){ const a = k*PI/6; stick(cyl(0.01,0.01,0.01,6), steel, S, s+Math.cos(a)*0.235, 2.14+Math.sin(a)*0.235, 0.026); } }, 'window'); });
  if(!i){ loop(S, rectQ(2.62,0.72,3.6,2.66), gapM, 0.03); line(S, [[2.62,1.62],[3.6,1.62]], gapM, 0.024); pack(() => { stick(cyl(0.245,0.255,0.03,26), skinD, S, 3.11, 2.14, 0.008); stick(cyl(0.205,0.205,0.012,26), glassM, S, 3.11, 2.14, 0.026); rod(S.pt(2.58,2.74).add(o), S.pt(4.6,2.74).add(o), 0.02, steel, 6); [2.62,3.3,3.95,4.55].forEach(s => stick(box(0.07,0.07,0.05,0.008), skinD, S, s, 2.74, 0.018, F0)); stick(box(0.16,0.028,0.036,0.006), steel, S, 3.46, 1.76, 0.02, F0); }, 'doorRail'); [2.68,3.54].forEach(s => { rivets(S, [s,0.8],[s,1.55], 8, 0.008); rivets(S, [s,1.7],[s,2.6], 9, 0.008); }); }
  else loop(S, rectQ(2.86,1.6,3.74,2.6), gapM, 0.026); });

// ================= ENGINES: pods on the shoulders of the rear pylon =================
const EY = 3.72, EZ = 1.22;
const NAC = [1,-1].map(sd => { const h = hull({ nu:26, yt: pchip([[11.75,4.02],[11.95,4.1],[12.6,4.12],[13.7,4.1],[14.3,4.04]]), yb: pchip([[11.75,3.42],[11.95,3.34],[12.6,3.32],[13.7,3.34],[14.3,3.4]]), ym:EY, W: pchip([[11.75,0.31],[11.95,0.38],[12.6,0.4],[13.7,0.38],[14.3,0.33]]), nt:2.3, nb:2.3, zc:sd*EZ }); h.mesh(11.75, 14.3, 0.14, skin, {cap0:true, cap1:true, name:'nacelle', at:[11.8,11.86]}); return h; });
[1,-1].forEach((sd,i) => { const A = NAC[i].A[i], S = NAC[i].SD[i], z = EZ*sd; paintA(A, 11.8, 14.29, 0.01, 3.1, 0.09, 0.09);
  // intake: round lip, bullet hub, mesh debris guard ahead of it
  pack(() => { const x = X(11.75); latheX([[0,0.3],[0.03,0.33],[0.05,0.3],[0.0,0.27]], 28, skinD, x, EY, z); lay(cyl(0.28,0.28,0.02,26), darkM, x+0.012, EY, z); latheX([[0,0.13],[0.14,0.12],[0.3,0.07],[0.36,0]], 18, steel, x, EY, z); for(let k=0;k<20;k++){ const a = k*PI/10, c = Math.cos(a), s = Math.sin(a); rod(V3(x+0.02,EY+c*0.32,z+s*0.32), V3(x+0.36,EY+c*0.3,z+s*0.3), 0.007, steel, 5); rod(V3(x+0.36,EY+c*0.3,z+s*0.3), V3(x+0.46,EY+c*0.1,z+s*0.1), 0.007, steel, 5); } [[0.13,0.314],[0.25,0.307],[0.36,0.3],[0.425,0.18],[0.46,0.1]].forEach(([d,r]) => { const t = add(new THREE.TorusGeometry(r,0.009,5,26), steel, x+d, EY, z); t.rotation.y = PI/2; }); }, 'intake');
  duct([{p:V3(X(14.2),EY,z),d:V3(-1,0,0),w:0.31,h:0.31},{p:V3(X(14.5),EY,z),d:V3(-1,0,0.02*sd),w:0.29,h:0.29},{p:V3(X(14.85),EY+0.01,z+0.02*sd),d:V3(-1,0.03,0.08*sd),w:0.3,h:0.3},{p:V3(X(15.12),EY+0.02,z+0.05*sd),d:V3(-0.99,0.04,0.12*sd),w:0.31,h:0.31}], burnt, 2, 0.022, 3); pack(() => { [14.42,14.86].forEach(s => { const t = add(new THREE.TorusGeometry(0.3,0.016,6,28), steel, X(s), EY+(s>14.6?0.01:0), z+(s>14.6?0.02*sd:0)); t.rotation.y = PI/2; }); }, 'exhaustBand');
  // support saddle, drive shaft fairing into the pylon
  add(box(0.5,0.3,0.6,0.05), skinD, X(12.35), EY-0.06, 0.92*sd).name = 'engineMount'; add(box(0.34,0.26,0.55,0.05), skinD, X(13.7), EY-0.06, 0.9*sd).name = 'engineMount'; rod(V3(X(12.1),EY+0.12,1.2*sd), V3(X(11.95),EY+0.2,0.5*sd), 0.13, skin, 16).name = 'driveFairing'; pack(() => { rod(V3(X(12.35),3.36,1.2*sd), V3(X(12.2),3.02,0.9*sd), 0.03, steel, 8); rod(V3(X(13.7),3.36,1.2*sd), V3(X(13.8),3.02,0.9*sd), 0.03, steel, 8); }, 'engineStrut');
  [12.1,12.7,13.3,13.95].forEach(s => { line(A, stations(0.15,2.95,0.15).map(a => [s,a]), seamM, 0.016); rivets(A, [s+0.05,0.2],[s+0.05,2.9], 24, 0.008); }); hatch(S, 12.78,3.5,13.22,3.96, null, 6); pack(() => { [12.85,13.12].forEach(s => latch(S,s,3.56)); hinges(S, [[12.88,3.98],[13.12,3.98]]); vent(S, 13.62, 3.78, 0.34, 0.24, 6); [12.25,12.5].forEach(s => latch(S,s,3.6)); }, 'cowlFit'); });

// ================= FUEL PODS ALONG THE SIDES =================
const SP = [1,-1].map(sd => { const h = hull({ nu:24, yt: pchip([[2.95,1.2],[3.2,1.4],[3.8,1.5],[10.2,1.5],[10.9,1.42],[11.4,1.22]]), yb: pchip([[2.95,0.8],[3.2,0.62],[3.8,0.53],[10.2,0.53],[10.9,0.62],[11.4,0.84]]), ym:1.02, W: pchip([[2.95,0.2],[3.2,0.42],[3.8,0.52],[10.2,0.52],[10.9,0.46],[11.4,0.24]]), nt:3.6, nb:3.6, zc:sd*1.32 }); h.mesh(2.95, 11.4, 0.2, skin, {cap0:true, cap1:true, name:'fuelPod', at:[3.0,3.05,3.1]}); return h; });
[1,-1].forEach((sd,i) => { const A = SP[i].A[i], S = SP[i].SD[i]; paintA(A, 2.97, 11.38, 0.3, 2.6, 0.13, 0.07);
  [3.9,4.5,5.9,7.3,8.7,9.7,10.6].forEach(s => { line(A, stations(0.35,2.95,0.13).map(a => [s,a]), seamM, 0.016); rivets(A, [s+0.05,0.4],[s+0.05,2.9], 24, 0.008); }); hatch(S, 4.7,0.72,5.3,1.28, null, 7); hatch(S, 6.2,0.72,6.9,1.28, null, 8); hatch(S, 7.6,0.72,8.3,1.28, null, 8); hatch(S, 8.9,0.72,9.5,1.28, null, 7); pack(() => { [4.85,5.15,6.4,6.7,7.8,8.1,9.05,9.35].forEach(s => latch(S,s,0.78)); [5.6,8.5].forEach(s => { stick(cyl(0.07,0.07,0.014,14), steel, A, s, 0.85, 0.008); }); [4.2,7.05].forEach(s => { stick(box(0.24,0.012,0.10,0), gapM, S, s, 1.1, 0.008, F0); stick(box(0.22,0.03,0.024,0.004), steel, S, s, 1.13, 0.02, F0); }); }, 'podFit');
  patch(SP[i].TP, rectQ(4.0,sd*0.02,10.0,sd*0.4), walk, 0.0085, 18, 3); const p = S.pt(3.15,1.08); add(new THREE.SphereGeometry(0.042,12,8), i?redL:grnL, p.x+0.03,p.y,p.z).name = 'navLight'; });

// ================= REAR RAMP =================
[0,1].forEach(i => { const S = fus.SD[i], lo = s => lerp(fus.yb(s),fus.ym(s),0.2); line(S, stations(11.0,15.1,0.25).map(s => [s,lo(s)]), gapM, 0.034); rivets(S, [11.1,lo(11.1)+0.08],[15.0,lo(15.0)+0.07], 34, 0.008); pack(() => { [11.5,12.3,13.1,13.9,14.7].forEach(s => latch(S,s,lo(s)+0.05)); }, 'latches'); });
line(fus.BT, [[10.95,-1.1],[10.95,1.1]], gapM, 0.036); line(fus.BT, [[13.3,-1.0],[13.3,1.0]], gapM, 0.03);
pack(() => { [-0.85,-0.3,0.3,0.85].forEach(z => stick(cyl(0.035,0.035,0.22,8), skinD, fus.BT, 10.95, z, 0.018).rotateX(PI/2)); stations(11.3,15.0,0.3).forEach(s => stick(box(0.05,0.022,fus.W(s)*1.2,0.004), skinD, fus.BT, s, 0, 0.011, F0)); }, 'rampRibs');
// flat tail end: closing panel, lamp, vent
pack(() => { const x = X(15.31); add(box(0.03,0.6,1.5,0.01), skin, x, 2.68, 0); add(box(0.012,0.46,1.3,0), skinD, x-0.018, 2.68, 0); [-0.5,0,0.5].forEach(z => add(box(0.02,0.5,0.04,0), skin, x-0.02, 2.68, z)); add(box(0.03,0.8,0.5,0.012), skinD, X(15.55), 3.55, 0); for(let k=0;k<7;k++) add(box(0.03,0.02,0.44,0), gapM, X(15.565), 3.27+k*0.095, 0); const l = lay(cyl(0.05,0.05,0.04,12), lamp, X(15.57), 4.1, 0); }, 'tailPanel');

// ================= TWO THREE-BLADE ROTORS, turning against each other =================
const ROT = {n:3, k:1.4, R:9.14, root:1.4, mast:0.56, th:0.07, twist:0.12, droop:0.42, chord:[[1.4,0.4],[2.1,0.64],[9.14,0.64]], sweep:[[1.4,0],[9.14,0]]};
[['rotor',5.93,4.66,34,1,4.06],['rotor2',-5.93,5.32,-34,-1,4.78]].forEach(([part,x,y,a0,hand,deck]) => { const G = group(x,y,0); G.userData.part = part; G.name = part; mainRotor(G, {...ROT, a0, hand}); rotorBase(x, y, 1.4, 0.56, deck); });

// ================= UNDERCARRIAGE: twin wheels in front, single swivelling wheels behind =================
[1,-1].forEach((sd,i) => { { const x = X(3.62), R = 0.33, z = 1.62*sd; [1,-1].forEach(k => wheelP(x, R, z+k*0.175, 0.2, k, 6));
    pack(() => { const a = add(cyl(0.045,0.045,0.42,12), steel, x,R,z); a.rotation.x = PI/2; add(new THREE.SphereGeometry(0.08,14,10), whiteD, x,R,z); rod(V3(x,R,z), V3(x+0.03,0.6,z), 0.055, chrome, 14); rod(V3(x+0.02,0.5,z), V3(x+0.06,0.85,z-0.02*sd), 0.085, white, 16); rod(V3(x,R+0.02,z), V3(x-0.55,0.66,z-0.05*sd), 0.04, white, 12); links(x+0.09, R+0.05, 0.55, z, 0.12, 0.018); }, 'frontLeg', 'gear'); patch(SP[i].BT, rectQ(3.3,-0.3*1,3.95,0.42), darkM, 0.006, 6, 6); }
  { const x = X(10.48), R = 0.35, z = 1.72*sd; wheelP(x, R, z, 0.23, sd, 8);
    pack(() => { const a = add(cyl(0.05,0.05,0.42,12), steel, x,R,z-0.08*sd); a.rotation.x = PI/2; const lz = z-0.24*sd; rod(V3(x,R,lz), V3(x+0.02,0.74,lz), 0.055, chrome, 14); rod(V3(x+0.02,0.6,lz), V3(x+0.04,1.05,lz), 0.09, white, 16); rod(V3(x,R+0.05,lz), V3(x+0.6,0.72,lz), 0.045, white, 12); links(x-0.09, R+0.05, 0.66, lz, -0.13, 0.02); }, 'rearLeg', 'gear'); } });

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i], P = rpy.A[i], PS = rpy.SD[i], Fp = fpy.A[i], T = tun.A[i], hoop = (s,a0,a1) => line(A, stations(a0,a1,0.12).map(a => [s,a]), seamM, 0.015);
  [2.46,3.9,5.35,6.8,8.2,9.6,10.9].forEach(s => { hoop(s, 0.45, 3.1); rivets(A, [s+0.05,0.5],[s+0.05,1.75], 20, 0.008); }); [12.1,13.2,14.3].forEach(s => { hoop(s, 0.95, 3.1); rivets(A, [s+0.05,1.0],[s+0.05,2.6], 22, 0.008); });
  [1.62,2.62].forEach(y => { line(S, [[3.9,y],[11.0,y]], seamM, 0.013); rivets(S, [4.0,y+0.05],[11.0,y+0.05], 72, 0.008); }); rivets(S, [2.5,2.92],[11.4,2.92], 86, 0.008); rivets(S, [11.6,2.2],[15.1,2.62], 32, 0.008);
  hatch(S, 11.6,1.75,12.4,2.35, null, 9); hatch(S, 12.7,2.0,13.4,2.55, null, 8); hatch(S, 9.85,1.75,10.6,2.45, null, 8); pack(() => { [11.8,12.2].forEach(s => latch(S,s,1.82)); [12.85,13.2].forEach(s => latch(S,s,2.07)); vent(S, 10.25, 2.78, 0.4, 0.14, 7); }, 'latches');
  // roof: shaft tunnel covers, handrail, walkway
  [4.7,5.7,6.7,7.7,8.7,9.6].forEach(s => { line(T, [[s,0.02],[s,0.6],[s,1.2],[s,1.5]], gapM, 0.02); rivets(T, [s+0.05,0.1],[s+0.05,1.4], 9, 0.008); }); pack(() => { [4.9,5.5,5.9,6.5,6.9,7.5,7.9,8.5,8.9].forEach(s => stick(box(0.08,0.028,0.04,0.004), steel, T, s, 1.35, 0.008, F0)); }, 'coverLatch'); patch(fus.TP, rectQ(4.6,sd*0.52,9.8,sd*0.9), walk, 0.0085, 14, 3);
  // front pylon
  [1.7,2.5,3.4].forEach(s => { line(Fp, stations(0.05,1.5,0.14).map(a => [s,a]), seamM, 0.016); rivets(Fp, [s+0.05,0.1],[s+0.05,1.45], 14, 0.008); }); hatch(fpy.SD[i], 1.85,3.2,2.42,3.75, null, 6); pack(() => { vent(fpy.SD[i], 2.9, 3.4, 0.4, 0.3, 7); [2.0,2.28].forEach(s => latch(fpy.SD[i],s,3.26)); }, 'pylonFit');
  // rear pylon
  [10.7,11.5,12.4,13.3,14.2,14.95].forEach(s => { line(P, stations(0.05,1.5,0.12).map(a => [s,a]), seamM, 0.016); rivets(P, [s+0.05,0.1],[s+0.05,1.45], 16, 0.008); }); line(PS, stations(12.5,15.3,0.3).map(s => [s,4.2]), seamM, 0.013); rivets(PS, [12.6,4.25],[15.2,4.25], 28, 0.008); hatch(PS, 14.3,3.45,14.88,4.1, null, 6); hatch(PS, 12.5,4.28,13.2,4.6, null, 8); pack(() => { [14.45,14.75].forEach(s => latch(PS,s,3.52)); vent(PS, 11.05, 3.3, 0.36, 0.2, 7); vent(PS, 13.75, 4.42, 0.44, 0.2, 8); }, 'pylonVents');
  // steps up the side of the rear pylon
  pack(() => { [[11.35,3.45],[11.55,3.75],[11.8,4.05]].forEach(([s,y]) => { stick(box(0.2,0.012,0.08,0), gapM, PS, s, y, 0.008, F0); stick(box(0.18,0.026,0.022,0.004), steel, PS, s, y+0.03, 0.02, F0); }); }, 'steps');
  // one slim team stripe along the cabin, number behind the last window, flare blocks
  line(S, stations(3.95,11.2,0.4).map(s => [s,2.78]), team, 0.1, 0.0135, 0.15); band2(PS, 13.95, sd); number(S, '۲۷'.replace(/./g, d => d.charCodeAt(0)-1776), sd > 0 ? 14.3 : 13.62, 2.3, sd > 0 ? -0.24 : 0.27, 0.2, numM, 0.05); flareP(S, 11.95, 2.72, 6, 3);
  [[S,0.42,1.55],[S,15.0,2.86]].forEach(([Q,s,y]) => { stick(cyl(0.07,0.085,0.05,14), skinD, Q, s, y, 0.016); stick(new THREE.SphereGeometry(0.052,12,8), glassD, Q, s, y, 0.036); });
  const u = fus.BT.pt(1.1,0.55*sd); add(cyl(0.1,0.11,0.07,14), underD, u.x,u.y-0.02,u.z); add(cyl(0.08,0.08,0.015,14), lamp, u.x,u.y-0.058,u.z);
  if(i) pack(() => { const p = s => S.pt(s,2.5).add(V3(0,0.0,-0.16)); rod(p(4.0),p(9.4),0.016,steel,8); [4.0,5.35,6.8,8.1,9.4].forEach(s => { rod(S.pt(s,2.5), p(s), 0.016, skinD, 8); stick(box(0.1,0.02,0.07,0.004), skinD, S, s, 2.5, 0.008, F0); }); }, 'towelRail');
  [[2.5,1.2],[4.4,1.8],[5.4,2.45],[6.9,1.8],[8.3,2.45],[9.4,1.8]].forEach(([s,y]) => pack(() => { stick(box(0.19,0.01,0.13,0), skinL, S, s, y, 0.007, F0); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q]) => stick(cyl(0.009,0.009,0.008,6), fastM, S, s+p*0.08, y+q*0.05, 0.013)); }, 'plate')); });
function band2(PS, s, sd){ line(PS, stations(13.0,14.9,0.3).map(q => [q,4.68-0.035*Math.abs(q-13.6)]), team, 0.09, 0.0135, 0.12); }
panel(tun.TP, 7.0,-0.28,7.6,0.28, team); rivets(tun.TP, [7.05,-0.24],[7.55,-0.24], 8, 0.008); rivets(tun.TP, [7.05,0.24],[7.55,0.24], 8, 0.008);
const Bb = fus.BT, Tt = tun.TP;
[[2.6,3.8],[4.0,5.2],[5.5,6.7],[7.0,8.1],[8.4,9.5]].forEach(([a,b]) => { panel(Bb, a,-0.6,b,0.6, null); rivets(Bb,[a+0.05,-0.55],[b-0.05,-0.55],13,0.008); rivets(Bb,[a+0.05,0.55],[b-0.05,0.55],13,0.008); }); beacon(Bb, 5.35, 0, redL, 0.05); aerial(Bb, 4.6, 0.2, 0.18, 0.26); aerial(Bb, 8.25, -0.2, 0.18, 0.26);
pack(() => { [3.9,6.85,9.7].forEach(s => { const p = Bb.pt(s,0); add(cyl(0.08,0.1,0.06,12), steel, p.x,p.y-0.02,0); add(new THREE.TorusGeometry(0.055,0.016,6,16), steel, p.x,p.y-0.08,0); }); }, 'cargoHook');
beacon(Tt, 6.2, 0, redL, 0.05); aerial(Tt, 5.2, 0, 0.3, 0.3); aerial(Tt, 8.2, 0, 0.24, 0.26); aerial(Tt, 9.3, 0, 0.2, 0.24); beacon(rpy.TP, 14.75, 0, redL, 0.05);
// oil cooler grilles facing forward in both pylons
pack(() => { const p = fpy.TP.pt(1.42,0), n = V3(0.8,0.6,0); const S = fpy.TP; stick(box(0.34,0.03,0.6,0.01), skinD, S, 1.5, 0, 0.012, F0); stick(box(0.28,0.012,0.52,0), darkM, S, 1.5, 0, 0.032, F0); [-0.1,-0.05,0,0.05,0.1].forEach(k => stick(box(0.014,0.016,0.52,0), steel, S, 1.5+k*0.8, 0, 0.04, F0)); const Q = rpy.TP; stick(box(0.5,0.03,0.62,0.01), skinD, Q, 11.75, 0, 0.012, F0); stick(box(0.44,0.012,0.54,0), darkM, Q, 11.75, 0, 0.032, F0); [-3,-2,-1,0,1,2,3].forEach(k => stick(box(0.016,0.016,0.54,0), steel, Q, 11.75+k*0.05, 0, 0.04, F0)); }, 'cooler');
}});
