// Mikoyan MiG-31BM "Foxhound" — long-range two-seat interceptor, parked, gear down.
// +X nose, +Y up, +Z starboard. Units: metres (length 22.69, span 13.46, height 6.15).
registerVehicle({ id:'mig31bm', name:'MiG-31BM Foxhound', nation:'Russia', role:'Long-range supersonic interceptor', build(K){
const {THREE, add, box, cyl, plate, extrude, paint, M, mats} = K;
const PI = Math.PI, TAU = 2*PI;
const SM = {flatShading:false};

// ---------- materials ----------
const grey   = paint(0xa8adaf, SM);          // Russian light grey
const greyA  = paint(0xa0a5a7, SM);          // darker access-panel tone
const greyB  = paint(0xb1b5b6, SM);          // lighter panel tone
const radM   = paint(0xc9cbc5, SM);          // radome
const dielec = paint(0x5f6669, SM);          // dark dielectric panels / antenna caps
const gearM  = paint(0xb0b5b5, SM);          // gear legs and doors
const hubM   = M(0x3f7d4c, SM);              // Russian green wheel hubs
const chrome = M(0xc4c6c4, {roughness:.25, metalness:.7, flatShading:false});
const metal  = M(0x626263, {roughness:.4, metalness:.6, flatShading:false});
const metalD = M(0x403e3d, {roughness:.5, metalness:.5, flatShading:false});
const soot   = M(0x2a2725, SM);
const dk     = M(0x1c1e1f, SM);
const glass  = M(0x2a556c, {roughness:.15, metalness:.35, flatShading:false});
const rub    = M(0x1a1a1a, SM);
const missW  = paint(0xdcddd7, SM);          // missile bodies
const missG  = paint(0x8f9597, SM);
const team   = mats.team;
const lampW  = mats.lamp, red = M(0xc8322a), grn = M(0x2f9e4c);
const steel  = mats.steel;

const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
const UP = V3(0,1,0);

// ---------- rounded-rectangle sections, lofted along X ----------
function secSegs(p){
  const hw=p.hw, ht=p.ht, hb=p.hb;
  const rT=Math.max(1e-4,Math.min(p.rt,hw,ht)), rB=Math.max(1e-4,Math.min(p.rb,hw,hb));
  const s=[
    {L:[hw,0, hw,ht-rT]},
    {A:[hw-rT,ht-rT,rT,0]},
    {L:[hw-rT,ht, -(hw-rT),ht]},
    {A:[-(hw-rT),ht-rT,rT,PI/2]},
    {L:[-hw,ht-rT, -hw,-(hb-rB)]},
    {A:[-(hw-rB),-(hb-rB),rB,PI]},
    {L:[-(hw-rB),-hb, hw-rB,-hb]},
    {A:[hw-rB,-(hb-rB),rB,1.5*PI]},
    {L:[hw,-(hb-rB), hw,0]}];
  s.forEach(q => q.len = q.L ? Math.hypot(q.L[2]-q.L[0], q.L[3]-q.L[1]) : q.A[2]*PI/2);
  s.tot = s.reduce((a,q)=>a+q.len,0);
  return s;
}
function rrSec(p, t){
  const segs=secSegs(p);
  let d=(((t/TAU)%1)+1)%1*segs.tot;
  for(let i=0;i<segs.length;i++){
    const q=segs[i];
    if(d<=q.len || i===segs.length-1){
      const f=q.len>0?Math.min(1,d/q.len):0; let z,y;
      if(q.L){ z=q.L[0]+(q.L[2]-q.L[0])*f; y=q.L[1]+(q.L[3]-q.L[1])*f; }
      else { const a=q.A[3]+f*PI/2; z=q.A[0]+q.A[2]*Math.cos(a); y=q.A[1]+q.A[2]*Math.sin(a); }
      return [p.zc+z, p.yc+y];
    }
    d-=q.len;
  }
}
function makeBody(keys, def){
  keys = keys.map(k=>Object.assign({zc:0,yc:2.5,hw:.5,ht:.5,hb:.5,rt:.5,rb:.5}, def, k)).sort((a,b)=>a.x-b.x);
  const n=keys.length;
  const H=(x,k)=>{
    if(x<=keys[0].x) return keys[0][k];
    if(x>=keys[n-1].x) return keys[n-1][k];
    let i=0; while(keys[i+1].x<x) i++;
    const a=keys[i], b=keys[i+1], h=b.x-a.x, u=(x-a.x)/h;
    const tg=j=> j===0 ? (keys[1][k]-keys[0][k])/(keys[1].x-keys[0].x)
              : j===n-1 ? (keys[n-1][k]-keys[n-2][k])/(keys[n-1].x-keys[n-2].x)
              : (keys[j+1][k]-keys[j-1][k])/(keys[j+1].x-keys[j-1].x);
    const m0=tg(i)*h, m1=tg(i+1)*h, u2=u*u, u3=u2*u;
    return (2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b[k]+(u3-u2)*m1;
  };
  const S={x0:keys[0].x, x1:keys[n-1].x};
  S.prm = x=>({zc:H(x,'zc'),yc:H(x,'yc'),hw:H(x,'hw'),ht:H(x,'ht'),hb:H(x,'hb'),rt:H(x,'rt'),rb:H(x,'rb')});
  S.P = (x,t,sg=1)=>{ const [z,y]=rrSec(S.prm(x),t); return V3(x,y,z*sg); };
  S.A = (x,sg=1)=>{ const p=S.prm(x); return V3(x,p.yc,p.zc*sg); };
  S.N = (x,t,sg=1)=>{
    const e=1e-3, p=S.P(x,t,sg);
    const dx=S.P(x+e,t,sg).sub(S.P(x-e,t,sg)), dt=S.P(x,t+e,sg).sub(S.P(x,t-e,sg));
    const nn=dx.cross(dt).normalize(); if(nn.dot(p.clone().sub(S.A(x,sg)))<0) nn.negate(); return nn;
  };
  // t on the outboard (+z) half of the section at height y
  S.tY = (x,y)=>{
    const p=S.prm(x), s=secSegs(p);
    let lo=-(s[8].len+s[7].len+s[6].len/2)/s.tot*TAU, hi=(s[0].len+s[1].len+s[2].len/2)/s.tot*TAU;
    for(let k=0;k<40;k++){ const m=(lo+hi)/2; if(rrSec(p,m)[1]<y) lo=m; else hi=m; }
    return (lo+hi)/2;
  };
  // t on the top (dir=1) or bottom (dir=-1) half at lateral offset z (relative to zc, +outboard)
  S.tZ = (x,z,dir=1)=>{
    const p=S.prm(x), s=secSegs(p);
    const tTop=(s[0].len+s[1].len+s[2].len/2)/s.tot*TAU, tBot=TAU-(s[8].len+s[7].len+s[6].len/2)/s.tot*TAU;
    let lo, hi;
    if(dir>0){ lo=0; hi=tTop; } else { lo=TAU; hi=tBot; }
    for(let k=0;k<40;k++){ const m=(lo+hi)/2; if(rrSec(p,m)[0]-p.zc>z) lo=m; else hi=m; }
    return (lo+hi)/2;
  };
  return S;
}

// build an indexed mesh, orienting each triangle away from its axis points (or along a given dir)
function mkMesh(pos, ax, tris, mat, inward=false){
  const arr=new Float32Array(pos.length*3), uv=new Float32Array(pos.length*2);
  pos.forEach((p,i)=>{ arr[i*3]=p.x; arr[i*3+1]=p.y; arr[i*3+2]=p.z; uv[i*2]=p.x*0.5; uv[i*2+1]=(p.y+p.z)*0.5; });
  const ind=[];
  for(const t of tris){
    const [a,b,c,dir]=t, A=pos[a], B=pos[b], C=pos[c];
    const n=B.clone().sub(A).cross(C.clone().sub(A));
    let ref = dir ? dir.clone() : A.clone().add(B).add(C).sub(ax[a]).sub(ax[b]).sub(ax[c]);
    if(inward && !dir) ref.negate();
    if(n.dot(ref)<0) ind.push(a,c,b); else ind.push(a,b,c);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr,3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv,2));
  g.setIndex(ind); g.computeVertexNormals();
  return add(g, mat);
}
function loft(S, x0, x1, nx, nt, mat, o={}){
  const sg=o.sg||1, caps=o.caps||[true,true], pos=[], ax=[], tris=[];
  for(let i=0;i<=nx;i++){ const x=x0+(x1-x0)*i/nx; const A=S.A(x,sg);
    for(let j=0;j<nt;j++){ pos.push(S.P(x,TAU*j/nt,sg)); ax.push(A); } }
  for(let i=0;i<nx;i++) for(let j=0;j<nt;j++){
    const a=i*nt+j, b=i*nt+(j+1)%nt, c=a+nt, d=b+nt; tris.push([a,c,b],[b,c,d]); }
  [[0,x0,-1],[nx,x1,1]].forEach(([ri,x,s],k)=>{
    if(!caps[k]) return;
    const base=pos.length, cen=S.A(x,sg); pos.push(cen); ax.push(cen);
    for(let j=0;j<nt;j++){ pos.push(pos[ri*nt+j].clone()); ax.push(cen); }
    for(let j=0;j<nt;j++) tris.push([base, base+1+j, base+1+(j+1)%nt, V3(s,0,0)]);
  });
  return mkMesh(pos, ax, tris, mat, o.inward);
}
// curved panel on a body surface between x0..x1 and t0..t1, lifted by off along the normal
function patch(S, x0, x1, t0, t1, off, mat, sg=1, nx=5, nt=5){
  const pos=[], ax=[], tris=[], nrm=[];
  for(let i=0;i<=nx;i++) for(let j=0;j<=nt;j++){
    const x=x0+(x1-x0)*i/nx, t=t0+(t1-t0)*j/nt, nn=S.N(x,t,sg);
    pos.push(S.P(x,t,sg).addScaledVector(nn,off)); ax.push(null); nrm.push(nn);
  }
  for(let i=0;i<nx;i++) for(let j=0;j<nt;j++){
    const a=i*(nt+1)+j, b=a+1, c=a+nt+1, d=c+1;
    const dir=nrm[a].clone().add(nrm[d]);
    tris.push([a,c,b,dir],[b,c,d,dir]);
  }
  return mkMesh(pos, ax, tris, mat);
}

// ---------- lifting surfaces (NACA-style thickness), lofted root -> tip ----------
const yt = s => 5*(0.2969*Math.sqrt(s)-0.126*s-0.3516*s*s+0.2843*s*s*s-0.1036*s*s*s*s);
function foilDef(R, T, up=UP, sg=1){
  const L0=V3(...R.le), L1=V3(...T.le), span=L1.clone().sub(L0), cd=V3(-1,0,0);
  const N=cd.clone().cross(span).normalize(); if(N.dot(up)<0) N.negate();
  const F={R,T,N,span,sg};
  const mz=v=>{ v.z*=sg; return v; };
  F.A0=(f,s)=>{ const le=L0.clone().lerp(L1,f), c=R.c+(T.c-R.c)*f; return le.addScaledVector(cd,c*s); };
  F.th=f=>R.th+(T.th-R.th)*f;
  F.c=f=>R.c+(T.c-R.c)*f;
  F.P0=(f,s,side,inf=0)=>F.A0(f,s).addScaledVector(N, side*(F.th(f)*yt(Math.max(0,Math.min(1,s)))+inf));
  F.P=(f,s,side,inf=0)=>mz(F.P0(f,s,side,inf));
  F.A=(f,s)=>mz(F.A0(f,s));
  F.N=(f,s,side)=>{
    const e=1e-3, s0=Math.min(Math.max(s,0.004),0.996);
    const df=F.P0(Math.min(f+e,1),s0,side).sub(F.P0(Math.max(f-e,0),s0,side));
    const ds=F.P0(f,s0+e,side).sub(F.P0(f,s0-e,side));
    const nn=df.cross(ds).normalize(); if(nn.dot(N)*side<0) nn.negate(); return mz(nn);
  };
  return F;
}
function foil(F, mat, o={}){
  const ns=o.ns||8, nc=o.nc||14, f0=o.f0??0, f1=o.f1??1, inf=o.inf||0, sg=F.sg;
  const cd=V3(-1,0,0), sk=[]; for(let k=0;k<=nc;k++) sk.push((1-Math.cos(PI*k/nc))/2);
  const ring=[]; for(let k=nc;k>=0;k--) ring.push([sk[k],1,k]); for(let k=1;k<nc;k++) ring.push([sk[k],-1,k]);
  const nr=ring.length, pos=[], ax=[], tris=[];
  for(let i=0;i<=ns;i++){
    const f=f0+(f1-f0)*i/ns;
    for(const [s,side,k] of ring){
      let p;
      if(k===0) p=F.A0(f,0).addScaledVector(cd,-inf*1.3);
      else if(k===nc) p=F.A0(f,1).addScaledVector(cd,inf*1.3);
      else p=F.P0(f,s,side,inf);
      p.z*=sg; pos.push(p); const a=F.A0(f,s); a.z*=sg; ax.push(a);
    }
  }
  for(let i=0;i<ns;i++) for(let j=0;j<nr;j++){
    const a=i*nr+j, b=i*nr+(j+1)%nr, c=a+nr, d=b+nr; tris.push([a,c,b],[b,c,d]); }
  const sd=F.span.clone().normalize(); sd.z*=sg;
  [[0,f0,-1],[ns,f1,1]].forEach(([ri,f,s])=>{
    const base=pos.length, cen=F.A(f,0.5); pos.push(cen); ax.push(cen);
    for(let j=0;j<nr;j++){ pos.push(pos[ri*nr+j].clone()); ax.push(cen); }
    for(let j=0;j<nr;j++) tris.push([base, base+1+j, base+1+(j+1)%nr, sd.clone().multiplyScalar(s)]);
  });
  return mkMesh(pos, ax, tris, mat);
}

// ---------- small oriented helpers ----------
const _m4=new THREE.Matrix4();
function orientTo(mesh, xa, ya){
  xa=xa.clone().normalize(); const za=new THREE.Vector3().crossVectors(xa,ya).normalize();
  ya=new THREE.Vector3().crossVectors(za,xa); _m4.makeBasis(xa,ya,za); mesh.quaternion.setFromRotationMatrix(_m4);
}
// box from p1 to p2, thickness h along n, width w; emb = fraction sunk into the surface
function strip(p1, p2, n, w, h, mat, emb=0.4){
  const L=p1.distanceTo(p2), g=box(L, h, w, Math.min(0.012, h*0.3, w*0.3));
  const c=p1.clone().add(p2).multiplyScalar(0.5).addScaledVector(n, h*(0.5-emb));
  const m=add(g, mat, c.x, c.y, c.z); orientTo(m, p2.clone().sub(p1), n); return m;
}
// cylinder standing on point p along n
function stud(p, n, r, h, mat, seg=8, emb=0.3){
  const c=p.clone().addScaledVector(n, h*(0.5-emb));
  const m=add(cyl(r,r,h,seg), mat, c.x, c.y, c.z); m.quaternion.setFromUnitVectors(UP, n.clone().normalize()); return m;
}
// cylinder between two points
function rod(p1, p2, r, mat, seg=8, r2){
  const L=p1.distanceTo(p2), c=p1.clone().add(p2).multiplyScalar(0.5);
  const m=add(cyl(r2??r, r, L, seg), mat, c.x, c.y, c.z); m.quaternion.setFromUnitVectors(UP, p2.clone().sub(p1).normalize()); return m;
}
const alongX = g => { g.rotateZ(-PI/2); return g; };   // cylinder axis -> +X (top toward +X)
const alongZ = g => { g.rotateX(PI/2); return g; };    // cylinder axis -> Z

// =====================================================================
// AIRFRAME
// =====================================================================
const CB = makeBody([
  {x:-9.3, yc:2.78, hw:.26, ht:.30, hb:.40, rt:.26, rb:.26},
  {x:-6.0, yc:2.55, hw:.70, ht:.55, hb:.80, rt:.50, rb:.35},
  {x:-2.0, yc:2.52, hw:.80, ht:.62, hb:.80, rt:.55, rb:.30},
  {x: 2.0, yc:2.53, hw:.82, ht:.68, hb:.80, rt:.60, rb:.35},
  {x: 4.6, yc:2.55, hw:.82, ht:.70, hb:.78, rt:.62, rb:.45},
  {x: 6.4, yc:2.55, hw:.77, ht:.71, hb:.74, rt:.66, rb:.60},
  {x: 7.6, yc:2.55, hw:.70, ht:.70, hb:.70, rt:.70, rb:.70},
]);
loft(CB, -9.3, 7.6, 70, 48, grey);

// radome (ogive) + pitot
const rK=[]; [0,.12,.25,.38,.5,.62,.72,.81,.88,.94,.98,1].forEach(u=>{
  const r=Math.max(.025, .70*Math.pow(Math.max(0,1-Math.pow(u,1.6)),.75));
  rK.push({x:7.6+u*3.02, yc:2.55, hw:r, ht:r, hb:r, rt:r, rb:r}); });
const RD = makeBody(rK);
loft(RD, 7.6, 10.62, 36, 40, radM);

const DU = makeBody([
  {x:-9.75, zc:.86, yc:2.40, hw:.73, ht:.73, hb:.73, rt:.73, rb:.73},
  {x:-8.0,  zc:.90, yc:2.42, hw:.76, ht:.72, hb:.74, rt:.70, rb:.70},
  {x:-6.0,  zc:1.06,yc:2.40, hw:.74, ht:.72, hb:.76, rt:.52, rb:.55},
  {x:-3.0,  zc:1.30,yc:2.36, hw:.66, ht:.74, hb:.78, rt:.30, rb:.32},
  {x: 0.5,  zc:1.44,yc:2.32, hw:.60, ht:.78, hb:.80, rt:.18, rb:.20},
  {x: 3.65, zc:1.48,yc:2.31, hw:.58, ht:.79, hb:.81, rt:.12, rb:.14},
]);
const SP = makeBody([
  {x:-9.9, yc:2.92, hw:.12, ht:.12, hb:.12, rt:.12, rb:.12},
  {x:-8.6, yc:2.98, hw:.32, ht:.24, hb:.24, rt:.24, rb:.20},
  {x:-3.0, yc:3.00, hw:.36, ht:.26, hb:.30, rt:.26, rb:.20},
  {x: 2.0, yc:3.00, hw:.42, ht:.38, hb:.30, rt:.36, rb:.20},
  {x: 3.6, yc:3.00, hw:.50, ht:.54, hb:.30, rt:.46, rb:.20},
  {x: 4.3, yc:3.00, hw:.52, ht:.57, hb:.30, rt:.48, rb:.20},
]);
loft(SP, -9.9, 4.3, 50, 32, grey);
const CG = makeBody([
  {x:3.85, yc:3.0, hw:.53, ht:.585, hb:.3, rt:.46, rb:.2},
  {x:4.9,  yc:3.0, hw:.56, ht:.62,  hb:.3, rt:.48, rb:.2},
  {x:6.15, yc:3.0, hw:.55, ht:.60,  hb:.3, rt:.47, rb:.2},
  {x:6.6,  yc:3.0, hw:.48, ht:.46,  hb:.3, rt:.40, rb:.2},
  {x:7.15, yc:3.0, hw:.34, ht:.10,  hb:.3, rt:.10, rb:.2},
]);
loft(CG, 3.85, 7.15, 30, 36, glass);

// upper deck between the intake trunks
plate([[3.0,0],[2.6,.9],[1.0,1.25],[-6.5,1.15],[-8.8,.55],[-9.4,0],[-8.8,-.55],[-6.5,-1.15],[1.0,-1.25],[2.6,-.9]], 2.6, 3.08, grey, undefined, .05);

// wing / tail definitions (right side; sg mirrors)
const WING = sg=>foilDef({le:[1.0,2.98,1.6], c:6.6, th:.26}, {le:[-3.46,2.53,6.73], c:1.75, th:.07}, UP, sg);
const FIN  = sg=>foilDef({le:[-5.3,2.92,1.22], c:4.3, th:.24}, {le:[-8.25,6.15,1.66], c:1.45, th:.07}, V3(0,0,1), sg);
const STAB = sg=>foilDef({le:[-7.1,2.38,1.45], c:3.2, th:.20}, {le:[-10.02,2.30,4.37], c:1.0, th:.055}, UP, sg);
const VEN  = sg=>foilDef({le:[-6.9,1.85,1.12], c:2.0, th:.10}, {le:[-8.4,1.05,1.32], c:1.1, th:.04}, V3(0,0,1), sg);

for(const sg of [1,-1]){
  loft(DU, -9.75, 3.65, 64, 48, grey, {sg});
  foil(WING(sg), grey, {ns:10});
  foil(FIN(sg), grey, {ns:8});
  foil(STAB(sg), grey, {ns:6});
  foil(VEN(sg), grey, {ns:4, nc:10});
}
// LERX strakes on the intake tops
for(const sg of [1,-1]) plate([[2.5,1.96*sg],[0.9,2.28*sg],[0.35,2.28*sg],[0.35,1.9*sg]], 3.02, 3.10, grey, undefined, .02);

// =====================================================================
// INTAKES (raked box intakes with splitter plates)
// =====================================================================
for(const sg of [1,-1]){
  const zo=2.06, zi=0.90, zc=1.48;
  // outer wall and splitter (inner wall) with raked fronts (lower lip forward)
  extrude([[3.55,1.50],[4.50,1.50],[3.85,3.10],[3.55,3.10]], .06, grey, (zo-.03)*sg);
  extrude([[3.55,1.50],[4.62,1.50],[3.97,3.10],[3.55,3.10]], .05, grey, (zi+.025)*sg);
  add(box(.95,.06,1.16,.02), grey, 4.03, 1.53, zc*sg);               // lower lip
  add(box(.30,.06,1.16,.02), grey, 3.70, 3.07, zc*sg);               // upper lip
  add(box(.03,1.50,1.05,0), dk, 3.645, 2.30, zc*sg);                 // dark throat
  // variable ramp panels under the top lip
  const r1=add(box(.5,.03,1.0,.01), metalD, 3.73, 2.86, zc*sg); r1.rotation.z=1.0;
  const r2=add(box(.36,.03,1.0,.01), metalD, 3.70, 2.47, zc*sg); r2.rotation.z=-0.35;
  // splitter stand-off struts
  for(const x of [3.75,4.05,4.35]) add(box(.08,.05,.12,.01), grey, x, 1.75+(4.5-x)*0.25, .86*sg);
}

// =====================================================================
// CANOPY FRAMES
// =====================================================================
function arcOn(S, x, t0, t1, n, w, h, mat, sg=1, off=0.004){
  for(let i=0;i<n;i++){
    const ta=t0+(t1-t0)*i/n, tb=t0+(t1-t0)*(i+1)/n;
    const pa=S.P(x,ta,sg).addScaledVector(S.N(x,ta,sg),off), pb=S.P(x,tb,sg).addScaledVector(S.N(x,tb,sg),off);
    strip(pa, pb, S.N(x,(ta+tb)/2,sg), w, h, mat, 0.3);
  }
}
function lineOn(S, x0, x1, t, n, w, h, mat, sg=1, off=0.004){
  for(let i=0;i<n;i++){
    const xa=x0+(x1-x0)*i/n, xb=x0+(x1-x0)*(i+1)/n;
    const pa=S.P(xa,t,sg).addScaledVector(S.N(xa,t,sg),off), pb=S.P(xb,t,sg).addScaledVector(S.N(xb,t,sg),off);
    strip(pa, pb, S.N((xa+xb)/2,t,sg), w, h, mat, 0.3);
  }
}
const fastM = paint(0x8d9294, SM);
const dot  = (p,n,r=.016) => stud(p, n, r, .014, fastM, 6, .45);
const topOf = (S,x) => S.P(x, S.tZ(x,0,1)), botOf = (S,x) => S.P(x, S.tZ(x,0,-1));
{
  // canopy meets fuselage around y≈3.12; frame arcs run from the sill to the top centre on each side
  const tLo = x => CG.tY(x, 3.13), tTop = x => CG.tZ(x, 0, 1);
  for(const sg of [1,-1]){
    for(const x of [6.48, 5.02, 4.88, 3.92]) arcOn(CG, x, tLo(x), tTop(x), 5, .07, .035, grey, sg);
    lineOn(CG, 6.48, 7.02, 0.95, 3, .05, .03, grey, sg);                 // windscreen side posts
    lineOn(CG, 3.92, 7.0, tLo(5.5)+0.03, 8, .06, .03, grey, sg);         // sill rails
    patch(CG, 3.92, 4.88, 1.05, tTop(4.4), .006, grey, sg, 6, 3);        // rear (WSO) canopy metal roof
    for(let i=0;i<12;i++){ const x=4.0+i*.25, t=tLo(5.5)+0.03; dot(CG.P(x,t,sg).addScaledVector(CG.N(x,t,sg),.02), CG.N(x,t,sg), .012); }
  }
  lineOn(CG, 5.02, 6.48, tTop(5.7), 4, .035, .025, grey);              // front canopy centre bar
  const per=topOf(CG,5.45); add(box(.16,.07,.07,.015), grey, per.x, per.y+.03, 0);   // periscope fairing
}

// =====================================================================
// ENGINE NOZZLES (D30-F6)
// =====================================================================
for(const sg of [1,-1]){
  const zc=.86*sg, yc=2.40, x0=-9.72, x1=-11.30;
  const NO = makeBody([{x:x1, zc:.86, yc, hw:.70,ht:.70,hb:.70,rt:.70,rb:.70},{x:-10.3, zc:.86, yc, hw:.725,ht:.725,hb:.725,rt:.725,rb:.725},{x:x0, zc:.86, yc, hw:.735,ht:.735,hb:.735,rt:.735,rb:.735}]);
  loft(NO, x1, x0, 12, 40, metal, {sg, caps:[false,false]});
  const NI = makeBody([{x:x1, zc:.86, yc, hw:.645,ht:.645,hb:.645,rt:.645,rb:.645},{x:x0, zc:.86, yc, hw:.66,ht:.66,hb:.66,rt:.66,rb:.66}]);
  loft(NI, x1, x0+.02, 8, 40, soot, {sg, caps:[false,false], inward:true});
  const lip = new THREE.RingGeometry(.645, .70, 40); lip.rotateY(-PI/2);
  add(lip, metalD, x1, yc, zc);
  // afterburner face, flame holder rings and centre cone
  add(alongX(cyl(.65,.65,.04,32)), dk, -10.35, yc, zc);
  for(const r of [.22,.42,.58]){ const tr=new THREE.TorusGeometry(r,.022,6,32); tr.rotateY(PI/2); add(tr, metalD, -10.37, yc, zc); }
  for(let i=0;i<8;i++){ const a=i/8*TAU; const s=add(box(.02,.38,.03,0), metalD, -10.37, yc+Math.cos(a)*.4, zc+Math.sin(a)*.4); s.rotation.x=-a; }
  add(alongX(cyl(.02,.16,.35,16)), metalD, -10.54, yc, zc);
}

// =====================================================================
// LANDING GEAR
// =====================================================================
function wheel(c, r, w, sg){
  // tyre: core + rounded shoulders + tread grooves
  add(alongZ(cyl(r,r,w*0.72,32)), rub, c.x, c.y, c.z);
  for(const s of [-1,1]){
    const tr=new THREE.TorusGeometry(r-w*0.14, w*0.14, 8, 32); add(tr, rub, c.x, c.y, c.z+s*w*0.36);
    const gr=new THREE.TorusGeometry(r-0.011, 0.008, 4, 40); add(gr, dk, c.x, c.y, c.z+s*w*0.14);
  }
  // hub, brake drum, cap and bolts on the outboard face
  add(alongZ(cyl(r*0.56,r*0.56,w*1.02,20)), hubM, c.x, c.y, c.z);
  add(alongZ(cyl(r*0.22,r*0.22,w*1.12,12)), hubM, c.x, c.y, c.z);
  add(alongZ(cyl(r*0.10,r*0.10,w*1.2,8)), steel, c.x, c.y, c.z);
  for(let i=0;i<8;i++){ const a=i/8*TAU; for(const s of [-1,1]) add(alongZ(cyl(.016,.016,w*1.08,6)), steel, c.x+Math.cos(a)*r*0.38, c.y+Math.sin(a)*r*0.38, c.z+s*0.004); }
}
// --- main gear: staggered twin wheels on a short bogie under each intake trunk
for(const sg of [1,-1]){
  const lx=-2.02, lz=1.77*sg, R=.475;
  const w1=V3(-1.70,R,1.56*sg), w2=V3(-2.34,R,1.98*sg);
  rod(V3(lx,1.70,lz), V3(lx,.70,lz), .10, gearM, 14);                // main oleo cylinder
  rod(V3(lx,.80,lz), V3(lx,.46,lz), .075, chrome, 14);               // sliding piston
  add(box(.28,.14,.24,.03), gearM, lx, .48, lz);                     // knuckle
  strip(w1.clone().add(V3(0,0,0)), w2, UP, .13, .15, gearM, 0.5);     // bogie beam
  for(const w of [w1,w2]) add(alongZ(cyl(.05,.05,.40,10)), steel, w.x, w.y, w.z);
  wheel(w1, R, .30, sg); wheel(w2, R, .30, sg);
  // torque links
  rod(V3(lx+.14,1.02,lz), V3(lx+.24,.78,lz), .025, gearM, 6);
  rod(V3(lx+.24,.78,lz), V3(lx+.12,.55,lz), .025, gearM, 6);
  // drag strut forward into the trunk and side brace
  rod(V3(lx,1.15,lz), V3(lx+.95,1.62,lz), .045, gearM, 8);
  rod(V3(lx,1.25,lz), V3(lx-.05,1.62,(1.25)*sg), .04, gearM, 8);
  rod(V3(lx-.10,1.45,lz), V3(lx-.55,1.62,lz), .035, steel, 8);        // retraction jack
  // doors: outer (hinged at trunk lower outer edge, splayed) and inner
  const od=add(box(2.3,.70,.04,.015), gearM, -2.0, 1.32, 2.12*sg); od.rotation.x = 0.33*sg;
  add(box(1.4,.50,.035,.012), gearM, -1.9, 1.32, 1.30*sg);
  for(const x of [-1.2,-2.0,-2.8]) add(box(.06,.10,.12,.01), steel, x, 1.64, 2.0*sg);   // hinges
}
// --- nose gear: twin wheels with spray guard
{
  const nx=5.95, R=.33;
  rod(V3(nx,1.95,0), V3(nx,.80,0), .08, gearM, 14);
  rod(V3(nx,.86,0), V3(nx,.58,0), .06, chrome, 12);
  const fork=add(box(.40,.12,.16,.03), gearM, nx-.10, .46, 0); fork.rotation.z=0.75;  // trailing link
  add(alongZ(cyl(.045,.045,.62,10)), steel, nx-.22, R, 0);
  for(const s of [-1,1]) wheel(V3(nx-.22,R,.2*s), R, .19, s);
  const mg=new THREE.CylinderGeometry(.41,.41,.62,20,1,true,-0.95,1.9); mg.rotateX(-PI/2);   // spray guard shell (outer + inner face)
  add(mg, gearM, nx-.22, R, 0);
  const mg2=new THREE.CylinderGeometry(.40,.40,.62,20,1,true,-0.95,1.9); mg2.scale(-1,1,1); mg2.rotateX(-PI/2);
  add(mg2, dk, nx-.22, R, 0);
  rod(V3(nx,.80,0), V3(nx-.22,R+.41,0), .03, gearM, 6);
  rod(V3(nx,1.30,0), V3(nx+.85,1.86,0), .04, gearM, 8);              // drag brace
  add(box(.10,.10,.18,.02), lampW, nx+.06, 1.30, 0);                // taxi light
  for(const s of [-1,1]){ const d=add(box(1.55,.55,.035,.012), gearM, nx+.45, 1.58, .40*s); d.rotation.x=-0.12*s; }
}

// =====================================================================
// STORES: 4x R-37M semi-recessed under the belly, R-40TD inner and R-77 outer wing pylons
// =====================================================================
function ogive(x0, len, r, yc, zc, mat, p=0.75){
  const k=[]; [0,.2,.4,.6,.75,.87,.95,1].forEach(u=>{ const rr=Math.max(.012, r*Math.pow(Math.max(0,1-u*u),p*0.7));
    k.push({x:x0+u*len, zc, yc, hw:rr, ht:rr, hb:rr, rt:rr, rb:rr}); });
  return loft(makeBody(k), x0, x0+len, 12, 16, mat);
}
// trapezoid fin standing on a missile body (local: x forward along axis, radial out), roll angle a
function fin(cx, cy, cz, r, xLE, root, tip, span, sweep, th, a, mat){
  const sh=new THREE.Shape([new THREE.Vector2(0,0), new THREE.Vector2(-root,0), new THREE.Vector2(-sweep-tip,span), new THREE.Vector2(-sweep,span)]);
  const g=new THREE.ExtrudeGeometry(sh,{depth:th, bevelEnabled:false}); g.translate(xLE, r-0.01, -th/2);
  const m=add(g, mat, cx, cy, cz); m.rotation.x=a; return m;
}
function band(x, yc, zc, r, w, mat){ return add(alongX(cyl(r,r,w,20)), mat, x, yc, zc); }

function r37(xc, yc, zc){
  const L=4.06, r=.19, xt=xc-L/2, xn=xc+L/2-.72;
  add(alongX(cyl(r,r,xn-xt,20)), missW, (xn+xt)/2, yc, zc);
  ogive(xn, .72, r, yc, zc, missG);
  add(alongX(cyl(r*.9,r*.6,.12,16)), dk, xt-.05, yc, zc);                    // motor nozzle
  for(let i=0;i<4;i++){ const a=PI/4+i*PI/2;
    fin(xt, yc, zc, r, .62, .62, .26, .30, .30, .025, a, missW);               // tail control fins
    fin(xc+.6, yc, zc, r, 0, 1.6, 1.2, .06, .4, .02, a, missW);                // long body strakes
  }
  band(xc+.9, yc, zc, r+.006, .05, dk); band(xc-.8, yc, zc, r+.006, .04, red);
  for(const dx of [-.9,.9]) add(box(.22,.16,.14,.02), steel, xc+dx, yc+r+.03, zc);   // AKU-410 ejector lugs
}
for(const xc of [2.4,-1.9]) for(const sg of [1,-1]) r37(xc, 1.70, .40*sg);

function wingPt(F, x, z, side){
  const f=(z-F.R.le[2])/(F.T.le[2]-F.R.le[2]);
  const le=F.R.le[0]+(F.T.le[0]-F.R.le[0])*f, s=(le-x)/F.c(f);
  return F.P(f, Math.max(0,Math.min(1,s)), side);
}
function pylon(F, sg, z, xf, xr, yb){
  const midF=(z-F.R.le[2])/(F.T.le[2]-F.R.le[2]);
  const yTop=F.A(midF,.4).y-.04;
  extrude([[xf,yTop],[xr,yTop],[xr+.25,yb],[xf-.15,yb+.05],[xf,yb+.18]], .12, grey, z*sg, undefined, .03);
  return yTop;
}
for(const sg of [1,-1]){
  const W=WING(sg);
  // inner pylon + R-40TD
  pylon(W, sg, 3.3, -0.7, -4.1, 2.42);
  add(box(3.0,.09,.08,.015), steel, -2.35, 2.375, 3.3*sg);                  // launch rail
  { const yc=2.17, zc=3.3*sg, r=.155, xt=-5.35, xn=0.55;
    add(alongX(cyl(r,r,xn-xt,18)), missW, (xn+xt)/2, yc, zc);
    const dome=new THREE.SphereGeometry(r,16,10,0,TAU,0,PI/2); dome.rotateZ(-PI/2); add(dome, glass, xn, yc, zc);
    add(alongX(cyl(r*.85,r*.6,.10,14)), dk, xt-.05, yc, zc);
    for(let i=0;i<4;i++){ const a=PI/4+i*PI/2;
      fin(xt+1.45, yc, zc, r, 0, 1.35, .55, .50, .75, .025, a, missW);       // main wings
      fin(xt+.3, yc, zc, r, 0, .28, .26, .48, .02, .02, a, missG);          // ailerons on wing TE
      fin(xn-.55, yc, zc, r, 0, .42, .2, .22, .2, .02, a, missW);           // canards
    }
    band(xn-1.2, yc, zc, r+.005, .05, dk); band(xt+2.4, yc, zc, r+.005, .04, red);
    for(const dx of [-3.3,-1.4]) add(box(.18,.06,.06,.01), steel, dx, yc+r+.02, zc);   // rail hooks
  }
  // outer pylon + R-77
  pylon(W, sg, 4.9, -2.3, -4.35, 2.45);
  add(box(1.9,.08,.07,.015), steel, -3.2, 2.41, 4.9*sg);
  { const yc=2.27, zc=4.9*sg, r=.10, xt=-4.95, xn=-1.95;
    add(alongX(cyl(r,r,xn-xt,16)), missG, (xn+xt)/2, yc, zc);
    ogive(xn, .55, r, yc, zc, missG);
    add(alongX(cyl(r*.85,r*.6,.08,12)), dk, xt-.04, yc, zc);
    for(let i=0;i<4;i++){ const a=PI/4+i*PI/2;
      fin(xn-.3, yc, zc, r, 0, 1.3, .9, .07, .4, .015, a, missG);           // low strakes
      // grid fin: hinge stub + frame + lattice, in the fin plane
      const G=K.group(0,yc,zc); G.rotation.x=a;
      const gx=xt+.1, h=.22, w=.2;
      add(box(.06,.06,.03,.008), metalD, gx, r+.02, 0, G);                  // hinge
      add(box(.05,.012,w,0), metalD, gx, r+.05, 0, G);
      add(box(.05,.012,w,0), metalD, gx, r+.05+h, 0, G);
      for(const sz of [-1,1]) add(box(.05,h,.012,0), metalD, gx, r+.05+h/2, sz*w/2, G);
      for(let k=-1;k<=1;k++){ const d=add(box(.045,.006,Math.hypot(h,w)*.98,0), metalD, gx, r+.05+h/2, k*.06, G); d.rotation.x=0.83;
                              const e=add(box(.045,.006,Math.hypot(h,w)*.98,0), metalD, gx, r+.05+h/2, k*.06, G); e.rotation.x=-0.83; }
    }
    band(xn-.6, yc, zc, r+.004, .03, dk);
    for(const dx of [-4.0,-2.6]) add(box(.14,.06,.05,.01), steel, dx, yc+r+.02, zc);
  }
}

// =====================================================================
// NOSE: pitot boom, AoA vanes, refuelling probe fairing, IRST fairing
// =====================================================================
add(alongX(cyl(.022,.045,.5,10)), metal, 10.8, 2.55, 0);
add(alongX(cyl(.012,.02,.42,8)), metal, 11.17, 2.55, 0);
for(const s of [-1,1]) add(box(.07,.006,.05,0), metal, 11.1, 2.55+s*.03, 0).rotation.x=0;
for(const s of [-1,1]) add(box(.06,.05,.006,0), metal, 11.1, 2.55, s*.03);
// IRST fairing (retracted) under the nose
{ const k=[{x:7.0,zc:0,yc:1.86,hw:.02,ht:.02,hb:.02,rt:.02,rb:.02},{x:7.25,zc:0,yc:1.86,hw:.16,ht:.1,hb:.1,rt:.1,rb:.1},{x:7.75,zc:0,yc:1.88,hw:.14,ht:.1,hb:.09,rt:.1,rb:.09},{x:8.0,zc:0,yc:1.9,hw:.03,ht:.03,hb:.03,rt:.03,rb:.03}];
  loft(makeBody(k), 7.0, 8.0, 10, 16, greyA); }
// retractable refuelling probe fairing on the port side of the nose, hugging the skin
{ const k=[]; [[6.2,.03],[6.45,.075],[7.1,.08],[7.45,.07],[7.6,.03]].forEach(([x,r])=>{
    const P0=CB.P(x, CB.tY(x,2.95), -1); k.push({x, zc:-(Math.abs(P0.z)-r*.45), yc:2.95, hw:r, ht:r, hb:r, rt:r, rb:r}); });
  loft(makeBody(k), 6.2, 7.6, 12, 14, grey);
  const tip=CB.P(7.6, CB.tY(7.6,2.95), -1); add(alongX(cyl(.02,.03,.08,8)), metalD, 7.62, 2.95, tip.z+.012); }
// GSh-6-23 gun fairing on the starboard trunk underside
{ const k=[{x:-1.0,zc:2.0,yc:1.95,hw:.02,ht:.02,hb:.02,rt:.02,rb:.02},{x:-1.4,zc:2.0,yc:1.95,hw:.13,ht:.11,hb:.11,rt:.11,rb:.11},{x:-2.7,zc:2.0,yc:1.95,hw:.14,ht:.12,hb:.12,rt:.12,rb:.12},{x:-3.1,zc:2.0,yc:1.95,hw:.04,ht:.04,hb:.04,rt:.04,rb:.04}];
  loft(makeBody(k), -3.1, -1.0, 12, 16, grey);
  add(alongX(cyl(.045,.045,.06,10)), dk, -1.06, 1.95, 2.0); }

// =====================================================================
// SURFACE DETAIL: panels, panel lines, fasteners, louvres, control surfaces
// =====================================================================
const seamM = M(0x7f8588, SM);
const metT  = M(0x85888a, {roughness:.45, metalness:.5, flatShading:false});   // bare titanium aft panels
function dotsX(S, x0, x1, t, n, sg){ for(let i=0;i<n;i++){ const x=x0+(x1-x0)*(i+.5)/n; dot(S.P(x,t,sg), S.N(x,t,sg)); } }
function dotsT(S, x, t0, t1, n, sg){ for(let i=0;i<n;i++){ const t=t0+(t1-t0)*(i+.5)/n; dot(S.P(x,t,sg), S.N(x,t,sg)); } }
// patch on a lifting surface (one side) between f0..f1 and s0..s1
function fpatch(F, f0, f1, s0, s1, side, off, mat, nf=4, ns=5){
  const pos=[], tris=[], nr=[];
  for(let i=0;i<=nf;i++) for(let j=0;j<=ns;j++){ const f=f0+(f1-f0)*i/nf, sc=s0+(s1-s0)*j/ns, nn=F.N(f,sc,side);
    pos.push(F.P(f,sc,side).addScaledVector(nn,off)); nr.push(nn); }
  for(let i=0;i<nf;i++) for(let j=0;j<ns;j++){ const a=i*(ns+1)+j, b=a+1, c=a+ns+1, d=c+1, dir=nr[a].clone().add(nr[d]); tris.push([a,c,b,dir],[b,c,d,dir]); }
  return mkMesh(pos, [], tris, mat);
}
const fdot = (F,f,s,side,r=.016) => dot(F.P(f,s,side), F.N(f,s,side), r);
function fline(F, f0, f1, s0, s1, side, n, w, mat){ // seam/gap strip along a foil surface
  for(let i=0;i<n;i++){ const fa=f0+(f1-f0)*i/n, fb=f0+(f1-f0)*(i+1)/n, sa=s0+(s1-s0)*i/n, sb=s0+(s1-s0)*(i+1)/n;
    strip(F.P(fa,sa,side), F.P(fb,sb,side), F.N((fa+fb)/2,(sa+sb)/2,side), w, .008, mat, .4); }
}

// ---------- intake trunks / nacelles ----------
for(const sg of [1,-1]){
  const xs=[3.3,2.2,1.0,-0.3,-1.6,-2.9,-4.2,-5.5,-6.8];
  for(let i=0;i<xs.length-1;i++){
    const xa=xs[i]-.04, xb=xs[i+1]+.04, xm=(xa+xb)/2;
    // side panels: lower and upper rows (team band runs between them)
    patch(DU, xa, xb, DU.tY(xm,1.68), DU.tY(xm,2.18), .005, i%2?greyA:greyB, sg, 4, 3);
    if(xm>-5.4 || xm<-5.8) patch(DU, xa, xb, DU.tY(xm,2.58), DU.tY(xm,2.80), .005, i%2?greyB:greyA, sg, 4, 2);
    // underside panels (skip the open gear bay)
    if(xm>-0.7 || xm<-3.3) patch(DU, xa, xb, DU.tZ(xm,.30,-1), DU.tZ(xm,-.30,-1), .005, i%2?greyB:greyA, sg, 4, 3);
    // frame seams and fastener rows
    dotsT(DU, xs[i], DU.tY(xs[i],1.66), DU.tY(xs[i],2.82), 9, sg);
    dotsT(DU, xs[i], DU.tZ(xs[i],.45,-1), DU.tZ(xs[i],-.4,-1), 7, sg);
    dotsX(DU, xa, xb, DU.tY(xm,2.24), 5, sg);
    dotsX(DU, xa, xb, DU.tY(xm,2.52), 5, sg);
  }
  // open main gear bay (dark) in the trunk underside
  patch(DU, -0.75, -3.25, DU.tZ(-2,.62,-1), DU.tZ(-2,-.42,-1), .004, dk, sg, 4, 4);
  // bare-metal aft engine bay ring and its seam strips
  patch(DU, -9.74, -8.55, -2.0, 2.6, .006, metT, sg, 6, 18);
  arcOn(DU, -8.55, -2.0, 2.6, 14, .03, .012, seamM, sg, .006);
  for(let k=0;k<12;k++){ const t=-1.9+k*0.38; lineOn(DU, -9.70, -8.6, t, 1, .015, .01, seamM, sg, .006); }
  // engine-bay cooling louvres on the nacelle flank
  for(const [xa,ya] of [[-6.1,2.55],[-7.3,2.6]]) for(let k=0;k<7;k++){
    const y=ya+k*0.055, t=DU.tY(xa,y); const p1=DU.P(xa+.25,t,sg), p2=DU.P(xa-.45,t,sg);
    strip(p1, p2, DU.N(xa-.1,t,sg), .03, .02, k%2?dk:seamM, .3);
  }
  // auxiliary inlet doors on the trunk tops (behind the lip)
  for(const xa of [2.9, 2.3]){ const tA=DU.tZ(xa,.38,1), tB=DU.tZ(xa,.02,1);
    patch(DU, xa, xa-.45, tA, tB, .006, greyA, sg, 2, 3);
    for(let k=0;k<4;k++){ const t=tA+(tB-tA)*(k+.5)/4; strip(DU.P(xa-.03,t,sg), DU.P(xa-.42,t,sg), DU.N(xa-.2,t,sg), .02, .018, dk, .3); } }
  // RWR / SPO antenna blisters on the trunk sides
  for(const x of [3.1,-6.4]){ const t=DU.tY(x,2.95); const m=stud(DU.P(x,t,sg), DU.N(x,t,sg), .07, .05, dielec, 12, .4); }
  // splitter-plate bleed perforations
  for(let r=0;r<5;r++) for(let c=0;c<8;c++){
    const y=1.62+r*0.07, x=4.52-(y-1.5)*0.406-c*0.07;
    if(x<3.62) continue;
    stud(V3(x,y,(0.95)*sg), V3(0,0,sg), .012, .012, dk, 6, .5);
  }
  // lip edge highlight strips
  strip(V3(4.50,1.52,2.06*sg), V3(3.86,3.08,2.06*sg), V3(0,0,sg), .07, .015, seamM, .2);
  strip(V3(4.62,1.52,.925*sg), V3(3.97,3.08,.925*sg), V3(0,0,-sg), .06, .015, seamM, .2);
}

// ---------- team colour: segmented bands along both fuselage sides + fin bands ----------
for(const sg of [1,-1]){
  for(let x=3.25; x>-6.75; x-=1.1){
    const xa=x, xb=x-0.92, xm=(xa+xb)/2;
    patch(DU, xa, xb, DU.tY(xm,2.28), DU.tY(xm,2.48), .014, team, sg, 5, 2);
  }
  for(const [xa,xb] of [[7.25,6.45],[6.3,5.5],[5.35,4.7]]){ const xm=(xa+xb)/2;
    patch(CB, xa, xb, CB.tY(xm,2.36), CB.tY(xm,2.56), .014, team, sg, 4, 2); }
  foil(FIN(sg), team, {f0:.50, f1:.62, inf:.014, ns:2});
  foil(WING(sg), team, {f0:.935, f1:.975, inf:.012, ns:1, nc:12});
}

// ---------- forward fuselage, radome, spine ----------
for(const sg of [1,-1]){
  for(const [xa,xb,ya,yb,m] of [[7.5,6.6,1.95,2.3,greyA],[6.5,5.4,1.9,2.3,greyB],[5.3,4.7,1.9,2.3,greyA],[7.5,6.6,2.62,2.98,greyB],[6.5,5.6,2.64,3.0,greyA]]){
    const xm=(xa+xb)/2; patch(CB, xa, xb, CB.tY(xm,ya), CB.tY(xm,yb), .005, m, sg, 4, 3); }
  for(const x of [7.55,6.55,5.45,4.75]) dotsT(CB, x, CB.tY(x,1.9), CB.tY(x,3.05), 8, sg);
  dotsX(CB, 7.5, 4.8, CB.tY(6,2.6), 12, sg);
  // kick-in boarding steps + hand holds (port side) / static ports (starboard)
  if(sg<0){ for(const [x,y] of [[5.9,2.05],[5.75,2.45],[5.6,2.85]]){ const t=CB.tY(x,y); strip(CB.P(x+.07,t,-1), CB.P(x-.07,t,-1), CB.N(x,t,-1), .05, .02, dk, .5); } }
  else { for(const x of [7.3,7.15]) stud(CB.P(x,CB.tY(x,2.6),1), CB.N(x,CB.tY(x,2.6),1), .025, .01, dk, 8, .5); }
  // angle-of-attack vane + temperature probe on the nose flanks
  { const x=7.35, t=CB.tY(x,2.75), p=CB.P(x,t,sg), n=CB.N(x,t,sg);
    stud(p, n, .03, .03, metal, 8); const v=add(box(.12,.07,.008,0), metal, p.x+.03, p.y, p.z+.05*sg); v.rotation.z=.3; }
  // canopy side handles and external release
  for(const x of [5.9,4.5]){ const t=CB.tY(x,3.02); strip(CB.P(x+.1,t,sg), CB.P(x-.1,t,sg), CB.N(x,t,sg), .025, .025, red, .5); }
}
// radome joint ring + nose underside panels
arcOn(CB, 7.58, 0, TAU, 28, .035, .012, seamM, 1, .004);
arcOn(RD, 10.2, 0, TAU, 16, .02, .01, dielec, 1, .002);
patch(CB, 7.4, 5.2, CB.tZ(6.3,.32,-1), CB.tZ(6.3,-.32,-1), .004, dk, 1, 4, 3);   // nose gear bay
// spine panels, seams, antennas, beacons, scoops
for(let i=0;i<9;i++){ const xa=3.1-i*1.35, xb=xa-1.2;
  patch(SP, xa, xb, SP.tZ(xa,.22,1), SP.tZ(xa,-.22,1), .005, i%2?greyA:greyB, 1, 4, 3);
  dotsT(SP, xa+.05, SP.tZ(xa,.32,1), SP.tZ(xa,-.32,1), 5, 1);
}
dotsX(SP, 3.4, -8.6, SP.tZ(0,.27,1), 30, 1); dotsX(SP, 3.4, -8.6, SP.tZ(0,-.27,1), 30, 1);
function blade(p, h, len, mat, sweep=.35){ // swept blade antenna with base plate (p on surface, pointing up/down)
  const dn = h<0, s=Math.sign(h)||1, a=Math.abs(h);
  add(box(len*1.1,.03,.09,.01), mat, p.x, p.y+s*.005, p.z);
  extrude([[p.x+len/2,p.y],[p.x-len/2,p.y],[p.x-len/2-sweep*a,p.y+s*a],[p.x-len/2-sweep*a+len*.35,p.y+s*a]], .025, mat, p.z, undefined, .006);
}
blade(topOf(SP,-1.0), .32, .28, dielec); blade(topOf(SP,-4.6), .22, .22, dielec);
blade(botOf(CB,4.7), -.26, .26, dielec); blade(botOf(CB,-4.6), -.2, .22, dielec);
stud(topOf(SP,-2.7), UP, .06, .07, red, 12, .3);  stud(topOf(SP,-2.7).add(V3(0,.06,0)), UP, .035, .04, lampW, 10, .3);
stud(botOf(CB,.25), V3(0,-1,0), .06, .07, red, 12, .3);
// SRO "odd-rods" IFF antennas (under nose, on spine)
for(const [x,y,s] of [[8.35,RD.P(8.35,1.5*PI).y,-1],[-6.2,topOf(SP,-6.2).y,1]]){
  add(box(.22,.03,.08,.01), dielec, x, y+.01*s, 0);
  for(let k=0;k<3;k++) add(cyl(.009,.009,.18,6), dielec, x-.08+k*.08, y+s*.09, 0);
}
// deck: heat-exchanger scoops, panels and fasteners
for(const sg of [1,-1]){
  for(const x of [1.6,-2.4]){ add(box(.55,.05,.36,.02), greyA, x, 3.095, .6*sg);
    const sc=add(box(.4,.12,.28,.03), grey, x+.05, 3.12, .6*sg); sc.rotation.z=-0.15; add(box(.03,.08,.22,0), dk, x+.25, 3.14, .6*sg); }
  for(let i=0;i<6;i++){ const x=0.6-i*1.45; add(box(1.2,.012,.32,.004), i%2?greyA:greyB, x-.6, 3.086, .62*sg);
    for(let k=0;k<6;k++) add(cyl(.016,.016,.014,6), fastM, x-.1-k*.2, 3.088, .8*sg); }
}
// brake-chute container and fuel vent at the tail
{ add(alongX(cyl(.12,.17,.7,16)), grey, -9.55, 2.97, 0); add(alongX(cyl(.12,.12,.04,16)), seamM, -9.9, 2.97, 0);
  add(alongX(cyl(.03,.03,.35,8)), metalD, -10.1, 2.8, 0); }

// ---------- wings ----------
for(const sg of [1,-1]){
  const W=WING(sg);
  // leading-edge flaps (4 sections), flaps (2) and aileron, upper and lower faces
  for(const [f0,f1] of [[.04,.27],[.28,.5],[.51,.73],[.74,.92]]){
    fpatch(W, f0, f1, .005, .13, 1, .004, greyB, 4, 3); fpatch(W, f0, f1, .005, .13, -1, .004, greyB, 4, 3);
    fline(W, f0, f1, .13, .13, 1, 3, .02, seamM); fline(W, f1, f1, .005, .13, 1, 1, .02, seamM);
  }
  for(const [f0,f1,m] of [[.03,.30,greyA],[.31,.53,greyA],[.54,.90,greyB]]){
    fpatch(W, f0, f1, .78, .995, 1, .004, m, 4, 3); fpatch(W, f0, f1, .78, .995, -1, .004, m, 4, 3);
    fline(W, f0, f1, .78, .78, 1, 4, .025, dk); fline(W, f0, f1, .78, .78, -1, 4, .025, dk);
    fline(W, f1, f1, .78, .99, 1, 1, .02, dk);
  }
  // top access panels
  for(const [f0,f1,s0,s1] of [[.08,.22,.25,.45],[.25,.4,.3,.5],[.1,.3,.52,.7],[.45,.6,.3,.55],[.62,.78,.32,.58]])
    fpatch(W, f0, f1, s0, s1, 1, .004, greyA, 3, 3);
  // fastener rows along the spars, top and bottom
  for(const sc of [.17,.48,.74]) for(let i=0;i<22;i++) fdot(W, .03+i*.042, sc, 1);
  for(const sc of [.25,.6]) for(let i=0;i<18;i++) fdot(W, .04+i*.05, sc, -1);
  // flap hinge / actuator fairings under the trailing edge
  for(const f of [.16,.42,.7]){
    const p=W.P(f,.86,-1); const k=[{x:p.x+.75,zc:p.z,yc:p.y,hw:.02,ht:.02,hb:.02,rt:.02,rb:.02},{x:p.x+.3,zc:p.z,yc:p.y-.04,hw:.07,ht:.06,hb:.07,rt:.06,rb:.07},{x:p.x-.4,zc:p.z,yc:p.y-.03,hw:.05,ht:.05,hb:.05,rt:.05,rb:.05},{x:p.x-.75,zc:p.z,yc:p.y,hw:.015,ht:.015,hb:.015,rt:.015,rb:.015}];
    loft(makeBody(k), p.x-.75, p.x+.75, 8, 10, grey);
  }
  // wingtip fairing, navigation light and static dischargers
  { const le=W.P(1,0,1), te=W.P(1,1,1);
    const k=[{x:le.x+.1,zc:le.z,yc:le.y,hw:.02,ht:.02,hb:.02,rt:.02,rb:.02},{x:le.x-.2,zc:le.z,yc:le.y,hw:.045,ht:.04,hb:.04,rt:.04,rb:.04},{x:te.x+.1,zc:te.z,yc:te.y,hw:.035,ht:.03,hb:.03,rt:.03,rb:.03},{x:te.x-.15,zc:te.z,yc:te.y,hw:.01,ht:.01,hb:.01,rt:.01,rb:.01}];
    loft(makeBody(k), te.x-.15, le.x+.1, 10, 10, grey);
    add(new THREE.SphereGeometry(.045,10,8), sg>0?grn:red, le.x-.05, le.y, le.z);
    for(const f of [1,.82,.64]){ const q=W.A(f,1); rod(q.clone().add(V3(.05,0,0)), q.clone().add(V3(-.22,0,0)), .008, dk, 5); }
  }
  // wing root fillet seam
  fline(W, .0, .0, .02, .98, 1, 6, .03, seamM);
}

// ---------- fins ----------
for(const sg of [1,-1]){
  const F=FIN(sg);
  for(const side of [1,-1]){
    fpatch(F, .05, .66, .72, .995, side, .004, greyA, 4, 3);                // rudder
    fline(F, .05, .66, .72, .72, side, 4, .025, dk);
    fpatch(F, .1, .4, .2, .5, side, .004, greyB, 3, 3);
    fpatch(F, .68, .9, .25, .6, side, .004, greyB, 3, 3);
    for(const sc of [.12,.45,.68]) for(let i=0;i<13;i++) fdot(F, .04+i*.07, sc, side);
  }
  foil(F, dielec, {f0:.93, f1:1, inf:.008, ns:1});                           // dielectric fin cap
  for(const f of [.96,.86]){ const q=F.A(f,1); rod(q.clone().add(V3(.05,0,0)), q.clone().add(V3(-.22,0,0)), .008, dk, 5); }
  { const q=F.A(.9,1.0); add(new THREE.SphereGeometry(.04,8,6), lampW, q.x-.02, q.y, q.z); }
  // SPO-15 RWR fairing on the fin tip leading edge
  { const q=F.A(.97,0); add(alongX(cyl(.02,.06,.3,10)), dielec, q.x+.05, q.y, q.z); }
  // dorsal fin fillet
  { const q=F.A(0,0); extrude([[q.x+.05,2.98],[q.x-.9,2.98],[q.x-.6,3.32],[q.x-.25,3.32]], .12, grey, F.A(.05,0).z, undefined, .03); }
}
// ventral fins: dielectric tips
for(const sg of [1,-1]){ const F=VEN(sg); foil(F, dielec, {f0:.86, f1:1, inf:.006, ns:1, nc:10});
  for(const side of [1,-1]) for(let i=0;i<6;i++) fdot(F, .1+i*.12, .35, side, .013); }

// ---------- stabilators ----------
for(const sg of [1,-1]){
  const F=STAB(sg);
  for(const side of [1,-1]){
    fpatch(F, .05, .45, .15, .55, side, .004, greyA, 3, 3);
    fpatch(F, .5, .9, .2, .6, side, .004, greyB, 3, 3);
    for(const sc of [.1,.6]) for(let i=0;i<10;i++) fdot(F, .05+i*.09, sc, side, .014);
  }
  for(const f of [1,.85,.7]){ const q=F.A(f,1); rod(q.clone().add(V3(.05,0,0)), q.clone().add(V3(-.2,0,0)), .008, dk, 5); }
  // pivot fairing on the nacelle side
  { const q=F.A(0,.35); add(alongX(cyl(.12,.16,.9,14)), grey, q.x, q.y, q.z); }
}

// ---------- nozzle petals and actuators ----------
for(const sg of [1,-1]){
  const yc=2.40;
  const NO = makeBody([{x:-11.30, zc:.86, yc, hw:.70,ht:.70,hb:.70,rt:.70,rb:.70},{x:-10.3, zc:.86, yc, hw:.725,ht:.725,hb:.725,rt:.725,rb:.725},{x:-9.72, zc:.86, yc, hw:.735,ht:.735,hb:.735,rt:.735,rb:.735}]);
  for(let k=0;k<24;k++){ const t=(k+.5)/24*TAU;
    strip(NO.P(-10.25,t,sg), NO.P(-11.28,t,sg), NO.N(-10.8,t,sg), .15, .018, k%2?metalD:metal, .5); }
  for(let k=0;k<8;k++){ const t=k/8*TAU; strip(NO.P(-9.78,t,sg), NO.P(-10.4,t,sg), NO.N(-10.1,t,sg), .07, .05, metalD, .4); }
  arcOn(NO, -9.76, 0, TAU, 20, .05, .02, metalD, sg, 0);
  // inner liner segments seen from behind
  for(let k=0;k<16;k++){ const a=(k+.5)/16*TAU, r=.635;
    const s=add(box(.6,.012,.2,0), metalD, -11.0, yc+Math.sin(a)*r, .86*sg+Math.cos(a)*r); s.rotation.x=-(a-PI/2); }
}

// =====================================================================
// FINE DETAIL PASS 2
// =====================================================================
for(const sg of [1,-1]){
  // trunk underside fastener lines and aft nacelle lower panels
  for(const zo of [.32,0,-.32]) for(const [xa,xb] of [[3.3,-0.7],[-3.3,-8.4]]) dotsX(DU, xa, xb, DU.tZ((xa+xb)/2,zo,-1), Math.round((xa-xb)/.25), sg);
  for(const [xa,xb,m] of [[-6.85,-7.6,greyA],[-7.7,-8.5,greyB]]){ const xm=(xa+xb)/2; patch(DU, xa, xb, DU.tZ(xm,.35,-1), DU.tZ(xm,-.35,-1), .005, m, sg, 3, 4); }
  dotsX(DU, -6.8, -9.6, DU.tY(-8,2.05), 12, sg); dotsX(DU, -6.8, -9.6, DU.tY(-8,1.85), 12, sg);
  // intake ramp hinge lines and inner frame
  for(const y of [3.0,2.72,2.3]) add(box(.04,.025,1.0,0), seamM, 3.66, y, 1.48*sg);
  add(box(.04,1.5,.035,0), seamM, 3.66, 2.30, 1.48*sg);
  // wing lower panels and LE-flap seams
  const W=WING(sg);
  for(const [f0,f1,s0,s1] of [[.06,.2,.2,.45],[.22,.38,.25,.5],[.42,.6,.28,.55],[.62,.8,.3,.6],[.1,.35,.55,.72]]) fpatch(W, f0, f1, s0, s1, -1, .004, greyA, 3, 3);
  for(const [f0,f1] of [[.04,.27],[.28,.5],[.51,.73],[.74,.92]]) fline(W, f0, f1, .13, .13, -1, 3, .02, seamM);
  for(let i=0;i<18;i++) fdot(W, .04+i*.05, .86, -1);
  // fin root fastener lines and stabilator seams
  const F=FIN(sg); for(const side of [1,-1]) for(let i=0;i<10;i++) fdot(F, .02, .08+i*.09, side, .014);
  const ST=STAB(sg); for(const side of [1,-1]){ fline(ST, .03, .95, .75, .75, side, 4, .018, seamM); for(let i=0;i<8;i++) fdot(ST, .03, .1+i*.1, side, .013); }
  // main gear: brake lines, door actuators, landing light
  { const lx=-2.02, lz=1.77*sg;
    rod(V3(lx-.08,1.6,lz-.06*sg), V3(lx-.08,.62,lz-.06*sg), .012, dk, 5);
    rod(V3(lx-.08,.62,lz-.06*sg), V3(-1.70,.48,1.56*sg), .012, dk, 5);
    rod(V3(lx-.08,.62,lz-.06*sg), V3(-2.34,.48,1.98*sg), .012, dk, 5);
    rod(V3(-1.5,1.62,2.0*sg), V3(-1.5,1.25,2.22*sg), .02, steel, 6);
    rod(V3(-2.5,1.62,2.0*sg), V3(-2.5,1.25,2.22*sg), .02, steel, 6);
    rod(V3(-1.6,1.56,1.32*sg), V3(-1.6,1.2,1.32*sg), .018, steel, 6);
    const ll=add(alongX(cyl(.07,.07,.06,12)), lampW, -1.0, 1.55, 1.15*sg); add(alongX(cyl(.085,.085,.05,12)), steel, -0.97, 1.55, 1.15*sg); }
  // trunk lower outer seam line over the gear doors
  lineOn(DU, 3.3, -6.8, DU.tY(-2,1.64), 10, .02, .01, seamM, sg, .006);
}
// belly between the trunks: panels and fasteners
for(const [xa,xb] of [[4.6,3.2],[3.0,1.0],[0.0,-1.6],[-1.8,-3.6],[-4.0,-5.8]]){ const xm=(xa+xb)/2;
  patch(CB, xa, xb, CB.tZ(xm,.12,-1), CB.tZ(xm,-.12,-1), .005, greyA, 1, 3, 2); }
dotsX(CB, 5.0, -5.8, CB.tZ(0,.16,-1), 36, 1); dotsX(CB, 5.0, -5.8, CB.tZ(0,-.16,-1), 36, 1);
// deck fastener rows
for(const z of [.3,-.3,1.05,-1.05]) for(let i=0;i<24;i++) add(cyl(.015,.015,.014,6), fastM, 2.3-i*.45, 3.087, z);
// missile raceways and extra bands
function raceway(x0, x1, yc, zc, r){ add(box(x0-x1, .03, .05, .01), missG, (x0+x1)/2, yc+r*.72, zc+r*.68*Math.sign(zc||1)); }
for(const xc of [2.4,-1.9]) for(const sg of [1,-1]){ raceway(xc+1.2, xc-1.5, 1.70, .40*sg, .19); band(xc+1.32, 1.70, .40*sg, .196, .03, missG); band(xc-1.55, 1.70, .40*sg, .196, .03, missG); }
for(const sg of [1,-1]){ raceway(-0.2, -4.2, 2.17, 3.3*sg, .155); band(-4.6, 2.17, 3.3*sg, .16, .03, missG); raceway(-2.4, -4.4, 2.27, 4.9*sg, .10); band(-2.3, 2.27, 4.9*sg, .104, .02, red); }

}});
