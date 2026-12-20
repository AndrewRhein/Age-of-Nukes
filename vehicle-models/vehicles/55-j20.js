registerVehicle({ id:'j20', name:'Chengdu J-20 Mighty Dragon', nation:'China', role:'Stealth air-superiority fighter', build(K){
const {THREE, add, box, cyl, group, paint, M, mats} = K;
const DS = THREE.DoubleSide;
const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
const lerp = (a,b,t) => a + (b-a)*t;
const X = s => 10.2 - s;            // station from nose tip (m) -> world x
const PI = Math.PI;

// ---------------- materials ----------------
const skin   = paint(0x4a5057, {flatShading:false, side:DS});
const skinL  = paint(0x59606a, {flatShading:false, side:DS});
const skinD  = paint(0x41464d, {flatShading:false, side:DS});
const skinF  = paint(0x4a5057, {side:DS});
const seamM  = M(0x33383d, {flatShading:false});
const fastM  = M(0x3b4046);
const ramM   = M(0x383d43, {flatShading:false});
const gold   = M(0x857034, {roughness:0.22, metalness:0.5, flatShading:false, side:DS});
const goldD  = M(0x6d5a28, {roughness:0.3, metalness:0.5, flatShading:false, side:DS});
const strut  = M(0xc2c6c8, {roughness:0.55, flatShading:false});
const chrome = M(0xdfe3e6, {roughness:0.25, metalness:0.6, flatShading:false});
const hubM   = M(0x9da1a5, {roughness:0.55});
const tyreM  = M(0x1c1c1c, {flatShading:false});
const nozM   = M(0x535457, {roughness:0.55, metalness:0.3, flatShading:false, side:DS});
const nozD   = M(0x2a2725, {roughness:0.7, flatShading:false, side:DS});
const burnt  = M(0x5f5246, {roughness:0.6, flatShading:false, side:DS});
const darkM  = M(0x1d1f22, {side:DS});
const team   = mats.team;
const lamp   = mats.lamp;
const redL   = M(0xc0322a, {roughness:0.4});
const grnL   = M(0x2fa04a, {roughness:0.4});
const glassC = M(0x203a4a, {roughness:0.3});
const panelM = paint(0x50575e, {side:DS});
const _steelD = M(0x5a5e62, {roughness:0.6}), _strutD = M(0x9ea3a6, {roughness:0.55});
const steelD = () => _steelD, strutD = () => _strutD;

// ---------------- maths helpers ----------------
function pchip(xs, ys){
  const n = xs.length, d = [], m = [];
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
// loft through rings of Vector3 (same count). hard = ring indices with a crease. caps get material group 1.
function loftGeo(rings, hard=[], closed=true, capS=false, capE=false){
  const Mn = rings[0].length, pos = [], uv = [], idx = [];
  const colMap = []; let c = 0;
  for(let j=0;j<Mn;j++){ if(hard.includes(j)){ colMap.push([c,c+1]); c += 2; } else { colMap.push([c,c]); c += 1; } }
  const NC = c;
  rings.forEach((r,i) => { for(let j=0;j<Mn;j++){ const reps = colMap[j][0]===colMap[j][1] ? 1 : 2; for(let k=0;k<reps;k++){ pos.push(r[j].x, r[j].y, r[j].z); uv.push(r[j].x*0.5 + r[j].z*0.3, r[j].y*0.5 + r[j].z*0.3); } } });
  const segs = closed ? Mn : Mn-1;
  for(let i=0;i<rings.length-1;i++) for(let j=0;j<segs;j++){
    const j1 = (j+1)%Mn, cl = colMap[j][1], cr = colMap[j1][0];
    const a = i*NC+cl, b = i*NC+cr, cc = (i+1)*NC+cl, d = (i+1)*NC+cr;
    idx.push(a,b,cc, b,d,cc);
  }
  const bodyCount = idx.length;
  const cap = (r, flip) => {
    const base = pos.length/3, ctr = new THREE.Vector3(); r.forEach(p => ctr.add(p)); ctr.multiplyScalar(1/r.length);
    r.forEach(p => { pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5); });
    pos.push(ctr.x,ctr.y,ctr.z); uv.push(0,0);
    for(let j=0;j<r.length;j++){ const j1 = (j+1)%r.length; if(flip) idx.push(base+r.length, base+j1, base+j); else idx.push(base+r.length, base+j, base+j1); }
  };
  if(capS) cap(rings[0], true);
  if(capE) cap(rings[rings.length-1], false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.addGroup(0, bodyCount, 0);
  if(idx.length > bodyCount) g.addGroup(bodyCount, idx.length-bodyCount, 1);
  g.computeVertexNormals();
  return g;
}
const _m4 = new THREE.Matrix4();
function orient(mesh, P, N, D){
  const n = N.clone().normalize();
  const x = D.clone().sub(n.clone().multiplyScalar(D.dot(n))).normalize();
  const z = new THREE.Vector3().crossVectors(x, n);
  _m4.makeBasis(x, n, z); mesh.quaternion.setFromRotationMatrix(_m4); mesh.position.copy(P);
  return mesh;
}
// generic surface object from pt(a,b) and an outward reference
function surface(pt, outward){
  const e = 1e-3;
  const S = { pt };
  S.da = (a,b) => pt(a+e,b).sub(pt(a-e,b)).normalize();
  S.db = (a,b) => pt(a,b+e).sub(pt(a,b-e)).normalize();
  S.nrm = (a,b) => { const n = new THREE.Vector3().crossVectors(S.da(a,b), S.db(a,b)).normalize(); if(n.dot(outward(a,b)) < 0) n.negate(); return n; };
  return S;
}
// place geometry on a surface: local Y = surface normal, local X = direction D (default along a)
function stick(geo, mat, S, a, b, lift=0, D=null){
  const P = S.pt(a,b), N = S.nrm(a,b), d = D || S.da(a,b);
  const m = add(geo, mat); orient(m, P.add(N.clone().multiplyScalar(lift)), N, d); return m;
}
// raised strip along a parameter line, in n segments
function line(S, a0,b0, a1,b1, n, mat, w=0.028, h=0.012){
  const out = [];
  for(let i=0;i<n;i++){
    const ta = i/n, tb = (i+1)/n, tm = (i+0.5)/n;
    const pA = S.pt(lerp(a0,a1,ta), lerp(b0,b1,ta)), pB = S.pt(lerp(a0,a1,tb), lerp(b0,b1,tb));
    const am = lerp(a0,a1,tm), bm = lerp(b0,b1,tm), Pm = S.pt(am,bm), N = S.nrm(am,bm);
    const D = pB.clone().sub(pA), L = D.length(); if(L < 0.02) continue;
    const m = add(box(L+0.004, h, w, 0), mat); orient(m, Pm.add(N.clone().multiplyScalar(h*0.5-0.003)), N, D); out.push(m);
  }
  return out;
}
// small fastener heads along a parameter line
function rivets(S, a0,b0, a1,b1, n, mat=fastM, r=0.02){
  for(let i=0;i<=n;i++){ const t = i/n; stick(cyl(r,r,0.014,6), mat, S, lerp(a0,a1,t), lerp(b0,b1,t), 0.003); }
}

// ================= FUSELAGE =================
const sT = [0, 0.5, 1.2, 2.2, 3.2, 4.2, 5.2, 6.2, 7.2, 8.5, 10, 11.5, 13, 14.5, 16, 17.5, 18.8, 19.7];
const fW  = pchip(sT, [0, .2, .38, .56, .69, .78, .83, .86, .88, .93, 1.02, 1.25, 1.42, 1.48, 1.47, 1.42, 1.33, 1.24]);
const fYc = pchip(sT, [2.0, 2.02, 2.05, 2.09, 2.12, 2.15, 2.17, 2.19, 2.2, 2.2, 2.2, 2.2, 2.2, 2.21, 2.22, 2.23, 2.23, 2.23]);
const fHu = pchip(sT, [0, .11, .23, .35, .43, .48, .5, .5, .48, .45, .4, .36, .33, .31, .28, .25, .22, .19]);
const fHl = pchip(sT, [0, .13, .26, .39, .49, .58, .66, .74, .82, .87, .9, .9, .88, .84, .78, .7, .6, .52]);
const fnU = pchip(sT, [2.2, 2.2, 2.1, 2.0, 1.9, 1.8, 1.7, 1.7, 1.6, 1.5, 1.4, 1.35, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3]);
const fnL = pchip(sT, [1.6, 1.6, 1.7, 1.9, 2.1, 2.4, 2.8, 3.2, 3.6, 4.0, 4.4, 4.6, 4.6, 4.4, 4.0, 3.6, 3.2, 3.0]);
const PP = (t, n) => 1 - Math.pow(1-t, n);
// u: 0 = top centre, 0.5 = chine, 1 = bottom centre; side +1 right / -1 left
function fus(s, u, side=1){ u = Math.min(1, Math.max(0, u));
  const W = fW(s), yc = fYc(s); let z, y;
  if(u <= 0.5){ const t = 1-2*u; z = W*(1-t); y = yc + fHu(s)*PP(t, fnU(s)); }
  else { const t = 2*u-1; z = W*(1-t); y = yc - fHl(s)*PP(t, fnL(s)); }
  return V3(X(s), y, z*side);
}
// y on the upper surface at lateral offset z
function fusTopY(s, z){ const W = fW(s); const t = Math.max(0, 1 - Math.abs(z)/W); return fYc(s) + fHu(s)*PP(t, fnU(s)); }
function fusBotY(s, z){ const W = fW(s); const t = Math.max(0, 1 - Math.abs(z)/W); return fYc(s) - fHl(s)*PP(t, fnL(s)); }
const NU = 9, NL = 9;
const uList = []; for(let i=0;i<=NU;i++) uList.push(0.5*i/NU); for(let i=1;i<=NL;i++) uList.push(0.5 + 0.5*i/NL);
function fusRing(s){
  const r = uList.map(u => fus(s, u, 1));
  for(let i=uList.length-2;i>=1;i--) r.push(fus(s, uList[i], -1));
  return r;
}
const fusHard = [NU, uList.length-1 + (uList.length-1-NU)];
function stations(a, b, step){ const out = []; const n = Math.max(1, Math.round((b-a)/step)); for(let i=0;i<=n;i++) out.push(a + (b-a)*i/n); return out; }
const radS = [0, 0.04, 0.12, 0.25, 0.42, 0.65, 0.95, 1.3, 1.7, 2.15, 2.6];
const bodyS = stations(2.6, 19.7, 0.3);
const radome = add(loftGeo(radS.map(fusRing), fusHard), skinL); radome.name = 'radome';
const fuselage = add(loftGeo(bodyS.map(fusRing), fusHard, true, false, true), [skin, skinD]); fuselage.name = 'fuselage';
const FS = surface((s,b) => fus(s, Math.abs(b), b < 0 ? -1 : 1), (s,b) => fus(s, Math.abs(b), b<0?-1:1).sub(V3(X(s), fYc(s), 0)));

// ---------------- canopy (gold, frameless) ----------------
const cS = [3.55, 3.75, 4.05, 4.45, 4.9, 5.4, 5.9, 6.4, 6.9, 7.3, 7.6];
const cW = pchip([3.55, 4.1, 4.9, 5.7, 6.5, 7.1, 7.6], [0.02, 0.27, 0.41, 0.45, 0.43, 0.34, 0.2]);
const cTop = pchip([3.55, 4.1, 4.9, 5.7, 6.4, 7.0, 7.6], [2.56, 2.78, 3.06, 3.2, 3.2, 3.1, 2.98]);
function canRing(s, grow=0){
  const w = cW(s) + grow, yb = fusTopY(s, w) - 0.05, yt = cTop(s) + grow, r = [];
  const n = 14;
  for(let i=0;i<=n;i++){ const th = PI*i/n; const c = Math.cos(th), sn = Math.sin(th); r.push(V3(X(s), yb + (yt-yb)*Math.pow(sn, 0.95), w*c)); }
  return r;
}
const canopy = add(loftGeo(cS.map(s => canRing(s)), [0, 14], false), gold); canopy.name = 'canopy';

// ---------------- dorsal spine behind canopy ----------------
const spS = stations(7.0, 12.8, 0.35);
const spW = pchip([7.0, 8.0, 9.5, 11, 12.8], [0.44, 0.64, 0.76, 0.7, 0.45]);
const spT = pchip([7.0, 8.0, 9.5, 11, 12.8], [3.1, 2.98, 2.85, 2.72, 2.55]);
function spRing(s){
  const w = spW(s), yb = fusTopY(s, w) - 0.06, yt = Math.max(spT(s), fusTopY(s,0)+0.01), r = [];
  const n = 12;
  for(let i=0;i<=n;i++){ const th = PI*i/n, c = Math.cos(th), sn = Math.sin(th); r.push(V3(X(s), yb + (yt-yb)*Math.pow(sn, 0.7), w*Math.sign(c)*Math.pow(Math.abs(c), 1.3))); }
  return r;
}
const spine = add(loftGeo(spS.map(spRing), [0,12], false), skin); spine.name = 'spine';

// ---------------- intake ducts (caret, DSI) ----------------
const inS = stations(6.3, 13.6, 0.4);
function inRing(s, side, lip=false){
  const k = Math.min(1, Math.max(0, (s-10.6)/3.0));
  const zo = lerp(1.64, 1.30, k*k), zb = lerp(1.44, 1.18, k*k), yt = lerp(2.25, 2.2, k), yb = lerp(1.31, 1.42, k*k);
  const zi = 0.36;
  const ds = lip ? [0, 0.45, 0.95, 0.5] : [0,0,0,0];
  const P = [[zi, yt],[zo, yt-0.02],[zb, yb],[zi, yb]];
  return P.map((p,i) => V3(X(s + ds[i]), p[1], p[0]*side));
}
[1,-1].forEach(sd => {
  const rings = inS.map((s,i) => inRing(s, sd, i===0));
  const g = loftGeo(rings, [0,1,2,3], true, false, false);
  const duct = add(g, skinF); duct.name = 'intake';
  const inset = (r, d) => { const c = new THREE.Vector3(); r.forEach(p => c.add(p)); c.multiplyScalar(0.25); return r.map(p => { const q = p.clone(); const v = c.clone().sub(p); v.x = 0; return q.add(v.normalize().multiplyScalar(d)); }); };
  const inner = [inRing(6.3, sd, true), inRing(6.7, sd, true).map((p,k) => p.clone().setX(X(6.7 + [0,0.45,0.95,0.5][k]*0.6))), inRing(7.6, sd), inRing(8.4, sd)].map(r => inset(r, 0.05));
  add(loftGeo(inner, [0,1,2,3], true, false, true), [darkM, darkM]).name = 'duct';
  // lip face closing the gap between skin and inner duct
  const r0 = rings[0], r1 = inner[0];
  for(let k=0;k<4;k++){ const k1 = (k+1)%4, gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute([r0[k].x,r0[k].y,r0[k].z, r0[k1].x,r0[k1].y,r0[k1].z, r1[k1].x,r1[k1].y,r1[k1].z, r0[k].x,r0[k].y,r0[k].z, r1[k1].x,r1[k1].y,r1[k1].z, r1[k].x,r1[k].y,r1[k].z], 3));
    gg.computeVertexNormals(); add(gg, skinF); }
  // DSI bump on the fuselage side in front of each inlet
  const bump = add(new THREE.SphereGeometry(1, 18, 12), skin, X(6.3), 1.75, sd*0.6);
  bump.scale.set(0.9, 0.32, 0.2); bump.name = 'dsi';
});

// ---------------- engine nacelle bulges + tail booms ----------------
const naS = stations(11.5, 19.65, 0.35);
function naRing(s, side){
  const k = Math.min(1, (s-11.5)/3.2), kk = k*k*(3-2*k);
  const r = lerp(0.25, 0.6, kk), cy = lerp(1.75, 1.86, kk), cz = 0.63*side, out = [];
  for(let i=0;i<16;i++){ const a = 2*PI*i/16; out.push(V3(X(s), cy + r*Math.cos(a), cz + r*Math.sin(a))); }
  return out;
}
[1,-1].forEach(sd => { const n = add(loftGeo(naS.map(s => naRing(s, sd)), [], true, false, true), [skin, skinD]); n.name = 'nacelle'; });
const boS = stations(13.8, 20.1, 0.35);
const boR = pchip([13.8, 15.0, 16.5, 18.5, 19.6, 20.1], [0.05, 0.24, 0.32, 0.31, 0.22, 0.05]);
function boRing(s, side){
  const r = boR(s), cy = 2.2, cz = 1.5*side, out = [];
  for(let i=0;i<14;i++){ const a = 2*PI*i/14; out.push(V3(X(s), cy + r*Math.cos(a)*0.62, cz + r*Math.sin(a)*0.95)); }
  return out;
}
const booms = [1,-1].map(sd => { const b = add(loftGeo(boS.map(s => boRing(s, sd))), skin); b.name = 'boom'; return b; });
// tail stinger (drag-chute housing) between the nozzles
const stS = stations(17.6, 20.4, 0.25);
const stR = pchip([17.6, 18.6, 19.6, 20.1, 20.4], [0.42, 0.36, 0.28, 0.17, 0.05]);
function stRing(s){ const r = stR(s), out = []; for(let i=0;i<14;i++){ const a = 2*PI*i/14; out.push(V3(X(s), 2.02 + r*0.7*Math.cos(a), r*0.85*Math.sin(a))); } return out; }
const stinger = add(loftGeo(stS.map(stRing)), skin); stinger.name = 'stinger';

// ================= LIFTING SURFACES =================
const th = t => Math.min(1, 2.6*Math.sqrt(Math.max(t,0))*(1-t));
const tList = [0, 0.012, 0.04, 0.09, 0.16, 0.25, 0.36, 0.48, 0.6, 0.72, 0.84, 0.93, 1];
function lifting(o){
  // o: O (Vector3 root LE ref), A chord dir (aft), B span dir, C thickness dir; rootLE/rootTE/tipLE/tipTE along A; span; rootT/tipT
  const A = o.A.clone().normalize(), B = o.B.clone().normalize(), C = o.C.clone().normalize();
  const pt = (t, f, sd) => {
    const le = lerp(o.rootLE, o.tipLE, f), te = lerp(o.rootTE, o.tipTE, f), T = lerp(o.rootT, o.tipT, f);
    const a = le + t*(te-le), b = f*o.span, c = sd*T*0.5*th(t);
    return o.O.clone().add(A.clone().multiplyScalar(a)).add(B.clone().multiplyScalar(b)).add(C.clone().multiplyScalar(c));
  };
  const ns = o.ns || 8, rings = [];
  for(let i=0;i<=ns;i++){
    const f = i/ns, r = [];
    tList.forEach(t => r.push(pt(t, f, 1)));
    for(let k=tList.length-2;k>=1;k--) r.push(pt(tList[k], f, -1));
    rings.push(r);
  }
  const mesh = add(loftGeo(rings, [tList.length-1], true, !!o.capRoot, true), o.mat || skin);
  const top = surface((t,f) => pt(t,f,1), () => C.clone());
  const bot = surface((t,f) => pt(t,f,-1), () => C.clone().negate());
  return {mesh, pt, top, bot, A, B, C, o};
}
const dih = -3*PI/180;
const WING = [1,-1].map(sd => {
  const w = lifting({O:V3(X(10.56), 2.2, 1.2*sd), A:V3(-1,0,0), B:V3(0, Math.sin(dih), Math.cos(dih)*sd), C:V3(0, Math.cos(dih), -Math.sin(dih)*sd),
    rootLE:0, rootTE:7.85, tipLE:4.95, tipTE:6.35, span:5.3, rootT:0.30, tipT:0.07, ns:10});
  w.mesh.name = 'wing'; return w;
});
// LERX blending canard root into the wing leading edge
[1,-1].forEach(sd => {
  const pts = [[X(9.2), 0.95],[X(11.55), 2.2],[X(13.2), 1.3]];
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]*sd)));
  const g = new THREE.ExtrudeGeometry(sh, {depth:0.05, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.02, bevelSegments:1});
  g.rotateX(-PI/2); g.translate(0, 2.19, 0);
  if(sd < 0){ /* shape mirrored by -z; fine */ }
  const m = add(g, skinF); m.name = 'lerx';
});
// all-moving canards
const can = -6*PI/180;
const CANARD = [1,-1].map(sd => {
  const c = lifting({O:V3(X(7.45), 2.27, 1.42*sd), A:V3(-1,0,0), B:V3(0, Math.sin(can), Math.cos(can)*sd), C:V3(0, Math.cos(can), -Math.sin(can)*sd),
    rootLE:0, rootTE:2.4, tipLE:2.3, tipTE:3.0, span:2.55, rootT:0.15, tipT:0.04, ns:6, capRoot:true});
  c.mesh.name = 'canard'; return c;
});
// canted all-moving fins
const cant = 28*PI/180;
const FIN = [1,-1].map(sd => {
  const B = V3(0, Math.cos(cant), Math.sin(cant)*sd), A = V3(-1,0,0), C = new THREE.Vector3().crossVectors(B, A).multiplyScalar(sd);
  const f = lifting({O:V3(X(16.0), 2.36, 1.5*sd), A, B, C, rootLE:0, rootTE:3.1, tipLE:2.2, tipTE:3.4, span:2.33, rootT:0.16, tipT:0.05, ns:6, capRoot:true});
  f.mesh.name = 'fin'; return f;
});
// ventral fins
const vcant = 35*PI/180;
const VFIN = [1,-1].map(sd => {
  const B = V3(0, -Math.cos(vcant), Math.sin(vcant)*sd), A = V3(-1,0,0), C = new THREE.Vector3().crossVectors(B, A).multiplyScalar(sd);
  const f = lifting({O:V3(X(17.0), 2.06, 1.52*sd), A, B, C, rootLE:0, rootTE:2.25, tipLE:0.95, tipTE:2.25, span:0.85, rootT:0.1, tipT:0.04, ns:4, capRoot:true});
  f.mesh.name = 'ventral'; return f;
});

// ================= small builders =================
function lathe(prof, seg=24){ return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg); }
function rod(p1, p2, r, mat, seg=8){
  const d = p2.clone().sub(p1), L = d.length();
  const m = add(cyl(r, r, L, seg), mat); m.position.copy(p1).add(p2).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m;
}
// one strip between two parameter points on a surface
function seg(S, A, B, mat, w=0.022, h=0.011){
  const pA = S.pt(A[0],A[1]), pB = S.pt(B[0],B[1]);
  const am = (A[0]+B[0])/2, bm = (A[1]+B[1])/2, Pm = S.pt(am,bm), N = S.nrm(am,bm);
  const D = pB.clone().sub(pA), L = D.length(); if(L < 0.015) return null;
  const m = add(box(L+0.004, h, w, 0), mat); orient(m, Pm.add(N.clone().multiplyScalar(h*0.5-0.003)), N, D); return m;
}
// strip along a parameter path f(tau) -> [a,b]
function path(S, f, n, mat, w, h){ for(let i=0;i<n;i++) seg(S, f(i/n), f((i+1)/n), mat, w, h); }
function lin(a0,b0,a1,b1){ return t => [lerp(a0,a1,t), lerp(b0,b1,t)]; }
// fastener heads along a path
function rivP(S, f, n, r=0.018){ for(let i=0;i<=n;i++){ const [a,b] = f(i/n); stick(cyl(r,r,0.014,6), fastM, S, a, b, 0.002); } }
// sawtooth seam: base path from p0 to p1 (param), perpendicular offset vector o (param units)
function zig(S, p0, p1, o, nT, mat=seamM, w=0.024){
  const pts = [];
  for(let j=0;j<=2*nT;j++){ const t = j/(2*nT); pts.push([lerp(p0[0],p1[0],t) + (j%2 ? o[0] : 0), lerp(p0[1],p1[1],t) + (j%2 ? o[1] : 0)]); }
  for(let j=0;j<pts.length-1;j++) seg(S, pts[j], pts[j+1], mat, w);
}
// team band of segments along a path
function band(S, f, n, gap, w, mat=team){
  for(let i=0;i<n;i++){ const t0 = i/n + gap*0.5/n, t1 = (i+1)/n - gap*0.5/n; seg(S, f(t0), f(t1), mat, w, 0.014); }
}
function blade(S, a, b, sc=1, mat=skinF){
  const sh = new THREE.Shape([[0,0],[0.32,0],[0.3,0.05],[0.27,0.21],[0.17,0.21]].map(p => new THREE.Vector2(p[0]*sc - 0.16*sc, p[1]*sc)));
  const g = new THREE.ExtrudeGeometry(sh, {depth:0.022, bevelEnabled:false}); g.translate(0,0,-0.011);
  stick(g, mat, S, a, b, -0.01);
  stick(box(0.36*sc, 0.022, 0.07, 0), seamM, S, a, b, 0.004);
}

// ================= NOZZLES (serrated petals) =================
[1,-1].forEach(sd => {
  const cx = X(19.25), cy = 1.84, cz = 0.63*sd;
  const radv = ph => V3(0, Math.cos(ph), Math.sin(ph));
  const rp = (d, r, ph) => V3(cx - d, cy + r*Math.cos(ph), cz + r*Math.sin(ph));
  const shell = add(lathe([[0.53,-0.45],[0.53,0],[0.515,0.25],[0.495,0.55],[0.465,0.9]], 32), nozM, cx, cy, cz); shell.rotation.z = PI/2; shell.name = 'nozzle';
  const liner = add(lathe([[0.465,0.9],[0.445,0.86],[0.425,0.55],[0.43,0.3]], 24), nozD, cx, cy, cz); liner.rotation.z = PI/2;
  const ring = add(new THREE.TorusGeometry(0.53, 0.022, 6, 32), nozD, cx - 0.02, cy, cz); ring.rotation.y = PI/2;
  const face = add(cyl(0.43,0.43,0.03,24), burnt, cx - 0.35, cy, cz); face.rotation.z = PI/2;
  const holder = add(new THREE.TorusGeometry(0.25, 0.022, 6, 24), nozD, cx - 0.37, cy, cz); holder.rotation.y = PI/2;
  const cone = add(cyl(0.02, 0.15, 0.28, 14), nozD, cx - 0.5, cy, cz); cone.rotation.z = PI/2;
  for(let i=0;i<10;i++){ const ph = 2*PI*i/10; const v = add(box(0.03, 0.33, 0.035, 0), nozD); v.position.copy(rp(0.37, 0.245, ph)); v.quaternion.setFromUnitVectors(V3(0,1,0), radv(ph)); }
  for(let i=0;i<16;i++){
    const ph = 2*PI*(i+0.5)/16, N = radv(ph), T = V3(0, -Math.sin(ph), Math.cos(ph));
    const P1 = rp(0.55, 0.495, ph), P2 = rp(0.9, 0.465, ph), D = P2.clone().sub(P1);
    const pet = add(box(D.length(), 0.018, 0.168, 0), nozM); orient(pet, P1.clone().add(P2).multiplyScalar(0.5).add(N.clone().multiplyScalar(0.011)), N, D);
    const tooth = add(box(0.1, 0.018, 0.1, 0), nozM); orient(tooth, P2.clone().add(N.clone().multiplyScalar(0.004)), N, D.clone().normalize().add(T).normalize());
    const ph2 = 2*PI*i/16, N2 = radv(ph2);
    const Q1 = rp(0.6, 0.426, ph2), Q2 = rp(0.88, 0.442, ph2), D2 = Q2.clone().sub(Q1);
    const seal = add(box(D2.length(), 0.014, 0.15, 0), nozD); orient(seal, Q1.clone().add(Q2).multiplyScalar(0.5).sub(N2.clone().multiplyScalar(0.008)), N2, D2);
  }
  for(let i=0;i<8;i++){
    const ph = 2*PI*(i+0.25)/8;
    rod(rp(0.08, 0.54, ph), rp(0.52, 0.512, ph), 0.024, nozD, 6);
    const cl = add(box(0.07, 0.04, 0.06, 0), nozM); orient(cl, rp(0.54, 0.507, ph), radv(ph), V3(-1,0,0));
  }
});

// ================= LANDING GEAR =================
function tyreGeo(R, w){
  const p = [], r0 = R*0.55, e = w*0.5, rr = w*0.32;
  p.push([r0, -e]);
  for(let i=0;i<=6;i++){ const a = -PI/2 + PI/2*i/6; p.push([R-rr + rr*Math.cos(a), -e+rr + rr*Math.sin(a)]); }
  for(let i=0;i<=6;i++){ const a = PI/2*i/6; p.push([R-rr + rr*Math.cos(a), e-rr + rr*Math.sin(a)]); }
  p.push([r0, e]);
  const g = lathe(p, 32); g.rotateX(PI/2); return g;
}
const grooveM = M(0x0d0d0d, {flatShading:false});
function wheel(x, R, z, W, sd, bolts){
  const ty = add(tyreGeo(R, W), tyreM, x, R, z); ty.name = 'tyre';
  [-0.3, 0, 0.3].forEach(k => add(new THREE.TorusGeometry(R-0.012, 0.011, 5, 36), grooveM, x, R, z + k*W));
  const hub = add(cyl(R*0.58, R*0.58, W+0.02, 18), hubM, x, R, z); hub.rotation.x = PI/2;
  const cap = add(cyl(R*0.2, R*0.24, 0.05, 12), strut, x, R, z + sd*(W/2+0.03)); cap.rotation.x = PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.018,0.018,0.03,6), steelD(), x + Math.cos(a)*R*0.38, R + Math.sin(a)*R*0.38, z + sd*(W/2+0.015)); b.rotation.x = PI/2; }
  const rim = add(new THREE.TorusGeometry(R*0.58, 0.014, 5, 24), strut, x, R, z + sd*(W/2+0.01));
}

// main gear legs (fuselage-side bays below the wing root)
[1,-1].forEach(sd => {
  const gx = X(12.75), R = 0.47, W = 0.28, wz = 1.73*sd, lz = 1.45*sd;
  wheel(gx, R, wz, W, sd, 10);
  const brake = add(cyl(0.21,0.21,0.07,14), steelD(), gx, R, wz - sd*(W/2+0.03)); brake.rotation.x = PI/2;
  const axle = add(cyl(0.065,0.065,0.36,10), strut, gx, R, lz + sd*0.13); axle.rotation.x = PI/2;
  add(cyl(0.1,0.1,1.12,14), strut, gx, 1.46, lz).name = 'mainLeg';
  add(cyl(0.072,0.072,0.5,12), chrome, gx, 0.72, lz);
  add(cyl(0.118,0.118,0.06,14), strutD(), gx, 0.9, lz);
  add(box(0.24,0.2,0.22,0.03), strut, gx, R, lz);
  add(box(0.3,0.12,0.26,0.03), strutD(), gx, 1.98, lz);
  // torque links
  const p0 = V3(gx+0.09, 1.0, lz), p1 = V3(gx+0.2, 0.8, lz), p2 = V3(gx+0.09, 0.6, lz);
  rod(p0, p1, 0.028, strut, 6); rod(p1, p2, 0.028, strut, 6);
  [p0,p1,p2].forEach(p => { const pin = add(cyl(0.022,0.022,0.09,8), steelD(), p.x, p.y, p.z); pin.rotation.x = PI/2; });
  // drag brace to the wing root, side brace to the duct wall, retraction jack, brake line
  rod(V3(gx, 1.35, lz), V3(gx+0.95, 1.99, lz), 0.042, strut, 8);
  add(box(0.14,0.1,0.12,0.02), strutD(), gx+0.95, 2.0, lz);
  rod(V3(gx, 1.25, lz), V3(gx, 1.72, 1.33*sd), 0.036, strut, 8);
  add(box(0.1,0.12,0.1,0.02), strutD(), gx, 1.72, 1.35*sd);
  rod(V3(gx-0.02, 1.55, lz), V3(gx-0.8, 1.99, lz), 0.05, strutD(), 8);
  rod(V3(gx-0.5, 1.82, lz), V3(gx-0.8, 1.99, lz), 0.032, chrome, 6);
  add(box(0.14,0.1,0.12,0.02), strutD(), gx-0.8, 2.0, lz);
  rod(V3(gx-0.1, 1.95, lz+0.08*sd), V3(gx-0.1, 0.6, lz+0.08*sd), 0.012, darkM, 5);
  // wheel well in the wing-root underside
  add(box(1.9, 0.04, 0.42, 0.01), darkM, gx-0.05, 2.03, 1.55*sd);
  // open bay (dark) + bay door with serrated edges, hanging inboard of the leg
  add(box(2.0, 0.05, 0.42, 0.01), darkM, X(12.8), 1.37, 1.15*sd);
  const pts = [[0,0]], L = 2.1, Hh = 0.55, nT = 4;
  for(let j=1;j<=2*nT;j++) pts.push([ (j%2 ? 0.1 : 0), -Hh*j/(2*nT) ]);
  for(let j=2*nT-1;j>=0;j--) pts.push([ L - (j%2 ? 0.1 : 0), -Hh*j/(2*nT) ]);
  const dsh = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1])));
  const dg = new THREE.ExtrudeGeometry(dsh, {depth:0.035, bevelEnabled:false}); dg.translate(0,0,-0.0175);
  add(dg, skinF, X(11.75), 1.41, 0.92*sd).name = 'mainDoor';
  [11.95, 12.8, 13.6].forEach(s => { add(box(0.07,0.1,0.05,0.01), strutD(), X(s), 1.4, 0.92*sd); });
  // door inner stiffeners
  [12.2, 12.8, 13.4].forEach(s => add(box(0.04,0.42,0.02,0), skinD, X(s), 1.12, 0.92*sd - sd*0.026));
});

// nose gear: twin wheels, forward-retracting leg
{
  const NG = X(4.75), yb = fusBotY(4.75, 0);
  [1,-1].forEach(sd => wheel(NG, 0.3, 0.18*sd, 0.17, sd, 6));
  add(cyl(0.05,0.05,0.42,10), strut, NG, 0.3, 0).rotation.x = PI/2;
  add(cyl(0.085,0.085, yb+0.05-0.95, 12), strut, NG, (yb+0.05+0.95)/2, 0).name = 'noseLeg';
  add(cyl(0.062,0.062,0.6,12), chrome, NG, 0.66, 0);
  add(box(0.2,0.16,0.16,0.03), strut, NG, 0.33, 0);
  add(cyl(0.11,0.11,0.1,12), strutD(), NG, 1.06, 0);
  const q0 = V3(NG-0.08, 0.98, 0), q1 = V3(NG-0.19, 0.77, 0), q2 = V3(NG-0.08, 0.56, 0);
  rod(q0,q1,0.022,strut,6); rod(q1,q2,0.022,strut,6);
  [q0,q1,q2].forEach(p => { const pin = add(cyl(0.018,0.018,0.07,8), steelD(), p.x, p.y, p.z); pin.rotation.x = PI/2; });
  // taxi / landing lights on a bracket
  add(box(0.08,0.06,0.06,0.01), strut, NG+0.1, 1.22, 0);
  add(box(0.08,0.12,0.26,0.02), strutD(), NG+0.17, 1.22, 0);
  [-0.07,0.07].forEach(z => { const l = add(cyl(0.045,0.045,0.03,10), lamp, NG+0.215, 1.22, z); l.rotation.z = PI/2; });
  // drag brace forward and steering jack
  rod(V3(NG, 1.28, 0), V3(NG+0.85, yb+0.06, 0), 0.04, strut, 8);
  rod(V3(NG-0.05, 1.12, 0.06), V3(NG-0.5, yb+0.05, 0.12), 0.03, strutD(), 6);
  add(box(1.55, 0.04, 0.4, 0.01), darkM, X(4.7), yb+0.01, 0);
  [1,-1].forEach(sd => {
    const pts = [[0,0]], L = 1.5, Hh = 0.5, nT = 3;
    for(let j=1;j<=2*nT;j++) pts.push([(j%2 ? 0.08 : 0), -Hh*j/(2*nT)]);
    for(let j=2*nT-1;j>=0;j--) pts.push([L - (j%2 ? 0.08 : 0), -Hh*j/(2*nT)]);
    const dsh = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1])));
    const dg = new THREE.ExtrudeGeometry(dsh, {depth:0.03, bevelEnabled:false}); dg.translate(0,0,-0.015);
    add(dg, skinF, X(3.97), yb + 0.08, 0.22*sd).name = 'noseDoor';
    [4.2, 4.75, 5.25].forEach(s => add(box(0.06,0.1,0.05,0.01), strutD(), X(s), yb + 0.06, 0.22*sd));
  });
}

// ================= SURFACE OBJECTS FOR DETAILING =================
const uT = (s, z) => Math.min(0.5, Math.abs(z)/(2*fW(s)));
const uB = (s, z) => Math.max(0.5, 1 - Math.abs(z)/(2*fW(s)));
const CS = surface((s,b) => { const th0 = (1-b)*PI/2, w = cW(s), yb = fusTopY(s, w) - 0.05, yt = cTop(s); return V3(X(s), yb + (yt-yb)*Math.pow(Math.max(Math.sin(th0),0), 0.95), w*Math.cos(th0)); },
                    (s,b) => V3(0.2, 1, 0.6*b));
const SPS = surface((s,b) => { const th0 = (1-b)*PI/2, w = spW(s), yb = fusTopY(s, w) - 0.06, yt = Math.max(spT(s), fusTopY(s,0)+0.01), c = Math.cos(th0); return V3(X(s), yb + (yt-yb)*Math.pow(Math.max(Math.sin(th0),0), 0.7), w*Math.sign(c)*Math.pow(Math.abs(c), 1.3)); },
                    (s,b) => V3(0, 1, 0.8*b));
const BAY = surface((s,z) => V3(X(s), 1.285, z), () => V3(0,-1,0));
const DUCT = [1,-1].map(sd => {
  const R = s => inRing(s, sd, false);
  return {
    out: surface((s,v) => { const r = R(s); return r[1].clone().lerp(r[2], v); }, () => V3(0,-0.2,sd)),
    top: surface((s,v) => { const r = R(s); return r[0].clone().lerp(r[1], v); }, () => V3(0,1,0)),
    bot: surface((s,v) => { const r = R(s); return r[3].clone().lerp(r[2], v); }, () => V3(0,-1,0)),
  };
});
const BOOM = [1,-1].map(sd => surface((s,a) => { const r = boR(s); return V3(X(s), 2.2 + r*Math.cos(a)*0.62, 1.5*sd + r*Math.sin(a)*0.95); },
                                      (s,a) => V3(0, Math.cos(a), Math.sin(a))));

// ================= CANOPY FRAME, COCKPIT FITTINGS =================
const frameM = M(0x3a3f45, {flatShading:false});
[0.035, -0.035].forEach(b => { path(CS, lin(3.75, Math.sign(b)*(1-Math.abs(b)), 7.5, Math.sign(b)*(1-Math.abs(b))), 14, frameM, 0.07, 0.03); });
path(CS, lin(7.48, 0.97, 7.48, -0.97), 10, frameM, 0.08, 0.035);
path(CS, lin(3.8, 0.8, 3.8, -0.8), 4, frameM, 0.05, 0.025);
[1,-1].forEach(sd => {
  // canopy hinge/lock fairings and the external release handle
  stick(box(0.18,0.05,0.07,0.015), frameM, FS, 7.35, sd*uT(7.35, 0.36));
  stick(box(0.16,0.03,0.05,0.01), M(0xd8c048), FS, 6.1, sd*0.52);
  // boarding step & kick-in hand hold
  stick(box(0.18,0.02,0.1,0.01), darkM, FS, 6.1, sd*0.72);
});
// gold glint strip along canopy crown
path(CS, lin(4.3, 0, 7.1, 0), 6, goldD, 0.05, 0.006);

// ================= INTAKE LIPS, DSI, AUX DOORS =================
[0,1].forEach(i => {
  const sd = i ? -1 : 1, D = DUCT[i], r0 = inRing(6.3, sd, true);
  // lip edge strips around the inlet mouth
  for(let k=0;k<4;k++){ const a = r0[k], b = r0[(k+1)%4]; if(k===3) continue; const n = 3;
    for(let j=0;j<n;j++){ rod(a.clone().lerp(b, j/n), a.clone().lerp(b, (j+1)/n), 0.022, skinL, 6); } }
  // auxiliary intake doors on duct top + hinges
  [9.0, 10.0].forEach(s => { stick(box(0.42, 0.012, 0.2, 0), skinD, D.top, s, 0.62, 0.004); stick(box(0.42, 0.012, 0.02, 0), seamM, D.top, s, 0.55, 0.008); });
  // duct panel lines
  zig(D.out, [7.6, 0], [7.6, 1], [0.12, 0], 3);
  path(D.out, lin(7.6, 0.55, 12.6, 0.55), 10, seamM);
  zig(D.out, [9.9, 0.58], [9.9, 1], [-0.12, 0], 2);
  zig(D.out, [12.2, 0.58], [12.2, 1], [0.12, 0], 2);
  path(D.out, lin(9.9, 0.97, 12.2, 0.97), 5, seamM);
  rivP(D.out, lin(7.7, 0.5, 12.5, 0.5), 24);
  rivP(D.out, lin(7.7, 0.08, 12.5, 0.08), 24);
  path(D.top, lin(7.0, 0.5, 13.0, 0.5), 12, seamM);
  rivP(D.top, lin(6.9, 0.45, 9.2, 0.45), 12);
  path(D.bot, lin(7.2, 0.5, 13.2, 0.5), 10, seamM);
  rivP(D.bot, lin(7.4, 0.35, 12.8, 0.35), 20);
  blade(D.bot, 9.6, 0.55, 0.8);
  // inner duct vanes visible in the mouth
  for(let j=0;j<3;j++) stick(box(0.6, 0.02, 0.08, 0), darkM, D.top, 6.9 + j*0.03, 0.45 + j*0.18, -0.06, V3(-1,0,0));
});

// ================= CANARD / FIN PIVOTS, HINGES, DISCHARGERS =================
CANARD.forEach((c, i) => { const sd = i ? -1 : 1;
  const f = add(new THREE.SphereGeometry(1, 16, 10), skin, X(8.75), 2.27, 1.38*sd); f.scale.set(0.75, 0.1, 0.13);
  rod(c.pt(1, 0.96, 0), c.pt(1, 0.96, 0).add(V3(-0.2, 0, 0)), 0.01, darkM, 4);
  rod(c.pt(1, 0.7, 0), c.pt(1, 0.7, 0).add(V3(-0.2, 0, 0)), 0.01, darkM, 4);
  path(c.top, lin(0.15, 0.05, 0.15, 0.95), 5, seamM); path(c.top, lin(0.62, 0.05, 0.62, 0.95), 5, seamM);
  path(c.top, lin(0.15, 0.5, 0.62, 0.5), 2, seamM);
  rivP(c.top, lin(0.15, 0.06, 0.15, 0.94), 12); rivP(c.top, lin(0.62, 0.06, 0.62, 0.94), 10);
  path(c.bot, lin(0.15, 0.05, 0.15, 0.95), 5, seamM); rivP(c.bot, lin(0.62, 0.06, 0.62, 0.94), 10);
});
FIN.forEach((F, i) => { const sd = i ? -1 : 1;
  const f = add(new THREE.SphereGeometry(1, 16, 10), skin, X(17.35), 2.36 + 0.06, 1.5*sd + 0.03*sd); f.scale.set(1.0, 0.12, 0.17);
  [0.62, 0.8, 0.95].forEach(ff => rod(F.pt(1, ff, 0), F.pt(1, ff, 0).add(V3(-0.2, 0, 0)), 0.01, darkM, 4));
  [F.top, F.bot].forEach(S => {
    path(S, lin(0.14, 0.04, 0.14, 0.96), 6, seamM); path(S, lin(0.66, 0.04, 0.66, 0.96), 6, seamM);
    path(S, lin(0.14, 0.3, 0.66, 0.3), 3, seamM); path(S, lin(0.14, 0.8, 0.66, 0.8), 3, seamM);
    rivP(S, lin(0.14, 0.05, 0.14, 0.95), 14); rivP(S, lin(0.66, 0.05, 0.66, 0.95), 12);
    // team band on each face of each fin
    band(S, lin(0.03, 0.52, 0.97, 0.52), 4, 0.06, 0.3);
    band(S, lin(0.05, 0.66, 0.95, 0.66), 4, 0.06, 0.07);
    // formation light strip near the tip
    seg(S, [0.3, 0.9], [0.6, 0.9], M(0xcfe6b0, {emissive:0x1a2a14}), 0.05, 0.012);
  });
  // tip light
  stick(box(0.12,0.04,0.05,0.01), lamp, F.top, 0.5, 0.995, 0);
});
VFIN.forEach((F) => { [F.top, F.bot].forEach(S => { path(S, lin(0.2, 0.05, 0.2, 0.95), 3, seamM); rivP(S, lin(0.2, 0.06, 0.2, 0.94), 6); });
  rod(F.pt(1, 0.85, 0), F.pt(1, 0.85, 0).add(V3(-0.18, 0, 0)), 0.01, darkM, 4); });

// ================= WINGS: control surfaces, panels, fasteners, lights =================
WING.forEach((Wg, i) => { const sd = i ? -1 : 1, T = Wg.top, B = Wg.bot;
  path(T, lin(0.12, 0.06, 0.12, 0.97), 13, seamM);            // LE flap hinge
  path(T, lin(0.0, 0.52, 0.12, 0.52), 1, seamM);
  path(T, lin(0.42, 0.06, 0.42, 0.92), 11, seamM);            // mid spar
  path(T, lin(0.78, 0.06, 0.78, 0.74), 9, seamM);             // flaperon hinge
  path(T, lin(0.78, 0.74, 1.0, 0.74), 2, seamM);
  path(T, lin(0.78, 0.4, 1.0, 0.4), 2, seamM);
  [0.22, 0.44, 0.66, 0.86].forEach(f => path(T, lin(0.12, f, 0.78, f), 4, seamM));
  rivP(T, lin(0.12, 0.07, 0.12, 0.96), 30); rivP(T, lin(0.42, 0.07, 0.42, 0.91), 26); rivP(T, lin(0.78, 0.07, 0.78, 0.73), 20);
  [0.22, 0.44, 0.66].forEach(f => rivP(T, lin(0.14, f+0.012, 0.76, f+0.012), 10));
  // access panels on the top skin
  [[0.27, 0.3],[0.57, 0.3],[0.27, 0.55],[0.57, 0.55],[0.6, 0.76]].forEach(([t,f]) => stick(box(0.5, 0.008, 0.32, 0), panelM, T, t, f, 0.003));
  // lower skin
  path(B, lin(0.12, 0.06, 0.12, 0.97), 13, seamM); path(B, lin(0.78, 0.06, 0.78, 0.74), 9, seamM);
  [0.3, 0.6].forEach(f => path(B, lin(0.12, f, 0.78, f), 4, seamM));
  rivP(B, lin(0.12, 0.07, 0.12, 0.96), 30); rivP(B, lin(0.78, 0.07, 0.78, 0.73), 20);
  // flaperon actuator / hinge fairings under the wing
  [0.16, 0.38, 0.6].forEach(f => stick(box(0.75, 0.08, 0.1, 0.03), skinF, B, 0.86, f, 0.02, V3(-1,0,0)));
  // static dischargers on trailing edge + tip
  [0.8, 0.9, 0.985].forEach(f => { const p = Wg.pt(1, f, 0); rod(p, p.clone().add(V3(-0.22, 0, 0)), 0.011, darkM, 4); });
  // nav light at the wingtip leading edge: green right, red left
  const tipP = Wg.pt(0.08, 1, 0); const nl = add(new THREE.SphereGeometry(0.05, 8, 6), sd > 0 ? grnL : redL, tipP.x, tipP.y, tipP.z); nl.scale.set(1.6, 0.6, 0.6);
  stick(box(0.2, 0.012, 0.05, 0), lamp, T, 0.6, 0.985, 0.002);
  // wingtip team band (optional extra)
  band(T, lin(0.04, 0.92, 0.96, 0.92), 3, 0.08, 0.16);
});

// ================= FUSELAGE PANELS & FASTENERS =================
path(FS, t => [2.6, -1 + 2*t], 36, seamM);                                  // radome joint
[1,-1].forEach(sd => {
  path(FS, lin(3.4, sd*0.53, 3.4, sd*0.95), 4, seamM);
  path(FS, lin(2.7, sd*0.565, 6.0, sd*0.565), 9, seamM);
  path(FS, lin(2.7, sd*0.42, 3.5, sd*0.42), 2, seamM);
  // avionics bay door outlines under the cockpit
  path(FS, lin(3.9, sd*0.69, 5.7, sd*0.69), 5, seamM); path(FS, lin(3.9, sd*0.8, 5.7, sd*0.8), 5, seamM);
  path(FS, lin(3.9, sd*0.69, 3.9, sd*0.8), 1, seamM); path(FS, lin(5.7, sd*0.69, 5.7, sd*0.8), 1, seamM);
  rivP(FS, lin(2.75, sd*0.55, 5.9, sd*0.55), 18);
  rivP(FS, lin(3.95, sd*0.71, 5.65, sd*0.71), 9); rivP(FS, lin(3.95, sd*0.78, 5.65, sd*0.78), 9);
  // aft upper deck: lateral frames and longitudinal seams
  [13.4, 14.8, 16.2, 17.6, 18.9].forEach(s => path(FS, t => [s, sd*uT(s, lerp(0.12, 1.12, t))], 4, seamM));
  [0.42, 0.85].forEach(z => { path(FS, t => { const s = lerp(12.9, 19.5, t); return [s, sd*uT(s, z)]; }, 18, seamM);
                              rivP(FS, t => { const s = lerp(12.95, 19.45, t); return [s, sd*uT(s, z+0.045)]; }, 34); });
  [13.4, 14.8, 16.2, 17.6].forEach(s => rivP(FS, t => [s+0.05, sd*uT(s, lerp(0.15, 1.08, t))], 6));
  // engine bay heat exchanger vents with louvres
  [15.4, 17.0].forEach(s => {
    stick(box(0.5, 0.012, 0.26, 0), darkM, FS, s, sd*uT(s, 0.62), 0.002);
    for(let k=0;k<5;k++) stick(box(0.035, 0.03, 0.24, 0), skinD, FS, s - 0.2 + k*0.1, sd*uT(s - 0.2 + k*0.1, 0.62), 0.006);
  });
  // lower side: engine access panels on the nacelle
  // forebody air-data probes and AoA vanes
  [0.44, 0.6].forEach(u => { const s = 1.7; const P = FS.pt(s, sd*u), N = FS.nrm(s, sd*u);
    stick(cyl(0.03, 0.035, 0.03, 8), steelD(), FS, s, sd*u, 0.005);
    const tip = P.clone().add(N.clone().multiplyScalar(0.07)); rod(P, tip, 0.008, steelD(), 5); rod(tip, tip.clone().add(V3(0.16, 0, 0)), 0.008, steelD(), 5); });
  { const s = 2.95, u = 0.5; const P = FS.pt(s, sd*u), N = FS.nrm(s, sd*u);
    stick(cyl(0.035, 0.035, 0.02, 8), steelD(), FS, s, sd*u, 0.003); const tip = P.clone().add(N.clone().multiplyScalar(0.05)); rod(P, tip, 0.007, steelD(), 5);
    const vn = add(box(0.09, 0.01, 0.045, 0), steelD()); orient(vn, tip, V3(0,1,0), V3(1,0,0)); }
  // EODAS apertures: two on the forebody chine, one under, one behind the canopy
  [[2.5, 0.62],[4.0, 0.86]].forEach(([s,u]) => { stick(cyl(0.085,0.085,0.016,6), frameM, FS, s, sd*u, 0.002); stick(cyl(0.065,0.065,0.024,6), glassC, FS, s, sd*u, 0.004); });
  stick(cyl(0.085,0.085,0.016,6), frameM, SPS, 8.0, sd*0.62, 0.002); stick(cyl(0.065,0.065,0.024,6), glassC, SPS, 8.0, sd*0.62, 0.004);
  // formation light strips on the forebody side
  seg(FS, [2.2, sd*0.66], [2.7, sd*0.66], M(0xcfe6b0, {emissive:0x1a2a14}), 0.05, 0.012);
  // spine louvres
  for(let k=0;k<4;k++) stick(box(0.035, 0.025, 0.16, 0), skinD, SPS, 10.4 + k*0.09, sd*0.72, 0.004);
  stick(box(0.42, 0.01, 0.2, 0), darkM, SPS, 10.53, sd*0.72, 0.0);
  path(SPS, lin(7.6, sd*0.45, 12.4, sd*0.45), 10, seamM);
  rivP(SPS, lin(7.7, sd*0.4, 12.3, sd*0.4), 22);
  // boom panels, ECM tail fairings and lights
  const Bo = BOOM[i_(sd)];
  path(Bo, lin(14.4, sd*0.0, 19.8, sd*0.0), 12, seamM);
  [15.0, 16.4, 18.6].forEach(s => path(Bo, lin(s, sd*(-0.6), s, sd*1.4), 3, seamM));
  rivP(Bo, lin(14.6, sd*0.15, 19.6, sd*0.15), 24);
  const tl = BOOM[i_(sd)].pt(20.0, 0); add(new THREE.SphereGeometry(0.05, 8, 6), lamp, tl.x - 0.02, tl.y, tl.z);
  stick(box(0.5, 0.02, 0.08, 0.01), M(0xcfe6b0, {emissive:0x1a2a14}), Bo, 18.0, sd*1.2, 0.002);
  // refuelling probe door (right side only) / gun-less side
  if(sd > 0){ path(FS, lin(3.3, 0.38, 4.6, 0.38), 3, seamM); path(FS, lin(3.3, 0.47, 4.6, 0.47), 3, seamM); path(FS, lin(3.3, 0.38, 3.3, 0.47), 1, seamM); path(FS, lin(4.6, 0.38, 4.6, 0.47), 1, seamM); }
});
function i_(sd){ return sd > 0 ? 0 : 1; }
// centre spine seams + aft deck centreline
path(FS, t => [lerp(12.9, 19.5, t), 0.0001], 18, seamM);
path(SPS, lin(7.6, 0.0001, 12.6, 0.0001), 10, seamM);
blade(SPS, 9.3, 0.0001, 1); blade(SPS, 11.5, 0.0001, 0.8);
blade(FS, 18.35, 0.0001, 0.9);
stick(new THREE.SphereGeometry(0.06, 8, 6, 0, 2*PI, 0, PI/2), redL, SPS, 8.5, 0.0001, -0.005);
// stinger: drag-chute door seams, tail light
{ const ST = surface((s,a) => { const r = stR(s); return V3(X(s), 2.02 + r*0.7*Math.cos(a), r*0.85*Math.sin(a)); }, (s,a) => V3(0, Math.cos(a), Math.sin(a)));
  path(ST, lin(18.4, -1.1, 18.4, 1.1), 6, seamM); path(ST, lin(18.4, 1.1, 20.0, 1.1), 4, seamM); path(ST, lin(18.4, -1.1, 20.0, -1.1), 4, seamM);
  rivP(ST, lin(18.5, 0, 19.9, 0), 8);
  const tp = ST.pt(20.33, PI); add(new THREE.SphereGeometry(0.045, 8, 6), lamp, tp.x, tp.y + 0.02, tp.z); }
// nose: radome tip cap, lower EOTS
add(new THREE.SphereGeometry(0.035, 8, 6), steelD(), X(0.03), fYc(0.03), 0);
{ const s = 3.1; stick(cyl(0.18, 0.22, 0.09, 8), skinF, FS, s, 0.998, 0.0);
  const dome = stick(new THREE.SphereGeometry(0.15, 8, 4, 0, 2*PI, 0, PI/2), glassC, FS, s, 0.998, 0.04); }
stick(new THREE.SphereGeometry(0.06, 8, 6, 0, 2*PI, 0, PI/2), redL, FS, 6.4, 0.998, -0.005);
blade(FS, 7.45, 0.998, 0.8);

// ================= BELLY: main weapons bay (closed) =================
add(box(4.7, 0.06, 1.0, 0.02), skinF, X(10.95), 1.312, 0).name = 'bayDoors';
zig(BAY, [8.65, -0.46], [8.65, 0.46], [0.14, 0], 5);
zig(BAY, [13.25, -0.46], [13.25, 0.46], [-0.14, 0], 5);
path(BAY, lin(8.7, 0.001, 13.2, 0.001), 9, seamM);
[0.47, -0.47].forEach(z => { path(BAY, lin(8.65, z, 13.25, z), 9, seamM); rivP(BAY, lin(8.8, z*0.92, 13.1, z*0.92), 20); });
[0.25, -0.25].forEach(z => rivP(BAY, lin(8.9, z, 13.0, z), 16));
// side weapon bays on the duct outer walls (closed)
[0,1].forEach(i => { const D = DUCT[i];
  zig(D.out, [10.3, 0.62], [10.3, 0.95], [0.1, 0], 2); zig(D.out, [11.9, 0.62], [11.9, 0.95], [-0.1, 0], 2);
  path(D.out, lin(10.3, 0.62, 11.9, 0.62), 4, seamM);
});


// ================= EXTRA SKIN DETAIL =================
// nacelle undersides: engine access panels and fasteners
[1,-1].forEach(sd => {
  const NS = surface((s,a) => { const k = Math.min(1, (s-11.5)/3.2), kk = k*k*(3-2*k); const r = lerp(0.25, 0.6, kk), cy = lerp(1.75, 1.86, kk); return V3(X(s), cy + r*Math.cos(a), 0.63*sd + r*Math.sin(a)); },
                     (s,a) => V3(0, Math.cos(a), Math.sin(a)));
  const aB = PI, aO = PI - sd*0.9;
  path(NS, lin(14.6, aB, 19.4, aB), 12, seamM);
  path(NS, lin(14.6, aO, 19.4, aO), 12, seamM);
  [15.0, 16.4, 17.8, 19.0].forEach(s0 => path(NS, lin(s0, aB + sd*0.7, s0, aO - sd*0.2), 3, seamM));
  rivP(NS, lin(14.7, aB - sd*0.08, 19.3, aB - sd*0.08), 24);
  rivP(NS, lin(14.7, aO + sd*0.08, 19.3, aO + sd*0.08), 24);
  [15.7, 17.1].forEach(s0 => { stick(box(0.6, 0.008, 0.28, 0), panelM, NS, s0, PI - sd*0.45, 0.003); });
  // forward belly panels ahead of the weapons bay
  path(FS, lin(5.7, sd*0.9, 8.5, sd*0.9), 7, seamM);
  rivP(FS, lin(5.75, sd*0.88, 8.45, sd*0.88), 14);
  // more fasteners on the aft deck frames and spine
  [13.4, 14.8, 16.2, 17.6, 18.9].forEach(s0 => rivP(FS, t => [s0-0.05, sd*uT(s0, lerp(0.15, 1.08, t))], 6));
  rivP(SPS, lin(7.7, sd*0.75, 12.3, sd*0.75), 22);
  rivP(BOOM[i_(sd)], lin(14.6, sd*1.3, 19.6, sd*1.3), 22);
  // sawtooth RAM panel edge on the upper deck behind the spine
  zig(FS, [12.95, sd*0.03], [12.95, sd*uT(12.95, 1.05)], [0.1, 0], 7);
  zig(FS, [14.1, sd*uT(14.1, 0.5)], [14.1, sd*uT(14.1, 1.1)], [-0.14, 0], 3);
  // duct top and outer wall fasteners
  const D = DUCT[i_(sd)];
  rivP(D.top, lin(9.4, 0.75, 12.8, 0.75), 16);
  rivP(D.out, lin(10.35, 0.66, 11.85, 0.66), 8);
  rivP(D.out, lin(7.7, 0.9, 9.8, 0.9), 10);
  // gear bay door outline on the duct bottom ahead of the main bay
  path(D.bot, lin(11.0, 0.15, 11.0, 0.95), 3, seamM);
});
WING.forEach(Wg => {
  [0.86].forEach(f => rivP(Wg.top, lin(0.14, f+0.012, 0.76, f+0.012), 10));
  rivP(Wg.top, lin(0.105, 0.07, 0.105, 0.96), 30);
  [0.3, 0.6].forEach(f => rivP(Wg.bot, lin(0.14, f+0.012, 0.76, f+0.012), 10));
  rivP(Wg.bot, lin(0.42, 0.07, 0.42, 0.91), 26);
  path(Wg.bot, lin(0.42, 0.06, 0.42, 0.92), 11, seamM);
});
FIN.forEach(F => [F.top, F.bot].forEach(S => { rivP(S, lin(0.16, 0.31, 0.64, 0.31), 6); rivP(S, lin(0.16, 0.81, 0.64, 0.81), 5); }));
CANARD.forEach(c => { rivP(c.bot, lin(0.15, 0.06, 0.15, 0.94), 12); path(c.bot, lin(0.62, 0.05, 0.62, 0.95), 5, seamM); });
// bay door hinge fasteners and actuator bumps
[0.42, -0.42].forEach(z => rivP(BAY, lin(8.85, z, 13.05, z), 18));
// ================= TEAM MARKINGS: segmented bands along both fuselage sides =================
[0,1].forEach(i => { const sd = i ? -1 : 1;
  band(FS, lin(2.9, sd*0.635, 6.0, sd*0.635), 5, 0.18, 0.14);
  band(DUCT[i].out, lin(7.4, 0.2, 12.6, 0.2), 7, 0.18, 0.15);
  band(BOOM[i], lin(15.0, sd*0.95, 19.6, sd*0.95), 6, 0.18, 0.13);
});
}});
