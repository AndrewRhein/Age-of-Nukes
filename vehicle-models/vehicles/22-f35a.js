// Lockheed Martin F-35A Lightning II — parked, gear down, canopy closed, weapons bays open.
// Built from scratch: lofted chined fuselage, DSI intakes, tapered wings/tails, F135 nozzle.
registerVehicle({ id:'f35a', name:'F-35A Lightning II', nation:'United States', role:'Stealth multirole fighter', build(K){
const {THREE, add, box, cyl, group, paint, M, mats} = K;
const V3 = THREE.Vector3, PI = Math.PI, DS = THREE.DoubleSide;
const SM = {flatShading:false};
const lerp = (a,b,t) => a+(b-a)*t, clamp = (v,a,b) => Math.max(a, Math.min(b, v));
let seed = 4711; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

// ---------------- materials ----------------
// grey skin uses grain but no per-part baked shading, so panels and the body read as one surface
const sk = c => M(c, {map:K.GRAIN, flatShading:false});
const skin  = sk(0x5f6468);
const skinT = [sk(0x5b6064), sk(0x63686c), sk(0x5d6266), sk(0x61666a), sk(0x595e62), sk(0x5f6468)];
const ram   = sk(0x54585c);
const skinDS = M(0x5f6468, {map:K.GRAIN, flatShading:false, side:THREE.DoubleSide}), seal = sk(0x46494c);
const white = M(0xdfe0dc, SM), whiteF = M(0xd8dad6), bayM = M(0xcdd0cc, SM), ribM = M(0xb7bab6, SM);
const glass = M(0x4f4830, {roughness:0.2, metalness:0.35, flatShading:false});
const lens  = M(0x1f3139, {roughness:0.15, flatShading:false});
const tyre  = M(0x1c1c1c, {flatShading:false, side:DS});
const chrome= M(0xa9adb0, {roughness:0.3, metalness:0.5, flatShading:false});
const hubM  = M(0xc5c8c6, SM);
const nozO  = sk(0x4b4e51), nozI = M(0x2b2826, {flatShading:false, side:DS}), nozC = M(0x77726a, SM);
const ductM = M(0x17191b, {side:DS});
const amrM  = M(0xdcdcd3, SM), bombM = paint(0x5a5e3f, SM), yel = M(0xd9ab25), gry = M(0x8d9193, SM), aim9 = M(0xc9cbc8, SM);
const lgtG  = M(0xbfeaa8, {emissive:0x3c5c2c}), lgtR = M(0xe0452c, {emissive:0x5a120a}), lamp = mats.lamp;
const steel = mats.steel, dark = mats.dark, team = mats.team;

// ---------------- generic geometry helpers ----------------
function finishGeo(pos, idx, closed){
  if(closed){
    let v = 0;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*3, b=idx[i+1]*3, c=idx[i+2]*3;
      v += pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1]) + pos[a+1]*(pos[b+2]*pos[c]-pos[b]*pos[c+2]) + pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c]);
    }
    if(v < 0) for(let i=0;i<idx.length;i+=3){ const t=idx[i+1]; idx[i+1]=idx[i+2]; idx[i+2]=t; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.5 + pos[i+2]*0.3, pos[i+1]*0.5 + pos[i+2]*0.3);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// loft through rings of [x,y,z] points (same count), capped unless o.caps===false
function loft(secs, mat, o={}, parent=K.root){
  const n = secs[0].length, m = secs.length, pos = [], idx = [];
  secs.forEach(r => r.forEach(p => pos.push(p[0], p[1], p[2])));
  for(let i=0;i<m-1;i++) for(let j=0;j<n;j++){
    const j2 = (j+1)%n, a=i*n+j, b=i*n+j2, c=(i+1)*n+j2, d=(i+1)*n+j;
    idx.push(a,b,c, a,c,d);
  }
  const capped = o.caps !== false;
  if(capped){
    const cap = (r, rev) => {
      const base = pos.length/3; let cx=0, cy=0, cz=0;
      r.forEach(p => { pos.push(p[0],p[1],p[2]); cx+=p[0]; cy+=p[1]; cz+=p[2]; });
      pos.push(cx/n, cy/n, cz/n);
      for(let j=0;j<n;j++){ const j2=(j+1)%n; if(rev) idx.push(base+n, base+j2, base+j); else idx.push(base+n, base+j, base+j2); }
    };
    cap(secs[0], true); cap(secs[m-1], false);
  }
  return add(finishGeo(pos, idx, capped), mat, 0,0,0, parent);
}
// thin conforming panel on a parametric surface fn(u,v)->[x,y,z]
function patch(fn, u0,u1,v0,v1, hint, mat, o={}, parent=K.root){
  const nu=o.nu||3, nv=o.nv||3, off=o.off!=null?o.off:0.004, th=o.th!=null?o.th:0.006;
  const eu=Math.abs(u1-u0)*0.02+1e-5, ev=Math.abs(v1-v0)*0.02+1e-5;
  const top=[], bot=[];
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
    const u=u0+(u1-u0)*i/(nu-1), v=v0+(v1-v0)*j/(nv-1);
    const p=new V3(...fn(u,v));
    const du=new V3(...fn(u+eu,v)).sub(new V3(...fn(u-eu,v)));
    const dv=new V3(...fn(u,v+ev)).sub(new V3(...fn(u,v-ev)));
    const n=new V3().crossVectors(du,dv).normalize();
    const hv = typeof hint === 'function' ? hint(p) : new V3(...hint);
    if(n.dot(hv) < 0) n.negate();
    bot.push(p.clone().addScaledVector(n, off)); top.push(p.clone().addScaledVector(n, off+th));
  }
  const pos=[], idx=[], N=nu*nv, I=(i,j)=>i*nv+j;
  top.forEach(p=>pos.push(p.x,p.y,p.z)); bot.forEach(p=>pos.push(p.x,p.y,p.z));
  for(let i=0;i<nu-1;i++) for(let j=0;j<nv-1;j++){
    const a=I(i,j), b=I(i+1,j), c=I(i+1,j+1), d=I(i,j+1);
    idx.push(a,b,c, a,c,d, N+a,N+c,N+b, N+a,N+d,N+c);
  }
  const loop=[]; for(let j=0;j<nv;j++) loop.push(I(0,j)); for(let i=1;i<nu;i++) loop.push(I(i,nv-1));
  for(let j=nv-2;j>=0;j--) loop.push(I(nu-1,j)); for(let i=nu-2;i>0;i--) loop.push(I(i,0));
  for(let k=0;k<loop.length;k++){
    const a=top[loop[k]], b=top[loop[(k+1)%loop.length]], c=bot[loop[(k+1)%loop.length]], d=bot[loop[k]];
    const base=pos.length/3; [a,b,c,d].forEach(p=>pos.push(p.x,p.y,p.z));
    idx.push(base,base+1,base+2, base,base+2,base+3);
  }
  return add(finishGeo(pos, idx, true), mat, 0,0,0, parent);
}
function rod(a, b, r, mat, parent=K.root, seg=10){
  const A=new V3(...a), B=new V3(...b), d=B.clone().sub(A), L=d.length();
  const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
  m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
  return m;
}
function spline(keys){
  const n=keys.length, X=keys.map(k=>k[0]), Y=keys.map(k=>k[1]);
  const m=Y.map((y,i)=> i===0 ? (Y[1]-Y[0])/(X[1]-X[0]) : i===n-1 ? (Y[n-1]-Y[n-2])/(X[n-1]-X[n-2]) : (Y[i+1]-Y[i-1])/(X[i+1]-X[i-1]));
  return x => {
    if(x<=X[0]) return Y[0]; if(x>=X[n-1]) return Y[n-1];
    let i=0; while(x>X[i+1]) i++;
    const h=X[i+1]-X[i], t=(x-X[i])/h, t2=t*t, t3=t2*t;
    return (2*t3-3*t2+1)*Y[i] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*Y[i+1] + (t3-t2)*h*m[i+1];
  };
}

// ---------------- fuselage definition ----------------
// [x, halfWidth at chine, chine y, top y, bottom y, upper exp p, upper exp q, lower exp p, lower exp q]
const FK = [
  [-6.95,1.18,1.98,2.42,1.36, 2.4,1.10, 2.4,1.8],
  [-6.30,1.30,2.00,2.48,1.32, 2.5,1.08, 2.6,1.9],
  [-5.40,1.45,2.02,2.58,1.24, 2.6,1.05, 2.8,2.0],
  [-4.30,1.60,2.04,2.67,1.13, 2.7,1.02, 3.0,2.1],
  [-3.00,1.72,2.04,2.75,1.05, 2.8,1.00, 3.2,2.2],
  [-1.50,1.76,2.03,2.79,1.01, 2.8,1.00, 3.2,2.2],
  [ 0.00,1.74,2.01,2.80,1.00, 2.8,1.00, 3.2,2.2],
  [ 1.00,1.64,1.98,2.79,1.00, 2.7,1.00, 3.1,2.1],
  [ 2.00,1.38,1.94,2.76,1.02, 2.6,1.00, 2.9,2.0],
  [ 2.80,1.04,1.88,2.71,1.03, 2.4,1.00, 2.7,1.9],
  [ 3.60,0.88,1.83,2.66,1.06, 2.4,1.00, 2.5,1.8],
  [ 4.40,0.80,1.80,2.62,1.10, 2.4,1.00, 2.4,1.7],
  [ 5.20,0.72,1.79,2.56,1.18, 2.2,1.10, 2.3,1.65],
  [ 6.00,0.58,1.80,2.43,1.32, 1.9,1.30, 2.1,1.55],
  [ 6.80,0.40,1.84,2.23,1.52, 2.0,1.40, 2.0,1.5],
  [ 7.40,0.20,1.88,2.05,1.72, 2.0,1.45, 2.0,1.5],
  [ 7.85,0.02,1.92,1.93,1.91, 2.0,1.50, 2.0,1.5]];
const FS = [1,2,3,4,5,6,7,8].map(c => spline(FK.map(r => [r[0], r[c]])));
const F = x => ({w:FS[0](x), yc:FS[1](x), yt:FS[2](x), yb:FS[3](x), pu:FS[4](x), qu:FS[5](x), pl:FS[6](x), ql:FS[7](x)});
const upY = (f, z) => f.yc + (f.yt-f.yc)*Math.pow(Math.max(0, 1-Math.pow(clamp(Math.abs(z)/f.w,0,1), f.pu)), 1/f.qu);
const loY = (f, z) => f.yc - (f.yc-f.yb)*Math.pow(Math.max(0, 1-Math.pow(clamp(Math.abs(z)/f.w,0,1), f.pl)), 1/f.ql);
const upAt = (x, z) => upY(F(x), z), loAt = (x, z) => loY(F(x), z);
// a in [0,1]: top centre -> chine; a in [1,2]: chine -> bottom centre
function fusA(x, a, sd=1){
  const f = F(x);
  if(a <= 1){ const z = f.w*Math.sin(a*PI/2); return [x, upY(f,z), sd*z]; }
  const z = f.w*Math.sin((2-a)*PI/2); return [x, loY(f,z), sd*z];
}
const fusHint = p => new V3(0, p.y - F(p.x).yc, p.z);
const Q = 14;
function fusRing(x){
  const r = [];
  for(let k=0;k<=2*Q;k++) r.push(fusA(x, k/Q, 1));
  for(let k=2*Q-1;k>=1;k--) r.push(fusA(x, k/Q, -1));
  return r;
}
const fx = []; for(let x=-6.95; x<7.55; x+=0.2) fx.push(x); fx.push(7.62, 7.72, 7.8, 7.85);
loft(fx.map(fusRing), skin);

// tail-boom stingers either side of the nozzle
[-1,1].forEach(sd => {
  const rs = [];
  [[-6.5,0.17,0.22],[-6.95,0.15,0.19],[-7.25,0.11,0.13],[-7.5,0.05,0.06],[-7.62,0.012,0.015]].forEach(([x,hw,hh]) => {
    const r=[]; for(let k=0;k<12;k++){ const t=k/12*PI*2; r.push([x, 1.9 + hh*Math.sin(t), sd*1.0 + hw*Math.cos(t)]); } rs.push(r);
  });
  loft(rs, skin);
});

// ---------------- canopy + spine fairing ----------------
const cwS = spline([[2.45,0.40],[2.9,0.46],[3.6,0.50],[4.4,0.49],[5.0,0.42],[5.4,0.31],[5.64,0.18]]);
const ctS = spline([[2.45,2.90],[2.9,2.96],[3.6,3.00],[4.2,3.00],[4.8,2.90],[5.3,2.72],[5.64,2.56]]);
function canRing(x, sc=1, dy=0){
  const cw = cwS(x)*sc, ys = upAt(x, cwS(x)), top = ctS(x)+dy, r = [];
  for(let k=0;k<=16;k++){ const t=k/16*PI; r.push([x, ys + (top-ys)*Math.pow(Math.sin(t),0.75), cw*Math.cos(t)]); }
  r.push([x, ys-0.16, -cw*0.85], [x, ys-0.16, cw*0.85]);
  return r;
}
const cxs = []; for(let x=2.45; x<5.64; x+=0.15) cxs.push(x); cxs.push(5.64);
loft(cxs.map(x => canRing(x)), glass);
// canopy sill frame rails and the aft bow
[-1,1].forEach(sd => {
  const pts = cxs.map(x => new V3(x, upAt(x, cwS(x))+0.025, sd*cwS(x)*1.0));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.035, 6, false), ram);
});
{
  const x = 2.95, r = canRing(x, 1.02, 0.02).slice(0,17).map(p => new V3(p[0], p[1], p[2]));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r), 24, 0.04, 6, false), ram);
  const x2 = 2.5, r2 = canRing(x2, 1.02, 0.015).slice(0,17).map(p => new V3(p[0], p[1], p[2]));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r2), 24, 0.045, 6, false), ram);
}
// dorsal fairing behind the canopy, blending into the spine
const fwS = spline([[-0.8,0.05],[0.0,0.16],[1.0,0.28],[2.0,0.37],[2.65,0.41]]);
const ftS = spline([[-0.8,2.80],[0.0,2.85],[1.0,2.90],[2.0,2.93],[2.65,2.93]]);
const fair = []; for(let x=-0.8; x<=2.66; x+=0.2){
  const w=fwS(x), ys=upAt(x,w), top=ftS(x), r=[];
  for(let k=0;k<=12;k++){ const t=k/12*PI; r.push([x, ys+(top-ys)*Math.pow(Math.sin(t),0.6), w*Math.cos(t)]); }
  r.push([x, ys-0.15, -w*0.8], [x, ys-0.15, w*0.8]); fair.push(r);
}
loft(fair, skin);

// ---------------- intakes (diverterless, with bump) ----------------
function rounded(c, rad, seg=3){ // corners [[z,y]...] -> rounded closed loop
  const out=[]; const n=c.length;
  for(let i=0;i<n;i++){
    const p=c[i], a=c[(i+n-1)%n], b=c[(i+1)%n];
    const da=[a[0]-p[0],a[1]-p[1]], db=[b[0]-p[0],b[1]-p[1]];
    const la=Math.hypot(...da), lb=Math.hypot(...db);
    const pa=[p[0]+da[0]/la*rad, p[1]+da[1]/la*rad], pb=[p[0]+db[0]/lb*rad, p[1]+db[1]/lb*rad];
    for(let k=0;k<=seg;k++){ const t=k/seg; // quadratic bezier pa -> p -> pb
      out.push([(1-t)*(1-t)*pa[0]+2*(1-t)*t*p[0]+t*t*pb[0], (1-t)*(1-t)*pa[1]+2*(1-t)*t*p[1]+t*t*pb[1]]); }
  }
  return out;
}
const ducts = [];
const lipX = (z,y) => 3.92 + 0.55*(y-2.02) + 0.22*(z-1.5);
[-1,1].forEach(sd => {
  const C0 = [[0.70,2.02],[1.50,1.90],[1.37,1.08],[0.70,1.02]];
  const ringAt = (corners, xf) => rounded(corners, 0.13).map(([z,y]) => [xf(z,y), y, sd*z]);
  const shrink = (k) => C0.map(([z,y]) => [lerp(z, 1.05, k*0.25), lerp(y, 1.55, k*0.35)]);
  const outer = [
    ringAt(C0, (z,y)=>lipX(z,y)),
    ringAt(C0, (z,y)=>lipX(z,y)-0.3),
    ringAt(C0, ()=>2.7), ringAt(shrink(0.3), ()=>1.9), ringAt(shrink(0.6), ()=>1.1), ringAt(shrink(1), ()=>0.3)];
  loft(outer, skinDS, {caps:false});
  ducts.push({sd, outer});
  // inner dark duct and the lip connecting outer to inner surface
  const cz=1.08, cy=1.52, inn = (k) => C0.map(([z,y]) => [cz+(z-cz)*k, cy+(y-cy)*k]);
  const lipO = ringAt(C0, (z,y)=>lipX(z,y)+0.002), lipI = ringAt(inn(0.86), (z,y)=>lipX(z,y)-0.05);
  loft([lipO, lipI], ram, {caps:false});
  loft([lipI, ringAt(inn(0.86), (z,y)=>lipX(z,y)-0.6), ringAt(inn(0.7), (z,y)=>lipX(z,y)-1.2)], ductM);
  // diverterless bump on the forebody side
  const bump = add(new THREE.SphereGeometry(1, 20, 12), skin, 3.5, 1.5, sd*0.72);
  bump.scale.set(0.8, 0.4, 0.17);
});

// ---------------- wings, stabilators, fins (airfoil lofts) ----------------
function foil(o){
  const h = s => { s=clamp(s,0,1); return 5*(0.2969*Math.sqrt(s)-0.126*s-0.3516*s*s+0.2843*s*s*s-0.1036*s*s*s*s); };
  const lo = o.lo || 0.85;
  const pt = (u,v,side) => { const le=o.le(v), c=le-o.te(v); return o.map(le-u*c, side*(side>0?1:lo)*h(u)*o.T(v), v); };
  const ring = (f0,f1,v,Kp=7) => { const r=[];
    for(let k=0;k<=Kp;k++){ const s=f0+(f1-f0)*(1-Math.cos(PI*k/Kp))/2; r.push(pt(s,v,1)); }
    for(let k=Kp;k>=0;k--){ const s=f0+(f1-f0)*(1-Math.cos(PI*k/Kp))/2; r.push(pt(s,v,-1)); }
    return r; };
  return { pt, ring,
    part:(f0,f1,v0,v1,mat,n=6,Kp=7,parent=K.root) => { const vs=[]; for(let i=0;i<=n;i++) vs.push(lerp(v0,v1,i/n)); return loft(vs.map(v=>ring(f0,f1,v,Kp)), mat, {}, parent); },
    panel:(u0,u1,v0,v1,side,mat,hint,o={},parent=K.root) => patch((u,v)=>pt(u,v,side), u0,u1,v0,v1, hint, mat, o, parent) };
}
const WT = 5.35;
const wingLE = v => 0.6 - (v-1.6)*0.69, wingTE = v => -4.4 + (v-1.6)*0.267;
const wingY = v => 2.0 - (v-1.15)*0.008, wingT = v => lerp(0.30, 0.07, (v-1.15)/(WT-1.15));
const wings = [-1,1].map(sd => foil({le:wingLE, te:wingTE, T:wingT, map:(x,t,v)=>[x, wingY(v)+t, sd*v]}));
wings.forEach((W, i) => {
  W.part(0.1, 0.8, 1.15, WT, skin, 8, 8);
  W.part(0.0, 0.1, 1.6, WT, ram, 6, 4);          // leading-edge flap
  W.part(0.0, 0.1, 1.15, 1.6, ram, 1, 4);
  W.part(0.8, 1.0, 1.15, 1.72, skin, 1, 4);
  W.part(0.8, 1.0, 1.72, 4.95, skinT[0], 5, 4);  // flaperon
  W.part(0.8, 1.0, 4.95, WT, skin, 1, 4);
});
const stabLE = v => -4.75 - (v-1.1)*0.82, stabTE = v => -7.85 + (v-1.1)*0.25, stabT = v => lerp(0.16, 0.045, (v-0.95)/(3.3-0.95));
const stabs = [-1,1].map(sd => foil({le:stabLE, te:stabTE, T:stabT, map:(x,t,v)=>[x, 1.92+t, sd*v]}));
stabs.forEach(S => { S.part(0.14, 1.0, 0.95, 3.3, skin, 5, 7); S.part(0.0, 0.14, 0.95, 3.3, ram, 5, 4); });
// twin canted vertical tails
const CANT = 0.384, FT = 2.32;
const finLE = s => -3.85 - s*0.717, finTE = s => -6.55 + s*0.065, finT = s => lerp(0.17, 0.06, (s+0.3)/(FT+0.3));
const finG = [], fins = [];
[-1,1].forEach(sd => {
  const g = group(0, 2.2, sd*1.12); g.rotation.x = sd*CANT; finG.push(g);
  const Fo = foil({le:finLE, te:finTE, T:finT, lo:1, map:(x,t,s)=>[x, s, t]}); fins.push(Fo);
  Fo.part(0.08, 0.7, -0.3, FT, skin, 6, 7, g);
  Fo.part(0.0, 0.08, -0.3, FT, ram, 6, 4, g);
  Fo.part(0.7, 1.0, -0.3, 0.25, skin, 1, 4, g);
  Fo.part(0.7, 1.0, 0.25, 2.05, skinT[0], 4, 4, g);  // rudder
  Fo.part(0.7, 1.0, 2.05, FT, skin, 1, 4, g);
});

// ---------------- F135 nozzle ----------------
{
  const nz = group(-6.92, 1.9, 0);
  const col = add(cyl(0.6, 0.62, 0.16, 30), nozO, -0.02, 0, 0, nz); col.rotation.z = PI/2;
  const liner = add(new THREE.CylinderGeometry(0.47, 0.5, 0.62, 30, 1, true), nozI, -0.3, 0, 0, nz); liner.rotation.z = PI/2;
  const back = add(cyl(0.5, 0.5, 0.03, 30), dark, -0.05, 0, 0, nz); back.rotation.z = PI/2;
  const fh = add(new THREE.TorusGeometry(0.3, 0.025, 6, 28), nozC, -0.09, 0, 0, nz); fh.rotation.y = PI/2;
  const fh2 = add(new THREE.TorusGeometry(0.16, 0.022, 6, 20), nozC, -0.09, 0, 0, nz); fh2.rotation.y = PI/2;
  const cone = add(new THREE.ConeGeometry(0.11, 0.3, 14), nozC, -0.2, 0, 0, nz); cone.rotation.z = PI/2;
  const NP = 15;
  for(let i=0;i<NP;i++){
    const a = i/NP*PI*2;
    const sg = group(0,0,0,nz); sg.rotation.x = a;
    const sp = add(box(0.04, 0.03, 0.4, 0.01), nozC, -0.09, 0.23, 0, sg);         // flameholder spoke
    const pg = group(-0.3, 0.545, 0, sg); pg.rotation.z = 0.15;
    add(box(0.56, 0.035, 0.235, 0.01), nozO, 0, 0, 0, pg);                         // outer petal
    const tooth = new THREE.Shape([[0,-0.117],[0,0.117],[-0.14,0]].map(p=>new THREE.Vector2(p[0],p[1])));
    const tg = new THREE.ExtrudeGeometry(tooth, {depth:0.03, bevelEnabled:false}); tg.translate(0,0,-0.015);
    const t = add(tg, nozO, -0.28, 0, 0, pg); t.rotation.x = PI/2;                   // serrated tip
    add(box(0.5, 0.025, 0.05, 0.008), seal, 0.02, 0.022, 0.0, pg);                  // petal seal strip
    const ig = group(-0.33, 0.48, 0, sg); ig.rotation.set(PI/NP, 0, 0.12);
    add(box(0.5, 0.02, 0.2, 0.006), soot(), 0, 0, 0, ig);                           // inner divergent flap
  }
}
function soot(){ return nozI; }

// ---------------- landing gear ----------------
function wheel(x, y, z, R, W, parent=K.root){
  const g = group(x, y, z, parent);
  const prof = [[R*0.6,-W/2],[R*0.88,-W/2],[R*0.97,-W*0.42],[R,-W*0.24],[R,W*0.24],[R*0.97,W*0.42],[R*0.88,W/2],[R*0.6,W/2]].map(p=>new THREE.Vector2(p[0],p[1]));
  const t = add(new THREE.LatheGeometry(prof, 30), tyre, 0,0,0, g); t.rotation.x = PI/2;
  const hub = add(cyl(R*0.62, R*0.62, W*0.9, 22), hubM, 0,0,0, g); hub.rotation.x = PI/2;
  [-0.15,0,0.15].forEach(f => add(new THREE.TorusGeometry(R-0.004, 0.006, 4, 40), tyre, 0, 0, f*W, g));
  const br = add(cyl(R*0.4, R*0.4, W*0.3, 14), steel, 0, 0, 0, g); br.rotation.x = PI/2;
  [-1,1].forEach(s => {
    const f = add(cyl(R*0.45, R*0.5, 0.025, 20), whiteF, 0,0, s*W*0.46, g); f.rotation.x = PI/2;
    const c = add(cyl(R*0.13, R*0.16, 0.05, 12), steel, 0,0, s*W*0.49, g); c.rotation.x = PI/2;
    for(let k=0;k<6;k++){ const a=k/6*PI*2; const b=add(cyl(0.013,0.013,0.03,6), steel, Math.cos(a)*R*0.3, Math.sin(a)*R*0.3, s*W*0.48, g); b.rotation.x = PI/2; }
  });
  return g;
}
// nose gear
{
  const xa = 4.42, R = 0.29;
  wheel(xa, R, 0, R, 0.17);
  rod([4.52,1.2,0],[4.5,0.6,0], 0.062, white);
  rod([4.5,0.64,0],[4.46,0.38,0], 0.042, chrome);
  add(cyl(0.085,0.085,0.07,14), white, 4.51, 0.96, 0);                      // steering collar
  add(box(0.1, 0.06, 0.33, 0.015), white, 4.45, 0.4, 0);                    // fork crown
  [-1,1].forEach(s => { add(box(0.07, 0.17, 0.04, 0.012), white, 4.43, 0.33, s*0.125); });
  const ax = add(cyl(0.028,0.028,0.3,8), steel, xa, R, 0); ax.rotation.x = PI/2;
  rod([4.56,0.66,0],[4.63,0.52,0], 0.018, white); rod([4.63,0.52,0],[4.5,0.42,0], 0.018, white);   // torque links
  add(box(0.12, 0.1, 0.24, 0.015), white, 4.58, 0.82, 0);                   // light housing
  [-0.065,0.065].forEach(z => { const l = add(cyl(0.04,0.04,0.03,12), lamp, 4.645, 0.82, z); l.rotation.z = PI/2; });
  rod([4.53,0.86,0],[5.22,1.24,0], 0.035, white);                            // drag brace
  rod([4.52,1.05,0],[3.98,1.22,0], 0.028, white);                            // retract actuator
}
// main gear
[-1,1].forEach(sd => {
  const xa = -1.45, R = 0.405, zc = sd*1.95;
  wheel(xa, R, zc, R, 0.26);
  rod([-1.35,1.62,sd*1.6],[-1.44,0.66,sd*1.72], 0.085, white, K.root, 14);
  rod([-1.44,0.7,sd*1.72],[-1.45,0.47,sd*1.72], 0.058, chrome);
  add(box(0.2, 0.14, 0.16, 0.02), white, xa, 0.43, sd*1.74);                // axle housing
  const ax = add(cyl(0.04,0.04,0.42,8), steel, xa, R, sd*1.9); ax.rotation.x = PI/2;
  add(cyl(0.11,0.11,0.08,14), white, -1.38, 1.3, sd*1.65);                   // trunnion collar
  rod([-1.42,1.0,sd*1.68],[-1.3,1.24,sd*1.18], 0.04, white);                 // side brace
  rod([-1.41,1.0,sd*1.68],[-0.65,1.52,sd*1.5], 0.04, white);                 // drag brace
  rod([-1.4,0.68,sd*1.66],[-1.32,0.58,sd*1.6], 0.018, white); rod([-1.32,0.58,sd*1.6],[-1.44,0.48,sd*1.66], 0.018, white);
  rod([-1.4,1.2,sd*1.69],[-1.47,0.5,sd*1.8], 0.012, dark);                   // brake line
});

// ---------------- gear wells and doors ----------------
const belly = (x, z) => [x, loAt(x, z), z];
function teethRow(parent, x0, x1, y, z, n, size, mat, axis='x'){ // row of diamond teeth (serrated edge)
  for(let i=0;i<n;i++){ const t=(i+0.5)/n; const m = add(box(size, size, 0.028, 0.006), mat, lerp(x0,x1,t), y, z, parent); m.rotation.z = PI/4; }
}
// nose-gear well and side doors
patch(belly, 5.35, 3.95, -0.27, 0.27, [0,-1,0], whiteF, {off:0.003, th:0.008, nu:3, nv:4});
[-1,1].forEach(sd => {
  const yb = loAt(4.65, 0.3);
  const g = group(4.65, yb+0.01, sd*0.29); g.rotation.x = -sd*0.1;
  add(box(1.36, 0.44, 0.03, 0.01), skin, 0, -0.22, 0, g);
  add(box(1.2, 0.36, 0.02, 0.005), whiteF, 0, -0.21, -sd*0.022, g);           // inner face
  for(let i=0;i<5;i++){ const t=add(box(0.07,0.07,0.028,0.005), skin, 0.68, -0.05-i*0.085, 0, g); t.rotation.z=PI/4; }
  for(let i=0;i<5;i++){ const t=add(box(0.07,0.07,0.028,0.005), skin, -0.68, -0.05-i*0.085, 0, g); t.rotation.z=PI/4; }
  [0.45,-0.45].forEach(x => add(box(0.08, 0.06, 0.05, 0.01), white, x, -0.01, -sd*0.03, g));   // hinges
  rod([4.65, yb-0.2, sd*0.25], [4.75, yb+0.02, sd*0.12], 0.012, white);                     // door actuator
});
// main-gear wells and doors
[-1,1].forEach(sd => {
  patch((x,a)=>fusA(x,a,sd), -0.5, -2.3, 1.16, 1.44, fusHint, whiteF, {off:0.003, th:0.008, nu:4, nv:3});
  const x0 = -1.4, A = fusA(x0, 1.06, sd);
  const g = group(x0, A[1]-0.02, A[2]+sd*0.02); g.rotation.x = -sd*0.18;
  add(box(1.75, 0.62, 0.035, 0.012), skin, 0, -0.31, 0, g);
  add(box(1.6, 0.52, 0.02, 0.005), whiteF, 0, -0.3, -sd*0.024, g);
  for(let i=0;i<6;i++){ const t=add(box(0.075,0.075,0.03,0.005), skin, 0.875, -0.05-i*0.095, 0, g); t.rotation.z=PI/4; }
  for(let i=0;i<6;i++){ const t=add(box(0.075,0.075,0.03,0.005), skin, -0.875, -0.05-i*0.095, 0, g); t.rotation.z=PI/4; }
  [0.6,0,-0.6].forEach(x => add(box(0.1, 0.07, 0.06, 0.01), white, x, -0.01, -sd*0.03, g));
  [-0.4,0.3].forEach(x => add(box(0.08, 0.36, 0.03, 0.008), ribM, x, -0.3, -sd*0.035, g));
  // small door on the leg
  const ld = add(box(0.5, 0.42, 0.025, 0.008), skin, -1.43, 1.05, sd*1.78); ld.rotation.x = -sd*0.08;
  rod([-1.43,1.05,sd*1.72],[-1.43,1.05,sd*1.775], 0.02, white);
  rod([-1.0, 1.45, sd*1.62], [-1.1, 1.3, sd*1.78], 0.015, white);
});

// ---------------- internal weapons bays (open) ----------------
const BX0 = 1.85, BX1 = -2.35;
[-1,1].forEach(sd => {
  patch(belly, BX0, BX1, sd*0.14, sd*0.98, [0,-1,0], bayM, {off:0.003, th:0.01, nu:4, nv:4});
  for(let i=0;i<7;i++){ const x = lerp(BX0-0.25, BX1+0.25, i/6);
    patch(belly, x+0.03, x-0.03, sd*0.16, sd*0.96, [0,-1,0], ribM, {off:0.013, th:0.035, nu:2, nv:3}); }
  patch(belly, BX0-0.1, BX1+0.1, sd*0.5, sd*0.62, [0,-1,0], ribM, {off:0.013, th:0.03, nu:3, nv:2});
  // outboard door, hanging open
  const xm = (BX0+BX1)/2, L = BX0-BX1-0.06;
  const go = group(xm, loAt(xm, 0.98)+0.01, sd*0.98); go.rotation.x = -sd*0.12;
  add(box(L, 0.8, 0.035, 0.012), skin, 0, -0.4, 0, go);
  add(box(L-0.12, 0.7, 0.02, 0.005), whiteF, 0, -0.39, -sd*0.024, go);
  for(let i=0;i<7;i++) add(box(0.05, 0.66, 0.035, 0.008), ribM, lerp(-L/2+0.25, L/2-0.25, i/6), -0.4, -sd*0.04, go);
  for(let i=0;i<8;i++){ const t=add(box(0.08,0.08,0.03,0.005), skin, L/2, -0.05-i*0.095, 0, go); t.rotation.z=PI/4; }
  for(let i=0;i<8;i++){ const t=add(box(0.08,0.08,0.03,0.005), skin, -L/2, -0.05-i*0.095, 0, go); t.rotation.z=PI/4; }
  [-1.4,0,1.4].forEach(x => add(box(0.12, 0.08, 0.07, 0.01), white, x, -0.01, -sd*0.035, go));
  rod([xm+0.8, loAt(xm,0.9)+0.02, sd*0.88], [xm+0.8, loAt(xm,0.9)-0.35, sd*1.03], 0.018, white);
  // inboard door with the door-mounted AMRAAM launcher
  const gi = group(xm, loAt(xm, 0.14)+0.01, sd*0.14); gi.rotation.x = sd*0.05;
  add(box(L, 0.5, 0.03, 0.012), skin, 0, -0.25, 0, gi);
  add(box(L-0.12, 0.42, 0.02, 0.005), whiteF, 0, -0.24, sd*0.022, gi);
  for(let i=0;i<6;i++){ const t=add(box(0.07,0.07,0.028,0.005), skin, L/2, -0.05-i*0.08, 0, gi); t.rotation.z=PI/4; }
  for(let i=0;i<6;i++){ const t=add(box(0.07,0.07,0.028,0.005), skin, -L/2, -0.05-i*0.08, 0, gi); t.rotation.z=PI/4; }
  add(box(2.6, 0.08, 0.06, 0.012), white, 0.1, -0.42, sd*0.045, gi);           // launcher arm
  add(box(2.2, 0.05, 0.04, 0.01), steel, 0.1, -0.47, sd*0.08, gi);             // rail
  amraam(gi, 0.1, -0.59, sd*0.09);
  // 2,000 lb JDAM on the bay roof station
  jdam(K.root, xm+0.05, 0.98, sd*0.58, sd);
  add(box(0.7, 0.12, 0.2, 0.02), white, xm+0.05, 1.18, sd*0.58);              // ejector rack
  [-0.25,0.25].forEach(dx => rod([xm+0.05+dx, 1.18, sd*0.58],[xm+0.05+dx, 1.2, sd*0.58], 0.03, steel));
});
function fins4(parent, x, r, len, span, th, mat, roll=PI/4, sweep=0.5){
  for(let k=0;k<4;k++){
    const g = group(x, 0, 0, parent); g.rotation.x = roll + k*PI/2;
    const s = new THREE.Shape([[0,r*0.6],[ -len, r*0.6],[ -len*0.85, r+span],[ -len*0.85+len*sweep*0.6, r+span]].map(p=>new THREE.Vector2(p[0],p[1])));
    const geo = new THREE.ExtrudeGeometry(s, {depth:th, bevelEnabled:false}); geo.translate(0,0,-th/2);
    add(geo, mat, 0, 0, 0, g);
  }
}
function amraam(parent, x, y, z){
  const g = group(x, y, z, parent);
  const b = add(cyl(0.089, 0.089, 3.0, 16), amrM, 0, 0, 0, g); b.rotation.z = PI/2;
  const n = add(new THREE.ConeGeometry(0.089, 0.45, 16), amrM, 1.72, 0, 0, g); n.rotation.z = -PI/2;
  const tip = add(new THREE.SphereGeometry(0.02, 8, 6), gry, 1.95, 0, 0, g);
  const noz = add(cyl(0.07, 0.08, 0.08, 14), dark, -1.53, 0, 0, g); noz.rotation.z = PI/2;
  add(box(0.15, 0.05, 0.04, 0.01), steel, 0.5, 0.1, 0, g); add(box(0.15, 0.05, 0.04, 0.01), steel, -0.6, 0.1, 0, g);
  const band = add(cyl(0.091,0.091,0.04,16), yel, 1.2, 0, 0, g); band.rotation.z = PI/2;
  fins4(g, 0.55, 0.089, 0.28, 0.07, 0.012, amrM, PI/4, 0.4);
  fins4(g, -1.18, 0.089, 0.3, 0.13, 0.012, amrM, PI/4, 0.3);
  return g;
}
function jdam(parent, x, y, z, sd){
  const g = group(x, y, z, parent);
  const b = add(cyl(0.23, 0.23, 2.2, 18), bombM, 0, 0, 0, g); b.rotation.z = PI/2;
  const nose = add(new THREE.SphereGeometry(0.23, 18, 10, 0, PI*2, 0, PI/2), bombM, 1.1, 0, 0, g); nose.rotation.z = -PI/2; nose.scale.set(1, 1.9, 1);
  const fz = add(cyl(0.05, 0.07, 0.12, 10), steel, 1.58, 0, 0, g); fz.rotation.z = PI/2;
  const tail = add(cyl(0.23, 0.16, 0.75, 18), gry, -1.47, 0, 0, g); tail.rotation.z = PI/2;
  const tc = add(cyl(0.16, 0.12, 0.08, 14), dark, -1.88, 0, 0, g); tc.rotation.z = PI/2;
  [0.75, 0.5].forEach(dx => { const bd = add(cyl(0.232,0.232,0.05,18), yel, dx, 0, 0, g); bd.rotation.z = PI/2; });
  [-1,1].forEach(s => { const st = add(box(1.0, 0.025, 0.05, 0.008), gry, 0.2, 0, s*0.24, g); });   // strakes
  add(box(0.4, 0.05, 0.25, 0.01), gry, -1.3, 0, 0, g);
  fins4(g, -1.5, 0.17, 0.42, 0.16, 0.02, gry, PI/4, 0.2);
  add(box(0.12, 0.06, 0.05, 0.01), steel, 0.25, 0.23, 0, g); add(box(0.12, 0.06, 0.05, 0.01), steel, -0.5, 0.23, 0, g);
  return g;
}
// ---------------- outboard AIM-9X stations ----------------
[-1,1].forEach((sd, i) => {
  const z = 4.5, W = wings[i];
  const yl = W.pt(0.5, z, -1)[1];
  const pg = new THREE.Shape([[-1.7, yl+0.06],[-3.15, yl+0.06],[-3.05, yl-0.22],[-1.95, yl-0.22]].map(p=>new THREE.Vector2(p[0],p[1])));
  const pyl = new THREE.ExtrudeGeometry(pg, {depth:0.08, bevelEnabled:true, bevelThickness:0.01, bevelSize:0.01, bevelSegments:1}); pyl.translate(0,0,-0.04);
  add(pyl, skin, 0, 0, sd*z);
  add(box(1.5, 0.05, 0.07, 0.012), steel, -2.5, yl-0.25, sd*z);                     // launcher rail
  add(box(0.9, 0.03, 0.04, 0.008), dark, -2.5, yl-0.285, sd*z);
  const m = group(-2.4, yl-0.36, sd*z);
  const b = add(cyl(0.064, 0.064, 2.55, 14), aim9, 0, 0, 0, m); b.rotation.z = PI/2;
  const dome = add(new THREE.SphereGeometry(0.064, 12, 8, 0, PI*2, 0, PI/2), lens, 1.275, 0, 0, m); dome.rotation.z = -PI/2;
  const nz = add(cyl(0.055, 0.06, 0.08, 12), dark, -1.31, 0, 0, m); nz.rotation.z = PI/2;
  fins4(m, 1.0, 0.064, 0.1, 0.04, 0.008, aim9, PI/4, 0.4);
  fins4(m, -1.0, 0.064, 0.22, 0.08, 0.01, aim9, PI/4, 0.3);
  const bd = add(cyl(0.066,0.066,0.03,14), yel, 0.9, 0, 0, m); bd.rotation.z = PI/2;
  add(box(0.12, 0.05, 0.04, 0.01), steel, 0.3, 0.07, 0, m); add(box(0.12, 0.05, 0.04, 0.01), steel, -0.6, 0.07, 0, m);
});

// ---------------- sensors, gun, antennas, lights ----------------
// EOTS faceted window under the nose
{
  const cx = 6.2, n = 7, bot = [], top = [];
  for(let k=0;k<n;k++){ const a=k/n*PI*2; bot.push([cx+Math.cos(a)*0.17, Math.sin(a)*0.12]); top.push([cx+Math.cos(a)*0.26, Math.sin(a)*0.19]); }
  K.frustum(bot, top, loAt(cx,0)-0.13, loAt(cx,0)+0.06, lens);
  const ring = []; for(let k=0;k<n;k++){ const a=k/n*PI*2; ring.push([cx+Math.cos(a)*0.3, Math.sin(a)*0.23]); }
  K.frustum(ring, ring.map(([x,z])=>[cx+(x-cx)*0.95, z*0.95]), loAt(cx,0)-0.02, loAt(cx,0)+0.08, ram);
}
// distributed-aperture windows
[[5.95,0.32],[3.55,0.8],[0.9,0.62]].forEach(([x,a]) => [-1,1].forEach(sd => {
  patch((u,v)=>fusA(u,v,sd), x+0.13, x-0.13, a-0.05, a+0.05, fusHint, ram, {off:0.003, th:0.006});
  patch((u,v)=>fusA(u,v,sd), x+0.09, x-0.09, a-0.035, a+0.035, fusHint, lens, {off:0.006, th:0.006});
}));
patch(belly, 5.75, 5.55, -0.1, 0.1, [0,-1,0], ram, {off:0.003, th:0.006});
patch(belly, 5.72, 5.58, -0.07, 0.07, [0,-1,0], lens, {off:0.006, th:0.006});
// GAU-22/A gun fairing on the left shoulder
{
  const A = fusA(0.3, 0.55, -1);
  const gb = add(new THREE.SphereGeometry(1, 20, 10), skin, A[0], A[1]-0.03, A[2]); gb.scale.set(1.35, 0.075, 0.22);
  const gm = add(cyl(0.03, 0.035, 0.16, 10), dark, A[0]+1.3, A[1]-0.01, A[2]); gm.rotation.z = PI/2;
  const gd = add(box(0.32, 0.03, 0.14, 0.01), ram, A[0]+1.08, A[1]+0.02, A[2]);
}
// air-refuelling receptacle door on the spine
patch((x,z)=>[x, upAt(x,z), z], 0.05, -0.55, -0.16, 0.16, [0,1,0], ram, {off:0.003, th:0.006});
patch((x,z)=>[x, upAt(x,z), z], -0.02, -0.48, -0.11, 0.11, [0,1,0], dark, {off:0.006, th:0.006});
// blade antennas
function blade(x, y, z, h, dir=1){
  add(box(0.26, 0.03, 0.09, 0.01), ram, x, y, z);
  const pts = [[0.12,0],[-0.12,0],[-0.17,h],[-0.07,h]].map(([px,py]) => [x+px, y+dir*py]);
  extrude(dir>0 ? pts : pts.slice().reverse(), 0.025, ram, z, K.root, 0.005);
}
const extrude = K.extrude;
blade(-2.2, upAt(-2.2, 0.35), 0.35, 0.17);
blade(-3.4, upAt(-3.4, -0.3), -0.3, 0.14);
blade(2.4, loAt(2.4, 0), 0, 0.17, -1);
blade(-3.3, loAt(-3.3, 0), 0, 0.15, -1);
blade(5.8, loAt(5.8, 0)-0.02, 0, 0.12, -1);
// formation lights and position lights
[-1,1].forEach(sd => {
  patch((u,v)=>fusA(u,v,sd), 5.6, 5.0, 0.86, 0.93, fusHint, lgtG, {off:0.004, th:0.006});
  const Wp = wings[(sd+1)/2];
  const p = Wp.pt(0.05, WT, 1);
  add(box(0.12, 0.05, 0.05, 0.01), sd>0 ? lgtG : lgtR, p[0]-0.06, p[1]-0.02, sd*(WT-0.03));
});
finG.forEach((g, i) => {
  const sd = i ? 1 : -1;
  fins[i].panel(0.36, 0.5, 2.02, 2.16, sd, lgtG, [0,0,sd], {off:0.004, th:0.006}, g);
  const p = fins[i].pt(0.95, FT, 1); add(box(0.08, 0.04, 0.04, 0.01), lamp, p[0]-0.02, FT, 0, g);
});

// ---------------- skin panels (RAM-coated panel patchwork) ----------------
const pick = () => skinT[Math.floor(rnd()*skinT.length)];
const UB=[0.03,0.2,0.37,0.53,0.68,0.82,0.96], LB=[1.04,1.22,1.42,1.62,1.82,1.97];
function fusExcl(xm, a0, a1){
  if(xm>7.3 || xm<-6.8) return true;
  if(a1 <= 1.0){
    if(xm>2.35 && xm<5.8 && a0<0.52) return true;
    if(xm>-0.9 && xm<=2.35 && a0<0.1) return true;
    if(xm>0.85 && xm<3.95 && a1>0.8) return true;
    if(xm>-4.65 && xm<=0.85 && a1>0.85) return true;
    if(xm>-3.4 && xm<-0.85 && a1<0.4) return true;        // sawtooth spine panel goes here
    if(xm>-5.5 && xm<-3.5 && a1<0.4) return true;         // engine access panels go here
  } else {
    if(xm>0.3 && xm<4.05 && a0<1.75) return true;
    if(xm>-4.65 && xm<=0.3 && a0<1.15) return true;
    if(xm<BX0+0.1 && xm>BX1-0.1 && a1>1.6) return true;
    if(xm<5.45 && xm>3.85 && a1>1.8) return true;
    if(xm<-0.4 && xm>-2.4 && a0<1.45) return true;
    if(xm<-2.55 && xm>-5.65 && a1>1.8) return true;        // engine-bay doors go here
  }
  return false;
}
[-1,1].forEach(sd => {
  const bands = [];
  for(let i=0;i<UB.length-1;i++) bands.push([UB[i], UB[i+1]]);
  for(let i=0;i<LB.length-1;i++) bands.push([LB[i], LB[i+1]]);
  bands.forEach(([a0,a1], bi) => {
    const st = 0.26, off = (bi%2)*0.13;
    for(let x=7.3+off; x>-6.8; x-=st){
      const x0 = x, x1 = x-st;
      if(fusExcl((x0+x1)/2, a0, a1)) continue;
      patch((u,v)=>fusA(u,v,sd), x0-0.025, Math.max(x1+0.025,-6.9), a0+0.012, a1-0.012, fusHint, pick(), {nu:3, nv:3});
    }
  });
});
// wing, stabilator and fin panels
wings.forEach((W, i) => {
  const sd = i ? 1 : -1, CB=[0.11,0.22,0.34,0.46,0.58,0.69,0.79];
  [1,-1].forEach(side => {
    for(let c=0;c<CB.length-1;c++){
      const n = 15, off = (c%2)*0.12;
      for(let k=0;k<n;k++){
        const v0 = 1.8 + off + k*0.24, v1 = Math.min(v0+0.24, 5.3); if(v0 >= 5.25) continue;
        if(side > 0 && CB[c] >= 0.22 && CB[c+1] <= 0.58 && ((v0 >= 2.2 && v1 <= 3.25) || (v0 >= 3.7 && v1 <= 4.55))) continue;
        W.panel(CB[c]+0.006, CB[c+1]-0.006, v0+0.02, v1-0.02, side, pick(), [0,side,0], {nu:3, nv:2});
      }
    }
    for(let k=0;k<5;k++){ const v0 = 1.76 + k*0.64; W.panel(0.81, 0.97, v0+0.03, v0+0.61, side, pick(), [0,side,0], {nu:3, nv:2}); }
  });
});
stabs.forEach((S, i) => {
  const CB=[0.16,0.32,0.48,0.64,0.8,0.96];
  [1,-1].forEach(side => { for(let c=0;c<CB.length-1;c++) for(let k=0;k<6;k++){
    const v0 = 1.22 + k*0.34; S.panel(CB[c]+0.008, CB[c+1]-0.008, v0+0.02, v0+0.32, side, pick(), [0,side,0], {nu:3, nv:2}); } });
});
fins.forEach((Fo, i) => {
  const CB=[0.1,0.3,0.5,0.68,0.72,0.97];
  [1,-1].forEach(side => { for(let c=0;c<CB.length-1;c++){ if(c===3) continue; for(let k=0;k<6;k++){
    const s0 = 0.28 + k*0.325; Fo.panel(CB[c]+0.008, CB[c+1]-0.008, s0+0.02, s0+0.305, side, pick(), [0,0,side], {nu:3, nv:2}, finG[i]); } } });
});
// sawtooth-edged access panels
function stud(fn, u, v, hint, s, mat){
  const e = 1e-3, p = new V3(...fn(u,v));
  const du = new V3(...fn(u+e,v)).sub(new V3(...fn(u-e,v))), dv = new V3(...fn(u,v+e)).sub(new V3(...fn(u,v-e)));
  const N = new V3().crossVectors(du, dv).normalize(); const hv = typeof hint==='function' ? hint(p) : new V3(...hint); if(N.dot(hv) < 0) N.negate();
  const T = du.clone().normalize(), B = new V3().crossVectors(N, T);
  const m = add(box(s, s, 0.012, 0.003), mat); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, B, N)); m.rotateZ(PI/4);
  m.position.copy(p).addScaledVector(N, 0.007); return m;
}
const topS = (x,z) => [x, upAt(x,z), z];
{ // dorsal spine panel behind the cockpit fairing
  const mat = skinT[1];
  patch(topS, -0.95, -3.35, -0.5, 0.5, [0,1,0], mat, {nu:4, nv:4});
  for(let k=0;k<10;k++){ const z = -0.45 + k*0.1; stud(topS, -0.95, z, [0,1,0], 0.07, mat); stud(topS, -3.35, z, [0,1,0], 0.07, mat); }
  for(let k=0;k<12;k++){ const x = -1.05 - k*0.2; stud(topS, x, 0.5, [0,1,0], 0.07, mat); stud(topS, x, -0.5, [0,1,0], 0.07, mat); }
}
[-1,1].forEach(sd => { // engine-bay doors under the aft fuselage
  const mat = skinT[3];
  patch(belly, -2.6, -5.6, sd*0.06, sd*0.72, [0,-1,0], mat, {nu:4, nv:3});
  for(let k=0;k<7;k++){ const z = sd*(0.1+k*0.095); stud(belly, -2.6, z, [0,-1,0], 0.075, mat); stud(belly, -5.6, z, [0,-1,0], 0.075, mat); }
  for(let k=0;k<4;k++) patch(belly, -2.95-k*0.72, -3.0-k*0.72, sd*0.12, sd*0.66, [0,-1,0], ram, {off:0.011, th:0.005, nu:2, nv:2});
});
{ // serrated rear edge of the canopy frame
  for(let k=0;k<11;k++){ const z = -0.36 + k*0.072; stud(topS, 2.38, z, [0,1,0], 0.06, ram); }
}
// ---------------- team-colour markings ----------------
[-1,1].forEach(sd => {
  for(let x=6.6; x>-6.2; x-=0.68){
    patch((u,v)=>fusA(u,v,sd), x, x-0.54, 0.6, 0.73, fusHint, team, {off:0.011, th:0.006, nu:3, nv:3});
  }
});
fins.forEach((Fo, i) => [1,-1].forEach(side => Fo.panel(0.03, 0.98, 1.38, 1.62, side, team, [0,0,side], {off:0.011, th:0.006, nu:4, nv:2}, finG[i])));
wings.forEach((W, i) => [1,-1].forEach(side => W.panel(0.03, 0.8, 4.85, 5.2, side, team, [0,side,0], {off:0.011, th:0.006, nu:4, nv:2})));

// ---------------- extra fittings ----------------
{ // nozzle shroud tiles and aft actuator fairings
  for(let i=0;i<15;i++){
    const a = (i+0.5)/15*PI*2, g = group(-6.95, 1.9, 0); g.rotation.x = a;
    add(box(0.15, 0.02, 0.2, 0.006), skinT[i%2 ? 4 : 0], 0, 0.615, 0, g);
    add(box(0.32, 0.04, 0.06, 0.01), nozO, -0.22, 0.555, 0, g);
  }
}
[-1,1].forEach(sd => { // engine access panels on the aft upper body
  const mat = skinT[2];
  patch(topS, -3.6, -5.4, sd*0.2, sd*0.75, [0,1,0], mat, {nu:4, nv:3});
  for(let k=0;k<6;k++){ const z = sd*(0.25+k*0.09); stud(topS, -3.6, z, [0,1,0], 0.065, mat); stud(topS, -5.4, z, [0,1,0], 0.065, mat); }
  for(let k=0;k<9;k++){ const x = -3.7 - k*0.2; stud(topS, x, sd*0.2, [0,1,0], 0.065, mat); stud(topS, x, sd*0.75, [0,1,0], 0.065, mat); }
  // bay stringers and plumbing
  [0.32, 0.8].forEach(z => patch(belly, BX0-0.12, BX1+0.12, sd*(z-0.03), sd*(z+0.03), [0,-1,0], ribM, {off:0.013, th:0.03, nu:4, nv:2}));
  [0.26, 0.9].forEach(z => rod([BX0-0.15, loAt(0, z)+0.0, sd*z], [BX1+0.15, loAt(0, z)+0.0, sd*z], 0.018, dark));
  // sway braces on the bomb rack
  const xm = (BX0+BX1)/2 + 0.05;
  [-0.3,0.3].forEach(dx => [-1,1].forEach(dz => rod([xm+dx, 1.16, sd*0.58+dz*0.08], [xm+dx, 1.19, sd*0.58+dz*0.2], 0.018, steel)));
  // main gear extras
  add(box(0.16, 0.14, 0.12, 0.02), white, -1.36, 1.5, sd*1.62);                      // uplock fitting
  rod([-1.36,1.45,sd*1.66],[-1.44,0.75,sd*1.77], 0.012, dark);                        // hydraulic line
  add(box(0.06, 0.2, 0.06, 0.01), white, -1.3, 0.9, sd*1.7);                          // shock strut fitting
  // anti-collision and IFF bits
  const ib = add(new THREE.SphereGeometry(0.06, 10, 6, 0, PI*2, 0, PI/2), ram, 2.9, loAt(2.9, sd*0.15), sd*0.15); ib.rotation.x = PI;
});
{
  const ac = add(new THREE.SphereGeometry(0.05, 10, 6, 0, PI*2, 0, PI/2), lgtR, -1.0, upAt(-1.0, 0.0)+0.0, 0);
  const ac2 = add(new THREE.SphereGeometry(0.05, 10, 6, 0, PI*2, 0, PI/2), lgtR, -2.5, loAt(-2.5, 0.0), 0); ac2.rotation.x = PI;
  rod([-6.0, loAt(-6.0, 0.3)+0.03, 0.3], [-6.15, loAt(-6.0, 0.3)-0.12, 0.3], 0.015, ram);       // fuel vent mast
  rod([-6.0, loAt(-6.0, -0.3)+0.03, -0.3], [-6.15, loAt(-6.0, -0.3)-0.12, -0.3], 0.015, ram);
}
finG.forEach((g, i) => { const p = fins[i].pt(0.5, FT, 1); add(box(1.0, 0.04, 0.07, 0.012), ram, p[0]+0.05, FT, 0, g); });

// sawtooth edges around bay openings, wells and wing access panels
[-1,1].forEach(sd => {
  for(let k=0;k<8;k++){ const z = sd*(0.19+k*0.105); stud(belly, BX0+0.02, z, [0,-1,0], 0.075, skin); stud(belly, BX1-0.02, z, [0,-1,0], 0.075, skin); }
  for(let k=0;k<3;k++){ const z = sd*(0.05+k*0.09); stud(belly, 5.37, z, [0,-1,0], 0.07, skin); stud(belly, 3.93, z, [0,-1,0], 0.07, skin); }
  for(let k=0;k<4;k++){ const a = 1.18+k*0.08; stud((x,aa)=>fusA(x,aa,sd), -0.48, a, fusHint, 0.07, skin); stud((x,aa)=>fusA(x,aa,sd), -2.32, a, fusHint, 0.07, skin); }
  // equipment in the bay roof
  const xm = (BX0+BX1)/2;
  [[1.2,0.3],[-1.6,0.3],[1.2,0.82],[-1.6,0.82]].forEach(([x,z]) => add(box(0.3, 0.1, 0.16, 0.02), ribM, x, loAt(x, z)-0.02, sd*z));
});
wings.forEach((W, i) => {
  const fn = (u,v) => W.pt(u,v,1), mat = skinT[1], sd = i ? 1 : -1;
  [[2.22,3.23],[3.72,4.53]].forEach(([v0,v1]) => {
    W.panel(0.225, 0.575, v0, v1, 1, mat, [0,1,0], {nu:4, nv:4});
    const nv = Math.round((v1-v0)/0.1);
    for(let k=0;k<=nv;k++){ const v = v0 + (v1-v0)*k/nv; stud(fn, 0.225, v, [0,1,0], 0.06, mat); stud(fn, 0.575, v, [0,1,0], 0.06, mat); }
    for(let k=1;k<5;k++){ const u = 0.225 + 0.35*k/5; stud(fn, u, v0, [0,1,0], 0.06, mat); stud(fn, u, v1, [0,1,0], 0.06, mat); }
  });
});

// small fittings: engine-door hinges, vents, tail lights, canopy handles
[-1,1].forEach(sd => {
  [-2.9,-3.6,-4.4,-5.2].forEach(x => add(box(0.12, 0.04, 0.05, 0.01), ram, x, loAt(x, 0.06)-0.005, sd*0.06));
  [-4.75,-5.15].forEach(x => { const A = fusA(x, 0.36, sd); const v = add(box(0.24, 0.035, 0.1, 0.01), dark, A[0], A[1]+0.008, A[2]); v.rotation.x = sd*-0.2; });
  add(new THREE.SphereGeometry(0.03, 8, 6), lamp, -7.6, 1.9, sd*1.0);
  const C = fusA(3.3, 0.62, sd); add(box(0.14, 0.03, 0.05, 0.008), yel, C[0], C[1]+0.012, C[2]);
  add(box(0.09, 0.07, 0.1, 0.01), white, -1.33, 0.43, sd*1.74);                    // main-gear tow lug
});
[-1.3,-2.1,-2.9].forEach(x => add(box(0.06, 0.03, 0.18, 0.01), ram, x, upAt(x, 0)+0.02, 0));   // spine access latches
add(box(0.08, 0.06, 0.1, 0.01), white, 4.52, 0.4, 0);                                      // nose-gear tow fitting

// panels on the intake duct cheeks (outer wall and top shelf)
ducts.forEach(({sd, outer}) => {
  const P = (u, i) => { const k = clamp(Math.floor(u), 0, outer.length-2), f = u-k; const a = outer[k][i], b = outer[k+1][i]; return [lerp(a[0],b[0],f), lerp(a[1],b[1],f), lerp(a[2],b[2],f)]; };
  const seg = (i0, i1) => (u, v) => { const a = P(u, i0), b = P(u, i1); return [lerp(a[0],b[0],v), lerp(a[1],b[1],v), lerp(a[2],b[2],v)]; };
  const side = seg(7, 8), shelf = seg(3, 4);
  const US = [0.15, 0.6, 1.05, 1.5, 2.0, 2.5, 3.0, 3.5];
  for(let i=0;i<US.length-1;i++){
    [[0.04,0.34],[0.36,0.66],[0.68,0.96]].forEach(([v0,v1], j) => {
      const sh = (j%2)*0.2; if(US[i]+sh >= 3.5) return;
      patch(side, US[i]+0.03+sh, Math.min(US[i+1]+sh, 3.5)-0.03, v0, v1, [0,0,sd], pick(), {nu:3, nv:3});
    });
    [[0.08,0.5],[0.52,0.92]].forEach(([v0,v1]) => patch(shelf, US[i]+0.03, US[i+1]-0.03, v0, v1, [0,1,0], pick(), {nu:3, nv:2}));
  }
});
}});
