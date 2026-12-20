// Boeing F-15E Strike Eagle — two-seat all-weather strike fighter (USAF).
// Built from scratch: lofted fuselage, NACA-section wings/tails, conformal fuel tanks with JDAMs,
// wing tanks with AIM-120 / AIM-9X, targeting + navigation pods, gear down.
registerVehicle({ id:'f15e', name:'F-15E Strike Eagle', nation:'United States', role:'Two-seat all-weather strike fighter', build(K){
const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats} = K;
const V3 = THREE.Vector3;
const S = {flatShading:false};
const X = s => 9.7 - s;                      // station from nose tip -> world X (nose at +X)
const sm = t => t<=0?0:t>=1?1:t*t*(3-2*t);
const lerp = (a,b,t) => a+(b-a)*t;
let seed = 1234; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

// ---------------- materials (USAF Gunship Gray, FS 36118) ----------------
const G0 = paint(0x43484e, S);
const PANEL = [paint(0x474c52,S), paint(0x3f444a,S), paint(0x4b5056,S), paint(0x45494f,S), paint(0x3d4248,S)];
const pick = () => PANEL[Math.floor(rnd()*PANEL.length)];
const radM  = paint(0x52575b, S);
const darkM = M(0x151617, S), dk2 = M(0x2b2d30, S), dk3 = M(0x3a3c3f, S);
const metal = M(0x7b7e81, {roughness:0.45, metalness:0.35, flatShading:false});
const chrome= M(0xc2c6ca, {roughness:0.25, metalness:0.6, flatShading:false});
const burn  = M(0x3f3d3b, {roughness:0.55, metalness:0.35, flatShading:false});
const burn2 = M(0x3f3934, {roughness:0.6, metalness:0.3, flatShading:false});
const glassM= M(0x33505f, {roughness:0.1, metalness:0.25, flatShading:false, transparent:true, opacity:0.62});
const tyreM = M(0x1c1c1d, S);
const hubM  = M(0xa8acb0, {roughness:0.5, flatShading:false});
const whiteM= paint(0xdedfda, S);            // gear legs / wells gloss white
const oliveM= paint(0x5b6243, S);            // JDAMs
const yelM  = M(0xd8b23a, S);
const missM = paint(0xd5d6d1, S);            // missiles
const seekM = M(0x3b3f42, S);
const redM  = M(0xc0281f, {emissive:new THREE.Color(0x3a0603), flatShading:false});
const grnM  = M(0x2aa055, {emissive:new THREE.Color(0x052a10), flatShading:false});
const lampM = M(0xf4f1e4, {emissive:new THREE.Color(0x333022), flatShading:false});
const slime = M(0xbfd0a4, S);                // formation strip lights
const team  = mats.team;

// ---------------- geometry builder ----------------
class Geo {
  constructor(){ this.p = []; this.i = []; }
  v(x,y,z){ this.p.push(x,y,z); return this.p.length/3 - 1; }
  t(a,b,c,hx,hy,hz){
    const p = this.p;
    const ux=p[b*3]-p[a*3], uy=p[b*3+1]-p[a*3+1], uz=p[b*3+2]-p[a*3+2];
    const vx=p[c*3]-p[a*3], vy=p[c*3+1]-p[a*3+1], vz=p[c*3+2]-p[a*3+2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    if(nx*hx+ny*hy+nz*hz < 0) this.i.push(a,c,b); else this.i.push(a,b,c);
  }
  q(a,b,c,d,hx,hy,hz){ this.t(a,b,c,hx,hy,hz); this.t(a,c,d,hx,hy,hz); }
  cen(a,b,c){ const p=this.p; return [(p[a*3]+p[b*3]+p[c*3])/3,(p[a*3+1]+p[b*3+1]+p[c*3+1])/3,(p[a*3+2]+p[b*3+2]+p[c*3+2])/3]; }
  build(){
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    const uv = []; for(let k=0;k<this.p.length;k+=3) uv.push(this.p[k]+this.p[k+2]*0.7, this.p[k+1]+this.p[k+2]*0.7);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}
// super-ellipse cross-section  q = {cy, cz, hw, ht, hb, n}; theta 0 = +Z side, PI/2 = top
function secPt(q, th){
  const c = Math.cos(th), s = Math.sin(th), e = 2/q.n;
  return [q.cy + (s>=0?q.ht:q.hb)*Math.sign(s)*Math.pow(Math.abs(s), e), q.cz + q.hw*Math.sign(c)*Math.pow(Math.abs(c), e)];
}
function secNrm(q, th){
  const a = secPt(q, th-0.004), b = secPt(q, th+0.004), p = secPt(q, th);
  let ny = (b[1]-a[1]), nz = -(b[0]-a[0]);
  if(ny*(p[0]-q.cy) + nz*(p[1]-q.cz) < 0){ ny=-ny; nz=-nz; }
  const l = Math.hypot(ny,nz) || 1; return [ny/l, nz/l];
}
// loft along stations s0..s1; o.t0/o.t1 partial strip (fractions of a turn), o.off normal offset
function loftGeo(sec, s0, s1, ns, nt, o={}){
  const G = new Geo(), t0 = o.t0===undefined?0:o.t0, t1 = o.t1===undefined?1:o.t1, full = (t0===0 && t1===1), off = o.off||0;
  const nj = full ? nt : nt+1, rows = [];
  for(let i=0;i<=ns;i++){
    const s = s0 + (s1-s0)*i/ns, q = sec(s), row = [];
    for(let j=0;j<nj;j++){
      const th = 2*Math.PI*(t0 + (t1-t0)*j/nt);
      let [y,z] = secPt(q, th);
      if(off){ const [ny,nz] = secNrm(q, th); y += ny*off; z += nz*off; }
      row.push(G.v(X(s), y, z));
    }
    rows.push({row, q, s});
  }
  for(let i=0;i<ns;i++){
    const A = rows[i], B = rows[i+1], cy = (A.q.cy+B.q.cy)/2, cz = (A.q.cz+B.q.cz)/2;
    for(let j=0;j<nt;j++){
      const j1 = full ? (j+1)%nt : j+1;
      const a=A.row[j], b=B.row[j], c=B.row[j1], d=A.row[j1];
      for(const [p0,p1,p2] of [[a,b,c],[a,c,d]]){ const m = G.cen(p0,p1,p2); G.t(p0,p1,p2, 0, m[1]-cy, m[2]-cz); }
    }
  }
  if(full && o.cap !== false){
    for(const [R, dir] of [[rows[0], Math.sign(X(s0)-X(s1))], [rows[ns], Math.sign(X(s1)-X(s0))]]){
      const c = G.v(X(R.s), R.q.cy, R.q.cz);
      for(let j=0;j<nt;j++) G.t(c, R.row[j], R.row[(j+1)%nt], dir, 0, 0);
    }
  }
  return G.build();
}
const loft = (sec, s0, s1, ns, nt, mat, o) => add(loftGeo(sec, s0, s1, ns, nt, o), mat);
// thin aerofoil solid between root chord A->B and tip chord C->D (points [x,y,z]); o.side = 1/-1 for a surface patch
const fth = u => { u = Math.max(0, Math.min(1, u)); const y = 0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u; return Math.max(y, 0.0012)/0.0501; };
function wingGeo(A,B,C,D,tr,tt,o={}){
  const u0=o.u0===undefined?0:o.u0, u1=o.u1===undefined?1:o.u1, v0=o.v0===undefined?0:o.v0, v1=o.v1===undefined?1:o.v1;
  const nu=o.nu||8, nv=o.nv||3, off=o.off||0, up=o.up||[0,1,0];
  const a=new V3(...A), b=new V3(...B), c=new V3(...C), d=new V3(...D);
  const chord = new V3().subVectors(b,a).add(new V3().subVectors(d,c)).normalize();
  const span  = new V3().subVectors(c,a).add(new V3().subVectors(d,b)).normalize();
  const n = new V3().crossVectors(chord, span).normalize();
  if(n.x*up[0]+n.y*up[1]+n.z*up[2] < 0) n.negate();
  const us = []; for(let k=0;k<=nu;k++){ const w=k/nu; us.push(u0+(u1-u0)*(o.lin ? w : (1-Math.cos(Math.PI*w))/2)); }
  const vs = []; for(let m=0;m<=nv;m++) vs.push(v0+(v1-v0)*m/nv);
  const G = new Geo();
  const P = (u,v,sd) => { const le=a.clone().lerp(c,v), te=b.clone().lerp(d,v); const t=lerp(tr,tt,v)*fth(u)/2*(o.thk||1)+off; return le.lerp(te,u).addScaledVector(n, sd*t); };
  const sides = o.side ? [o.side] : [1,-1], grid = {};
  for(const sd of sides){
    const g = grid[sd] = us.map(u => vs.map(v => { const p = P(u,v,sd); return G.v(p.x,p.y,p.z); }));
    for(let k=0;k<nu;k++) for(let m=0;m<nv;m++) G.q(g[k][m], g[k+1][m], g[k+1][m+1], g[k][m+1], n.x*sd, n.y*sd, n.z*sd);
  }
  if(!o.side){
    const U = grid[1], L = grid[-1];
    for(let m=0;m<nv;m++){ G.q(U[0][m],U[0][m+1],L[0][m+1],L[0][m], -chord.x,-chord.y,-chord.z); G.q(U[nu][m],U[nu][m+1],L[nu][m+1],L[nu][m], chord.x,chord.y,chord.z); }
    for(let k=0;k<nu;k++){ G.q(U[k][0],U[k+1][0],L[k+1][0],L[k][0], -span.x,-span.y,-span.z); G.q(U[k][nv],U[k+1][nv],L[k+1][nv],L[k][nv], span.x,span.y,span.z); }
  }
  return G.build();
}
const wing = (A,B,C,D,tr,tt,mat,o,parent) => add(wingGeo(A,B,C,D,tr,tt,o), mat, 0,0,0, parent);
// body of revolution along local +X: prof [[x,r]...] from tail to nose
function revGeo(prof, seg=14){
  const G = new Geo(), rings = prof.map(([x,r]) => { const ring=[]; for(let j=0;j<seg;j++){ const a=j/seg*Math.PI*2; ring.push(G.v(x, r*Math.cos(a), r*Math.sin(a))); } return ring; });
  for(let k=0;k<prof.length-1;k++){
    const dx = prof[k+1][0]-prof[k][0], dr = prof[k+1][1]-prof[k][1], hx = -dr, hr = dx;
    for(let j=0;j<seg;j++){
      const j1=(j+1)%seg, a=(j+0.5)/seg*Math.PI*2;
      G.q(rings[k][j], rings[k+1][j], rings[k+1][j1], rings[k][j1], hx, hr*Math.cos(a), hr*Math.sin(a));
    }
  }
  return G.build();
}
const rev = (prof, seg, mat, x, y, z, parent) => add(revGeo(prof, seg), mat, x, y, z, parent);
const rgb = (geo, mat, x, y, z, rx=0, ry=0, rz=0, parent) => { const m = add(geo, mat, x, y, z, parent); m.rotation.set(rx, ry, rz); return m; };

// ======================= SECTIONS =======================
// forward fuselage: radome, cockpit, spine, belly (runs aft under the deck)
function secF(s){
  const u = Math.min(1, s/3.3), k = 1 - Math.pow(1-u, 2.1);
  const hw = 0.64*k + 0.16*sm((s-3.3)/3.5);
  const ht = 0.58*k + 0.04*sm((s-3)/2) + 0.22*sm((s-6.6)/1.6) - 0.42*sm((s-9.6)/2.2);
  const hb = 0.56*k + 0.09*sm((s-3)/3) - 0.06*sm((s-10)/2);
  return {cy:1.97 + 0.05*sm(s/5), cz:0, hw:Math.max(hw,0.003), ht:Math.max(ht,0.003), hb:Math.max(hb,0.003), n:2.0 + 0.7*sm((s-2)/4)};
}
// broad upper deck between the tails
function secD(s){
  const a = sm((s-8.0)/2.6), b = sm((s-14.2)/3.4);
  const hw = 0.5 + 1.22*a - 0.17*b;
  const top = 2.84 - 0.07*sm((s-9)/5) - 0.13*b, bot = 1.97;
  return {cy:(top+bot)/2, cz:0, hw, ht:(top-bot)/2, hb:(top-bot)/2, n:2.4 + 3.2*a};
}
// canopy
function hCan(s){
  if(s < 4.6) return 0.6*Math.pow(Math.max(0,(s-3.72)/0.88), 0.85);
  if(s < 6.5) return 0.6 + 0.02*Math.sin((s-4.6)/1.9*Math.PI);
  return 0.6 - 0.36*sm((s-6.5)/1.35);
}
const secCan = s => ({cy:2.57, cz:0, hw:0.47 - 0.07*sm((s-6.8)/1.1) - 0.05*(1-sm((s-3.72)/0.5)), ht:Math.max(0.004, hCan(s)), hb:0.04, n:2.5});
// engine nacelles
const secN = sd => s => { const r = 0.63 - 0.07*sm((s-16.6)/0.75); return {cy:2.02, cz:sd*0.72, hw:r, ht:r, hb:r, n:2.1}; };
// conformal fuel tanks
const CF0 = 8.7, CF1 = 15.3, CFZ = 2.04;
const secC = sd => s => {
  const a = Math.min(1, Math.max(0,(s-CF0)/0.95)), b = Math.min(1, Math.max(0,(CF1-s)/1.7));
  const k = Math.sqrt(Math.max(0, 1-(1-a)*(1-a))) * Math.sqrt(Math.max(0, 1-(1-b)*(1-b)));
  const h = 0.45*(0.3+0.7*k);
  return {cy:1.98, cz:sd*CFZ, hw:0.27*k + 0.004, ht:h, hb:h, n:3.2};
};

// ======================= FUSELAGE =======================
loft(secF, 0, 3.0, 16, 28, radM);
loft(secF, 3.0, 12.0, 36, 28, G0);
loft(secF, 2.96, 3.05, 1, 28, dk2, {off:0.006, t0:0, t1:1, cap:false});               // radome joint
loft(secD, 8.0, 17.7, 30, 36, G0);
loft(secCan, 3.72, 4.62, 8, 24, glassM);                                             // windscreen
loft(secCan, 4.62, 7.9, 22, 24, glassM);                                             // two-seat canopy
loft(secCan, 4.58, 4.7, 1, 24, G0, {off:0.014, t0:0.0, t1:0.5});                    // windscreen arch
loft(secCan, 7.62, 7.92, 2, 24, G0, {off:0.012, t0:0.0, t1:0.5});                    // canopy aft frame
for(const [t0,t1] of [[0,0.035],[0.465,0.5]]) loft(secCan, 3.72, 7.92, 20, 2, G0, {off:0.012, t0, t1}); // sill rails

for(const sd of [1,-1]){
  loft(secN(sd), 11.0, 17.35, 20, 22, G0);
  loft(secC(sd), CF0, CF1, 26, 22, G0);
}

// keel between the engines, carrying the arresting hook
extrude([[X(11.5),2.3],[X(11.5),1.62],[X(17.4),1.76],[X(18.55),1.95],[X(18.6),2.22],[X(17.7),2.36]], 0.34, G0, 0, undefined, 0.06);

const VT = z => (z-1.0)/5.3;
for(const sd of [1,-1]){
  const zc = sd*1.315;
  // ---- intake ducts (raked mouth, top ramp forward of the lower lip) ----
  extrude([[X(6.0),2.55],[X(6.6),1.29],[X(8.0),1.27],[X(11.5),1.33],[X(13.0),1.48],[X(14.2),1.8],[X(14.2),2.55]], 0.93, G0, zc, undefined, 0.03);
  for(const zw of [0.875, 1.755]) extrude([[X(5.25),2.57],[X(5.85),1.28],[X(6.65),1.28],[X(6.05),2.57]], 0.05, G0, sd*zw, undefined, 0.015);
  extrude([[X(5.18),2.585],[X(6.1),2.585],[X(6.1),2.47],[X(5.24),2.47]], 0.93, G0, zc, undefined, 0.02);   // ramp lip
  extrude([[X(5.84),1.265],[X(6.66),1.265],[X(6.66),1.37],[X(5.87),1.37]], 0.93, G0, zc, undefined, 0.02); // lower lip
  extrude([[X(5.9),2.49],[X(6.49),1.35],[X(6.56),1.35],[X(5.97),2.49]], 0.83, darkM, zc, undefined, 0.0);    // duct throat
  extrude([[X(5.3),2.47],[X(5.98),2.12],[X(6.05),2.12],[X(5.38),2.47]], 0.82, dk3, zc, undefined, 0.0);        // first compression ramp
  extrude([[X(5.98),2.12],[X(6.2),2.03],[X(6.26),2.03],[X(6.05),2.12]], 0.82, dk2, zc, undefined, 0.0);        // second ramp
  extrude([[X(5.55),2.45],[X(9.0),2.45],[X(9.0),1.55],[X(5.95),1.55]], 0.06, dk3, sd*0.83, undefined, 0.01);   // diverter plate

  // ---- tail booms ----
  extrude([[X(13.8),2.66],[X(13.8),2.02],[X(18.0),2.08],[X(19.0),2.22],[X(19.05),2.42],[X(18.6),2.63]], 0.3, G0, sd*1.5, undefined, 0.05);

  // ---- wings ----
  const WA=[X(8.4),2.53,sd*1.0], WB=[X(14.9),2.53,sd*1.0], WC=[X(13.925),2.43,sd*6.525], WD=[X(15.45),2.435,sd*6.30];
  wing(WA,WB,WC,WD,0.34,0.08,G0,{u1:0.76,nu:12,nv:10});
  wing(WA,WB,WC,WD,0.34,0.08,G0,{u0:0.76,v1:VT(1.85),nu:4,nv:1,lin:true});
  wing(WA,WB,WC,WD,0.34,0.08,G0,{u0:0.766,v0:VT(1.87),v1:VT(3.95),nu:4,nv:3,lin:true});   // flap
  wing(WA,WB,WC,WD,0.34,0.08,G0,{u0:0.766,v0:VT(3.98),v1:VT(5.95),nu:4,nv:3,lin:true});   // aileron
  wing(WA,WB,WC,WD,0.34,0.08,G0,{u0:0.76,v0:VT(5.97),nu:4,nv:1,lin:true});

  // ---- vertical tails ----
  const FA=[X(14.85),2.55,sd*1.5], FB=[X(18.55),2.55,sd*1.5], FC=[X(17.15),5.63,sd*1.5], FD=[X(18.4),5.63,sd*1.5], up=[0,0,sd];
  wing(FA,FB,FC,FD,0.2,0.07,G0,{u1:0.71,nu:10,nv:8,up});
  wing(FA,FB,FC,FD,0.2,0.07,G0,{u0:0.718,v0:0.07,v1:0.5,nu:4,nv:3,lin:true,up});         // rudder
  wing(FA,FB,FC,FD,0.2,0.07,G0,{u0:0.71,v1:0.065,nu:4,nv:1,lin:true,up});
  wing(FA,FB,FC,FD,0.2,0.07,G0,{u0:0.71,v0:0.505,nu:4,nv:4,lin:true,up});

  // ---- stabilators (dog-tooth leading edge) ----
  wing([X(15.5),2.3,sd*1.68],[X(18.9),2.3,sd*1.68],[X(17.21),2.3,sd*3.12],[X(19.19),2.3,sd*3.12],0.17,0.11,G0,{nu:10,nv:3});
  wing([X(17.04),2.3,sd*3.12],[X(19.19),2.3,sd*3.12],[X(18.55),2.3,sd*4.3],[X(19.43),2.3,sd*4.3],0.11,0.05,G0,{nu:8,nv:2});

  // ---- nozzles ----
  const nz = group(X(17.33), 2.02, sd*0.72);
  rev([[-1.05,0.45],[-1.05,0.505],[-0.5,0.54],[0,0.575],[0,0.5],[-1.05,0.45]], 24, burn, 0,0,0, nz);
  rev([[-0.45,0],[-0.45,0.5]], 18, darkM, 0,0,0, nz);
}
// ======================= LANDING GEAR =======================
const YAX = new V3(0,1,0);
function rod(p1, p2, r, mat, seg=8){
  const A = new V3(...p1), B = new V3(...p2), d = new V3().subVectors(B,A), L = d.length();
  const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2);
  m.quaternion.setFromUnitVectors(YAX, d.normalize()); return m;
}
const chockM = paint(0xc79b2a, S);
const rbf = (x, y, z) => add(box(0.035,0.22,0.008,0.003), redM, x, y, z);       // remove-before-flight streamer
function wheel(x, y, z, r, w, rh, outs){
  const g = group(x, y, z); g.rotation.y = Math.PI/2;
  rev([[-w/2,rh*0.95],[-w/2,r*0.78],[-w*0.42,r*0.94],[-w*0.22,r],[w*0.22,r],[w*0.42,r*0.94],[w/2,r*0.78],[w/2,rh*0.95]], 24, tyreM, 0,0,0, g);
  rev([[-w*0.44,0],[-w*0.44,rh],[w*0.44,rh],[w*0.44,0]], 16, hubM, 0,0,0, g);
  for(const xg of [-w*0.17, 0, w*0.17]) rev([[xg-0.008,r-0.004],[xg-0.008,r+0.003],[xg+0.008,r+0.003],[xg+0.008,r-0.004]], 24, darkM, 0,0,0, g);   // tread grooves
  for(const o of outs){
    rev([[o*w*0.44,0],[o*w*0.44,rh*0.45],[o*w*0.5,rh*0.38],[o*w*0.5,0]].map(([a,b]) => o>0 ? [a,b] : [a,b]).sort((p,q)=>p[0]-q[0]), 12, metal, 0,0,0, g);   // hub cap
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2; const bt = add(cyl(0.018,0.018,0.03,6), dk3, o*w*0.45, Math.cos(a)*rh*0.68, Math.sin(a)*rh*0.68, g); bt.rotation.z = Math.PI/2; }
  }
  for(const dx of [-1,1]) add(box(0.26,0.17,w+0.1,0.03), chockM, x + dx*(r*0.82+0.13), 0.085, z);   // wheel chocks
  return g;
}
// nose gear: single wheel on a fork, raked drag brace, side doors open
{
  const xs = X(4.9);
  add(cyl(0.075,0.075,0.75,10), whiteM, xs, 1.08, 0);
  add(cyl(0.1,0.1,0.08,12), whiteM, xs, 0.95, 0);                                 // steering collar
  add(cyl(0.055,0.055,0.32,10), chrome, xs, 0.62, 0);
  add(box(0.16,0.08,0.34,0.02), whiteM, xs, 0.48, 0);
  for(const sd of [1,-1]) add(box(0.09,0.26,0.035,0.01), whiteM, xs, 0.36, sd*0.15);
  add(cyl(0.03,0.03,0.34,8), metal, xs, 0.28, 0).rotation.x = Math.PI/2;
  rod([xs+0.06,0.8,0],[xs+0.17,0.66,0], 0.022, whiteM); rod([xs+0.17,0.66,0],[xs+0.06,0.5,0], 0.022, whiteM);   // torque links
  rod([xs,1.15,0],[X(5.6),1.4,0], 0.035, whiteM);                                  // drag brace
  rod([xs-0.02,1.3,0.05],[X(5.35),1.42,0.12], 0.02, metal);                        // steering actuator
  add(box(0.12,0.12,0.16,0.02), whiteM, xs+0.1, 1.02, 0);                          // light housing
  for(const zz of [-0.045,0.045]) add(cyl(0.04,0.04,0.02,10), lampM, xs+0.165, 1.02, zz).rotation.z = Math.PI/2;
  add(box(0.06,0.06,0.1,0.01), metal, xs+0.12, 0.3, 0);                            // tow lug
  wheel(xs, 0.28, 0, 0.28, 0.19, 0.15, [1,-1]);
  rbf(xs-0.08, 1.1, 0.08);
  const bay = add(box(1.4,0.09,0.44,0.02), darkM, X(4.65), 1.39, 0); bay.rotation.z = 0.044;
  for(const sd of [1,-1]){ const d = add(box(1.3,0.45,0.025,0.008), G0, X(4.65), 1.18, sd*0.235); d.rotation.z = 0.044;
    rod([X(4.3),1.4,sd*0.2],[X(4.4),1.2,sd*0.232], 0.015, metal); }
}
// main gear
for(const sd of [1,-1]){
  const xs = X(10.32), zs = sd*1.24;
  add(cyl(0.09,0.09,0.62,10), whiteM, xs, 1.05, zs);
  add(cyl(0.068,0.068,0.32,10), chrome, xs, 0.6, zs);
  add(box(0.2,0.12,0.16,0.02), whiteM, xs, 0.45, zs);
  add(cyl(0.045,0.045,0.22,8), metal, xs, 0.44, sd*1.33).rotation.x = Math.PI/2;
  rod([xs+0.08,0.84,zs],[xs+0.2,0.7,zs], 0.025, whiteM); rod([xs+0.2,0.7,zs],[xs+0.07,0.52,zs], 0.025, whiteM);   // torque links
  rod([xs,1.0,zs],[X(9.55),1.3,sd*1.1], 0.045, whiteM);                            // drag brace
  rod([xs,0.95,zs],[xs-0.05,1.3,sd*0.95], 0.035, whiteM);                          // side brace
  rod([xs-0.1,1.3,zs+sd*0.06],[xs-0.08,0.5,zs+sd*0.1], 0.012, dk2);                // brake line
  add(box(1.0,0.55,0.03,0.01), G0, xs, 1.0, sd*1.12);                              // leg door
  add(box(1.5,0.42,0.025,0.01), G0, X(10.25), 1.08, sd*1.765);                     // outboard bay door
  for(const dx of [-0.5,0.5]) rod([X(10.25)+dx,1.3,sd*1.72],[X(10.25)+dx,1.12,sd*1.75], 0.015, metal);
  add(box(1.6,0.06,0.62,0.02), darkM, X(10.3), 1.285, sd*1.32);                    // wheel well
  add(cyl(0.2,0.2,0.05,14), metal, xs, 0.44, sd*1.27).rotation.x = Math.PI/2;      // brake stack
  wheel(xs, 0.44, sd*1.42, 0.44, 0.26, 0.25, [-sd]);
  rbf(xs-0.1, 1.1, zs + sd*0.1);
}
// boarding ladder hooked over the left canopy sill
{
  for(const sx of [4.32, 4.7]) rod([X(sx),2.6,-0.66],[X(sx),0.03,-1.34], 0.025, metal);
  for(let k=1;k<=8;k++){ const t = k/9; add(cyl(0.016,0.016,0.4,6), metal, X(4.51), 2.6 - 2.6*t, -0.66 - 0.69*t).rotation.z = Math.PI/2; }
  for(const sx of [4.32, 4.7]){ add(box(0.06,0.1,0.14,0.01), dk3, X(sx), 2.62, -0.6); add(box(0.08,0.04,0.12,0.01), dk2, X(sx), 0.02, -1.35); }
}
// ======================= STORES =======================
// GBU-38 JDAM along local +X, suspension lugs on local +Y
function jdam(par){
  rev([[-1.2,0],[-1.2,0.10],[-0.6,0.118],[-0.5,0.136],[0.45,0.137],[0.8,0.12],[1.02,0.07],[1.14,0.025],[1.15,0]], 16, oliveM, 0,0,0, par);
  rev([[-1.215,0],[-1.215,0.075],[-1.19,0.075],[-1.19,0]], 10, dk2, 0,0,0, par);
  rev([[-0.53,0.125],[-0.53,0.142],[-0.47,0.142],[-0.47,0.125]], 16, dk3, 0,0,0, par);          // tail-kit joint
  rev([[0.6,0.126],[0.6,0.14],[0.68,0.137],[0.68,0.124]], 16, yelM, 0,0,0, par);                // HE band
  for(let k=0;k<4;k++){
    const g = group(0,0,0,par); g.rotation.x = Math.PI/4 + k*Math.PI/2;
    add(box(0.32,0.18,0.012,0.004), oliveM, -1.04, 0.19, 0, g);                                 // tail fin
    add(box(0.32,0.06,0.01,0.003), oliveM, 0.22, 0.155, 0, g);                                  // body strake
  }
  add(cyl(0.022,0.028,0.07,8), dk3, 1.17, 0, 0, par).rotation.z = -Math.PI/2;                   // fuze
  for(const xl of [-0.18,0.18]) add(box(0.05,0.05,0.04,0.008), dk3, xl, 0.15, 0, par);          // lugs
  add(box(0.95,0.03,0.045,0.008), oliveM, -0.2, 0.14, 0, par);                                  // harness conduit
}
function aim120(par){
  rev([[-1.82,0],[-1.82,0.08],[-1.78,0.089],[1.35,0.089],[1.35,0]], 16, missM, 0,0,0, par);
  rev([[1.35,0],[1.35,0.089],[1.62,0.07],[1.78,0.035],[1.83,0]], 16, seekM, 0,0,0, par);
  rev([[0.95,0.086],[0.95,0.095],[1.02,0.095],[1.02,0.086]], 16, yelM, 0,0,0, par);
  for(let k=0;k<4;k++){
    const a = Math.PI/4 + k*Math.PI/2;
    wing([0.77,0.08,0],[0.35,0.08,0],[0.6,0.245,0],[0.5,0.245,0],0.016,0.008,missM,{nu:4,nv:1,up:[0,0,1]},par).rotation.x = a;
    wing([-1.47,0.08,0],[-1.8,0.08,0],[-1.68,0.22,0],[-1.8,0.22,0],0.016,0.008,missM,{nu:4,nv:1,up:[0,0,1]},par).rotation.x = a;
  }
  add(box(1.5,0.03,0.05,0.008), missM, -0.1, 0.095, 0, par);
  for(const xl of [-0.55,0.45]) add(box(0.06,0.04,0.03,0.006), dk3, xl, 0.105, 0, par);
}
function aim9x(par){
  rev([[-1.5,0],[-1.5,0.058],[-1.45,0.064],[1.36,0.064],[1.43,0.058],[1.43,0]], 16, missM, 0,0,0, par);
  rev([[1.43,0],[1.43,0.058],[1.48,0.05],[1.515,0.03],[1.525,0]], 12, glassM, 0,0,0, par);
  rev([[1.05,0.062],[1.05,0.07],[1.12,0.07],[1.12,0.062]], 16, yelM, 0,0,0, par);
  for(let k=0;k<4;k++){
    const a = Math.PI/4 + k*Math.PI/2;
    wing([1.25,0.058,0],[1.1,0.058,0],[1.2,0.105,0],[1.13,0.105,0],0.01,0.006,missM,{nu:3,nv:1,up:[0,0,1]},par).rotation.x = a;
    wing([-1.12,0.058,0],[-1.48,0.058,0],[-1.33,0.2,0],[-1.47,0.2,0],0.014,0.008,missM,{nu:4,nv:1,up:[0,0,1]},par).rotation.x = a;
  }
  add(box(1.3,0.026,0.04,0.006), missM, 0.0, 0.07, 0, par);
  for(const xl of [-0.5,0.4]) add(box(0.06,0.035,0.03,0.006), dk3, xl, 0.078, 0, par);
}
function tank610(par){
  rev([[-2.75,0],[-2.75,0.05],[-2.4,0.22],[-1.8,0.36],[-1.2,0.4],[1.2,0.4],[1.8,0.37],[2.35,0.22],[2.72,0.05],[2.75,0]], 22, G0, 0,0,0, par);
  for(const xr of [-1.25, 1.25]) rev([[xr-0.03,0.39],[xr-0.03,0.407],[xr+0.03,0.407],[xr+0.03,0.39]], 22, dk3, 0,0,0, par);
  add(cyl(0.05,0.05,0.03,10), dk3, 0.6, 0.4, 0, par);                                          // filler cap
  add(cyl(0.03,0.03,0.05,8), metal, -2.6, -0.12, 0, par).rotation.z = 0.6;                      // vent mast stub
}

const cftBot = (sd, s) => { const q = secC(sd)(s); return q.cy - q.hb; };
for(const sd of [1,-1]){
  // ---- CFT lower row: three JDAMs on stub pylons ----
  for(const sb of [9.6, 12.0, 14.4]){
    const yb = 1.29, top = cftBot(sd, sb) + 0.05, h = top - (yb + 0.137);
    const g = group(X(sb), yb, sd*CFZ); jdam(g);
    add(box(0.62, h+0.02, 0.1, 0.02), G0, X(sb), yb + 0.137 + h/2, sd*CFZ);
    for(const dx of [-0.25,0.25]) for(const dz of [-0.07,0.07]) add(box(0.04,0.06,0.03,0.006), metal, X(sb)+dx, yb+0.14, sd*CFZ+dz);   // sway braces
  }
  // ---- CFT outer row: two JDAMs carried tangentially on the side ----
  for(const sb of [10.8, 13.2]){
    const zb = sd*2.505, yb = 1.92;
    const g = group(X(sb), yb, zb); g.rotation.x = -sd*Math.PI/2; jdam(g);
    add(box(0.62, 0.1, 0.12, 0.02), G0, X(sb), yb, sd*2.33);
    for(const dx of [-0.25,0.25]) for(const dy of [-0.07,0.07]) add(box(0.04,0.03,0.06,0.006), metal, X(sb)+dx, yb+dy, sd*2.37);
  }
  // ---- wing pylon: 610 gal tank + AIM-120 (inboard rail) + AIM-9X (outboard rail) ----
  const zp = sd*3.45;
  extrude([[X(11.0),2.44],[X(14.6),2.44],[X(14.3),1.85],[X(11.55),1.85]], 0.16, G0, zp, undefined, 0.03);
  const tg = group(X(12.55), 1.45, zp); tank610(tg);
  for(const dx of [-0.7,0.7]) for(const dz of [-1,1]){ const b = add(cyl(0.022,0.022,0.14,6), metal, X(12.55)+dx, 1.87, zp+dz*0.07); b.rotation.x = dz*0.5; }
  for(const [side, len, x0, fn, rz] of [[-1, 2.6, 12.25, aim120, 0.089],[1, 2.3, 12.4, aim9x, 0.064]]){
    const zr = zp + sd*side*0.3;
    add(box(1.2, 0.1, Math.abs(zr-zp)+0.02, 0.02), G0, X(x0), 2.24, (zr+zp)/2);                // rail adapter
    add(box(len, 0.08, 0.1, 0.02), dk3, X(x0), 2.17, zr);                                      // LAU-128 rail
    const mg = group(X(x0)+0.0, 2.13 - rz, zr); fn(mg);
  }
}
// ---- targeting pod (left) and navigation pod (right) under the intakes ----
{
  const zl = -1.315, xc = X(7.9);
  add(box(1.0,0.12,0.16,0.02), G0, xc, 1.22, zl);
  const g = group(xc, 1.01, zl);
  rev([[-1.2,0],[-1.2,0.1],[-1.05,0.15],[0.72,0.15],[0.72,0]], 18, G0, 0,0,0, g);
  rev([[0.72,0],[0.72,0.15],[0.95,0.145],[1.1,0.11],[1.19,0]], 18, dk3, 0,0,0, g);
  add(box(0.18,0.12,0.03,0.01), glassM, 1.0, -0.02, -0.12, g).rotation.y = 0.5;
  for(const xr of [-0.6, 0.0, 0.5]) rev([[xr-0.015,0.145],[xr-0.015,0.158],[xr+0.015,0.158],[xr+0.015,0.145]], 18, dk2, 0,0,0, g);
  for(const zz of [-0.1,0.1]) add(box(0.24,0.03,0.02,0.005), dk3, -1.0, -0.05, zz, g);
}
{
  const zr = 1.315, xc = X(7.9);
  add(box(1.0,0.12,0.16,0.02), G0, xc, 1.22, zr);
  const g = group(xc, 1.0, zr);
  rev([[-1.0,0],[-1.0,0.1],[-0.85,0.165],[0.6,0.165],[0.6,0]], 16, G0, 0,0,0, g);
  rev([[0.6,0],[0.6,0.165],[0.78,0.16],[0.85,0.12],[0.86,0]], 16, dk3, 0,0,0, g);
  rev([[0.35,0],[0.35,0.09],[0.7,0.095],[0.95,0.07],[1.05,0]], 14, radM, 0,-0.14,0, g);          // terrain-following radar bulge
  add(box(0.12,0.12,0.2,0.01), glassM, 0.79, 0.06, 0, g);                                         // FLIR window
  for(const xr of [-0.5, 0.15]) rev([[xr-0.015,0.16],[xr-0.015,0.173],[xr+0.015,0.173],[xr+0.015,0.16]], 16, dk2, 0,0,0, g);
}

// ======================= PANELS (tone-varied access panels, conformal) =======================
function lpatch(sec, s0, s1, t0, t1, mat, off=0.006){
  return loft(sec, s0, s1, Math.max(1, Math.round((s1-s0)/0.3)), Math.max(1, Math.round((t1-t0)*28)), mat, {t0, t1, off});
}
function lgrid(sec, sA, sB, ds, ts, prob, gs=0.03, gt=0.006){
  for(let a=sA; a<sB-0.05; a+=ds){
    const b = Math.min(sB, a+ds*(0.7+rnd()*0.6));
    for(let k=0;k<ts.length-1;k++) if(rnd() < prob) lpatch(sec, a+gs, b-gs, ts[k]+gt, ts[k+1]-gt, pick());
    a = b - ds;
  }
}
function wpatch(W, u0, u1, v0, v1, side, mat, off=0.005){
  const [A,B,C,D,tr,tt,up] = W;
  return wing(A,B,C,D,tr,tt,mat,{u0,u1,v0,v1,side,off,up,nu:Math.max(2,Math.round((u1-u0)*10)),nv:Math.max(1,Math.round((v1-v0)*6)),lin:true});
}
const FASTG = cyl(0.016,0.016,0.012,6), fastM = M(0x393d42, S);
function wgrid(W, us, vs, side, prob, fast=true){
  const nrm = new V3(...W[6]).multiplyScalar(side).normalize();
  for(let i=0;i<us.length-1;i++) for(let j=0;j<vs.length-1;j++) if(rnd() < prob){
    const u0 = us[i]+0.008, u1 = us[i+1]-0.008, v0 = vs[j]+0.006, v1 = vs[j+1]-0.006;
    wpatch(W, u0, u1, v0, v1, side, pick());
    if(fast) for(const [uu,vv] of [[u0+0.012,v0+0.008],[u1-0.012,v0+0.008],[u0+0.012,v1-0.008],[u1-0.012,v1-0.008]]){   // corner fasteners
      const P = wpt(W, uu, vv, side, 0.009), f = add(FASTG, fastM, P.x, P.y, P.z); f.quaternion.setFromUnitVectors(new V3(0,1,0), nrm);
    }
  }
}
const rng = (a,b,n) => { const r=[]; for(let k=0;k<=n;k++) r.push(a+(b-a)*k/n); return r; };
// forward fuselage
lgrid(secF, 3.1, 5.25, 0.42, rng(0,1,20), 0.8);
lgrid(secF, 5.25, 9.6, 0.45, [0.03,0.075,0.12,0.17], 0.85);
lgrid(secF, 5.25, 9.6, 0.45, [0.33,0.38,0.425,0.47], 0.85);
lgrid(secF, 7.95, 9.6, 0.42, [0.17,0.21,0.25,0.29,0.33], 0.9);
lgrid(secF, 5.4, 11.6, 0.5, [0.62,0.665,0.71,0.75,0.79,0.835,0.88], 0.8);
// upper deck
lgrid(secD, 9.6, 17.6, 0.5, [0.08,0.12,0.16,0.19,0.22,0.25,0.28,0.31,0.34,0.38,0.42], 0.85);
for(const sd of [1,-1]){
  lgrid(secN(sd), 11.6, 17.1, 0.5, [0.52,0.57,0.62,0.67,0.72,0.77,0.82,0.87,0.92,0.97,1.0], 0.85);
  lgrid(secC(sd), 9.1, 15.0, 0.55, sd>0 ? [-0.38,-0.3,-0.22,-0.14,-0.06,0.0,0.1,0.18] : [0.32,0.4,0.5,0.56,0.64,0.72,0.8,0.88], 0.8);
  // duct outer side panels
  for(const [a,b,y0,y1] of [[6.7,7.6,1.4,1.9],[7.7,8.6,1.4,1.9],[6.7,7.6,2.22,2.5],[7.7,8.6,2.22,2.5],[8.75,10.2,1.42,1.62]]){
    add(box(b-a, y1-y0, 0.012, 0.004), pick(), X((a+b)/2), (y0+y1)/2, sd*(1.78+0.004));
  }
  const W  = [[X(8.4),2.53,sd*1.0],[X(14.9),2.53,sd*1.0],[X(13.925),2.43,sd*6.525],[X(15.45),2.435,sd*6.30],0.34,0.08,[0,1,0]];
  wgrid(W, [0.02,0.11,0.2,0.29,0.38,0.47,0.56,0.65,0.755], [0.1,0.18,0.26,0.34,0.42,0.5,0.58,0.66,0.74,0.82,0.875], 1, 0.9);
  wgrid(W, [0.02,0.14,0.27,0.4,0.52,0.64,0.755], [0.12,0.22,0.32,0.42,0.52,0.62,0.72,0.82,0.88], -1, 0.85, false);
  const FW = [[X(14.85),2.55,sd*1.5],[X(18.55),2.55,sd*1.5],[X(17.15),5.63,sd*1.5],[X(18.4),5.63,sd*1.5],0.2,0.07,[0,0,sd]];
  for(const side of [1,-1]){
    wgrid(FW, [0.03,0.17,0.31,0.45,0.58,0.7], [0.08,0.19,0.3,0.4,0.5,0.6], side, 0.9);
    wgrid(FW, [0.03,0.24,0.46,0.7], [0.76,0.86,0.95], side, 0.9);
    // team band on each side of each fin
    wpatch(FW, 0.015, 0.985, 0.62, 0.74, side, team, 0.008);
    // stabilator panels
    const SW = [[X(15.5),2.3,sd*1.68],[X(18.9),2.3,sd*1.68],[X(17.21),2.3,sd*3.12],[X(19.19),2.3,sd*3.12],0.17,0.11,[0,1,0]];
    wgrid(SW, [0.05,0.28,0.5,0.72,0.95], [0.08,0.36,0.64,0.92], side, 0.9);
    wgrid(W, [0.78,0.88,0.985], [VT(1.9),VT(2.6),VT(3.25),VT(3.92)], side, 0.9);
    wgrid(W, [0.78,0.88,0.985], [VT(4.0),VT(4.65),VT(5.3),VT(5.93)], side, 0.9);
    // wingtip team bands
    wpatch(W, 0.04, 0.95, 0.885, 0.955, side, team, 0.008);
  }
}
// ======================= TEAM STRIPES along the fuselage =======================
for(const sd of [1,-1]){
  const T = t => sd > 0 ? t : 0.5 - t;
  for(const [a,b] of [[3.25,4.05],[4.2,5.0]]){ const t0 = T(-0.045), t1 = T(-0.005); lpatch(secF, a, b, Math.min(t0,t1), Math.max(t0,t1), team, 0.01); }
  for(const [a,b] of [[5.75,6.6],[6.75,7.6],[7.75,8.6]]) add(box(b-a, 0.2, 0.012, 0.004), team, X((a+b)/2), 2.06, sd*(1.78+0.008));
  for(const [a,b] of [[9.25,10.3],[10.45,11.5],[11.65,12.7],[12.85,13.9],[14.05,14.9]]){ const t0 = T(0.035), t1 = T(0.095); lpatch(secC(sd), a, b, Math.min(t0,t1), Math.max(t0,t1), team, 0.01); }
  add(box(0.95, 0.15, 0.012, 0.004), team, X(18.3), 2.38, sd*(1.65+0.008));
}

// ======================= DETAILS =======================
// surface point + outward normal on a loft
function fpt(sec, s, t, off=0){
  const q = sec(s), th = t*2*Math.PI, [y,z] = secPt(q, th), [ny,nz] = secNrm(q, th);
  return {x:X(s), y:y+ny*off, z:z+nz*off, ny, nz, a:Math.atan2(nz, ny)};
}
// point on a wing surface (same maths as wingGeo)
function wpt(W, u, v, side, off=0){
  const [A,B,C,D,tr,tt,up] = W, a=new V3(...A), b=new V3(...B), c=new V3(...C), d=new V3(...D);
  const chord = new V3().subVectors(b,a).add(new V3().subVectors(d,c)).normalize();
  const span = new V3().subVectors(c,a).add(new V3().subVectors(d,b)).normalize();
  const n = new V3().crossVectors(chord, span).normalize(); if(n.x*up[0]+n.y*up[1]+n.z*up[2] < 0) n.negate();
  const le=a.clone().lerp(c,v), te=b.clone().lerp(d,v), t=lerp(tr,tt,v)*fth(u)/2 + off;
  return le.lerp(te,u).addScaledVector(n, side*t);
}
const onSurf = (geo, mat, P, extra=0) => { const m = add(geo, mat, P.x, P.y, P.z); m.rotation.x = P.a; return m; };
// blade antenna (side profile in x/y) on a small base plate
function blade(x, y, z, h, len, rx=0, mat=G0){
  const g = group(x, y, z); g.rotation.x = rx;
  extrude([[len*0.5,0],[-len*0.5,0],[-len*0.75,h],[-len*0.45,h]], 0.025, mat, 0, g, 0.008);
  add(box(len*1.1, 0.025, 0.09, 0.008), dk3, 0, 0, 0, g);
  return g;
}

// ---- cockpit interior (seen through the tinted canopy) ----
for(const [sc, coam] of [[5.3, 4.72],[6.8, 6.2]]){
  add(box(0.34,0.6,0.5,0.03), dk2, X(sc), 2.62, 0);                         // seat back
  add(box(0.22,0.12,0.36,0.03), dk3, X(sc)+0.02, 2.98, 0);                  // head box
  add(box(0.5,0.1,0.46,0.02), dk2, X(sc)-0.22, 2.4, 0);                     // seat pan
  add(box(0.05,0.12,0.12,0.01), yelM, X(sc)-0.35, 2.48, 0);                 // ejection handle
  add(box(0.32,0.18,0.62,0.04), darkM, X(coam), 2.66, 0);                   // instrument coaming
  add(box(0.06,0.32,0.06,0.01), dk3, X(sc)-0.4, 2.55, 0);                   // stick
}
add(box(0.04,0.18,0.24,0.01), glassM, X(4.6), 2.84, 0);                     // HUD combiner
add(box(0.1,0.06,0.22,0.01), dk2, X(4.62), 2.74, 0);
for(const zz of [-0.32,0,0.32]) add(box(0.04,0.04,0.12,0.01), metal, X(4.7), 3.1 - Math.abs(zz)*0.35, zz);   // canopy mirrors on the bow
// canopy actuator / hinge fairing at the aft frame
add(box(0.4,0.12,0.3,0.03), G0, X(7.95), 2.8, 0);

// ---- nose probes and antennas ----
for(const sd of [1,-1]){
  const T = t => sd > 0 ? t : 0.5 - t;
  const P = fpt(secF, 2.75, T(0.02));
  add(cyl(0.014,0.014,0.12,6), metal, P.x, P.y, P.z + sd*0.05).rotation.x = Math.PI/2;   // pitot stem
  add(cyl(0.012,0.016,0.32,6), metal, P.x + 0.14, P.y, P.z + sd*0.1).rotation.z = -Math.PI/2;  // pitot tube
  const A = fpt(secF, 3.55, T(-0.07));
  add(box(0.09,0.02,0.04,0.006), metal, A.x, A.y, A.z + sd*0.015);                       // AOA vane
  add(cyl(0.035,0.035,0.012,10), dk3, A.x+0.08, A.y, A.z).rotation.x = Math.PI/2;
  // formation strip lights under the canopy and on the intake sides
  { const t0 = T(0.075), t1 = T(0.09); lpatch(secF, 4.1, 5.0, Math.min(t0,t1), Math.max(t0,t1), slime, 0.009); }
  add(box(0.7,0.06,0.012,0.004), slime, X(9.6), 2.25, sd*(1.78+0.008));
  // kick-in steps and hand-holds on the left side, below the canopy
  if(sd < 0) for(const [sc, tt] of [[5.0,-0.1],[5.6,0.03],[4.4,0.06]]){
    const Q = fpt(secF, sc, T(tt), 0.004); const m = onSurf(box(0.16,0.012,0.12,0.004), darkM, Q);
  }
}
blade(X(3.4), 1.42, 0, 0.16, 0.28, Math.PI);                 // UHF blade under the nose
blade(X(8.6), 1.36, 0, 0.18, 0.32, Math.PI);                 // IFF blade on the belly
blade(X(10.9), 2.88, 0, 0.22, 0.36);                         // UHF on the spine
blade(X(13.0), 2.83, 0, 0.18, 0.3);                          // TACAN
add(cyl(0.05,0.06,0.06,10), redM, X(9.3), 2.89, 0);           // anti-collision beacon (top)
add(cyl(0.05,0.06,0.06,10), redM, X(9.9), 1.36, 0);           // anti-collision beacon (belly)
// speed brake outline on the spine
for(const t of [0.205, 0.295]) lpatch(secF, 8.1, 9.6, t, t+0.006, darkM, 0.009);
lpatch(secD, 9.6, 10.55, 0.205, 0.295, PANEL[2], 0.009);
add(box(0.06,0.03,0.9,0.01), darkM, X(10.56), 2.85, 0);

// ---- gun port (right wing root) and refuelling receptacle (left glove) ----
{
  const g = group(X(8.55), 2.6, 1.5);
  rev([[-0.6,0],[-0.6,0.08],[0,0.11],[0.35,0.1],[0.45,0.07],[0.45,0]], 12, G0, 0,0,0, g);
  rev([[0.44,0],[0.44,0.045],[0.47,0.045],[0.47,0]], 10, darkM, 0,0,0, g);
  for(let k=0;k<4;k++) add(box(0.05,0.012,0.1,0.004), darkM, -0.05 - k*0.1, 0.1, 0, g);   // gas vents
}
add(box(0.75,0.02,0.32,0.006), PANEL[2], X(8.95), 2.585, -1.42);   // receptacle door
for(const zz of [-1.3,-1.54]) add(box(0.6,0.012,0.02,0.003), darkM, X(8.95), 2.6, zz);
add(box(0.06,0.03,0.06,0.008), lampM, X(9.35), 2.6, -1.42);

// ---- intake details: bleed louvres on top, ramp hinge, lip light ----
for(const sd of [1,-1]){
  add(box(1.5,0.02,0.5,0.006), darkM, X(7.55), 2.582, sd*1.33);
  for(let k=0;k<8;k++) add(box(0.09,0.03,0.46,0.006), dk3, X(6.9 + k*0.19), 2.6, sd*1.33);
  add(box(0.06,0.04,0.95,0.01), dk3, X(5.32), 2.6, sd*1.315);             // ramp hinge line
  add(box(0.3,0.05,0.05,0.01), metal, X(6.3), 2.58, sd*0.9);              // ramp actuator fairing
  // NACA intakes and heat-exchanger louvres on the upper deck
  add(box(0.45,0.03,0.16,0.008), darkM, X(13.5), 2.78, sd*0.95);
  add(box(0.06,0.04,0.2,0.008), G0, X(13.28), 2.785, sd*0.95);
  add(box(0.9,0.02,0.42,0.006), darkM, X(15.6), 2.712, sd*0.62);
  for(let k=0;k<7;k++) add(box(0.07,0.03,0.38,0.006), dk3, X(15.25 + k*0.12), 2.725, sd*0.62);
  // fuel vents / tail boom ECM fairings
  const tg = group(X(18.95), 2.33, sd*1.5);
  rev([[-0.38,0],[-0.3,0.07],[-0.15,0.11],[0,0.13],[0,0]], 14, G0, 0,0,0, tg);
  add(box(0.12,0.1,0.02,0.005), dk3, -0.22, 0, sd*0.09, tg);
  add(cyl(0.02,0.02,0.15,6), metal, 0.0, -0.13, 0, tg);                    // fuel dump mast
  add(box(0.06,0.04,0.04,0.008), lampM, -0.36, 0, 0, tg);                  // tail position light
}
// ---- arresting hook and chaff/flare dispensers ----
{
  const h = add(cyl(0.035,0.035,1.4,8), metal, X(17.4), 1.73, 0); h.rotation.z = Math.PI/2 - 0.12;
  add(box(0.18,0.08,0.1,0.02), dk2, X(18.1), 1.66, 0);
  add(box(0.3,0.1,0.18,0.02), G0, X(16.7), 1.78, 0);
}
for(const sd of [1,-1]){
  add(box(0.6,0.03,0.32,0.006), darkM, X(14.0), 1.395, sd*0.72);
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) add(cyl(0.026,0.026,0.012,8), dk3, X(13.8 + i*0.1), 1.375, sd*0.72 + (j-0.5)*0.13);
}

// ---- nozzle petals, actuators, afterburner ----
for(const sd of [1,-1]){
  const nz = group(X(17.33), 2.02, sd*0.72);
  for(let k=0;k<16;k++){
    const g = group(0,0,0,nz); g.rotation.x = k/16*Math.PI*2;
    const p = add(box(0.8,0.022,0.165,0.006), metal, -0.63, 0.535, 0, g); p.rotation.z = 0.064;
    const g2 = group(0,0,0,nz); g2.rotation.x = (k+0.5)/16*Math.PI*2;
    add(box(0.78,0.02,0.05,0.004), burn2, -0.63, 0.522, 0, g2).rotation.z = 0.064;               // petal seal
  }
  for(let k=0;k<6;k++){
    const g = group(0,0,0,nz); g.rotation.x = (k+0.25)/6*Math.PI*2;
    add(box(0.45,0.04,0.04,0.01), dk3, -0.22, 0.575, 0, g);
  }
  rev([[0.02,0.5],[0.02,0.59],[-0.1,0.6],[-0.12,0.5]], 24, dk3, 0,0,0, nz);            // hinge ring
  rev([[-0.43,0.44],[-1.02,0.44]], 20, burn2, 0,0,0, nz);                            // liner
  const tor = add(new THREE.TorusGeometry(0.28,0.022,6,24), metal, -0.4, 0, 0, nz); tor.rotation.y = Math.PI/2;
  const tor2 = add(new THREE.TorusGeometry(0.15,0.02,6,18), metal, -0.41, 0, 0, nz); tor2.rotation.y = Math.PI/2;
  rev([[-0.44,0],[-0.44,0.1],[-0.3,0.0]], 12, dk3, 0,0,0, nz);                       // tail cone
  for(let k=0;k<8;k++){ const g = group(0,0,0,nz); g.rotation.x = k/8*Math.PI*2; add(box(0.03,0.36,0.025,0.005), dk3, -0.42, 0.27, 0, g); }
}

// ---- wing/tail edge details: static dischargers, nav lights, hinge fairings, fin-tip pods ----
for(const sd of [1,-1]){
  const W  = [[X(8.4),2.53,sd*1.0],[X(14.9),2.53,sd*1.0],[X(13.925),2.43,sd*6.525],[X(15.45),2.435,sd*6.30],0.34,0.08,[0,1,0]];
  const FW = [[X(14.85),2.55,sd*1.5],[X(18.55),2.55,sd*1.5],[X(17.15),5.63,sd*1.5],[X(18.4),5.63,sd*1.5],0.2,0.07,[0,0,sd]];
  const SO = [[X(17.04),2.3,sd*3.12],[X(19.19),2.3,sd*3.12],[X(18.55),2.3,sd*4.3],[X(19.43),2.3,sd*4.3],0.11,0.05,[0,1,0]];
  const disch = (P) => { add(cyl(0.007,0.007,0.15,5), dk2, P.x - 0.07, P.y, P.z).rotation.z = Math.PI/2; add(box(0.05,0.02,0.025,0.005), dk3, P.x - 0.005, P.y, P.z); };
  for(const v of [0.78, 0.88, 0.97]) disch(wpt(W, 0.995, v, 1, 0));
  for(const v of [0.86, 0.94]) disch(wpt(FW, 0.99, v, 1, 0));
  // nav light at the wing tip, white tail light at the trailing tip
  const L = wpt(W, 0.12, 0.995, 1, 0); add(box(0.16,0.05,0.04,0.012), sd>0 ? grnM : redM, L.x, L.y, L.z + sd*0.01);
  const L2 = wpt(W, 0.6, 0.995, 1, 0); add(box(0.12,0.04,0.03,0.01), lampM, L2.x, L2.y, L2.z + sd*0.01);
  // RWR antenna fairing at the wing tip leading edge
  { const P = wpt(W, 0.0, 0.985, 1, 0); const g = group(P.x - 0.12, P.y, P.z); rev([[-0.15,0.04],[0.1,0.05],[0.22,0.0]], 10, dk3, 0,0,0, g); }
  // flap and aileron hinge fairings under the wing
  for(const zf of [2.4, 3.4, 4.5, 5.4]){
    const P = wpt(W, 0.78, VT(zf), -1, 0.0);
    add(box(0.6, 0.08, 0.07, 0.02), G0, P.x - 0.1, P.y - 0.03, P.z);
  }
  // formation strip light and anti-collision light on each fin
  wpatch(FW, 0.35, 0.62, 0.8, 0.825, 1, slime, 0.008);
  { const P = wpt(FW, 0.62, 0.9, 1, 0.01); add(box(0.08,0.06,0.03,0.01), redM, P.x, P.y, P.z); }
  // fin-tip ECM/RWR pod
  { const g = group(X(18.35), 5.52, sd*1.5); rev([[-0.42,0],[-0.38,0.05],[-0.2,0.085],[0.25,0.085],[0.4,0.05],[0.42,0]], 14, G0, 0,0,0, g);
    add(box(0.14,0.1,0.012,0.004), dk3, -0.28, 0, sd*0.075, g); }
  // rudder actuator fairing (inner side) and stabilator pivot
  { const P = wpt(FW, 0.6, 0.06, -1, 0.0); add(box(0.7,0.12,0.06,0.02), G0, P.x, P.y + 0.06, P.z - sd*0.02); }
  add(cyl(0.11,0.11,0.08,14), G0, X(17.6), 2.3, sd*1.665).rotation.x = Math.PI/2;
  add(box(0.6,0.12,0.08,0.02), G0, X(17.2), 2.22, sd*1.62);
  // intake ramp bleed perforations
  const zc = sd*1.315, dxr = X(5.98)-X(5.3), dyr = 2.12-2.47, ang = Math.atan2(dyr, dxr);
  for(let i=0;i<5;i++) for(let j=0;j<6;j++){
    const t = 0.12 + i*0.18, px = X(5.3) + dxr*t + 0.458*0.012, py = 2.47 + dyr*t - 0.889*0.012;
    const d = add(box(0.06,0.008,0.05,0.002), darkM, px, py, zc + (j-2.5)*0.13); d.rotation.z = ang;
  }
  // small blister antennas on the forward intake sides
  for(const [sc, yy] of [[6.9,2.35],[8.3,1.5]]){ const g = group(X(sc), yy, sd*1.785); g.rotation.y = 0; rev([[-0.12,0],[-0.1,0.03],[0.1,0.03],[0.12,0]], 8, dk3, 0,0,0, g).scale.set(1,1,0.6); }
}
// remove-before-flight streamers on stores and pods
for(const sd of [1,-1]){ rbf(X(12.0)+0.4, 1.95, sd*3.15); rbf(X(12.4)+0.3, 1.97, sd*3.75); rbf(X(7.9)-0.5, 0.86, sd*1.315); }
}});
