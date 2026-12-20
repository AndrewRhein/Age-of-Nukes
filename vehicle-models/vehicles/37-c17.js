// Boeing C-17A Globemaster III — strategic / tactical airlifter (USAF), parked, gear down.
// Units: metres. +X nose, +Y up, +Z starboard. Length 53.0, span 51.75, height 16.8.
registerVehicle({ id:'c17', name:'Boeing C-17A Globemaster III', nation:'United States', role:'Strategic and tactical airlifter', build(K){
const {THREE, add, box, cyl, group, paint, M, mats} = K;
const ROOT = K.root, team = mats.team, PI = Math.PI;
const SM = {flatShading:false};

// ---------------- materials (USAF Air Mobility Command grey) ----------------
const body   = paint(0x6b7276, SM);
const bodyD  = paint(0x676d71, SM);
const bodyL  = paint(0x6f7579, SM);
const seam   = M(0x595f63, SM);
const frameM = M(0x2a2e31, SM);
const metal  = M(0xa7abae, {roughness:0.4, metalness:0.3, flatShading:false});
const burnt  = M(0x3d3b39, {roughness:0.75, flatShading:false});
const darkM  = M(0x1d2023, SM);
const fanM   = M(0x55595c, {roughness:0.5, metalness:0.3, flatShading:false});
const gearM  = M(0xa8acaf, {roughness:0.55, flatShading:false});
const chrome = M(0xd2d6d8, {roughness:0.2, metalness:0.6, flatShading:false});
const wheelM = M(0x858b8f, {roughness:0.6, flatShading:false});
const tyre   = M(0x1c1c1c, {roughness:0.95, flatShading:false});
const tread  = M(0x0f0f0f, {roughness:1, flatShading:false});
const glass  = M(0x1c3a50, {roughness:0.18, metalness:0.25, flatShading:false});
const navR   = M(0xd8261c, {emissive:0x6a0a04, flatShading:false});
const navG   = M(0x22c84a, {emissive:0x085a1a, flatShading:false});
const lampW  = M(0xf2f2ea, {emissive:0x44443c, flatShading:false});
const slime  = M(0xb6ee7a, {emissive:0x2e4a12, flatShading:false});
const lightG = M(0xc4c8ca, SM);
const steel  = M(0x3a3d40, SM);

// ---------------- small math ----------------
const lerp=(a,b,t)=>a+(b-a)*t;
const L3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const addv=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};
let seed=4242; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function pchip(xs, ys){
  const n=xs.length, h=[], d=[], m=new Array(n);
  for(let i=0;i<n-1;i++){ h[i]=xs[i+1]-xs[i]; d[i]=(ys[i+1]-ys[i])/h[i]; }
  m[0]=d[0]; m[n-1]=d[n-2];
  for(let i=1;i<n-1;i++){
    if(d[i-1]*d[i]<=0) m[i]=0;
    else { const w1=2*h[i]+h[i-1], w2=h[i]+2*h[i-1]; m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]); }
  }
  return x=>{
    if(x<=xs[0]) return ys[0]; if(x>=xs[n-1]) return ys[n-1];
    let i=0; while(x>xs[i+1]) i++;
    const t=(x-xs[i])/h[i], t2=t*t, t3=t2*t;
    return (2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h[i]*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h[i]*m[i+1];
  };
}
const yt=(u,t)=>{ u=Math.max(0,Math.min(1,u)); return 5*t*(0.2969*Math.sqrt(u)-0.126*u-0.3516*u*u+0.2843*u*u*u-0.1036*u*u*u*u); };

// ---------------- geometry builders ----------------
function Geo(){ return {pos:[], idx:[]}; }
function geoMesh(g, mat, parent){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos,3));
  const uv=[]; for(let i=0;i<g.pos.length;i+=3) uv.push(g.pos[i]*0.3+g.pos[i+2]*0.2, g.pos[i+1]*0.3+g.pos[i+2]*0.2);
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(g.idx); geo.computeVertexNormals();
  return add(geo, mat, 0,0,0, parent||ROOT);
}
// rows x cols grid of points; ref(i,j) gives the wanted outward direction for quad (i,j)
function gridAdd(g, G, ref){
  const base=g.pos.length/3, R=G.length, C=G[0].length;
  for(const r of G) for(const p of r) g.pos.push(p[0],p[1],p[2]);
  const P=k=>[g.pos[k*3],g.pos[k*3+1],g.pos[k*3+2]];
  const tris=[]; let sc=0;
  for(let i=0;i<R-1;i++) for(let j=0;j<C-1;j++){
    const a=base+i*C+j, b=base+(i+1)*C+j, c=base+(i+1)*C+j+1, d=base+i*C+j+1;
    tris.push([a,b,c],[a,c,d]);
    const pa=P(a), nn=addv(cross(sub(P(b),pa),sub(P(c),pa)), cross(sub(P(c),pa),sub(P(d),pa)));
    sc+=dot(nn, ref(i,j));
  }
  for(const t of tris){ if(sc>=0) g.idx.push(t[0],t[1],t[2]); else g.idx.push(t[0],t[2],t[1]); }
}
// closed rings along a path (smooth skin), optional end caps
function loft(rings, mat, parent, caps=true){
  const g=Geo(), R=rings.length, n=rings[0].length;
  for(const r of rings) for(const p of r) g.pos.push(p[0],p[1],p[2]);
  const cen=rings.map(r=>mul(r.reduce((s,p)=>addv(s,p),[0,0,0]),1/n));
  const P=k=>[g.pos[k*3],g.pos[k*3+1],g.pos[k*3+2]];
  const tris=[]; let sc=0;
  for(let i=0;i<R-1;i++) for(let j=0;j<n;j++){
    const j2=(j+1)%n, a=i*n+j, b=i*n+j2, c=(i+1)*n+j2, d=(i+1)*n+j;
    tris.push([a,b,c],[a,c,d]);
    const pa=P(a), nn=addv(cross(sub(P(b),pa),sub(P(c),pa)), cross(sub(P(c),pa),sub(P(d),pa)));
    sc+=dot(nn, sub(pa,cen[i]));
  }
  for(const t of tris){ if(sc>=0) g.idx.push(t[0],t[1],t[2]); else g.idx.push(t[0],t[2],t[1]); }
  if(caps) [[0,1],[R-1,R-2]].forEach(([ri,rj])=>{
    const base=g.pos.length/3; for(const p of rings[ri]) g.pos.push(p[0],p[1],p[2]);
    g.pos.push(cen[ri][0],cen[ri][1],cen[ri][2]);
    const dir=sub(cen[ri],cen[rj]), ci=base+n;
    for(let j=0;j<n;j++){
      const a=base+j, b=base+(j+1)%n, nn=cross(sub(P(a),P(ci)),sub(P(b),P(ci)));
      if(dot(nn,dir)>=0) g.idx.push(ci,a,b); else g.idx.push(ci,b,a);
    }
  });
  return geoMesh(g, mat, parent);
}
// thin solid skin patch: Fo/Fi(u,v) give outer/inner surface points
function sheet(Fo, Fi, na, nt, mat, parent){
  const g=Geo(), O=[], I=[];
  for(let i=0;i<=na;i++){ O.push([]); I.push([]); for(let j=0;j<=nt;j++){ O[i].push(Fo(i/na,j/nt)); I[i].push(Fi(i/na,j/nt)); } }
  const col=(A,j)=>A.map(r=>r[j]);
  gridAdd(g, O, (i,j)=>sub(O[i][j],I[i][j]));
  gridAdd(g, I, (i,j)=>sub(I[i][j],O[i][j]));
  gridAdd(g, [O[0],I[0]], (i,j)=>sub(O[0][j],O[1][j]));
  gridAdd(g, [O[na],I[na]], (i,j)=>sub(O[na][j],O[na-1][j]));
  gridAdd(g, [col(O,0),col(I,0)], (i,j)=>sub(O[j][0],O[j][1]));
  gridAdd(g, [col(O,nt),col(I,nt)], (i,j)=>sub(O[j][nt],O[j][nt-1]));
  return geoMesh(g, mat, parent);
}
const superP=(w,ht,hb,n,th)=>{ const e=2/n, c=Math.cos(th), s=Math.sin(th);
  return [w*Math.sign(s)*Math.pow(Math.abs(s),e), (c>=0?ht:hb)*Math.sign(c)*Math.pow(Math.abs(c),e)]; };
const ROT=(m,x,y,z)=>{ m.rotation.set(x||0,y||0,z||0); return m; };

// ======================================================================
// FUSELAGE  (a = distance aft of the nose tip; x = X0 - a)
// ======================================================================
const X0 = 26.5;
const FS = [ // a, top, bot, yc, halfWidth, superellipse n
  [-0.08, 3.52, 3.38, 3.45, 0.05, 2.0],
  [0.0,  3.86, 3.04, 3.45, 0.42, 2.0],
  [0.3,  4.36, 2.6,  3.47, 0.98, 2.0],
  [0.8,  4.96, 2.1,  3.52, 1.52, 2.0],
  [1.6,  5.62, 1.65, 3.62, 2.06, 2.02],
  [2.6,  6.28, 1.33, 3.76, 2.5,  2.05],
  [3.8,  6.97, 1.13, 3.92, 2.9,  2.08],
  [5.2,  7.37, 1.0,  4.07, 3.2,  2.12],
  [7.0,  7.56, 0.95, 4.2,  3.39, 2.15],
  [9.0,  7.6,  0.95, 4.25, 3.43, 2.15],
  [34.0, 7.6,  0.95, 4.25, 3.43, 2.15],
  [36.0, 7.6,  1.15, 4.3,  3.42, 2.15],
  [38.5, 7.6,  1.9,  4.6,  3.36, 2.15],
  [41.0, 7.58, 2.9,  5.15, 3.2,  2.12],
  [44.0, 7.55, 4.1,  5.85, 2.9,  2.1],
  [47.0, 7.5,  5.15, 6.35, 2.35, 2.05],
  [49.5, 7.45, 5.9,  6.7,  1.7,  2.0],
  [51.5, 7.38, 6.45, 6.95, 1.05, 2.0],
  [52.6, 7.27, 6.85, 7.08, 0.45, 2.0],
  [53.0, 7.12, 7.0,  7.07, 0.1,  2.0]];
const fI=[1,2,3,4,5].map(k=>pchip(FS.map(s=>s[0]), FS.map(s=>s[k])));
function fusRaw(a,th){ const top=fI[0](a), bot=fI[1](a), yc=fI[2](a);
  const q=superP(fI[3](a), top-yc, yc-bot, fI[4](a), th); return [X0-a, yc+q[1], q[0]]; }
function fusN(a,th){ const d=0.004, p=fusRaw(a,th);
  let n=nrm(cross(sub(fusRaw(a+d,th),fusRaw(a-d,th)), sub(fusRaw(a,th+d),fusRaw(a,th-d))));
  if(dot(n,[0,p[1]-fI[2](a),p[2]])<0) n=mul(n,-1); return n; }
const fusP=(a,th,off=0)=> off ? addv(fusRaw(a,th), mul(fusN(a,th),off)) : fusRaw(a,th);
// skin patch on the fuselage
const fp=(a0,a1,t0,t1,o0,o1,mat,na=1,nt=2)=>sheet(
  (u,v)=>fusP(lerp(a0,a1,u),lerp(t0,t1,v),o1), (u,v)=>fusP(lerp(a0,a1,u),lerp(t0,t1,v),o0), na, nt, mat);
const fy=(a,th)=>fusRaw(a,th)[1];

{ // main skin
  const aS=[-0.08]; for(let a=0;a<1.2;a+=0.1) aS.push(a); for(let a=1.2;a<8;a+=0.4) aS.push(a);
  for(let a=8;a<34;a+=1) aS.push(a); for(let a=34;a<=53.001;a+=0.5) aS.push(Math.min(a,53));
  const N=56, rings=aS.map(a=>{ const r=[]; for(let j=0;j<N;j++) r.push(fusRaw(a, j/N*2*PI)); return r; });
  loft(rings, body).name='fuselage';
}

// ---------------- main gear sponsons ----------------
const PS = [ // a, zc, yc, w, ht, hb, n
  [17.5, 3.25, 2.75, 0.15, 0.5, 0.4, 2.2],
  [18.3, 3.55, 2.62, 1.0,  1.45, 1.25, 2.4],
  [19.5, 3.8,  2.52, 1.6,  1.86, 1.44, 2.6],
  [21.0, 3.88, 2.5,  1.78, 1.92, 1.47, 2.6],
  [30.5, 3.88, 2.5,  1.78, 1.92, 1.47, 2.6],
  [32.3, 3.76, 2.55, 1.45, 1.75, 1.35, 2.5],
  [33.6, 3.5,  2.72, 0.8,  1.2,  0.9,  2.3],
  [34.3, 3.3,  2.9,  0.15, 0.6,  0.4,  2.2]];
const pI=[1,2,3,4,5,6].map(k=>pchip(PS.map(s=>s[0]), PS.map(s=>s[k])));
function podRaw(sd,a,th){ const q=superP(pI[2](a), pI[3](a), pI[4](a), pI[5](a), th);
  return [X0-a, pI[1](a)+q[1], sd*(pI[0](a)+q[0])]; }
function podN(sd,a,th){ const d=0.004, p=podRaw(sd,a,th);
  let n=nrm(cross(sub(podRaw(sd,a+d,th),podRaw(sd,a-d,th)), sub(podRaw(sd,a,th+d),podRaw(sd,a,th-d))));
  if(dot(n,[0,p[1]-pI[1](a),p[2]-sd*pI[0](a)])<0) n=mul(n,-1); return n; }
const podP=(sd,a,th,off=0)=> off ? addv(podRaw(sd,a,th), mul(podN(sd,a,th),off)) : podRaw(sd,a,th);
const pp=(sd,a0,a1,t0,t1,o0,o1,mat,na=1,nt=2)=>sheet(
  (u,v)=>podP(sd,lerp(a0,a1,u),lerp(t0,t1,v),o1), (u,v)=>podP(sd,lerp(a0,a1,u),lerp(t0,t1,v),o0), na, nt, mat);
[-1,1].forEach(sd=>{
  const aS=[]; for(let a=17.5;a<19.6;a+=0.25) aS.push(a); for(let a=19.6;a<32;a+=1.1) aS.push(a); for(let a=32;a<=34.3;a+=0.23) aS.push(Math.min(a,34.3));
  const N=40, rings=aS.map(a=>{ const r=[]; for(let j=0;j<N;j++) r.push(podRaw(sd,a,j/N*2*PI)); return r; });
  loft(rings, body).name='gear sponson';
});

// ---------------- dorsal wing-box fairing ----------------
{
  const DF=[[15.2,0.35,7.62],[16.8,1.5,8.28],[18.8,2.45,8.88],[21.5,2.78,9.12],[29,2.78,9.12],[31.8,2.35,8.85],[33.6,1.4,8.2],[34.8,0.4,7.64]];
  const dw=pchip(DF.map(d=>d[0]),DF.map(d=>d[1])), dt=pchip(DF.map(d=>d[0]),DF.map(d=>d[2]));
  const rings=[]; for(let a=15.2;a<=34.81;a+=0.4){ const r=[]; for(let j=0;j<36;j++){ const th=j/36*2*PI, q=superP(dw(a), dt(a)-7.0, 0.5, 2.4, th); r.push([X0-a, 7.0+q[1], q[0]]); } rings.push(r); }
  loft(rings, body).name='wing fairing';
  const dP=(a,th,off)=>{ const q=superP(dw(a), dt(a)-7.0, 0.5, 2.4, th); const p=[X0-a,7.0+q[1],q[0]];
    const q2=superP(dw(a), dt(a)-7.0, 0.5, 2.4, th+0.01); const tx=[0,q2[1]-q[1],q2[0]-q[0]]; let n=nrm([0,tx[2],-tx[1]]); if(n[1]<0) n=mul(n,-1); return addv(p,mul(n,off)); };
  const dpp=(a0,a1,t0,t1,o0,o1,mat,na,nt)=>sheet((u,v)=>dP(lerp(a0,a1,u),lerp(t0,t1,v),o1),(u,v)=>dP(lerp(a0,a1,u),lerp(t0,t1,v),o0),na,nt,mat);
  [16.6,18.0,20.5,23.0,25.5,28.0,30.5,32.0,33.4].forEach(a=>{ const tm=(a<19||a>31.5)?1.25:0.5; dpp(a,a+0.035,-tm,tm,-0.02,0.012,seam,1,16); });
  [-0.42,0.42].forEach(t=>dpp(17.2,33.8,t,t+0.012*Math.sign(t),-0.02,0.012,seam,10,1));
  for(let i=0;i<14;i++){ const a=17.5+rnd()*15.5, t=-0.45+rnd()*0.8; dpp(a,a+0.4,t,t+0.12,-0.02,0.016,rnd()<0.5?bodyD:bodyL,1,1); }
  [21.0,26.5].forEach(a=>{ dpp(a,a+1.0,-0.16,0.16,-0.02,0.016,bodyL,1,2); dpp(a-0.03,a+1.03,-0.18,-0.16,-0.02,0.022,frameM,1,1); dpp(a-0.03,a+1.03,0.16,0.18,-0.02,0.022,frameM,1,1); });
}

// ======================================================================
// LIFTING SURFACES
// ======================================================================
function surface(r, t, up, lowK){
  const S={r,t,up,lowK};
  S.at=s=>({le:L3(r.le,t.le,s), c:lerp(r.c,t.c,s), th:lerp(r.t,t.t,s)});
  S.pt=(s,u,side,off=0)=>{ const q=S.at(s), h=yt(u,q.th)*q.c*(side>0?1:lowK);
    return addv([q.le[0]-u*q.c, q.le[1], q.le[2]], mul(up, side*(h+off))); };
  S.mesh=(mat, ns=8, Mm=16, parent)=>{
    const us=[]; for(let k=0;k<=Mm;k++) us.push((1-Math.cos(PI*k/Mm))/2);
    const rings=[]; for(let i=0;i<=ns;i++){ const s=i/ns, ring=[];
      for(let k=Mm;k>=0;k--) ring.push(S.pt(s,us[k],1));
      for(let k=1;k<=Mm;k++) ring.push(S.pt(s,us[k],-1));
      rings.push(ring); }
    return loft(rings, mat, parent);
  };
  S.patch=(s0,s1,u0,u1,side,o0,o1,mat,ns=2,nu=2,parent)=>sheet(
    (a,b)=>S.pt(lerp(s0,s1,a),lerp(u0,u1,b),side,o1), (a,b)=>S.pt(lerp(s0,s1,a),lerp(u0,u1,b),side,o0), ns, nu, mat, parent);
  return S;
}

// ---------------- wing (high, swept 25 deg, anhedral) ----------------
const WZ0=1.0, WZ1=25.6;
const WING={};
[-1,1].forEach(sd=>{
  WING[sd]=surface({le:[7.6,8.15,sd*WZ0], c:12.0, t:0.13}, {le:[-6.0,6.86,sd*WZ1], c:3.3, t:0.10}, [0,1,0], 0.8);
  WING[sd].mesh(body, 10, 18).name='wing';
});
const sOf=z=>(Math.abs(z)-WZ0)/(WZ1-WZ0);
const wAt=z=>{ const q=WING[1].at(sOf(z)); return {s:sOf(z), le:q.le[0], c:q.c, y:q.le[1], th:q.th}; };
const wLow=(x,z)=>{ const w=wAt(z), u=Math.max(0,Math.min(1,(w.le-x)/w.c)); return w.y-yt(u,w.th)*w.c*0.8; };
const wUp=(x,z)=>{ const w=wAt(z), u=Math.max(0,Math.min(1,(w.le-x)/w.c)); return w.y+yt(u,w.th)*w.c; };

// ---------------- winglets ----------------
const WL={};
[-1,1].forEach(sd=>{
  WL[sd]=surface({le:[-5.78,6.9,sd*25.45], c:3.0, t:0.09}, {le:[-8.35,9.78,sd*25.86], c:1.3, t:0.08}, nrm([0,-0.137,sd*0.99]), 1);
  WL[sd].mesh(body, 5, 12).name='winglet';
  // root blend fairing over the wing tip
  WING[sd].patch(0.985,1.0,0.02,0.92,1,-0.02,0.05,body,1,4);
});

// ---------------- vertical fin, fillet, T-tail ----------------
const FIN=surface({le:[-12.0,7.0,0], c:10.6, t:0.11}, {le:[-18.6,16.02,0], c:5.6, t:0.10}, [0,0,1], 1);
FIN.mesh(body, 8, 16).name='fin';
{ // dorsal fillet ahead of the fin
  const rings=[]; for(let i=0;i<=10;i++){ const k=i/10, x=lerp(-7.6,-13.4,k), w=0.05+0.55*Math.pow(k,1.3), top=7.62+1.25*Math.pow(k,1.6);
    const r=[]; for(let j=0;j<24;j++){ const q=superP(w, top-7.2, 0.4, 2.2, j/24*2*PI); r.push([x, 7.2+q[1], q[0]]); } rings.push(r); }
  loft(rings, body).name='fin fillet';
}
const STAB={};
[-1,1].forEach(sd=>{
  STAB[sd]=surface({le:[-18.4,16.24,0], c:5.9, t:0.10}, {le:[-23.8,16.24,sd*9.91], c:2.5, t:0.09}, [0,1,0], 1);
  STAB[sd].mesh(body, 6, 14).name='stab';
});
{ // bullet fairing at the fin / stabiliser junction
  const prof=[[-16.9,0.02],[-17.3,0.26],[-18.0,0.4],[-19.5,0.46],[-22.5,0.46],[-24.3,0.36],[-25.4,0.12],[-25.6,0.02]];
  const rings=prof.map(([x,r])=>{ const ring=[]; for(let j=0;j<24;j++){ const a=j/24*2*PI; ring.push([x,16.26+r*Math.cos(a),r*1.05*Math.sin(a)]); } return ring; });
  loft(rings, body).name='tail bullet';
  add(new THREE.SphereGeometry(0.07,10,8), lampW, -25.62, 16.26, 0);           // tail light
  add(new THREE.SphereGeometry(0.08,10,8), navR, -20.5, 16.74, 0);               // anti-collision beacon on top
  add(cyl(0.09,0.12,0.06,10), steel, -20.5, 16.71, 0);
}

// ======================================================================
// ENGINES (P&W F117) on pylons
// ======================================================================
const NP=[[-6.9,0.93],[-6.2,1.06],[-5.0,1.24],[-3.6,1.36],[-2.0,1.41],[-0.8,1.39],[-0.25,1.32]];
const nR=pchip(NP.map(p=>p[0]), NP.map(p=>p[1]));
function engine(sd, z){
  const w=wAt(z), xi=w.le+4.3, yc=wLow(w.le-0.3*w.c, z)-1.68;
  const G=group(xi, yc, z);
  const circ=(x,r,n=36)=>{ const ring=[]; for(let j=0;j<n;j++){ const a=j/n*2*PI; ring.push([x, r*Math.cos(a), r*Math.sin(a)]); } return ring; };
  const rings=[]; for(let x=-6.9;x<-0.3;x+=0.33) rings.push(circ(x,nR(x)));
  [[-0.25,1.32],[-0.1,1.27],[-0.02,1.22],[0.02,1.17],[0.0,1.11],[-0.12,1.05],[-0.75,0.99]].forEach(([x,r])=>rings.push(circ(x,r)));
  loft(rings, body, G, false).name='nacelle';
  ROT(add(new THREE.TorusGeometry(1.14,0.06,8,36), metal, 0.0,0,0, G), 0,PI/2,0);           // inlet lip
  ROT(add(cyl(1.0,1.0,0.06,32), darkM, -0.74,0,0, G), 0,0,PI/2);                             // fan case face
  ROT(add(new THREE.ConeGeometry(0.34,0.62,20), metal, -0.42,0,0, G), 0,0,-PI/2);            // spinner
  for(let i=0;i<30;i++){ const bg=group(-0.66,0,0,G); bg.rotation.x=i/30*2*PI;
    ROT(add(box(0.04,0.62,0.16,0.01), fanM, 0,0.66,0, bg), 0,0.6,0); }
  // exhaust: mixer lobes, plug, nozzle interior
  ROT(add(cyl(0.9,0.9,0.05,28), darkM, -6.55,0,0, G), 0,0,PI/2);
  for(let i=0;i<18;i++){ const bg=group(-6.5,0,0,G); bg.rotation.x=i/18*2*PI+0.13;
    add(box(0.18,0.32,0.07,0.02), burnt, 0,0.66,0, bg); }
  ROT(add(new THREE.ConeGeometry(0.55,1.7,20), burnt, -6.85,0,0, G), 0,0,PI/2);
  // thrust-reverser translating cowl lines and fan cowl seams
  [-2.55,-4.7].forEach(x=>ROT(add(new THREE.CylinderGeometry(nR(x)+0.015,nR(x)+0.015,0.07,36,1,true), seam, x,0,0, G), 0,0,PI/2));
  ROT(add(new THREE.CylinderGeometry(nR(-6.3)+0.012,nR(-6.3)+0.012,0.06,36,1,true), seam, -6.3,0,0, G), 0,0,PI/2);
  [0.7,2.3,3.9,5.5].forEach(a=>{ const bg=group(-3.6,0,0,G); bg.rotation.x=a;
    add(box(0.75,0.12,0.2,0.04), body, 0,1.36,0, bg); });                                   // reverser actuator fairings
  [-0.35,0.35,PI-0.35,PI+0.35].forEach(a=>{ const bg=group(-1.4,0,0,G); bg.rotation.x=a;
    add(box(2.0,0.03,0.04,0.01), seam, 0,1.405,0, bg); });                                   // fan cowl split lines
  [PI*0.62,PI*1.38].forEach(a=>{ const bg=group(-2.0,0,0,G); bg.rotation.x=a;
    add(box(0.5,0.05,0.22,0.02), seam, 0,1.4,0, bg); });                                     // cowl vents
  // fan cowl latches along the bottom, access doors, inlet seam ring, fire-bottle / oil access
  for(let i=0;i<4;i++){ const bg=group(-0.7-i*0.45,0,0,G); bg.rotation.x=PI; add(box(0.22,0.04,0.12,0.01), steel, 0,nR(-0.7-i*0.45)+0.01,0, bg); }
  ROT(add(new THREE.CylinderGeometry(nR(-0.55)+0.012,nR(-0.55)+0.012,0.05,36,1,true), seam, -0.55,0,0, G), 0,0,PI/2);
  ROT(add(new THREE.CylinderGeometry(nR(-5.6)+0.012,nR(-5.6)+0.012,0.05,36,1,true), seam, -5.6,0,0, G), 0,0,PI/2);
  [[-1.3,1.9],[-1.9,4.4],[-3.1,1.2],[-4.2,5.1],[-5.0,2.4],[-1.6,0.9]].forEach(([x,a])=>{ const bg=group(x,0,0,G); bg.rotation.x=a;
    add(box(0.45,0.03,0.3,0.01), bodyD, 0,nR(x)+0.005,0, bg); });
  // pylon
  const pyl=surface({le:[xi-1.0, yc+0.88, z], c:6.7, t:0.10}, {le:[w.le+0.9, wLow(w.le-0.2*w.c,z)+0.35, z], c:5.3, t:0.12}, [0,0,1], 1);
  pyl.mesh(body, 3, 12).name='pylon';
  [0.25,0.55].forEach(s=>[-1,1].forEach(side=>pyl.patch(s,s+0.03,0.05,0.95,side,-0.01,0.012,seam,1,4)));
  [-1,1].forEach(side=>[[0.1,0.2,0.35],[0.6,0.12,0.22],[0.3,0.6,0.75],[0.65,0.55,0.7]].forEach(([s0,u0,u1])=>pyl.patch(s0,s0+0.12,u0,u1,side,-0.01,0.016,side>0?bodyD:bodyL,1,2)));
  return {xi, yc, G};
}
const ENG={};
[-1,1].forEach(sd=>{ ENG[sd]=[engine(sd, sd*8.9), engine(sd, sd*15.3)]; });

// ======================================================================
// WING DETAIL: control surfaces, panel lines, flap-track fairings
// ======================================================================
const zr=(z0,z1)=>[sOf(z0),sOf(z1)];
[-1,1].forEach(sd=>{
  const W=WING[sd];
  // flaps (upper + lower), gap line in front
  [[3.1,8.35],[9.45,14.75],[15.85,18.95]].forEach(([z0,z1])=>{ const [s0,s1]=zr(z0,z1);
    W.patch(s0,s1,0.735,0.985,1,-0.01,0.022,bodyD,2,3);
    W.patch(s0,s1,0.70,0.985,-1,-0.01,0.02,bodyD,2,3);
    W.patch(s0,s1,0.725,0.735,1,-0.01,0.024,frameM,2,1); });
  // ailerons
  [[19.15,22.3],[22.4,25.3]].forEach(([z0,z1])=>{ const [s0,s1]=zr(z0,z1);
    W.patch(s0,s1,0.75,0.985,1,-0.01,0.022,bodyD,2,3);
    W.patch(s0,s1,0.75,0.985,-1,-0.01,0.02,bodyD,2,3);
    W.patch(s0,s1,0.74,0.75,1,-0.01,0.024,frameM,2,1); });
  // spoilers (8 per side)
  for(let i=0;i<8;i++){ const z0=3.2+i*1.97, z1=z0+1.85; const [s0,s1]=zr(z0,z1);
    W.patch(s0,s1,0.60,0.715,1,-0.01,0.018,bodyL,1,2);
    W.patch(s0,s1,0.595,0.60,1,-0.01,0.02,frameM,1,1); }
  // leading-edge slats
  [[3.3,8.2],[9.6,14.6],[16.0,20.6],[20.7,25.25]].forEach(([z0,z1])=>{ const [s0,s1]=zr(z0,z1);
    W.patch(s0,s1,0.004,0.105,1,-0.01,0.018,bodyL,3,3);
    W.patch(s0,s1,0.004,0.07,-1,-0.01,0.018,bodyL,3,2);
    W.patch(s0,s1,0.105,0.112,1,-0.01,0.02,frameM,2,1);
    for(let k=0;k<3;k++){ const s=lerp(s0,s1,0.15+k*0.35); W.patch(s-0.004,s+0.004,0.02,0.12,-1,-0.02,0.045,body,1,2); } // slat track fairings
  });
  // spanwise panel lines (upper and lower) and chordwise rib lines
  for(let i=0;i<24;i++){ const s0=0.08+i*0.038, s1=s0+0.036;
    [0.16,0.3,0.45,0.58].forEach(u=>W.patch(s0,s1,u,u+0.004,1,-0.01,0.012,seam,1,1));
    [0.2,0.4,0.6].forEach(u=>W.patch(s0,s1,u,u+0.004,-1,-0.01,0.012,seam,1,1));
    W.patch(s0+0.036,s0+0.038,0.115,0.595,1,-0.01,0.012,seam,1,3);
    W.patch(s0+0.036,s0+0.038,0.075,0.69,-1,-0.01,0.012,seam,1,3); }
  // access panels (upper & lower)
  for(let i=0;i<60;i++){ const s=0.07+rnd()*0.86, u=0.18+rnd()*0.36, ds=0.008+rnd()*0.012, du=0.03+rnd()*0.03;
    W.patch(s,s+ds,u,u+du,1,-0.01,0.016,rnd()<0.5?bodyD:bodyL,1,1); }
  for(let i=0;i<60;i++){ const s=0.07+(i/60)*0.86, u=0.3+rnd()*0.08;
    W.patch(s,s+0.012,u,u+0.035,-1,-0.01,0.016,bodyD,1,1); }
  // flap-track (hinge) fairings: canoes under the trailing edge
  [4.6, 8.9, 12.2, 15.3, 19.0].forEach(zz=>{
    const z=sd*zz, w=wAt(z), x0=w.le-0.42*w.c, x1=w.le-w.c-(zz>17?0.45:0.8), teY=wLow(w.le-w.c,z);
    const rings=[]; for(let i=0;i<=12;i++){ const k=i/12, x=lerp(x0,x1,k);
      const top=(x>w.le-w.c? wLow(x,z) : teY)+0.12, h=0.04+0.72*Math.sin(Math.min(1,k*1.4)*PI*0.5)*(1-Math.pow(k,2.5)), hw=0.04+0.2*Math.sin(Math.min(1,k*1.8)*PI*0.5)*(1-0.75*Math.pow(k,3));
      const r=[]; for(let j=0;j<20;j++){ const q=superP(hw, 0.15, h, 2.3, j/20*2*PI); r.push([x, top-0.15+q[1]*1, z+q[0]]); } rings.push(r); }
    loft(rings, body).name='flap track fairing';
    add(box(0.5,0.05,0.44,0.02), seam, lerp(x0,x1,0.55), wLow(lerp(x0,x1,0.55),z)-0.02, z);
  });
  // static dischargers on aileron trailing edges
  [19.6,21.2,22.8,24.2,25.1].forEach(zz=>{ const z=sd*zz, w=wAt(z), te=w.le-w.c;
    ROT(add(cyl(0.012,0.02,0.4,5), darkM, te-0.17, wLow(te,z)+0.01, z), 0,0,PI/2); });
  // nav lights + formation lights at the wing tip
  const tipLE=W.pt(0.995,0.02,1);
  add(box(0.3,0.12,0.12,0.03), sd>0?navG:navR, tipLE[0]-0.1, tipLE[1], sd*25.55);
  W.patch(0.94,0.985,0.3,0.36,1,-0.01,0.02,slime,1,1);
  [6.0,11.5,17.0,21.5].forEach(zz=>{ const z=sd*zz, w=wAt(z), x=w.le-0.42*w.c; add(cyl(0.12,0.12,0.06,12), lightG, x, wUp(x,z)+0.0, z); });
  // fuel vent and dump mast
  ROT(add(cyl(0.03,0.05,0.35,6), steel, -6.9, wLow(-6.9,sd*23.5)-0.12, sd*23.5), 0,0,0.3);
  // winglet details: team band (both faces), dischargers, panel lines
  [1,-1].forEach(side=>{ WL[sd].patch(0.4,0.62,0.02,0.97,side,-0.01,0.025,team,2,5);
    WL[sd].patch(0.1,0.12,0.05,0.9,side,-0.01,0.015,seam,1,3); WL[sd].patch(0.8,0.82,0.05,0.9,side,-0.01,0.015,seam,1,3); });
  [0.55,0.95].forEach(s=>{ const p=WL[sd].pt(s,1.0,1); ROT(add(cyl(0.012,0.02,0.36,5), darkM, p[0]-0.16, p[1], p[2]), 0,0,PI/2); });
});

// ======================================================================
// TAIL DETAIL
// ======================================================================
[1,-1].forEach(side=>{
  FIN.patch(0.04,0.47,0.70,0.985,side,-0.01,0.022,bodyD,3,3);     // lower rudder
  FIN.patch(0.49,0.94,0.70,0.985,side,-0.01,0.022,bodyD,3,3);     // upper rudder
  FIN.patch(0.04,0.94,0.69,0.70,side,-0.01,0.024,frameM,3,1);
  FIN.patch(0.475,0.485,0.70,0.985,side,-0.01,0.024,frameM,1,2);
  FIN.patch(0.52,0.68,0.02,0.97,side,-0.01,0.028,team,2,6);       // team band on the fin
  for(let k=0;k<5;k++) FIN.patch(0.1+k*0.17,0.105+k*0.17,0.06,0.68,side,-0.01,0.014,seam,1,3);
  [0.25,0.45].forEach(u=>FIN.patch(0.05,0.95,u,u+0.004,side,-0.01,0.014,seam,3,1));
  FIN.patch(0.3,0.34,0.3,0.36,side,-0.01,0.018,slime,1,1);         // formation light
  for(let i=0;i<5;i++){ const s=0.08+rnd()*0.8, u=0.12+rnd()*0.5; FIN.patch(s,s+0.03,u,u+0.05,side,-0.01,0.016,bodyL,1,1); }
});
[0.3,0.7].forEach(s=>{ const p=FIN.pt(s,1,1); ROT(add(cyl(0.012,0.02,0.4,5), darkM, p[0]-0.17, p[1], 0), 0,0,PI/2); });
[-1,1].forEach(sd=>{
  const ST=STAB[sd];
  for(let i=0;i<4;i++){ const s0=0.06+i*0.235, s1=s0+0.225;                 // four elevator segments
    ST.patch(s0,s1,0.69,0.985,1,-0.01,0.02,bodyD,2,3); ST.patch(s0,s1,0.69,0.985,-1,-0.01,0.02,bodyD,2,3);
    ST.patch(s0,s1,0.68,0.69,1,-0.01,0.022,frameM,2,1); }
  for(let i=0;i<6;i++){ const s=0.1+i*0.15; ST.patch(s,s+0.006,0.05,0.67,1,-0.01,0.012,seam,1,3); ST.patch(s,s+0.006,0.05,0.67,-1,-0.01,0.012,seam,1,3); }
  [0.2,0.45].forEach(u=>{ ST.patch(0.05,0.97,u,u+0.006,1,-0.01,0.012,seam,3,1); ST.patch(0.05,0.97,u,u+0.006,-1,-0.01,0.012,seam,3,1); });
  ST.patch(0.0,0.97,0.004,0.06,1,-0.01,0.015,bodyL,3,2);                     // leading-edge de-ice strip
  [0.3,0.55,0.8].forEach(s=>{ const p=ST.pt(s,0.6,-1);                       // elevator hinge fairings
    const rings=[]; for(let i=0;i<=6;i++){ const k=i/6, x=p[0]+0.3-k*(ST.at(s).c*0.48), h=0.04+0.22*Math.sin(Math.min(1,k*1.4)*PI/2)*(1-k*k*0.6);
      const r=[]; for(let j=0;j<14;j++){ const q=superP(0.09,0.1,h,2.2,j/14*2*PI); r.push([x, p[1]+0.05+q[1], p[2]+q[0]]); } rings.push(r); }
    loft(rings, body).name='hinge fairing'; });
  [0.75,0.88,0.99].forEach(s=>{ const p=ST.pt(s,1,1); ROT(add(cyl(0.012,0.02,0.38,5), darkM, p[0]-0.16, p[1], p[2]), 0,0,PI/2); });
});

// ======================================================================
// FUSELAGE DETAIL
// ======================================================================
// cockpit glazing: windshield (4 panels), side windows (2 per side), frames
{
  const WS=[[-0.6,-0.31],[-0.29,-0.02],[0.02,0.29],[0.31,0.6]];
  WS.forEach(([t0,t1])=>fp(3.05,4.35,t0,t1,-0.02,0.03,glass,3,3));
  [-0.605,-0.3,0.0,0.3,0.605].forEach(t=>fp(3.0,4.4,t-0.022,t+0.022,-0.02,0.045,frameM,3,1));
  fp(2.98,3.06,-0.63,0.63,-0.02,0.045,frameM,1,8); fp(4.33,4.41,-0.63,0.63,-0.02,0.045,frameM,1,8);
  [-1,1].forEach(sd=>{
    fp(4.5,5.25,sd*0.68,sd*1.0,-0.02,0.03,glass,2,2); fp(5.33,6.05,sd*0.7,sd*1.0,-0.02,0.03,glass,2,2);
    [4.46,5.29,6.09].forEach(a=>fp(a-0.04,a+0.04,sd*0.65,sd*1.03,-0.02,0.045,frameM,1,3));
    fp(4.42,6.13,sd*0.645,sd*0.68,-0.02,0.045,frameM,3,1); fp(4.42,6.13,sd*1.0,sd*1.035,-0.02,0.045,frameM,3,1);
    // wipers
    const p=fusP(3.2, sd*0.33, 0.06); ROT(add(box(0.04,0.03,0.6,0.01), darkM, p[0], p[1], p[2]), sd*0.35,0,0.55);
    // pitot probes, AoA vane, static ports
    [[2.0,1.55],[2.3,1.75]].forEach(([a,t])=>{ const q=fusP(a,sd*t,0); const n=fusN(a,sd*t);
      add(box(0.16,0.12,0.04,0.01), steel, q[0], q[1], q[2]+sd*0.01);
      ROT(add(cyl(0.025,0.025,0.42,6), metal, q[0]+0.2, q[1], q[2]+sd*0.03), 0,0,PI/2); });
    { const q=fusP(2.7,sd*1.95,0); add(box(0.12,0.1,0.05,0.01), steel, q[0], q[1], q[2]+sd*0.01); add(box(0.18,0.04,0.12,0.01), metal, q[0]+0.06, q[1], q[2]+sd*0.07); }
    fp(4.0,4.12,sd*1.5,sd*1.56,-0.02,0.02,lightG,1,1);
    // LAIRCM missile-warning / jammer turrets on the chin
    { const q=fusP(3.2,sd*2.3,0), n=fusN(3.2,sd*2.3); add(cyl(0.16,0.2,0.1,12), body, q[0], q[1]-0.02, q[2]).rotation.x=-sd*0.9;
      add(new THREE.SphereGeometry(0.15,12,8), darkM, q[0]+n[0]*0.1, q[1]+n[1]*0.1, q[2]+n[2]*0.1); }
  });
}
// air refuelling receptacle (UARRSI) on the spine with guidance stripes
{
  fp(7.0,8.0,-0.11,0.11,-0.02,0.02,darkM,2,2);
  fp(6.9,7.0,-0.14,0.14,-0.02,0.035,lightG,1,2); fp(8.0,8.1,-0.14,0.14,-0.02,0.035,lightG,1,2);
  [-1,1].forEach(sd=>fp(6.9,8.1,sd*0.11,sd*0.14,-0.02,0.035,lightG,2,1));
  fp(7.25,7.75,-0.07,0.07,-0.02,0.04,steel,1,1);
  for(let k=0;k<6;k++) fp(8.4+k*0.9,8.9+k*0.9,-0.02,0.02,-0.02,0.02,lightG,1,1);
  [-1,1].forEach(sd=>fp(3.8+0.0,6.6,sd*0.16,sd*0.19,-0.02,0.02,lightG,4,1));
}
// crew entry door (left) and escape hatches on top
{
  const sd=-1;
  fp(6.0,7.05,sd*1.8,sd*2.62,-0.02,0.018,bodyL,2,3);
  [[5.97,6.03,1.77,2.65],[7.02,7.08,1.77,2.65]].forEach(([a0,a1,t0,t1])=>fp(a0,a1,sd*t0,sd*t1,-0.02,0.025,frameM,1,3));
  [1.77,2.62].forEach(t=>fp(5.97,7.08,sd*(t-0.02),sd*(t+0.02),-0.02,0.025,frameM,2,1));
  fp(6.3,6.75,sd*1.95,sd*2.12,-0.02,0.03,glass,1,1);
  { const q=fusP(6.85,sd*2.3,0.04); add(box(0.2,0.05,0.05,0.01), steel, q[0], q[1], q[2]); }
  for(const a of [10.5,20.0,31.5]){ fp(a,a+0.9,-0.18,0.18,-0.02,0.016,bodyL,1,2);
    fp(a-0.03,a+0.93,-0.2,-0.18,-0.02,0.022,frameM,1,1); fp(a-0.03,a+0.93,0.18,0.2,-0.02,0.022,frameM,1,1); }
}
// paratroop doors (both sides, aft of the sponsons) with deflectors and windows; cargo windows
[-1,1].forEach(sd=>{
  fp(34.55,35.65,sd*1.72,sd*2.58,-0.02,0.018,bodyL,2,3);
  [34.52,35.68].forEach(a=>fp(a-0.03,a+0.03,sd*1.7,sd*2.6,-0.02,0.025,frameM,1,3));
  [1.7,2.58].forEach(t=>fp(34.5,35.7,sd*(t-0.02),sd*(t+0.02),-0.02,0.025,frameM,2,1));
  fp(34.9,35.3,sd*1.85,sd*2.0,-0.02,0.03,glass,1,1);
  fp(34.2,34.4,sd*1.7,sd*2.6,-0.02,0.05,body,1,3);                 // air deflector (stowed)
  [8.6,12.2,15.6].forEach(a=>{ fp(a,a+0.36,sd*1.72,sd*1.84,-0.02,0.03,glass,1,1); fp(a-0.05,a+0.41,sd*1.70,sd*1.86,-0.02,0.018,frameM,1,1); });
});
// cargo ramp and aft pressure door outlines on the upswept underside
{
  [PI-0.95,PI+0.95].forEach(t=>fp(36.6,51.7,t-0.012,t+0.012,-0.02,0.02,frameM,10,1));
  fp(36.55,36.65,PI-0.96,PI+0.96,-0.02,0.02,frameM,1,8);
  fp(44.95,45.05,PI-0.96,PI+0.96,-0.02,0.02,frameM,1,8);
  fp(45.0,51.7,PI-0.012,PI+0.012,-0.02,0.02,frameM,6,1);
  [38.5,40.5,42.5].forEach(a=>fp(a,a+0.05,PI-0.9,PI+0.9,-0.02,0.012,seam,1,8));
  [-1,1].forEach(sd=>{ for(const a of [37.4,40.0,42.6]){ fp(a,a+0.9,sd*(0.95+0.012),sd*1.15,-0.02,0.08,body,1,1); } }); // ramp hinge/actuator fairings
}
// segmented team-colour stripes along both fuselage sides (follow the curve and the tail upsweep)
[-1,1].forEach(sd=>{
  for(let a=9.2;a<47.2;a+=2.65){ const a1=Math.min(a+2.2,47.6); fp(a,a1,sd*1.08,sd*1.26,-0.02,0.05,team,6,2); }
});
// panel seams: frame rings and longitudinal lap joints
{
  const rings=[]; for(let a=7.6;a<=47.0;a+=1.1) rings.push(a);
  rings.forEach(a=>fp(a,a+0.035,-PI*0.92,PI*0.92,-0.02,0.012,seam,1,48));
  const TH=[0.42,0.86,1.4,1.9,2.4];
  for(let i=0;i<rings.length-1;i++) TH.forEach(t=>[-1,1].forEach(sd=>fp(rings[i]+0.035,rings[i+1],sd*t,sd*(t+0.012),-0.02,0.012,seam,2,1)));
  // random access panels
  for(let i=0;i<380;i++){ const a=8+rnd()*37, t=(rnd()<0.5?-1:1)*(0.15+rnd()*2.6), da=0.25+rnd()*0.5, dt=0.04+rnd()*0.1;
    if(t>1.0&&t<1.32||t<-1.0&&t>-1.32) continue;
    fp(a,a+da,t,t+dt,-0.02,0.016,rnd()<0.5?bodyD:bodyL,1,1); }
}
// antennas (blades on the spine and belly) with bases
function blade(a, top, h, len, mat){
  const th=top?0:PI, p=fusP(a,th,0), sg=top?1:-1;
  add(box(len+0.16,0.07,0.22,0.02), steel, p[0], p[1]+sg*0.0, 0);
  const pts=[[p[0]+len/2,p[1]-sg*0.02],[p[0]-len/2,p[1]-sg*0.02],[p[0]-len/2-h*0.45,p[1]+sg*h],[p[0]-len/2-h*0.45+len*0.45,p[1]+sg*h]];
  if(!top) pts.reverse();
  K.extrude(pts, 0.05, mat||steel, 0, ROOT, 0.01);
}
[[9.2,0.55,0.5],[11.6,0.3,0.35],[13.5,0.45,0.4],[15.0,0.25,0.3],[36.5,0.4,0.4],[38.2,0.3,0.35],[40.0,0.5,0.5],[42.5,0.3,0.3],[45.0,0.35,0.35]].forEach(([a,h,l])=>blade(a,true,h,l));
[[7.5,0.35,0.4],[9.5,0.25,0.3],[11.0,0.4,0.35],[13.2,0.3,0.3],[15.0,0.2,0.25],[17.0,0.3,0.3]].forEach(([a,h,l])=>blade(a,false,h,l));
{ // SATCOM fairing on the spine, beacon, upper/lower anti-collision lights
  const rings=[]; for(let i=0;i<=8;i++){ const k=i/8, a=lerp(11.9,14.6,k), p=fusP(a,0,0), hh=0.05+0.3*Math.sin(k*PI), w=0.05+0.45*Math.sin(k*PI);
    const r=[]; for(let j=0;j<16;j++){ const q=superP(w,hh,0.1,2.2,j/16*2*PI); r.push([p[0], p[1]-0.05+q[1], q[0]]); } rings.push(r); }
  loft(rings, bodyL).name='satcom fairing';
  const t=fusP(17.4,PI,0); add(cyl(0.12,0.1,0.08,10), steel, t[0], t[1]-0.03, 0); add(new THREE.SphereGeometry(0.1,10,8), navR, t[0], t[1]-0.09, 0);
  const u=fusP(26.0,PI,0); add(cyl(0.12,0.1,0.08,10), steel, u[0], u[1]-0.03, 0); add(new THREE.SphereGeometry(0.1,10,8), lampW, u[0], u[1]-0.09, 0);
}
// formation (slime) lights and LAIRCM on the tail
[-1,1].forEach(sd=>{
  fp(6.6,7.6,sd*1.05,sd*1.12,-0.02,0.03,slime,1,1);
  fp(44.0,45.2,sd*0.95,sd*1.02,-0.02,0.03,slime,1,1);
  const q=fusP(48.0,sd*2.2,0), n=fusN(48.0,sd*2.2);
  add(cyl(0.16,0.2,0.1,12), body, q[0], q[1], q[2]).rotation.x=-sd*1.0;
  add(new THREE.SphereGeometry(0.15,12,8), darkM, q[0]+n[0]*0.1, q[1]+n[1]*0.1, q[2]+n[2]*0.1);
  // flare dispensers on the upswept tail sides
  fp(46.0,47.6,sd*2.05,sd*2.4,-0.02,0.02,darkM,2,2);
  for(let i=0;i<5;i++) for(let j=0;j<3;j++) fp(46.08+i*0.3,46.3+i*0.3,sd*(2.08+j*0.105),sd*(2.16+j*0.105),-0.02,0.035,steel,1,1);
});

// ======================================================================
// SPONSON DETAIL (doors, seams, APU, flares, landing lights)
// ======================================================================
[-1,1].forEach(sd=>{
  [19.4,22.2,25.0,27.8,30.6].forEach(a=>pp(sd,a,a+0.035,-PI*0.15,PI*0.98,-0.02,0.012,seam,1,20));
  [0.55,1.35,2.2].forEach(t=>pp(sd,19.5,32.2,t,t+0.01,-0.02,0.012,seam,8,1));
  // gear doors on the bottom (closed, slots around struts)
  pp(sd,21.8,29.2,PI*0.86,PI*0.96,-0.02,0.016,bodyD,4,1); pp(sd,21.8,29.2,PI*0.62,PI*0.72,-0.02,0.016,bodyD,4,1);
  [21.8,29.2].forEach(a=>pp(sd,a-0.03,a+0.03,PI*0.6,PI*0.98,-0.02,0.02,frameM,1,4));
  // access panels
  for(let i=0;i<12;i++){ const a=20+rnd()*11, t=0.2+rnd()*1.7; pp(sd,a,a+0.4,t,t+0.12,-0.02,0.016,rnd()<0.5?bodyD:bodyL,1,1); }
  // landing / taxi lights in the sponson nose
  [[18.2,1.6],[18.35,2.1]].forEach(([a,t])=>{ const q=podP(sd,a,t,0), n=podN(sd,a,t);
    const l=add(cyl(0.16,0.16,0.08,14), lampW, q[0]+n[0]*0.01, q[1]+n[1]*0.01, q[2]+n[2]*0.01); l.lookAt(q[0]+n[0]*5, q[1]+n[1]*5, q[2]+n[2]*5); l.rotateX(PI/2);
    const r=add(new THREE.TorusGeometry(0.17,0.03,6,14), steel, q[0], q[1], q[2]); r.lookAt(q[0]+n[0]*5, q[1]+n[1]*5, q[2]+n[2]*5); });
  // flare dispensers on the aft sponson sides
  pp(sd,31.0,32.4,1.95,2.35,-0.02,0.02,darkM,2,2);
  for(let i=0;i<4;i++) for(let j=0;j<3;j++) pp(sd,31.08+i*0.32,31.3+i*0.32,1.98+j*0.12,2.07+j*0.12,-0.02,0.035,steel,1,1);
  // jacking pads
  [20.2,30.0].forEach(a=>{ const q=podP(sd,a,PI*0.8,0); add(box(0.3,0.08,0.3,0.02), steel, q[0], q[1]+0.0, q[2]); });
});
{ // APU intake and exhaust on the left sponson nose
  const sd=-1; pp(sd,19.0,19.8,0.35,0.75,-0.02,0.025,darkM,1,2);
  pp(sd,18.95,19.85,0.32,0.36,-0.02,0.035,steel,1,1); pp(sd,18.95,19.85,0.74,0.78,-0.02,0.035,steel,1,1);
  const q=podP(sd,20.6,1.5,0), n=podN(sd,20.6,1.5);
  const e=add(cyl(0.24,0.28,0.18,14), burnt, q[0], q[1], q[2]); e.lookAt(q[0]+n[0]*5,q[1]+n[1]*5,q[2]+n[2]*5); e.rotateX(PI/2);
  const e2=add(cyl(0.17,0.17,0.2,14), darkM, q[0]+n[0]*0.03, q[1]+n[1]*0.03, q[2]+n[2]*0.03); e2.lookAt(q[0]+n[0]*5,q[1]+n[1]*5,q[2]+n[2]*5); e2.rotateX(PI/2);
}

// ======================================================================
// LANDING GEAR
// ======================================================================
function wheel(x,y,z,r,w,sd,bolts=8){
  ROT(add(cyl(r,r,w,28), tyre, x,y,z), PI/2,0,0);
  [-0.36,-0.18,0,0.18,0.36].forEach(k=>add(new THREE.TorusGeometry(r-0.004,0.016,4,32), tread, x,y,z+k*w));       // tread grooves
  [-1,1].forEach(k=>add(new THREE.TorusGeometry(r*0.8,0.03,5,28), tyre, x,y,z+k*w*0.48));              // sidewall beads
  ROT(add(cyl(r*0.6,r*0.6,w+0.02,22), wheelM, x,y,z), PI/2,0,0);
  ROT(add(cyl(r*0.32,r*0.36,w+0.08,16), wheelM, x,y,z), PI/2,0,0);
  ROT(add(cyl(r*0.14,r*0.14,w+0.14,10), chrome, x,y,z), PI/2,0,0);
  for(let i=0;i<bolts;i++){ const a=i/bolts*2*PI; [-1,1].forEach(k=>ROT(add(cyl(0.025,0.025,0.05,6), steel, x+Math.cos(a)*r*0.24, y+Math.sin(a)*r*0.24, z+k*(w/2+0.04)), PI/2,0,0)); }
}
// main gear: three rows of paired wheels under each sponson
[-1,1].forEach(sd=>{
  [23.3,25.5,27.7].forEach(a=>{
    const x=X0-a, r=0.64, zc=sd*5.07;
    wheel(x,r,sd*4.72,r,0.5,sd,10); wheel(x,r,sd*5.42,r,0.5,sd,10);
    ROT(add(cyl(0.085,0.085,1.5,10), steel, x,r,zc), PI/2,0,0);                     // axle
    add(cyl(0.16,0.16,0.3,12), gearM, x,r,zc);                                         // axle beam hub
    add(cyl(0.095,0.095,0.6,10), chrome, x,r+0.42,zc);                                 // oleo piston
    add(cyl(0.14,0.14,0.75,12), gearM, x,r+0.98,zc);                                   // strut cylinder
    add(cyl(0.18,0.18,0.08,12), gearM, x,r+0.66,zc);                                   // gland collar
    const tl=add(box(0.32,0.06,0.08,0.02), steel, x+0.18,r+0.55,zc); tl.rotation.z=0.6; // torque links
    const tu=add(box(0.32,0.06,0.08,0.02), steel, x+0.18,r+0.8,zc); tu.rotation.z=-0.6;
    const br=add(cyl(0.05,0.05,1.0,8), gearM, x-0.35,r+1.1,zc); br.rotation.z=0.6;     // drag brace
    [-1,1].forEach(k=>add(box(0.06,0.5,0.04,0.01), steel, x-0.15,r+0.5,zc+k*0.12));    // brake lines
  });
});
// nose gear: twin wheels
{
  const x=X0-5.3, r=0.5;
  wheel(x,r,0.36,r,0.34,1,8); wheel(x,r,-0.36,r,0.34,-1,8);
  ROT(add(cyl(0.07,0.07,0.85,10), steel, x,r,0), PI/2,0,0);
  add(cyl(0.085,0.085,0.55,10), chrome, x,r+0.3,0);
  add(cyl(0.13,0.13,0.85,12), gearM, x,r+0.95,0);
  add(cyl(0.18,0.18,0.12,12), gearM, x,r+0.6,0);
  const tl=add(box(0.28,0.05,0.07,0.02), steel, x-0.16,r+0.45,0); tl.rotation.z=-0.6;
  const tu=add(box(0.28,0.05,0.07,0.02), steel, x-0.16,r+0.68,0); tu.rotation.z=0.6;
  const db=add(cyl(0.05,0.05,1.1,8), gearM, x+0.4,r+1.05,0); db.rotation.z=-0.55;
  add(box(0.18,0.14,0.22,0.03), steel, x+0.14,r+0.85,0);
  [-1,1].forEach(k=>{ add(cyl(0.07,0.07,0.08,10), lampW, x+0.2,r+0.85,k*0.08).rotation.z=PI/2; });
  // open nose gear doors and well
  fp(4.2,6.6,-0.5,0.5,-0.02,0.01,darkM,2,3);
  [-1,1].forEach(k=>{ add(box(1.9,0.5,0.04,0.02), body, x+0.35,0.92,k*0.64); add(box(1.9,0.04,0.06,0.01), steel, x+0.35,1.15,k*0.64); });
}

// ======================================================================
// EXTRA DETAIL: tail / sponson access panels, belly masts, gear plumbing
// ======================================================================
[1,-1].forEach(side=>{ for(let i=0;i<10;i++){ const s=0.06+rnd()*0.85, u=0.08+rnd()*0.55; FIN.patch(s,s+0.025,u,u+0.04,side,-0.01,0.016,rnd()<0.5?bodyD:bodyL,1,1); } });
[-1,1].forEach(sd=>{
  [1,-1].forEach(side=>{ for(let i=0;i<8;i++){ const s=0.06+rnd()*0.85, u=0.1+rnd()*0.5; STAB[sd].patch(s,s+0.03,u,u+0.05,side,-0.01,0.016,rnd()<0.5?bodyD:bodyL,1,1); } });
  for(let i=0;i<14;i++){ const a=19.5+rnd()*12, t=0.15+rnd()*2.0; pp(sd,a,a+0.3,t,t+0.1,-0.02,0.016,rnd()<0.5?bodyD:bodyL,1,1); }
  // sponson fore/aft fairing seams
  [18.6,33.4].forEach(a=>pp(sd,a,a+0.03,-PI*0.1,PI*0.95,-0.02,0.012,seam,1,16));
  // gear hydraulic lines and up-lock boxes per leg
  [23.3,25.5,27.7].forEach(a=>{ const x=X0-a, zc=sd*5.07;
    add(cyl(0.025,0.025,0.9,6), steel, x+0.16,1.15,zc+sd*0.1);
    add(cyl(0.025,0.025,0.9,6), steel, x+0.16,1.15,zc-sd*0.1);
    add(box(0.22,0.16,0.2,0.03), gearM, x,1.6,zc);
    add(box(0.1,0.1,0.42,0.02), steel, x-0.12,0.92,zc); });
  // static dischargers on the stabiliser tips (lower) and wing-tip trailing edge
  [0.9,0.97].forEach(s=>{ const p=STAB[sd].pt(s,1,-1); ROT(add(cyl(0.012,0.02,0.32,5), darkM, p[0]-0.14, p[1], p[2]), 0,0,PI/2); });
});
// belly: drain masts, antennas, static ports along the underside
[[8.2,0.4],[12.8,-0.4],[16.2,0.35],[33.2,0.0],[35.6,0.45],[35.6,-0.45]].forEach(([a,t])=>{ const q=fusP(a,PI+t,0);
  ROT(add(cyl(0.03,0.06,0.28,6), steel, q[0]-0.05, q[1]-0.12, q[2]), 0,0,-0.45);
  add(box(0.22,0.05,0.12,0.02), steel, q[0], q[1], q[2]); });
for(let i=0;i<8;i++){ const a=9+i*3.2; [-1,1].forEach(sd=>{ const q=fusP(a,sd*1.62,0), n=fusN(a,sd*1.62);
  const c=add(cyl(0.05,0.05,0.04,8), lightG, q[0]+n[0]*0.01, q[1]+n[1]*0.01, q[2]+n[2]*0.01); c.rotation.x=PI/2; }); }

}});
