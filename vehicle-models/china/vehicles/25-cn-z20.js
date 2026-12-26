// Harbin Z-20 transport helicopter: 20 m over the rotors, five-blade 16.6 m rotor, 5.3 m high. s = metres aft of the nose.
// ROTOR HUB CENTRE (3.50, 3.86, 0), axis +Y.  TAIL ROTOR CENTRE (-6.60, 3.72, 0.46), axis +Z canted 18 degrees upward (TR1.rotation.x)
registerVehicle({ id:'cn-z20', name:'Harbin Z-20', nation:'China', role:'Transport helicopter', build(K){
const XN = 8.0, X = s => XN - s;
const SKIN = 0x495144, SKINL = 0x51594a, SKIND = 0x3c4339;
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

// ---------------- paint ----------------
const smooth = {flatShading:false}, sat = r => ({flatShading:false, roughness:r});
const skin = paint(SKIN, sat(0.82)), skinL = paint(SKINL, sat(0.82)), skinD = paint(SKIND, sat(0.84));
const seamM = M(0x272b25, sat(0.9)), gapM = M(0x1c1f1b, sat(0.9)), fastM = M(0x363c33, smooth);
const glassM = M(0x1d2a2e, {flatShading:false, roughness:0.14, metalness:0.45}), glassD = M(0x131c20, {flatShading:false, roughness:0.12, metalness:0.45});
const steel = M(0x4a4d4a, {flatShading:false, roughness:0.55, metalness:0.4}), hubM = M(0x5a5e58, {flatShading:false, roughness:0.6, metalness:0.3}), chrome = M(0xc4c7c6, {flatShading:false, roughness:0.25, metalness:0.7});
const white = paint(0x4d5446, sat(0.7)), whiteD = paint(0x414739, sat(0.75));
const tyreM = M(0x1d1d1d, sat(0.92)), grooveM = M(0x0d0d0d, smooth), darkM = M(0x161816, sat(0.95));
const bladeM = M(0x2d302d, sat(0.8)), edgeM = M(0x5d605c, {flatShading:false, roughness:0.45, metalness:0.4}), tipM = M(0xa98f3a, sat(0.8));
const burnt = M(0x35322e, {flatShading:false, roughness:0.7, metalness:0.35}), nozD = M(0x12110f, sat(0.95));
const redL = M(0xa8281e, sat(0.35)), grnL = M(0x1f7a3c, sat(0.35)), slime = M(0x8f9378, smooth), brass = mats.brass;

// ================= FUSELAGE =================
const fus = hull({
  yt: pchip([[0,1.2],[0.06,1.3],[0.3,1.44],[0.75,1.56],[1.05,1.64],[1.35,1.9],[1.75,2.24],[2.0,2.4],[2.4,2.48],[4,2.52],[7,2.48],[8,2.4],[9,2.28],[10.5,2.2],[13.2,2.24],[13.9,2.24]]),
  yb: pchip([[0,1.1],[0.06,1.0],[0.3,0.82],[0.75,0.68],[1.3,0.58],[2,0.54],[7.2,0.54],[8.2,0.68],[9.4,0.98],[13.2,1.6],[13.9,1.84]]),
  ym: pchip([[0,1.15],[0.75,1.2],[2,1.45],[7,1.45],[9,1.62],[13.9,2.02]]),
  W: pchip([[0,0.1],[0.06,0.28],[0.3,0.56],[0.75,0.82],[1.3,0.99],[2,1.11],[2.8,1.17],[6.8,1.17],[7.8,0.98],[9,0.63],[10,0.52],[13.2,0.27],[13.8,0.15],[13.9,0.06]]),
  nt: pchip([[0,2],[0.75,2.4],[1.4,3],[2.2,4],[7,4],[9,3.2],[13.9,2.4]]), nb: pchip([[0,2],[0.75,2.5],[2,3.8],[7,3.8],[9,3],[13.9,2.4]]) });
fus.mesh(0, 13.9, 0.1, skin, {cap0:true, cap1:true, at:[0.03,0.06,0.15], name:'fuselage'});
// transmission and engine deck fairing
const dog = hull({ yt: pchip([[2.35,2.5],[2.7,2.72],[3.2,2.98],[3.9,3.16],[5,3.18],[6,3.08],[7.2,2.84],[8.4,2.5],[9.2,2.28]]), yb:2.1, ym:2.3, W: pchip([[2.35,0.36],[3.2,0.5],[4.5,0.56],[6,0.54],[7.5,0.42],[9.2,0.16]]), nt:3, nb:2 });
dog.mesh(2.35, 9.2, 0.12, skin, {cap0:true, cap1:true, name:'deck'});
const cov = hull({ yt: s => fus.yt(s)+0.1, yb: s => fus.yt(s)-0.08, ym: s => fus.yt(s)-0.03, W:0.13, nt:2.6, nb:2, nu:16 }); cov.mesh(8.6, 13.0, 0.2, skinL, {cap0:true, cap1:true, name:'shaftCover'});

// ================= GLAZING =================
[0,1].forEach(i => { const A = fus.A[i], S = fus.SD[i], sd = i?-1:1;
  pane(A, [[1.1,0.08],[1.98,0.06],[1.93,0.62],[1.16,0.72]]);                 // windscreen
  pane(A, [[1.17,0.8],[1.92,0.69],[1.6,1.12],[1.3,1.18]]);                   // quarter light
  pane(S, [[1.78,1.62],[2.5,1.62],[2.5,2.2],[2.12,2.2]]);                    // crew door window
  pane(A, [[0.5,1.72],[1.02,1.78],[1.0,2.18],[0.62,2.2]]);                   // chin window
  pane(S, rectQ(2.98,1.62,3.5,2.14)); line(S, [[3.24,1.64],[3.24,2.12]], skinD, 0.03, 0.012);      // gunner's window
  [[3.9,4.5],[4.72,5.32]].forEach(([a,b]) => { pane(S, rectQ(a,1.56,b,2.16)); rivets(S,[a-0.04,1.52],[b+0.04,1.52],12,0.008); rivets(S,[a-0.04,2.2],[b+0.04,2.2],12,0.008); });
  patch(fus.TP, rectQ(2.12,0.16*sd,2.48,0.72*sd), glassD, 0.006, 4, 6); loop(fus.TP, rectQ(2.12,0.16*sd,2.48,0.72*sd), gapM, 0.024);
  // wiper
  const w0 = A.pt(1.13,0.36), w1 = A.pt(1.75,0.14), n0 = A.nrm(1.13,0.36), n1 = A.nrm(1.75,0.14); w0.addScaledVector(n0,0.03); w1.addScaledVector(n1,0.025); rod(w0,w1,0.009,darkM,6); add(cyl(0.022,0.022,0.05,10), steel, w0.x,w0.y-0.01,w0.z); rod(A.pt(1.5,0.3).addScaledVector(n1,0.022), A.pt(1.93,0.1).addScaledVector(n1,0.022), 0.008, darkM, 5);
});

// ================= ENGINES =================
const NAC = [1,-1].map(sd => { const z = 0.86*sd, h = hull({ yt: pchip([[3.75,2.95],[4.0,3.04],[4.6,3.1],[6,3.06],[6.7,3.0]]), yb: pchip([[3.75,2.42],[4.0,2.36],[6,2.3],[6.7,2.4]]), ym:2.7, W: pchip([[3.75,0.25],[4,0.31],[4.6,0.35],[6,0.35],[6.7,0.29]]), nt:2.7, nb:2.7, zc:z });
  h.mesh(3.75, 6.7, 0.12, skin, {cap1:true, name:'nacelle'}); add(loft([h.ring(3.75),h.ring(3.71,0.018),h.ring(3.75,0.04)]), skinL); add(loft([h.ring(3.75,0.04),h.ring(3.95,0.07),h.ring(4.2,0.12)], {inward:true, cap1:true}), darkM);
  const x = X(3.84), b = add(new THREE.SphereGeometry(0.12,20,12), steel, x-0.05, 2.69, z); b.scale.x = 1.9; for(let k=0;k<4;k++){ const a = k*PI/2+0.4; rod(V3(x-0.08,2.69+Math.cos(a)*0.1,z+Math.sin(a)*0.1), V3(x-0.08,2.69+Math.cos(a)*0.225,z+Math.sin(a)*0.225), 0.015, steel, 6); }
  // heat-hiding exhaust box, turned outward, with cooling slots
  duct([{p:V3(X(6.5),2.7,0.86*sd),d:V3(-1,0,0),w:0.27,h:0.27},{p:V3(X(6.75),2.71,0.87*sd),d:V3(-1,0.03,0.05*sd),w:0.27,h:0.28},{p:V3(X(7.2),2.72,0.9*sd),d:V3(-1,0.05,0.18*sd),w:0.25,h:0.27},{p:V3(X(7.55),2.75,0.98*sd),d:V3(-1,0.1,0.45*sd),w:0.22,h:0.25},{p:V3(X(7.78),2.78,1.1*sd),d:V3(-0.85,0.15,0.7*sd),w:0.2,h:0.24}], skinD, 4, 0.02, 3);
  return h; });
[0,1].forEach(i => { const sd = i?-1:1, h = NAC[i], S = h.SD[i], T = h.TP;
  [4.02,6.55].forEach(s => line(h.A[i], stations(0.05,2.6,0.2).map(a => [s,a]), seamM, 0.018)); hatch(S, 4.15,2.5,5.2,2.92, skinL, 13); hatch(S, 5.32,2.5,6.42,2.92, null, 13); [4.35,4.95,5.5,6.2].forEach(s => latch(S,s,2.57)); hinges(S, [[4.4,2.95],[5.0,2.95],[5.55,2.95],[6.2,2.95]]);
  panel(T, 4.2,-0.18,5.1,0.18, skinD); rivets(T,[4.25,-0.15],[5.05,-0.15],12,0.008); rivets(T,[4.25,0.15],[5.05,0.15],12,0.008); vent(T, 5.75, 0, 0.6, 0.26, 10); vent(S, 6.62, 2.7, 0.1, 0.3, 2);
  for(let k=0;k<6;k++){ const g = add(box(0.03,0.02,0.32,0), nozD, X(6.85+k*0.09), 2.986, 0.885*sd); }
  line(h.A[i], stations(0.05,2.5,0.2).map(a => [6.62,a]), team, 0.1, 0.01, 0.1); });

// ================= FIN, STABILATOR =================
const FIN = lifting({ name:'fin', O:V3(XN,2.0,0), B:V3(0,1,0), C:V3(0,0,1), n:12, le:[[0,11.6],[0.3,12.35],[2.1,13.95],[2.24,14.15]], te:[[0,14.0],[0.4,14.35],[2.1,15.05],[2.24,14.98]], th:[[0,0.42],[0.5,0.32],[2.1,0.2],[2.24,0.08]] });
[FIN.top,FIN.bot].forEach(S => { line(S, [[0.18,0.4],[0.18,2.05]]); line(S, [[0.72,0.35],[0.72,2.05]], gapM, 0.02); [0.55,1.05,1.55,2.0].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S, [0.2,b-0.04],[0.7,b-0.04], 14, 0.009); }); rivets(S,[0.21,0.45],[0.21,1.95],22,0.009); rivets(S,[0.69,0.45],[0.69,1.95],22,0.009); patch(S, rectQ(0.22,1.09,0.68,1.51), skinL); band(S, 1.3, 0.3); line(S, [[0.3,1.8],[0.65,1.8]], slime, 0.045); }); [0.7,1.3,1.9].forEach(b => wick(FIN,b,0.14));
const TP = [1,-1].map(sd => lifting({ name:'stabilator', O:V3(XN,2.06,0), B:V3(0,0,sd), C:V3(0,1,0), n:7, le:[[0.05,13.3],[2.06,13.52],[2.16,13.64]], te:[[0.05,14.5],[2.06,14.4],[2.16,14.32]], th:[[0.05,0.16],[2.06,0.09],[2.16,0.03]] }));
TP.forEach(W => { [W.top,W.bot].forEach(S => { line(S, [[0.24,0.3],[0.24,2.05]]); line(S, [[0.7,0.3],[0.7,2.05]], gapM, 0.018); [0.7,1.35].forEach(b => { line(S, [[0.05,b],[0.97,b]]); rivets(S,[0.26,b+0.04],[0.68,b+0.04],10,0.009); }); rivets(S,[0.27,0.35],[0.27,2.0],26,0.009); rivets(S,[0.67,0.35],[0.67,2.0],26,0.009); }); patch(W.top, rectQ(0.28,0.74,0.66,1.31), skinL); band(W.top, 1.84, 0.26); [0.9,1.5,2.0].forEach(b => wick(W,b,0.12)); });

// ================= MAIN ROTOR =================
const RT=group(3.50,3.86,0);
RT.userData.part='rotor'; RT.name = 'rotor';
mainRotor(RT, { n:5, k:1.18, a0:16, R:8.3, root:1.1, mast:0.72, th:0.062, twist:0.12, droop:0.34, chord:[[1.1,0.38],[1.75,0.55],[7.65,0.55],[8.3,0.32]], sweep:[[1.1,0],[7.65,0],[8.3,0.27]] });
rotorBase(3.50, 3.86, 1.18, 0.72, 3.18);

// ================= CANTED TAIL ROTOR =================
const cant = 18*PI/180, tx = -6.6;
{ const ax = V3(0,-Math.sin(cant),Math.cos(cant)), P = V3(tx,3.72,0.46); rod(P.clone().addScaledVector(ax,-0.46), P.clone().addScaledVector(ax,-0.12), 0.2, skinD, 22, 0.15).name = 'gearbox'; for(let k=0;k<8;k++){ const a = k*PI/4, q = P.clone().addScaledVector(ax,-0.115).add(V3(Math.cos(a)*0.13,Math.sin(a)*0.13*Math.cos(cant),Math.sin(a)*0.13*Math.sin(cant))); add(new THREE.SphereGeometry(0.014,8,6), steel, q.x,q.y,q.z); } }
const TR1=group(-6.60,3.72,0.46);
TR1.userData.part='tail'; TR1.name = 'tail'; TR1.rotation.x = cant;
{ const o = {R:1.62, th:0.036, twist:0.12, droop:0, chord:[[0.35,0.17],[0.55,0.26],[1.62,0.26]], sweep:[[0,0],[1.62,0]]}, bg = bladeGeo(o,0.35,1.62), t1 = bladeGeo(o,1.44,1.54,0.002), le = bladeGeo({...o,chord:[[0.35,0.03],[0.55,0.035],[1.62,0.035]],sweep:[[0,-0.066],[1.62,-0.066]]},0.6,1.4,0.003), sh = add(cyl(0.065,0.07,0.26,16), steel, 0,0,-0.03,TR1); sh.rotation.x = PI/2;
  const h = add(cyl(0.15,0.15,0.06,24), hubM, 0,0,0,TR1); h.rotation.x = PI/2; const e = add(cyl(0.045,0.07,0.09,16), steel, 0,0,0.07,TR1); e.rotation.x = PI/2;
  for(let b=0;b<4;b++){ const J = group(0,0,0,TR1); J.rotation.z = (28+b*90)*PI/180; const Q = group(0,0,0,J); Q.rotation.x = PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(le, edgeM, 0,0,0,Q); add(box(0.4,0.06,0.11,0.012), steel, 0.26,0,0,Q); [0.3,0.4].forEach(x => add(cyl(0.015,0.015,0.085,8), steel, x,0,0,Q)); rod(V3(0.07,0.09,0.11),V3(0.32,0.02,0.09),0.01,steel,6,0.01,Q); } }

// ================= UNDERCARRIAGE =================
[1,-1].forEach(sd => { const x = X(2.78), R = 0.34, z = 1.42*sd, hz = 1.24*sd; wheel(x, R, z, 0.24, sd, 9);
  rod(V3(x,R,z), V3(x,R,hz-0.04*sd), 0.045, steel, 14); rod(V3(x,R,hz), V3(x+0.72,0.78,1.0*sd), 0.06, white, 16, 0.08).name = 'dragBeam'; add(new THREE.SphereGeometry(0.09,16,12), whiteD, x,R,hz);
  rod(V3(x,R+0.05,hz), V3(x-0.03,1.0,1.24*sd), 0.036, chrome, 14); rod(V3(x-0.02,0.82,1.245*sd), V3(x-0.05,1.5,1.23*sd), 0.062, white, 18).name = 'oleo'; add(cyl(0.075,0.075,0.05,18), whiteD, x-0.02,0.86,1.245*sd);
  const f = add(new THREE.SphereGeometry(1,26,20), skin, x-0.03,1.42,1.14*sd); f.scale.set(0.15,0.56,0.16); f.name = 'strutFairing'; const g = add(new THREE.SphereGeometry(1,20,14), skinD, x+0.74,0.78,1.02*sd); g.scale.set(0.24,0.12,0.13);
  const b = add(cyl(0.14,0.14,0.035,22), steel, x,R,1.285*sd); b.rotation.x = PI/2; rod(V3(x+0.03,R+0.1,hz), V3(x+0.7,0.87,1.03*sd), 0.009, gapM, 6);
  add(box(0.34,0.02,0.14,0.006), steel, x+0.62,0.66,1.1*sd); [0.48,0.76].forEach(k => rod(V3(x+k,0.66,1.1*sd), V3(x+k,0.75,0.98*sd), 0.012, steel, 6)); });
{ const x = X(12.45), R = 0.2; wheel(x, R, 0, 0.14, 1, 6); const a = add(cyl(0.024,0.024,0.24,12), steel, x,R,0); a.rotation.x = PI/2; [1,-1].forEach(k => rod(V3(x,R,k*0.095), V3(x+0.08,R*2+0.1,k*0.085), 0.022, white, 10)); add(box(0.14,0.06,0.22,0.014), white, x+0.085,R*2+0.12,0); rod(V3(x+0.085,R*2+0.12,0), V3(x+0.1,0.85,0), 0.045, white, 14); rod(V3(x+0.1,0.82,0), V3(x+0.85,1.36,0), 0.05, white, 14, 0.07).name = 'tailArm'; rod(V3(x+0.1,0.82,0), V3(x+0.06,1.2,0), 0.034, chrome, 12); rod(V3(x+0.07,1.08,0), V3(x+0.02,1.6,0), 0.052, white, 16); }

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i];
  const hoop = (s,a0,a1) => line(A, stations(a0,a1,0.12).map(a => [s,a]), seamM, 0.017);
  hoop(0.42,0.05,3.1); hoop(1.02,0.1,3.05); hoop(2.72,0.6,3.0); hoop(3.62,0.5,3.0); hoop(5.72,0.5,3.0); hoop(6.75,0.4,3.0); hoop(7.75,0.4,3.05); [8.9,10.1,11.3,12.5].forEach(s => { hoop(s,0.3,3.05); rivets(A,[s+0.06,0.45],[s+0.06,1.45],9,0.009); rivets(A,[s+0.06,1.6],[s+0.06,2.9],12,0.009); rivets(A,[s-0.06,0.45],[s-0.06,2.9],20,0.009); });
  // crew door
  line(S, [[1.62,1.5],[2.02,2.27],[2.62,2.27],[2.62,0.86],[1.72,0.86],[1.62,1.1],[1.62,1.5]], gapM, 0.02); hinges(S, [[1.66,1.35],[1.75,0.98]], steel); stick(box(0.13,0.02,0.035,0.006), steel, S, 2.48, 1.42, 0.016, F0); patch(S, rectQ(1.86,1.0,2.45,1.32), skinL); loop(S, rectQ(1.86,1.0,2.45,1.32));
  // sliding cabin door with rail, handle and jettison catches
  line(S, [...rectQ(3.72,0.78,5.5,2.29),[3.72,0.78]], gapM, 0.026); line(S, [[3.72,1.46],[5.5,1.46]], seamM, 0.016); patch(S, rectQ(3.84,0.9,4.54,1.36), skinL); patch(S, rectQ(4.68,0.9,5.38,1.36), skinL); loop(S, rectQ(3.84,0.9,4.54,1.36)); loop(S, rectQ(4.68,0.9,5.38,1.36)); rivets(S,[3.78,0.83],[5.44,0.83],26,0.009); rivets(S,[3.78,1.42],[5.44,1.42],26,0.009); rivets(S,[3.77,0.9],[3.77,2.2],18,0.009); rivets(S,[5.45,0.9],[5.45,2.2],18,0.009);
  { const a = S.pt(3.7,2.335), b = S.pt(7.0,2.32), n = 9; const pts = stations(3.7,7.0,0.4); line(S, pts.map(s => [s,2.33]), steel, 0.05, 0.03); pts.forEach(s => stick(box(0.05,0.035,0.06,0.006), skinD, S, s, 2.33, 0.014, F0)); line(S, stations(5.55,7.0,0.3).map(s => [s,0.8]), steel, 0.035, 0.016); }
  stick(box(0.05,0.03,0.16,0.008), steel, S, 3.8, 1.46, 0.02, F0); stick(box(0.14,0.01,0.09,0), gapM, S, 3.95, 1.46, 0.004, F0);
  // steps, grab handles, access doors
  [[2.8,0.72],[2.82,1.3],[3.62,0.95],[6.0,1.0],[6.0,1.55]].forEach(([s,y]) => { stick(box(0.2,0.01,0.09,0), gapM, S, s, y, 0.004, F0); stick(box(0.17,0.025,0.02,0.004), steel, S, s, y+0.03, 0.014, F0); });
  hatch(S, 5.85,1.65,6.6,2.15, skinL, 10); hatch(S, 6.15,0.8,6.68,1.4, null, 8); hatch(S, 6.9,0.95,7.6,1.45, skinD, 9); hatch(S, 6.88,1.65,7.65,2.15, skinL, 10); latch(S,7.05,1.72); latch(S,7.5,1.72); latch(S,7.05,1.02); hatch(S, 8.05,1.35,8.75,1.8, null, 9); hatch(S, 9.1,1.55,9.8,1.85, skinD, 9); hatch(S, 10.35,1.65,10.9,1.88, skinL, 7);
  stick(cyl(0.1,0.1,0.014,22), skinD, S, 6.4, 1.52, 0.007); stick(cyl(0.065,0.065,0.014,18), steel, S, 6.4, 1.52, 0.014); vent(S, 8.35, 2.0, 0.42, 0.16, 8);
  panel(A, 0.48,0.12,0.98,0.95, skinL); rivets(A,[0.52,0.16],[0.94,0.16],8,0.009); rivets(A,[0.52,0.91],[0.94,0.91],8,0.009); latch(A,0.72,0.86);
  flares(S, 9.35, 1.36, 6, 3); flares(S, 9.95, 1.42, 6, 3); stick(cyl(0.06,0.08,0.07,16), skinD, S, 8.55, 1.12, 0.03); stick(new THREE.SphereGeometry(0.045,14,10), glassD, S, 8.55, 1.12, 0.065);
  { const p = A.pt(0.42,1.15), n = A.nrm(0.42,1.15), c = p.clone().addScaledVector(n,0.05); add(new THREE.SphereGeometry(0.075,16,12), skinD, c.x,c.y,c.z); const l = add(new THREE.SphereGeometry(0.045,14,10), glassD, c.x+0.05,c.y,c.z+0.02*sd); }
  // pitot on the roof edge
  { const p = fus.TP.pt(2.62,0.62*sd), q = p.clone().add(V3(0.04,0.16,0)); rod(p.clone().add(V3(0,-0.02,0)),q,0.016,skinD,8); rod(q,q.clone().add(V3(0.34,0,0)),0.012,chrome,10,0.007); }
  // long-range tank stub: short upswept wing root fitting
  stick(box(0.5,0.05,0.16,0.015), skinD, S, 4.6, 2.24, 0.0, F0);
  // team stripe: one slim run from the cabin to the fin
  line(S, stations(8.0,12.6,0.25).map(s => [s, lerp(fus.ym(s),fus.yt(s),0.42)]), team, 0.13, 0.011, 0.12); line(S, [[2.85,1.42],[3.55,1.42]], slime, 0.045); line(S, [[8.95,2.02],[9.6,2.02]], slime, 0.04);
  // deck side joints, walkway, handholds
  [3.1,5.0,6.3,7.6].forEach(s => line(dog.A[i], stations(0.04,1.3,0.16).map(a => [s,a]), seamM, 0.016)); line(dog.A[i], [[2.9,0.7],[8.3,0.7]], seamM, 0.015); rivets(dog.A[i],[2.95,0.65],[8.2,0.65],60,0.009); vent(dog.A[i], 3.35, 0.75, 0.3, 0.18, 6); hatch(dog.A[i], 6.4,0.2,7.4,0.62, skinL, 10);
  patch(fus.TP, rectQ(2.75,0.62*sd,3.6,0.95*sd), skinD); loop(fus.TP, rectQ(2.75,0.62*sd,3.6,0.95*sd)); rivets(cov.SD[i],[8.75,2.27],[12.9,2.21],2,0.004); [9.4,10.4,11.4,12.3].forEach(s => line(cov.A[i], [[s,0.02],[s,0.8],[s,1.4]], gapM, 0.02));
  { const p = S.pt(10.3,1.78), q = S.pt(12.9,1.94); const a = p.clone().add(V3(0,0,0.14*sd)), b = q.clone().add(V3(0,0,0.14*sd)); rod(a,b,0.012,steel,8); [0,0.33,0.66,1].forEach(t => { const u = S.pt(lerp(10.3,12.9,t),lerp(1.78,1.94,t)); rod(u, a.clone().lerp(b,t), 0.009, steel, 6); }); }
  { const p = S.pt(3.0,0.9); const l = add(new THREE.SphereGeometry(0.045,12,8), i?redL:grnL, X(3.85), 0.74, S.pt(3.85,0.76).z+0.01*sd); l.scale.x = 1.7; }
});
const D = dog.TP, Bb = fus.BT;
panel(D, 5.15,-0.32,6.2,0.32, team); rivets(D,[5.2,-0.28],[6.15,-0.28],16,0.009); rivets(D,[5.2,0.28],[6.15,0.28],16,0.009); vent(D, 6.75, 0, 0.55, 0.36, 9);
// satellite dome, beacon, blade aerials
{ const p = D.pt(7.55,0); add(cyl(0.27,0.31,0.1,28), skinD, p.x,p.y+0.02,0); add(new THREE.SphereGeometry(0.27,28,14,0,2*PI,0,PI/2), skinL, p.x,p.y+0.06,0).scale.y = 0.75; }
beacon(D, 8.25, 0, redL, 0.06); aerial(D, 3.0, 0, 0.16, 0.24); aerial(cov.TP, 10.0, 0, 0.26, 0.3); aerial(cov.TP, 11.2, 0, 0.2, 0.26); aerial(Bb, 7.0, 0, 0.2, 0.3); aerial(Bb, 9.0, 0, 0.2, 0.28); beacon(Bb, 6.2, 0, redL, 0.055);
[[1.35,2.4],[2.6,3.9],[4.1,5.4],[5.6,6.9]].forEach(([a,b]) => [1,-1].forEach(k => { panel(Bb, a,0.08*k,b,0.72*k); rivets(Bb,[a+0.05,0.12*k],[b-0.05,0.12*k],12,0.009); rivets(Bb,[a+0.05,0.68*k],[b-0.05,0.68*k],12,0.009); }));
{ const p = Bb.pt(4.7,0); add(cyl(0.12,0.14,0.05,18), steel, p.x,p.y-0.015,0); add(new THREE.TorusGeometry(0.055,0.014,8,18), steel, p.x,p.y-0.06,0); }
[0.3,-0.3].forEach(z => { const p = Bb.pt(1.2,z); add(cyl(0.085,0.095,0.05,20), skinD, p.x,p.y-0.015,z); add(cyl(0.07,0.07,0.02,20), lamp, p.x,p.y-0.045,z); });
// chin sensor ball
{ const p = Bb.pt(0.42,0); add(cyl(0.12,0.14,0.08,20), skinD, p.x,p.y-0.02,0); add(new THREE.SphereGeometry(0.16,24,16), skinL, p.x,p.y-0.15,0).name = 'sensor'; add(cyl(0.06,0.06,0.05,16), glassD, p.x+0.14,p.y-0.16,0.045).rotation.z = -PI/2; add(cyl(0.038,0.038,0.05,14), glassD, p.x+0.142,p.y-0.14,-0.06).rotation.z = -PI/2; }
// wire cutters
{ const fin2 = a => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(a.map(p => new THREE.Vector2(p[0],p[1]))), {depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); return g; }; const p = fus.TP.pt(1.98,0); add(fin2([[0.06,-0.03],[-0.3,-0.03],[-0.02,0.2],[0.03,0.19]]), skinD, p.x,p.y,0); const q = Bb.pt(1.0,0); add(fin2([[-0.2,0.04],[0.18,0.04],[0.02,-0.28],[-0.03,-0.28]]), skinD, q.x,q.y,0); }
{ const p = FIN.pt(0.95,2.12,0); add(new THREE.SphereGeometry(0.036,12,8), lamp, p.x+0.02,p.y,p.z); const q = FIN.pt(0.4,2.22,0); add(new THREE.SphereGeometry(0.05,14,10), redL, q.x,q.y,0); }
}});
