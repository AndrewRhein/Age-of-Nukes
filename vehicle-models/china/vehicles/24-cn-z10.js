// CAIC Z-10 attack helicopter: 14.1 m long over the tail rotor, five-blade 11.9 m rotor, 3.8 m high. s = metres aft of the nose.
// ROTOR HUB CENTRE (1.10, 3.46, 0), axis +Y.  TAIL ROTOR CENTRE (-5.95, 2.86, 0.40), axis +Z.  GUN MUZZLE (6.98, 0.50, 0)
registerVehicle({ id:'cn-z10', name:'CAIC Z-10', nation:'China', role:'Attack helicopter', build(K){
const XN = 7.0, X = s => XN - s;
const SKIN = 0x485043, SKINL = 0x505849, SKIND = 0x3b4238;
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

// ================= FUSELAGE: slim, chined diamond section =================
const fus = hull({
  yt: pchip([[0.3,1.3],[0.45,1.36],[0.9,1.48],[1.5,1.6],[3,1.76],[5,1.88],[7.5,1.9],[8.8,1.86],[10,1.86],[12.4,1.93],[13.5,1.96]]),
  yb: pchip([[0.3,1.02],[0.45,0.94],[0.9,0.8],[1.5,0.7],[3,0.64],[6.6,0.64],[7.6,0.76],[8.8,1.06],[10,1.24],[12.4,1.44],[13.5,1.6]]),
  ym: pchip([[0.3,1.16],[1.5,1.2],[3,1.28],[7,1.32],[9,1.46],[12.4,1.7],[13.5,1.8]]),
  W: pchip([[0.3,0.12],[0.45,0.2],[0.9,0.33],[1.6,0.45],[2.6,0.52],[7,0.53],[8.6,0.38],[10,0.29],[12.4,0.2],[13.3,0.13],[13.5,0.04]]),
  nt: pchip([[0.3,2],[1.5,1.75],[8,1.75],[10,1.9],[13.5,2]]), nb: pchip([[0.3,2],[1.5,1.7],[3,1.9],[7,1.9],[9,1.7],[13.5,1.9]]) });
fus.mesh(0.3, 13.5, 0.12, skin, {hard:true, cap0:true, cap1:true, name:'fuselage'});
// stepped tandem canopy: painted frame hull with glass let in
const can = hull({ yt: plin([[1.32,1.5],[2.12,2.09],[2.2,2.12],[3.1,2.2],[3.18,2.22],[3.78,2.62],[3.88,2.65],[4.8,2.71],[5.4,2.7],[6.2,2.62]]), yb:1.35, ym: plin([[1.3,1.42],[2.2,1.52],[6.2,1.62]]),
  W: pchip([[1.32,0.1],[1.6,0.29],[2.1,0.39],[3,0.43],[4.8,0.45],[6.2,0.42]]), nt:2.9, nb:2 });
can.mesh(1.32, 6.2, 0.12, skin, {cap0:true, cap1:true, at:[2.12,2.2,3.1,3.18,3.78,3.88], name:'canopy'});
const spine = hull({ yt: pchip([[4.7,2.5],[5.1,2.74],[5.7,2.8],[6.8,2.78],[7.8,2.58],[8.9,2.16],[9.8,1.9]]), yb:1.7, ym:1.88, W: pchip([[4.7,0.36],[5.4,0.42],[7,0.42],[8.4,0.3],[9.8,0.1]]), nt:2.7, nb:2 });
spine.mesh(4.7, 9.8, 0.12, skin, {cap0:true, cap1:true, name:'spine'});
// tail rotor drive cover
const cov = hull({ yt: s => fus.yt(s)+0.075, yb: s => fus.yt(s)-0.06, ym: s => fus.yt(s)-0.02, W:0.1, nt:2.6, nb:2, nu:16 });
cov.mesh(9.1, 12.4, 0.2, skinL, {cap0:true, cap1:true, name:'shaftCover'});

// ================= GLASS =================
[0,1].forEach(i => { const S = can.A[i];
  pane(S, [[1.52,0.62],[2.08,0.5],[2.06,1.22],[1.66,1.34]]);                 // front quarter
  pane(S, [[2.24,0.5],[3.02,0.47],[3.02,1.36],[2.12,1.36]]);                 // front crew side
  pane(S, [[3.36,0.62],[3.76,0.5],[3.72,1.2],[3.14,1.3]]);                   // rear quarter
  pane(S, [[3.92,0.5],[4.72,0.5],[4.92,1.28],[3.8,1.34]]);                   // rear crew side
  pane(S, [[2.26,0.08],[3.0,0.08],[3.0,0.4],[2.26,0.42]]); pane(S, [[3.94,0.08],[4.7,0.08],[4.7,0.42],[3.94,0.42]]);
  [[2.2,1.45],[2.9,1.45],[3.95,1.44],[4.7,1.4]].forEach(([s,a]) => stick(box(0.1,0.03,0.05,0.008), skinD, S, s, a, 0.012, F0));
  stick(box(0.13,0.02,0.03,0.006), steel, S, 2.55, 1.42, 0.02, F0); stick(box(0.13,0.02,0.03,0.006), steel, S, 4.3, 1.41, 0.02, F0);
  rivets(S, [2.2,0.455],[3.05,0.43], 16, 0.007); rivets(S, [3.9,0.46],[4.75,0.46], 16, 0.007); rivets(S, [2.16,0.55],[2.12,1.3], 12, 0.007); rivets(S, [3.84,0.55],[3.77,1.28], 12, 0.007);
});
pane(can.TP, [[1.56,-0.115],[2.08,-0.2],[2.08,0.2],[1.56,0.115]]); pane(can.TP, [[3.24,-0.2],[3.74,-0.22],[3.74,0.22],[3.24,0.2]]);
[[1.6,2.0],[3.27,3.68]].forEach(([a,b]) => { const p = can.TP.pt(a,0.03).add(V3(0.01,0.03,0)), q = can.TP.pt(b,-0.07).add(V3(0.01,0.03,0)); rod(p,q,0.007,darkM,6); add(box(0.05,0.035,0.05,0.008), steel, p.x,p.y-0.015,p.z); const w0 = can.TP.pt(lerp(a,b,0.35),-0.1), w1 = can.TP.pt(b,0.06); rod(w0.add(V3(0.015,0.022,0)), w1.add(V3(0.015,0.022,0)), 0.006, darkM, 5); });

// ================= ENGINES: shoulder nacelles, round intakes, upturned exhausts =================
const NAC = [1,-1].map(sd => { const h = hull({ yt: pchip([[5.05,2.4],[5.3,2.5],[6,2.56],[7.3,2.52],[8.0,2.38]]), yb: pchip([[5.05,1.92],[5.3,1.84],[6,1.79],[7.3,1.84],[8.0,1.98]]), ym: 2.17,
    W: pchip([[5.05,0.22],[5.3,0.27],[6,0.3],[7.3,0.29],[8,0.2]]), nt:2.7, nb:2.5, zc: 0.66*sd });
  h.mesh(5.05, 8.0, 0.12, skin, {cap1:true, name:'nacelle'});
  add(loft([h.ring(5.05),h.ring(5.02,0.015),h.ring(5.05,0.035)]), skinL); add(loft([h.ring(5.05,0.035),h.ring(5.2,0.06),h.ring(5.42,0.1)], {inward:true, cap1:true}), darkM);
  const x = X(5.12), z = 0.66*sd, bul = add(new THREE.SphereGeometry(0.1,18,12), steel, x-0.06, 2.17, z); bul.scale.x = 1.8;
  [0,1,2].forEach(k => { const a = k*2*PI/3+0.5; rod(V3(x-0.08,2.17+Math.cos(a)*0.08,z+Math.sin(a)*0.08), V3(x-0.08,2.17+Math.cos(a)*0.2,z+Math.sin(a)*0.2), 0.014, steel, 6); });
  duct([{p:V3(X(7.55),2.2,0.68*sd),d:V3(-1,0.02,0),w:0.21,h:0.22},{p:V3(X(7.95),2.22,0.7*sd),d:V3(-1,0.15,0.1*sd),w:0.2,h:0.2},{p:V3(X(8.16),2.27,0.74*sd),d:V3(-1,0.3,0.35*sd),w:0.2,h:0.17},{p:V3(X(8.32),2.33,0.81*sd),d:V3(-0.9,0.42,0.6*sd),w:0.21,h:0.15},{p:V3(X(8.42),2.38,0.88*sd),d:V3(-0.8,0.5,0.75*sd),w:0.215,h:0.14}], skinD, 3.4, 0.016, 3);
  return h; });
[0,1].forEach(i => { const sd = i?-1:1, h = NAC[i], S = h.SD[i], T = h.TP;
  [5.3,7.42].forEach(s => line(h.A[i], stations(0.05,2.5,0.2).map(a => [s,a]), seamM, 0.016)); line(S, [[5.32,2.16],[7.4,2.17]], seamM, 0.014);
  hatch(S, 5.42,1.98,6.3,2.4, skinL, 12); hatch(S, 6.4,1.98,7.32,2.4, null, 12); [5.55,6.1,6.55,7.1].forEach(s => latch(S,s,2.05)); hinges(S, [[5.6,2.42],[6.1,2.42],[6.6,2.42],[7.1,2.42]]);
  vent(T, 6.75, 0.04*sd, 0.5, 0.2, 9); panel(T, 5.45,-0.15,6.3,0.16, skinD); rivets(T, [5.5,-0.12],[6.25,-0.12], 12, 0.008); rivets(T, [5.5,0.13],[6.25,0.13], 12, 0.008); vent(S, 7.62, 2.2, 0.22, 0.2, 5);
  line(h.A[i], stations(0.05,2.4,0.2).map(a => [7.52,a]), team, 0.09, 0.009, 0.1);
});

// ================= STUB WINGS AND WEAPONS =================
const dih = -4*PI/180;
const WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,1.4,0.4*sd), B:V3(0,Math.sin(dih),Math.cos(dih)*sd), C:V3(0,Math.cos(dih),-Math.sin(dih)*sd), n:7,
  le:[[0,5.55],[0.12,5.66],[1.72,5.86],[1.8,5.95]], te:[[0,6.95],[1.72,6.82],[1.8,6.74]], th:[[0,0.24],[1.72,0.14],[1.8,0.06]], mat:skin }));
const tube1 = lathe([[0,-0.004],[0.027,-0.004],[0.033,0.01],[0.033,-0.03]],12), bore = cyl(0.026,0.026,0.012,10), noseR = cyl(0.004,0.02,0.05,10);
const podG = lathe([[0,-0.72],[0.13,-0.72],[0.185,-0.66],[0.2,-0.5],[0.2,0.62],[0.19,0.7],[0.17,0.715],[0,0.715]],28), ringG = lathe([[0.2,-0.02],[0.206,-0.02],[0.206,0.02],[0.2,0.02]],28);
const misG = lathe([[0,-0.86],[0.055,-0.86],[0.06,-0.84],[0.084,-0.8],[0.084,0.62],[0.08,0.7],[0.07,0.78],[0.05,0.85]],20), eyeG = new THREE.SphereGeometry(0.052,16,10), bandG = cyl(0.0855,0.0855,0.035,20);
const finShape = (a) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(a.map(p => new THREE.Vector2(p[0],p[1]))), {depth:0.008,bevelEnabled:false}); g.translate(0,0,-0.004); return g; };
const finB = finShape([[-0.12,0],[0.14,0],[-0.02,0.11],[-0.12,0.11]]), finF = finShape([[-0.05,0],[0.06,0],[-0.01,0.055],[-0.05,0.055]]);
const misM = paint(0x565d4d, sat(0.7)), misD = M(0x5c5a40, smooth), podM = paint(0x4d5445, sat(0.75));
function lay(g, mat, x, y, z){ const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; }     // lathe axis to +X
function pylon(sd, z, y0, y1){ const L = 0.92, x = X(6.32), S = new THREE.Shape([[L/2,y0],[L/2-0.12,y1],[-L/2+0.06,y1],[-L/2-0.06,y0]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(S,{depth:0.05,bevelEnabled:true,bevelThickness:0.02,bevelSize:0.015,bevelSegments:2}); g.translate(0,0,-0.025);
  add(g, skin, x, 0, z).name = 'pylon'; add(box(0.7,0.035,0.11,0.01), steel, x, y1, z); [-0.26,0.26].forEach(k => add(box(0.045,0.035,0.2,0.008), steel, x+k, y1-0.015, z));
  [1,-1].forEach(e => { [-0.3,-0.1,0.1,0.3].forEach(k => { const b = add(cyl(0.012,0.012,0.012,6), fastM, x+k, lerp(y0,y1,0.6), z+e*0.048); b.rotation.x = PI/2; }); }); }
[0,1].forEach(i => { const sd = i?-1:1, W = WING[i];
  // inner: 19-tube rocket pod
  { const z = 1.06*sd, y = 0.92, x = X(6.2); pylon(sd, z, 1.35, 1.14); lay(podG, podM, x, y, z).name = 'rocketPod'; [-0.45,0.0,0.45].forEach(k => lay(ringG, skinD, x+k, y, z)); [-0.22,0.22].forEach(k => add(box(0.07,0.06,0.05,0.01), steel, x+k, y+0.205, z));
    const H = [[0,0]]; for(let k=0;k<6;k++){ const a = k*PI/3; H.push([Math.cos(a)*0.07,Math.sin(a)*0.07]); } for(let k=0;k<12;k++){ const a = k*PI/6+0.26; H.push([Math.cos(a)*0.137,Math.sin(a)*0.137]); }
    H.forEach(([a,b]) => { lay(tube1, steel, x+0.722, y+a, z+b); lay(bore, darkM, x+0.716, y+a, z+b); lay(noseR, misD, x+0.73, y+a, z+b); }); lay(cyl(0.12,0.12,0.02,20), darkM, x-0.72, y, z); }
  // outer: four guided missiles on a twin-deck rail
  { const z = 1.74*sd, x = X(6.2); pylon(sd, z, 1.32, 1.1); add(box(1.0,0.54,0.04,0.01), skinD, x-0.02, 0.86, z); [1.03,0.69].forEach(y => { [-0.3,0.25].forEach(k => add(box(0.06,0.06,0.34,0.01), steel, x+k, y+0.05, z));
      [1,-1].forEach(e => { const zz = z+e*0.155; add(box(1.2,0.045,0.05,0.008), steel, x, y+0.095, zz); lay(misG, misM, x+0.12, y, zz).name = 'missile'; add(eyeG, glassD, x+0.95, y, zz); lay(bandG, misD, x+0.62, y, zz); lay(bandG, seamM, x-0.12, y, zz); lay(cyl(0.048,0.048,0.02,14), darkM, x-0.74, y, zz);
        for(let k=0;k<4;k++){ const a = PI/4+k*PI/2; [[finB,-0.56],[finF,0.5]].forEach(([g,o]) => { const f = add(g, misM, x+0.12+o, y+Math.cos(a)*0.078, zz+Math.sin(a)*0.078); f.rotation.x = a; }); } }); }); }
  // wing skin
  [W.top,W.bot].forEach(S => { line(S, [[0.7,0.1],[0.7,1.68]], gapM, 0.018); line(S, [[0.28,0.12],[0.28,1.7]]); [0.62,1.3].forEach(b => line(S, [[0.06,b],[0.96,b]])); rivets(S, [0.31,0.15],[0.31,1.68], 24, 0.008); rivets(S, [0.67,0.15],[0.67,1.68], 24, 0.008); });
  patch(W.top, rectQ(0.32,0.66,0.66,1.26), skinL); patch(W.top, rectQ(0.34,0.14,0.94,0.56), skinD); band(W.top, 1.5, 0.24);
  { const p = W.pt(0.35,1.79,0); const c = add(new THREE.SphereGeometry(1,18,12), skinD, p.x-0.1, p.y, p.z); c.scale.set(0.5,0.075,0.075); const l = add(new THREE.SphereGeometry(0.035,12,8), i?redL:grnL, p.x+0.05, p.y, p.z+sd*0.055); l.scale.x = 1.8; add(cyl(0.05,0.06,0.05,14), glassD, p.x+0.36, p.y, p.z).rotation.z = -PI/2; add(cyl(0.05,0.05,0.05,14), glassD, p.x-0.56, p.y, p.z).rotation.z = PI/2; }
  wick(W,0.5,0.1); wick(W,1.6,0.1);
});

// ================= NOSE: electro-optical ball, chin gun, probes =================
{ const x = X(0.36), y = 1.06; lay(cyl(0.17,0.21,0.2,24), skinD, x-0.06, y+0.03, 0); const b = add(new THREE.SphereGeometry(0.235,28,20), skinD, x+0.09, y, 0); b.name = 'sight'; [1,-1].forEach(k => { const e = add(cyl(0.12,0.14,0.05,20), skinD, x+0.07, y, k*0.225); e.rotation.x = k*PI/2; const c = add(cyl(0.05,0.05,0.02,12), steel, x+0.07, y, k*0.255); c.rotation.x = PI/2; });
  add(box(0.05,0.17,0.15,0.012), skinD, x+0.295, y+0.02, -0.06); add(box(0.012,0.13,0.11,0), glassD, x+0.322, y+0.02, -0.06); lay(cyl(0.05,0.05,0.05,16), skinD, x+0.3, y+0.05, 0.095); lay(cyl(0.041,0.041,0.012,16), glassD, x+0.326, y+0.05, 0.095); lay(cyl(0.028,0.028,0.05,12), skinD, x+0.29, y-0.055, 0.09); lay(cyl(0.021,0.021,0.012,12), redL, x+0.315, y-0.055, 0.09);
  const g = add(new THREE.TorusGeometry(0.237,0.006,6,36), seamM, x+0.09, y, 0); g.rotation.y = 0.3; }
{ const x = X(1.72), y = 0.5; add(cyl(0.23,0.25,0.12,26), skinD, x, 0.69, 0); add(cyl(0.19,0.19,0.08,24), steel, x, 0.61, 0); [1,-1].forEach(k => { add(box(0.26,0.26,0.035,0.01), skinD, x+0.03, 0.5, k*0.13); const p = add(cyl(0.05,0.05,0.03,14), steel, x+0.05, y, k*0.155); p.rotation.x = PI/2; });
  add(box(0.5,0.16,0.2,0.02), steel, x-0.02, y, 0); add(box(0.2,0.1,0.14,0.012), darkM, x-0.32, y+0.01, 0); lay(cyl(0.055,0.065,0.22,16), steel, x+0.33, y, 0); lay(cyl(0.024,0.03,1.12,14), darkM, x+0.94, y, 0).name = 'gunBarrel'; lay(cyl(0.036,0.036,0.14,14), darkM, x+1.6-0.03, y, 0); [0.55,0.8].forEach(k => lay(cyl(0.038,0.038,0.03,12), steel, x+k, y, 0)); lay(cyl(0.017,0.017,0.01,10), nozD, x+1.642, y, 0);
  [0.03,-0.03].forEach(k => add(box(0.012,0.012,0.08,0), nozD, x+1.57+k, y, 0));
  const A = V3(x-0.18,0.56,0.11), B = V3(x-0.48,0.68,0.16), n = 7; for(let k=0;k<n;k++){ const p = A.clone().lerp(B,k/(n-1)), m = add(box(0.045,0.05,0.1,0.006), k%2?steel:darkM, p.x,p.y,p.z); m.rotation.z = -0.4; } }
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], p = S.pt(0.85,1.3); const q = p.clone().add(V3(0.02,0.03,0.07*sd)); rod(p,q,0.011,steel,8); rod(q,q.clone().add(V3(0.3,0,0)),0.009,chrome,8,0.005);
  stick(box(0.16,0.05,0.09,0.015), skinD, S, 1.15, 1.42, 0.02, F0); stick(cyl(0.03,0.03,0.02,14), glassD, S, 1.12, 1.42, 0.05); });

// ================= FIN, TAILPLANE =================
const FIN = lifting({ name:'fin', O:V3(XN,1.78,0), B:V3(0,1,0), C:V3(0,0,1), n:10, le:[[0,11.55],[0.3,12.12],[1.72,13.02],[1.84,13.2]], te:[[0,13.5],[1.72,13.9],[1.84,13.82]], th:[[0,0.27],[0.5,0.2],[1.72,0.13],[1.84,0.05]] });
const VEN = lifting({ name:'ventral', O:V3(XN,1.72,0), B:V3(0,-1,0), C:V3(0,0,1), n:5, le:[[0,11.9],[0.85,12.6],[0.95,12.75]], te:[[0,13.45],[0.85,13.3],[0.95,13.2]], th:[[0,0.2],[0.85,0.13],[0.95,0.08]] });
[FIN.top,FIN.bot].forEach(S => { line(S, [[0.2,0.35],[0.2,1.7]]); line(S, [[0.74,0.3],[0.74,1.7]], gapM, 0.018); [0.55,1.1,1.6].forEach(b => { line(S, [[0.06,b],[0.97,b]]); rivets(S, [0.22,b+0.04],[0.72,b+0.04], 12, 0.008); }); patch(S, rectQ(0.24,1.14,0.7,1.56), skinL); rivets(S, [0.23,0.4],[0.23,1.65], 18, 0.008); rivets(S, [0.71,0.4],[0.71,1.65], 18, 0.008); band(S, 0.8, 0.26); line(S, [[0.35,1.68],[0.75,1.68]], slime, 0.04); });
[VEN.top,VEN.bot].forEach(S => { line(S, [[0.12,0.45],[0.95,0.45]]); line(S, [[0.7,0.2],[0.7,0.86]]); rivets(S, [0.16,0.49],[0.9,0.49], 12, 0.008); }); [0.6,1.2,1.65].forEach(b => wick(FIN,b,0.12));
const TP = [1,-1].map(sd => lifting({ name:'tailplane', O:V3(XN,1.72,0), B:V3(0,0,sd), C:V3(0,1,0), n:6, le:[[0.05,11.25],[1.42,11.5],[1.5,11.6]], te:[[0.05,12.0],[1.42,11.98],[1.5,11.92]], th:[[0.05,0.13],[1.42,0.08],[1.5,0.03]] }));
TP.forEach(W => { [W.top,W.bot].forEach(S => { line(S, [[0.68,0.25],[0.68,1.42]], gapM, 0.016); line(S, [[0.05,0.75],[0.96,0.75]]); rivets(S, [0.2,0.3],[0.2,1.4], 18, 0.008); rivets(S, [0.64,0.3],[0.64,1.4], 18, 0.008); }); band(W.top, 1.26, 0.2); wick(W,1.0,0.1); wick(W,1.4,0.1); });

// ================= MAIN ROTOR =================
const RT=group(1.10,3.46,0);
RT.userData.part='rotor'; RT.name = 'rotor';
mainRotor(RT, { n:5, k:0.95, a0:20, R:5.95, root:0.85, mast:0.68, th:0.052, twist:0.1, droop:0.2, chord:[[0.85,0.34],[1.35,0.5],[5.45,0.5],[5.95,0.27]], sweep:[[0.85,0],[5.45,0],[5.95,0.2]] });
rotorBase(1.10, 3.46, 0.95, 0.68, 2.8);

// ================= TAIL ROTOR: two crossed pairs =================
{ const g = add(cyl(0.13,0.15,0.26,20), skinD, -5.95, 2.86, 0.13); g.rotation.x = PI/2; g.name = 'gearbox'; const c = add(new THREE.SphereGeometry(0.15,18,12), skinD, -5.95, 2.86, 0); c.scale.z = 0.95; for(let k=0;k<8;k++){ const a = k*PI/4, b = add(cyl(0.012,0.012,0.02,6), steel, -5.95+Math.cos(a)*0.125, 2.86+Math.sin(a)*0.125, 0.265); b.rotation.x = PI/2; } }
const TR1=group(-5.95,2.86,0.40);
TR1.userData.part='tail'; TR1.name = 'tail';
{ const o = {R:1.1, th:0.028, twist:0.12, droop:0, chord:[[0.28,0.16],[0.4,0.2],[1.1,0.2]], sweep:[[0,0],[1.1,0]]}, bg = bladeGeo(o,0.28,1.1), t1 = bladeGeo(o,0.96,1.04,0.002), sh = add(cyl(0.05,0.055,0.26,16), steel, 0,0,-0.02,TR1); sh.rotation.x = PI/2;
  [[-0.045,18],[0.055,58]].forEach(([z,a0]) => { const h = add(cyl(0.085,0.085,0.055,18), hubM, 0,0,z,TR1); h.rotation.x = PI/2; [0,180].forEach(d => { const J = group(0,0,z,TR1); J.rotation.z = (a0+d)*PI/180; const Q = group(0,0,0,J); Q.rotation.x = PI/2; add(bg, bladeM, 0,0,0,Q).name = 'tailBlade'; add(t1, tipM, 0,0,0,Q); add(box(0.32,0.05,0.09,0.01), steel, 0.19,0,0,Q); add(cyl(0.014,0.014,0.07,8), steel, 0.27,0,0.02,Q); add(cyl(0.014,0.014,0.07,8), steel, 0.27,0,-0.02,Q); rod(V3(0.06,0.05,0.1),V3(0.24,0.02,0.085),0.009,steel,6,0.009,Q); }); });
  const e = add(cyl(0.03,0.045,0.06,14), steel, 0,0,0.11,TR1); e.rotation.x = PI/2; }

// ================= UNDERCARRIAGE =================
[1,-1].forEach(sd => { const x = X(4.15), R = 0.31, z = 1.02*sd; wheel(x, R, z, 0.2, sd, 8);
  const hz = 0.86*sd; rod(V3(x,R,z), V3(x,R,hz-0.03*sd), 0.04, steel, 14); rod(V3(x,R,hz), V3(x+0.52,0.82,0.42*sd), 0.055, white, 16, 0.07).name = 'gearArm'; rod(V3(x+0.02,R+0.06,hz), V3(x-0.1,0.86,0.6*sd), 0.032, chrome, 14); rod(V3(x-0.05,0.64,0.7*sd), V3(x-0.2,1.18,0.47*sd), 0.052, white, 16); add(new THREE.SphereGeometry(0.075,16,12), whiteD, x,R,hz);
  const f = add(new THREE.SphereGeometry(1,20,14), skinD, x+0.52,0.84,0.42*sd); f.scale.set(0.26,0.13,0.12); [0.3,0.7].forEach(t => { const p = V3(x,R,hz).lerp(V3(x+0.52,0.82,0.42*sd),t); add(box(0.05,0.035,0.05,0.006), steel, p.x,p.y+0.05,p.z); }); rod(V3(x+0.02,R+0.09,hz), V3(x+0.5,0.9,0.44*sd), 0.008, gapM, 6);
  const b = add(cyl(0.12,0.12,0.03,20), steel, x,R,0.9*sd); b.rotation.x = PI/2; });
{ const x = X(12.95), R = 0.18; wheel(x, R, 0, 0.11, 1, 6); [1,-1].forEach(k => { rod(V3(x,R,k*0.075), V3(x+0.06,R*2+0.1,k*0.07), 0.018, white, 10); }); const a = add(cyl(0.02,0.02,0.18,10), steel, x,R,0); a.rotation.x = PI/2; add(box(0.12,0.05,0.18,0.012), white, x+0.065,R*2+0.12,0); rod(V3(x+0.065,R*2+0.12,0), V3(x+0.08,0.86,0), 0.038, chrome, 14); rod(V3(x+0.08,0.68,0), V3(x+0.09,0.95,0), 0.052, white, 16); }

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i?-1:1, S = fus.SD[i], A = fus.A[i];
  const hoop = (s,a0=0.05,a1=3.1,m=seamM) => line(A, stations(a0,a1,0.17).map(a => [s,a]), m, 0.015);
  hoop(0.62); hoop(1.28,0.6); hoop(2.1,1.0); hoop(3.12,1.0); hoop(5.02,1.1); hoop(7.05,1.2); hoop(8.15,1.0); [9.25,10.3,11.3,12.35].forEach(s => { hoop(s,0.35); rivets(A,[s+0.05,0.5],[s+0.05,1.45],8,0.008); rivets(A,[s+0.05,1.7],[s+0.05,2.8],9,0.008); rivets(A,[s-0.05,1.7],[s-0.05,2.8],9,0.008); });
  const yk = (s,k) => k >= 0 ? lerp(fus.ym(s),fus.yt(s),k) : lerp(fus.ym(s),fus.yb(s),-k), run = (a,b,k,st=0.35) => stations(a,b,st).map(s => [s,yk(s,k)]);
  line(S, run(0.66,8.1,0.03), seamM, 0.013); rivets(S, [2.2,1.3],[6.9,1.36], 60, 0.007);
  // nose bays, ammunition bay, avionics doors, fuel, aft equipment bay
  hatch(S, 0.7,1.0,1.22,1.14, skinD, 7); hatch(S, 1.36,0.92,2.02,1.16, skinL, 9); hatch(S, 2.2,0.84,3.02,1.2, null, 11); latch(S,2.4,0.9); latch(S,2.85,0.9); hatch(S, 3.22,1.36,3.95,1.56, skinD, 10); hatch(S, 2.22,1.36,3.02,1.52, skinL, 10);
  hatch(S, 4.75,0.9,5.5,1.24, skinL, 10); latch(S,4.9,0.95); latch(S,5.35,0.95); hatch(S, 4.2,1.4,4.95,1.62, null, 9); hatch(S, 7.12,0.98,7.95,1.26, skinD, 10); latch(S,7.3,1.03); latch(S,7.75,1.03); hatch(S, 7.12,1.42,8.05,1.66, skinL, 11); hatch(S, 8.3,1.3,8.95,1.46, null, 8);
  stick(cyl(0.075,0.075,0.012,20), skinD, S, 6.9, 1.62, 0.006); stick(cyl(0.05,0.05,0.012,16), steel, S, 6.9, 1.62, 0.012); vent(S, 5.75, 1.0, 0.32, 0.14, 6); vent(S, 7.55, 1.56, 0.3, 0.1, 6);
  [[2.3,0.74],[3.35,0.78],[3.3,1.22]].forEach(([s,y]) => { stick(box(0.2,0.01,0.07,0), gapM, S, s, y, 0.004, F0); stick(box(0.18,0.02,0.02,0.004), steel, S, s, y+0.025, 0.012, F0); });
  flares(S, 9.6, 1.42); flares(S, 10.0, 1.44); stick(cyl(0.05,0.065,0.05,16), skinD, S, 11.0, 1.55, 0.02); stick(new THREE.SphereGeometry(0.036,14,10), glassD, S, 11.0, 1.55, 0.045);
  // team stripe: one slim run from the wing root to the fin
  line(S, run(8.25,12.3,0.42,0.25), team, 0.1, 0.01, 0.12); line(S, run(3.0,3.6,-0.32), slime, 0.04, 0.01); line(S, run(10.5,11.2,0.1), slime, 0.035, 0.01);
  // spine doors
  const Q = spine.SD[i]; [[8.05,2.02,8.55,2.24]].forEach(h => hatch(Q,...h,skinD,7)); line(spine.A[i], stations(0.05,1.4,0.17).map(a => [7.3,a]), seamM, 0.015); line(spine.A[i], stations(0.05,1.2,0.17).map(a => [8.1,a]), seamM, 0.015); line(spine.A[i], [[5.05,0.62],[7.3,0.62]], seamM, 0.014); rivets(spine.A[i], [5.4,0.66],[7.2,0.66], 26, 0.008);
  rivets(cov.SD[i], [9.2,1.895],[12.3,1.955], 34, 0.008); [9.7,10.6,11.5].forEach(s => line(cov.A[i], [[s,0.02],[s,0.8],[s,1.4]], gapM, 0.018));
  rod(spine.SD[i].pt(8.2,2.0), S.pt(9.9,1.7).add(V3(0,0,0.0)), 0.006, gapM, 5);
});
const Tt = spine.TP, Bb = fus.BT;
panel(Tt, 6.45,-0.24,7.2,0.24, team); rivets(Tt, [6.5,-0.2],[7.15,-0.2], 12, 0.008); rivets(Tt, [6.5,0.2],[7.15,0.2], 12, 0.008); vent(Tt, 7.75, 0, 0.42, 0.28, 8);
beacon(Tt, 8.35, 0, redL, 0.05); aerial(Tt, 8.75, 0, 0.24, 0.26); stick(cyl(0.085,0.095,0.05,20), skinL, can.TP, 4.95, 0, 0.02);
[[1.3,1.5],[2.4,3.4],[4.6,5.6],[5.75,6.7]].forEach(([a,b]) => { panel(Bb, a,-0.2,b,0.2); rivets(Bb,[a+0.04,-0.16],[b-0.04,-0.16],10,0.008); rivets(Bb,[a+0.04,0.16],[b-0.04,0.16],10,0.008); }); beacon(Bb, 7.0, 0, redL, 0.045); aerial(Bb, 7.6, 0, 0.18, 0.24); aerial(Bb, 9.0, 0, 0.16, 0.22);
{ const p = Bb.pt(3.7,0.2); add(cyl(0.07,0.08,0.06,18), skinD, p.x,p.y-0.02,0.2); const l = add(cyl(0.058,0.058,0.02,18), lamp, p.x,p.y-0.055,0.2); }
// wire cutters above the front windscreen and under the nose
{ const p = can.TP.pt(3.02,0); const g = finShape([[0.02,-0.03],[-0.24,-0.03],[-0.03,0.15],[0.01,0.14]]); add(g, skinD, p.x+0.08, p.y, 0); const q = Bb.pt(1.15,0), h = finShape([[-0.16,0.03],[0.14,0.03],[0.02,-0.22],[-0.02,-0.22]]); add(h, skinD, q.x, q.y, 0); }
{ const p = FIN.pt(0.95,1.76,0); add(new THREE.SphereGeometry(0.032,12,8), lamp, p.x+0.02,p.y,p.z); const q = FIN.pt(0.4,1.82,0); rod(q, q.clone().add(V3(-0.06,0.22,0)), 0.008, gapM, 6, 0.004); }
}});
