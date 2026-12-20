// Tupolev Tu-95MS "Bear-H" — turboprop strategic missile carrier (Russia)
// Real size: length 49.5 m (with probe), span 50.1 m, height 12.12 m. +X nose, +Z starboard, +Y up.
registerVehicle({
id:'tu95ms', name:'Tupolev Tu-95MS "Bear-H"', nation:'Russia', role:'Turboprop strategic missile carrier',
build(K){
const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
const S = {flatShading:false};
const PI = Math.PI, D2R = PI/180;
const lerp = (a,b,t) => a+(b-a)*t, clamp = (v,a,b) => Math.max(a, Math.min(b, v));
function interp(tab, x){ // tab ascending in x
  if(x <= tab[0][0]) return tab[0][1];
  for(let i=1;i<tab.length;i++) if(x <= tab[i][0]){ const t=(x-tab[i-1][0])/(tab[i][0]-tab[i-1][0]); return lerp(tab[i-1][1], tab[i][1], t); }
  return tab[tab.length-1][1];
}

// ---------------- materials ----------------
const skin   = paint(0xa2a7ab, S);                 // base skin (reads as panel lines between panels)
const tones  = [0xb8bcbf,0xb3b7ba,0xbcbfc1,0xb5b9bc,0xaeb3b6].map(c => paint(c, S));
const ctrlM  = paint(0xa9aeb2, S);
const radomeM= paint(0xbcbfbd, S);
const lineM  = M(0x5f6468, S);
const metal  = M(0x8c9296, {roughness:0.5, metalness:0.35, flatShading:false});
const dkMetal= M(0x4a4f53, {roughness:0.55, metalness:0.3, flatShading:false});
const chrome = M(0xdfe3e6, {roughness:0.25, metalness:0.7, flatShading:false});
const tyreM  = M(0x1c1c1c, {flatShading:false, side:THREE.DoubleSide});
const hubM   = M(0x6b7075, S);
const holeM  = M(0x141618, S);
const glassM = M(0x2a5068, {roughness:0.2, metalness:0.1, flatShading:false});
const propM  = paint(0x7d8388, S);
const missM  = paint(0xd8d9d4, S);
const missDk = paint(0x5a5e61, S);
const chockM = paint(0xd2a52b, S);
const redL   = M(0xd8382c, {emissive:new THREE.Color(0x3a0000), flatShading:false});
const grnL   = M(0x34c552, {emissive:new THREE.Color(0x003a08), flatShading:false});
const team   = mats.team;
const tone = k => tones[((k % 5) + 5) % 5];

// ---------------- geometry core ----------------
const uvOf = p => [p[0]*0.35 + p[2]*0.25, p[1]*0.35 + p[2]*0.25];
function mkGeo(pos, idx, uv){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function flipIdx(idx){ for(let k=0;k<idx.length;k+=3){ const t=idx[k+1]; idx[k+1]=idx[k+2]; idx[k+2]=t; } }
function triNormal(pos, a, b, c){
  a*=3; b*=3; c*=3;
  const ux=pos[b]-pos[a], uy=pos[b+1]-pos[a+1], uz=pos[b+2]-pos[a+2], vx=pos[c]-pos[a], vy=pos[c+1]-pos[a+1], vz=pos[c+2]-pos[a+2];
  return [uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx];
}
// closed tube loft through rings of equal length; caps use their own rim vertices
function loftGeo(rings, capA=true, capB=true){
  const n = rings[0].length, pos=[], uv=[], idx=[];
  for(const r of rings) for(const p of r){ pos.push(p[0],p[1],p[2]); uv.push(...uvOf(p)); }
  for(let i=0;i<rings.length-1;i++) for(let j=0;j<n;j++){
    const j1=(j+1)%n, a=i*n+j, b=(i+1)*n+j, c=(i+1)*n+j1, d=i*n+j1; idx.push(a,b,c, a,c,d);
  }
  // orientation from a mid quad vs the ring centroid
  let mi = Math.floor((rings.length-1)/2), best=-1, bj=0;
  for(let j=0;j<n;j++){ const p=rings[mi][j], q=rings[mi+1][j]; const L=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]); if(L>best){best=L;bj=j;} }
  const rc = rings[mi].reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n,s[2]+p[2]/n],[0,0,0]);
  let flip = false;
  { let acc=0; for(let j=0;j<n;j++){ const a=mi*n+j, b=(mi+1)*n+j, c=(mi+1)*n+(j+1)%n; const nn=triNormal(pos,a,b,c); const p=rings[mi][j]; acc += nn[0]*(p[0]-rc[0])+nn[1]*(p[1]-rc[1])+nn[2]*(p[2]-rc[2]); } flip = acc < 0; }
  const cap = (r, first) => {
    const base = pos.length/3; let cx=0,cy=0,cz=0; r.forEach(p=>{cx+=p[0]/n;cy+=p[1]/n;cz+=p[2]/n;});
    r.forEach(p=>{ pos.push(p[0],p[1],p[2]); uv.push(...uvOf(p)); }); pos.push(cx,cy,cz); uv.push(...uvOf([cx,cy,cz]));
    const ci = base+n;
    for(let j=0;j<n;j++){ const j1=(j+1)%n; if(first) idx.push(ci, base+j, base+j1); else idx.push(ci, base+j1, base+j); }
  };
  if(capA) cap(rings[0], true);
  if(capB) cap(rings[rings.length-1], false);
  if(flip) flipIdx(idx);
  return mkGeo(pos, idx, uv);
}
const loft = (rings, mat, parent=K.root, capA=true, capB=true) => add(loftGeo(rings, capA, capB), mat, 0,0,0, parent);
// open patch surface fn(u,v) -> [x,y,z]; out = outward reference direction
function patch(fn, nu, nv, mat, out, parent=K.root){
  const pos=[], uv=[], idx=[];
  for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const p=fn(i/nu, j/nv); pos.push(p[0],p[1],p[2]); uv.push(...uvOf(p)); }
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a=i*(nv+1)+j, b=(i+1)*(nv+1)+j, c=b+1, d=a+1; idx.push(a,b,c, a,c,d); }
  let acc=0; for(let k=0;k<idx.length;k+=3){ const nn=triNormal(pos,idx[k],idx[k+1],idx[k+2]); acc += nn[0]*out[0]+nn[1]*out[1]+nn[2]*out[2]; }
  if(acc < 0) flipIdx(idx);
  return add(mkGeo(pos, idx, uv), mat, 0,0,0, parent);
}
const UP = new THREE.Vector3(0,1,0);
function rod(a, b, r0, r1, mat, seg=10, parent=K.root){
  const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), d=B.clone().sub(A), L=d.length();
  const m = add(cyl(r1, r0, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
function ellipsoid(x,y,z, a,b,c, mat, parent=K.root, seg=16){
  const m = add(new THREE.SphereGeometry(1, seg, Math.max(6, seg/2|0)), mat, x,y,z, parent); m.scale.set(a,b,c); return m;
}
function sEll(cv, e){ return Math.sign(cv)*Math.pow(Math.abs(cv), e); }

// ---------------- fuselage ----------------
function fr(x){
  if(x > 16.5){ const t=Math.min(1,(x-16.5)/5.6); return 1.45*Math.sqrt(Math.max(0, 1-Math.pow(t,2.2))); }
  if(x < -10.5){ const t=Math.min(1,(-10.5-x)/12.1); return 1.45 - 0.79*Math.pow(t,1.35); }
  return 1.45;
}
function fy(x){ let y=4.1; if(x>15) y -= 0.35*Math.pow((x-15)/7.1,2); if(x<-11) y += 0.42*Math.pow(Math.min(1,(-11-x)/11.6),1.4); return y; }
const FP = (x, ph, off=0) => { const r=fr(x)+off; return [x, fy(x)+r*Math.cos(ph), r*Math.sin(ph)]; };
const FN = 44;
const fring = x => { const r=[]; for(let j=0;j<FN;j++) r.push(FP(x, j/FN*2*PI)); return r; };
{
  const xsR=[]; for(let x=22.1; x>19.62; x-=0.07) xsR.push(x); xsR.push(19.6);
  loft(xsR.map(fring), radomeM, K.root, false, false).name = 'radome';
  const xsB=[19.6]; let x=19.6;
  while(x>16.5){ x-=0.25; xsB.push(x); }
  while(x>-10.5){ x-=0.8; xsB.push(Math.max(x,-10.5)); }
  while(x>-22.6+1e-6){ x-=0.3; xsB.push(Math.max(x,-22.6)); }
  loft(xsB.map(fring), skin, K.root, false, true).name = 'fuselage';
}

// ---------------- lifting surfaces ----------------
const yt = f => 5*(0.2969*Math.sqrt(f) - 0.126*f - 0.3516*f*f + 0.2843*f*f*f - 0.1015*f*f*f*f);
function LS(le0, c0, t0, le1, c1, t1, ax){
  const P = (s, f, side) => {
    const x0=lerp(le0[0],le1[0],s), y0=lerp(le0[1],le1[1],s), z0=lerp(le0[2],le1[2],s), c=lerp(c0,c1,s), t=lerp(t0,t1,s);
    const h = side*yt(clamp(f,0,1))*t*c;
    return ax==='y' ? [x0-f*c, y0+h, z0] : [x0-f*c, y0, z0+h];
  };
  const Q = (s, f, side, off=0) => {
    const p = P(s,f,side); if(!off) return p;
    const e=1e-3, a=P(Math.min(1,s+e),f,side), b=P(Math.max(0,s-e),f,side), cc=P(s,Math.min(1,f+e),side), d=P(s,Math.max(0,f-e),side);
    const ds=[a[0]-b[0],a[1]-b[1],a[2]-b[2]], df=[cc[0]-d[0],cc[1]-d[1],cc[2]-d[2]];
    let n=[ds[1]*df[2]-ds[2]*df[1], ds[2]*df[0]-ds[0]*df[2], ds[0]*df[1]-ds[1]*df[0]];
    const L=Math.hypot(n[0],n[1],n[2])||1; n=n.map(v=>v/L);
    const k = ax==='y'?1:2; if(n[k]*side < 0) n=n.map(v=>-v);
    return [p[0]+n[0]*off, p[1]+n[1]*off, p[2]+n[2]*off];
  };
  const le = s => [lerp(le0[0],le1[0],s), lerp(le0[1],le1[1],s), lerp(le0[2],le1[2],s)];
  const ch = s => lerp(c0,c1,s);
  return {P, Q, le, ch, ax};
}
const FF=[0,.004,.015,.035,.07,.12,.2,.3,.4,.5,.6,.7,.8,.9,.96,1];
function lsLoft(L, mat, ns=10){
  const rings=[];
  for(let i=0;i<=ns;i++){ const s=i/ns, r=[]; FF.forEach(f=>r.push(L.P(s,f,1))); for(let k=FF.length-2;k>=1;k--) r.push(L.P(s,FF[k],-1)); rings.push(r); }
  return loft(rings, mat);
}
function lsPatch(L, s0,s1, f0,f1, side, off, mat, nu=2, nv=3){
  const out = L.ax==='y' ? [0,side,0] : [0,0,side];
  return patch((u,v) => L.Q(lerp(s0,s1,u), lerp(f0,f1,v), side, off), nu, nv, mat, out);
}
// main wing (35 deg class sweep, slight anhedral)
const W_ROOT=1.2, W_TIP=25.05;
const wings = [1,-1].map(sd => LS([4.6,4.05,sd*W_ROOT], 8.8, 0.13, [-13.4,3.573,sd*W_TIP], 3.0, 0.10, 'y'));
const sOfW = z => (Math.abs(z)-W_ROOT)/(W_TIP-W_ROOT);
wings.forEach(L => lsLoft(L, skin, 12).name='wing');
// tailplane
const TP_R=0.6, TP_T=7.4;
const tails = [1,-1].map(sd => LS([-14.2,4.3,sd*TP_R], 5.4, 0.10, [-19.75,4.45,sd*TP_T], 2.3, 0.09, 'y'));
const sOfT = z => (Math.abs(z)-TP_R)/(TP_T-TP_R);
tails.forEach(L => lsLoft(L, skin, 6).name='tailplane');
// fin
const fin = LS([-13.2,4.9,0], 8.1, 0.11, [-19.6,12.12,0], 3.0, 0.09, 'z');
lsLoft(fin, skin, 8).name = 'fin';
extrude([[-10.2,5.4],[-12.4,5.75],[-13.6,6.05],[-14.55,6.45],[-15.0,5.3]], 0.7, skin, 0, K.root, 0.15).name='dorsal fillet';

// ---------------- engines: NK-12MP nacelles with contra-rotating AV-60 propellers ----------------
function nacR(d, L, R){
  if(d < 0) return 0;
  if(d <= 7.5) return interp([[0,0.66],[0.05,0.74],[0.25,0.8],[0.7,0.87],[1.5,0.94],[2.5,1.0],[5.5,1.0],[7.5,0.95]], d)*R;
  const t = Math.min(1,(d-7.5)/(L-7.5)); return 0.95*R*Math.pow(Math.max(0,1-t*t), 0.6);
}
// propeller blade geometry, radial along +Y, hand = rotation sense
function bladeGeo(hand){
  const rr=[0.25,0.5,0.62,0.8,1.1,1.5,1.9,2.3,2.6,2.8];
  const ch=[0.17,0.17,0.32,0.46,0.56,0.6,0.57,0.48,0.34,0.14];
  const th=[0.17,0.17,0.08,0.065,0.055,0.045,0.04,0.035,0.03,0.02];
  const pt=[0,0,38,34,30,27,24,21,19,18];
  const rings = rr.map((r,i)=>{ const p=pt[i]*D2R, cd=[hand*Math.sin(p),0,Math.cos(p)], td=[Math.cos(p),0,-hand*Math.sin(p)], ring=[];
    for(let k=0;k<10;k++){ const a=k/10*2*PI, u=ch[i]/2*Math.cos(a), v=th[i]/2*Math.sin(a); ring.push([cd[0]*u+td[0]*v, r, cd[2]*u+td[2]*v]); }
    return ring; });
  return loftGeo(rings, true, true);
}
const BLADE = {'1':bladeGeo(1), '-1':bladeGeo(-1)};
const nacelles = [];
function nacelle(z, xf, ay, L, R, inner){
  const sd = Math.sign(z), rr = d => nacR(d, L, R);
  const NP = (d, ph, off=0) => { const r=rr(d)+off; return [xf-d, ay+r*Math.cos(ph), z+r*Math.sin(ph)]; };
  const nac = {z, xf, ay, L, R, inner, NP, rr};
  nacelles.push(nac);
  const ds=[0,0.05,0.12,0.25,0.4,0.7,1.0,1.5,2,2.5,3.5,4.5,5.5,6.5,7.5]; for(let k=1;k<=16;k++) ds.push(7.5+(L-7.5)*k/16);
  loft(ds.map(d=>{ const r=[]; for(let j=0;j<30;j++) r.push(NP(d, j/30*2*PI)); return r; }), skin, K.root, false, false).name='nacelle';
  // annular intake, lip
  const an = add(new THREE.RingGeometry(0.4, 0.69*R, 30), holeM, xf-0.03, ay, z); an.rotation.y = PI/2;
  const lip = add(new THREE.TorusGeometry(0.71*R, 0.04, 8, 32), metal, xf+0.005, ay, z); lip.rotation.y = PI/2;
  // spinner
  const sp=[[xf-0.3,0.5],[xf+0.02,0.52],[xf+0.9,0.5],[xf+0.95,0.48],[xf+1.3,0.45],[xf+1.7,0.39],[xf+2.1,0.29],[xf+2.45,0.16],[xf+2.65,0.05],[xf+2.7,0.0]];
  loft(sp.map(([x,r])=>{ const ring=[]; for(let j=0;j<24;j++){ const a=j/24*2*PI; ring.push([x, ay+r*Math.cos(a), z+r*Math.sin(a)]); } return ring; }), metal, K.root, true, false).name='spinner';
  const seam = add(new THREE.TorusGeometry(0.49, 0.022, 6, 28), dkMetal, xf+0.925, ay, z); seam.rotation.y = PI/2;
  const spR = x => interp(sp, x);
  // two four-blade propellers, contra-rotating; each blade root sits in a cuff in the spinner
  [[xf+0.45, -1, 0.35], [xf+1.3, 1, 0.35+PI/4]].forEach(([hx, hand, a0]) => {
    for(let k=0;k<4;k++){
      const g = group(hx, ay, z); g.rotation.x = a0 + k*PI/2 + (z>0?0.2:-0.1);
      add(BLADE[String(hand)], propM, 0,0,0, g).name='prop blade';
      add(cyl(0.095, 0.11, 0.28, 12), dkMetal, 0, spR(hx)+0.06, 0, g).name='blade cuff';
    }
  });
  // oil-cooler chin scoop
  const sc=[[0.1,0.62,0.5,-0.22],[0.5,0.64,0.5,-0.22],[1.2,0.6,0.44,-0.2],[2.0,0.48,0.3,-0.1],[2.7,0.3,0.12,0.0]];
  loft(sc.map(([d,w,h,o])=>{ const yb=ay-R+o, yc=yb+h/2, ring=[]; for(let j=0;j<16;j++){ const a=j/16*2*PI; ring.push([xf-d, yc+h/2*sEll(Math.cos(a),0.5), z+w/2*sEll(Math.sin(a),0.5)]); } return ring; }), tone(1)).name='chin scoop';
  add(box(0.03, 0.38, 0.5, 0.01), holeM, xf-0.1+0.008, ay-R-0.22+0.25, z);
  add(box(0.5, 0.36, 0.035, 0.01), metal, xf-0.32, ay-R-0.22+0.25, z);
  // exhaust pipes on the lower sides
  const dex = inner ? 10.3 : 9.0;
  [128, -128].forEach(pd => {
    const ph = pd*D2R, p0 = NP(dex, ph), dir = new THREE.Vector3(-1, -0.15, Math.sign(Math.sin(ph))*0.45).normalize();
    const at = k => [p0[0]+dir.x*k, p0[1]+dir.y*k, p0[2]+dir.z*k];
    rod(at(-0.2), at(0.75), 0.21, 0.2, dkMetal, 14).name='exhaust';
    rod(at(0.72), at(0.77), 0.16, 0.16, holeM, 14);
  });
  return nac;
}
nacelle( 6.4,  4.05, 3.6, 16.4, 0.98, true);
nacelle(-6.4,  4.05, 3.6, 16.4, 0.98, true);
nacelle( 12.6, -0.65, 3.5, 10.8, 0.92, false);
nacelle(-12.6, -0.65, 3.5, 10.8, 0.92, false);

// ---------------- landing gear ----------------
function wheel(x, y, z, R, W, hubR, outSign){
  const pts=[[hubR*0.95,-W*0.43],[R*0.86,-W/2],[R*0.97,-W*0.4],[R,-W*0.22],[R,W*0.22],[R*0.97,W*0.4],[R*0.86,W/2],[hubR*0.95,W*0.43]];
  const g = new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])), 30); g.rotateX(PI/2);
  add(g, tyreM, x,y,z).name='tyre';
  const hg = cyl(hubR, hubR, W*0.88, 18); hg.rotateX(PI/2); add(hg, hubM, x,y,z).name='hub';
  const cg = cyl(hubR*0.42, hubR*0.5, 0.07, 14); cg.rotateX(PI/2); add(cg, metal, x, y, z+outSign*(W*0.44+0.03));
  for(let k=0;k<6;k++){ const a=k/6*2*PI, bg=cyl(0.025,0.025,0.05,6); bg.rotateX(PI/2); add(bg, dkMetal, x+Math.cos(a)*hubR*0.7, y+Math.sin(a)*hubR*0.7, z+outSign*(W*0.44+0.02)); }
}
// main gear: four-wheel bogies retracting rearward into the inner nacelles
[1,-1].forEach(sd => {
  const gz=sd*6.4, gx=-6.0;
  rod([gx,2.95,gz],[gx,1.22,gz],0.15,0.15,metal,14).name='main leg';
  rod([gx,1.32,gz],[gx,0.84,gz],0.1,0.1,chrome,12);
  add(cyl(0.19,0.19,0.12,14), dkMetal, gx,1.24,gz);
  add(box(2.0,0.22,0.26,0.05), metal, gx,0.78,gz).name='bogie beam';
  [gx+0.8, gx-0.8].forEach(ax => {
    rod([ax,0.75,gz-0.72],[ax,0.75,gz+0.72],0.07,0.07,dkMetal,10);
    [-1,1].forEach(w => wheel(ax, 0.75, gz+w*0.42, 0.75, 0.36, 0.42, w));
  });
  rod([gx,1.95,gz-0.1],[gx+1.45,2.9,gz-0.1],0.06,0.06,metal).name='drag strut';
  rod([gx,1.95,gz+0.1],[gx+1.45,2.9,gz+0.1],0.06,0.06,metal);
  rod([gx,2.4,gz],[gx-1.5,2.95,gz],0.07,0.07,dkMetal).name='retract jack';
  rod([gx+0.12,1.2,gz],[gx+0.32,1.02,gz],0.035,0.035,metal);
  rod([gx+0.32,1.02,gz],[gx+0.12,0.86,gz],0.035,0.035,metal);
  rod([gx-0.05,2.85,gz+sd*0.15],[gx-0.05,1.0,gz+sd*0.15],0.022,0.022,dkMetal);
});
// nose gear: twin wheels
{
  const nx=9.2;
  rod([nx,2.95,0],[nx,1.28,0],0.13,0.13,metal,14).name='nose leg';
  rod([nx,1.38,0],[nx,0.62,0],0.085,0.085,chrome,12);
  add(cyl(0.16,0.16,0.1,14), dkMetal, nx,1.3,0);
  add(box(0.28,0.2,0.3,0.04), metal, nx,0.6,0);
  rod([nx,0.55,-0.5],[nx,0.55,0.5],0.055,0.055,dkMetal,10);
  [-1,1].forEach(w => wheel(nx, 0.55, w*0.32, 0.55, 0.28, 0.3, w));
  rod([nx,1.9,0],[nx+1.4,2.8,0],0.06,0.06,metal).name='nose drag strut';
  rod([nx+0.1,1.2,0],[nx+0.28,1.0,0],0.03,0.03,metal);
  rod([nx+0.28,1.0,0],[nx+0.1,0.7,0],0.03,0.03,metal);
}

// ---------------- flight deck canopy ----------------
const CT=[[12.6,5.55,0.55],[13.2,5.62,0.8],[14.0,5.74,0.95],[14.8,5.86,1.04],[15.6,5.93,1.1],[16.4,5.96,1.12],[17.2,5.95,1.12],[18.0,5.86,1.04],[18.6,5.64,0.86],[19.1,5.33,0.5]];
const cyt = x => interp(CT.map(r=>[r[0],r[1]]), x), cwd = x => interp(CT.map(r=>[r[0],r[2]]), x);
const CH=0.95, CE=2/2.4;
const CP = (x,a,off=0) => { const H=CH+off, w=cwd(x)+off, yc=cyt(x)-CH; return [x, yc+H*sEll(Math.cos(a),CE), w*sEll(Math.sin(a),CE)]; };
const cring = x => { const r=[]; for(let j=0;j<40;j++) r.push(CP(x, j/40*2*PI)); return r; };
const steps = (a,b,n) => Array.from({length:n+1}, (_,i)=>lerp(a,b,i/n));
loft(steps(19.1,15.8,22).map(cring), glassM).name='canopy glass';
loft(steps(15.8,12.6,16).map(cring), skin).name='canopy fairing';
const cpatch = (x0,x1,a0,a1,mat,off=0.014,nu=4,nv=6) => patch((u,v)=>CP(lerp(x0,x1,u), lerp(a0,a1,v), off), nu, nv, mat, [0,Math.cos((a0+a1)/2),Math.sin((a0+a1)/2)]);
[18.78,18.25,17.55,16.85,16.15].forEach(x => cpatch(x-0.045, x+0.045, -1.62, 1.62, tone(0), 0.014, 1, 18).name='canopy frame');
cpatch(15.8, 19.06, -0.035, 0.035, tone(0), 0.015, 12, 1);
[1,-1].forEach(sd => {
  cpatch(15.8, 18.95, sd*0.78, sd*0.84, tone(0), 0.015, 10, 1);
  cpatch(15.8, 19.08, sd*1.58, sd*2.6, tone(2), 0.012, 12, 5).name='canopy sill';
  rod(CP(18.92, sd*0.42, 0.03), CP(18.5, sd*0.32, 0.03), 0.012, 0.012, dkMetal, 6).name='wiper';
});
// astrodome
add(new THREE.SphereGeometry(0.28, 16, 8, 0, 2*PI, 0, PI/2), glassM, 11.6, 5.52, 0).name='astrodome';
{ const t=add(new THREE.TorusGeometry(0.29, 0.035, 6, 20), dkMetal, 11.6, 5.535, 0); t.rotation.x = PI/2; }

// ---------------- nose: radar, chin radome, refuelling probe ----------------
ellipsoid(19.1, 2.88, 0, 1.3, 0.34, 0.66, radomeM, K.root, 20).name='chin radome';
{
  const bot=[]; for(let x=20.25; x>=19.1-1e-6; x-=0.23) bot.push([x, fy(x)+fr(x)-0.14]);
  extrude([[19.1,5.37],[19.95,5.37],[20.55,5.29],...bot], 0.15, tone(2), 0, K.root, 0.04).name='probe fairing';
  rod([19.3,5.33,0],[24.48,5.33,0],0.075,0.075,metal,12).name='refuelling probe';
  rod([24.45,5.33,0],[24.75,5.33,0],0.11,0.075,dkMetal,12).name='probe nozzle';
  rod([24.1,5.33,0],[24.2,5.33,0],0.095,0.095,dkMetal,12);
}

// ---------------- tail: gun turret, radar, gunner station ----------------
ellipsoid(-22.75, 4.4, 0, 0.55, 0.5, 0.5, tone(1), K.root, 18).name='tail turret';
add(box(0.32,0.26,0.5,0.05), dkMetal, -23.18, 4.3, 0).name='gun mantlet';
[1,-1].forEach(sd => {
  rod([-23.0,4.3,sd*0.14],[-24.55,4.3,sd*0.14],0.045,0.045,dkMetal,10).name='GSh-23 barrel';
  rod([-24.5,4.3,sd*0.14],[-24.75,4.3,sd*0.14],0.062,0.062,dkMetal,10);
  patch((u,v)=>FP(lerp(-20.3,-21.5,u), sd*lerp(52,78,v)*D2R, 0.02), 3, 3, glassM, [0,0.3,sd]).name='gunner window';
  patch((u,v)=>FP(lerp(-20.85,-20.95,u), sd*lerp(50,80,v)*D2R, 0.03), 1, 3, tone(0), [0,0.3,sd]);
});
ellipsoid(-22.55, 4.92, 0, 0.9, 0.4, 0.48, radomeM, K.root, 18).name='tail radar';

// ---------------- gear bays and doors ----------------
patch((u,v)=>FP(lerp(11.2,8.2,u), lerp(163,197,v)*D2R, 0.012), 6, 4, holeM, [0,-1,0]).name='nose bay';
[1,-1].forEach(sd => {
  const top=[]; for(let x=11.15; x>=8.25-1e-6; x-=0.29) top.push([x, fy(x)-Math.sqrt(fr(x)**2-0.2209)+0.07]);
  extrude([[8.25,2.1],[8.45,1.95],[10.95,1.95],[11.15,2.1],...top], 0.05, tone(2), sd*0.47, K.root, 0.015).name='nose door';
});
nacelles.filter(n=>n.inner).forEach(n => {
  const dz=0.52, dEnd=(()=>{ let d=9.3; while(d<n.L && n.rr(d)>dz+0.14) d+=0.1; return d; })();
  patch((u,v)=>n.NP(lerp(9.3,dEnd,u), lerp(150,210,v)*D2R, 0.012), 8, 4, holeM, [0,-1,0]).name='main bay';
  [-1,1].forEach(e => {
    const top=[]; for(let k=0;k<=10;k++){ const d=lerp(dEnd,9.3,k/10), r=n.rr(d); top.push([n.xf-d, n.ay-Math.sqrt(Math.max(0.0001,r*r-dz*dz))+0.07]); }
    extrude([[n.xf-9.3,1.98],[n.xf-9.5,1.85],[n.xf-dEnd+0.2,1.85],[n.xf-dEnd,2.0],...top], 0.05, tone(2), n.z+e*dz, K.root, 0.015).name='main door';
  });
});

// ---------------- Kh-101 cruise missiles on twin underwing pylons ----------------
function missile(xm, ym, mz){
  const MU=[3.725,3.68,3.55,3.35,3.05,2.65,2.15,1.6,0.5,-1.0,-2.6,-3.0,-3.3,-3.55,-3.725];
  const kf = u => u>1.6 ? Math.sqrt(Math.max(0,1-Math.pow((u-1.6)/2.125,2))) : (u<-3.0 ? 1-0.45*((-3.0-u)/0.725) : 1);
  loft(MU.map(u=>{ const k=kf(u), r=[]; for(let j=0;j<18;j++){ const a=j/18*2*PI; r.push([xm+u, ym+0.3*k*sEll(Math.cos(a),0.5), mz+0.37*k*sEll(Math.sin(a),0.5)]); } return r; }), missM, K.root, false, true).name='Kh-101';
  for(let k=0;k<4;k++){ const g=group(xm-3.28, ym, mz); g.rotation.x = PI/4 + k*PI/2; add(box(0.55,0.36,0.03,0.01), missM, 0, 0.36, 0, g).name='missile fin'; }
  add(box(2.4,0.03,0.56,0.01), missDk, xm+0.2, ym+0.295, mz).name='stowed wing';
  ellipsoid(xm-2.4, ym-0.27, mz, 0.9, 0.12, 0.2, missDk, K.root, 12);
  add(new THREE.SphereGeometry(0.06, 8, 6), missDk, xm+3.66, ym, mz);
}
function pylon(pz, xm){
  const L = pz>0?wings[0]:wings[1], s=sOfW(pz), le=L.le(s), c=L.ch(s);
  const lowY = x => L.P(s, clamp((le[0]-x)/c,0,1), -1)[1];
  const xa=xm+1.8, xb=xm-1.6; let ymin=1e9; for(let x=xb;x<=xa;x+=0.1) ymin=Math.min(ymin, lowY(x));
  const yb = ymin-0.5, top=[]; for(let k=0;k<=12;k++){ const x=lerp(xb,xa,k/12); top.push([x, lowY(x)+0.1]); }
  extrude([[xa,yb+0.22],[xa-0.4,yb],[xb+0.3,yb],[xb,yb+0.25],...top], 0.24, tone(1), pz, K.root, 0.06).name='pylon';
  add(box(3.3,0.22,1.32,0.06), tone(3), xm, yb-0.06, pz).name='twin launcher';
  const ym = yb-0.57;
  [-1,1].forEach(e => {
    const mz = pz+e*0.5;
    missile(xm, ym, mz);
    [0.85,-0.85].forEach(dx => add(box(0.25,0.14,0.14,0.02), dkMetal, xm+dx, yb-0.22, mz));
    [1.35,-1.35].forEach(dx => { rod([xm+dx,yb-0.15,mz-0.22],[xm+dx,ym+0.22,mz-0.18],0.03,0.03,dkMetal,6); rod([xm+dx,yb-0.15,mz+0.22],[xm+dx,ym+0.22,mz+0.18],0.03,0.03,dkMetal,6); });
  });
}
[1,-1].forEach(sd => { pylon(sd*3.9, -0.9); pylon(sd*9.5, -4.6); });

// ---------------- parked: wheel chocks and crew ladder ----------------
[1,-1].forEach(sd => {
  const z0=sd*6.4;
  extrude([[-4.6,0.02],[-4.18,0.02],[-4.18,0.1],[-4.42,0.3],[-4.6,0.3]], 1.4, chockM, z0, K.root, 0.02).name='chock';
  extrude([[-7.4,0.02],[-7.82,0.02],[-7.82,0.1],[-7.58,0.3],[-7.4,0.3]], 1.4, chockM, z0, K.root, 0.02);
});
extrude([[9.69,0.02],[10.06,0.02],[10.06,0.08],[9.86,0.23],[9.69,0.23]], 0.9, chockM, 0, K.root, 0.02).name='chock';
{
  const A=[10.95,2.75], B=[11.85,0.03];
  [1,-1].forEach(e => { rod([A[0],A[1],e*0.24],[B[0],B[1],e*0.24],0.03,0.03,chockM,8).name='ladder rail'; add(box(0.12,0.04,0.08,0.01), dkMetal, B[0], 0.02, e*0.24); });
  for(let k=1;k<=8;k++){ const t=k/9.2; rod([lerp(A[0],B[0],t), lerp(A[1],B[1],t), -0.24],[lerp(A[0],B[0],t), lerp(A[1],B[1],t), 0.24],0.02,0.02,chockM,6).name='rung'; }
}

// ================= detail: panels, control surfaces, markings =================
const hsh = (a,b,c) => { let h = (a*73856093) ^ (b*19349663) ^ (c*83492791); h = (h ^ (h>>>13)) * 1274126177; return (h>>>0) % 5; };
// fuselage skin panels (gaps between them read as panel lines)
{
  const xsP = steps(19.2, -22.2, 82);
  const bands = [[1,22],[24,47],[64,81],[82,99],[100,117],[119,145],[147,179]];
  const ox = (x0,x1,a,b) => !(x1 > b || x0 < a), op = (p0,p1,a,b) => !(p1 < a || p0 > b);
  const skipF = (x0,x1,p0,p1) =>
    (ox(x0,x1,12.4,19.3) && p0 < 50) || (ox(x0,x1,-4.6,5.0) && op(p0,p1,66,116)) || (ox(x0,x1,-22.6,-10.0) && p0 < 20) ||
    (ox(x0,x1,-20.0,-13.9) && op(p0,p1,72,108)) || (ox(x0,x1,8.1,11.3) && p1 > 160) || (ox(x0,x1,-6.7,3.7) && p1 > 146) ||
    (ox(x0,x1,-21.6,-20.2) && op(p0,p1,50,80)) || (ox(x0,x1,17.7,20.7) && p1 > 140);
  for(let i=0;i<xsP.length-1;i++){
    const x0=xsP[i]-0.018, x1=xsP[i+1]+0.018;
    bands.forEach(([p0,p1],b) => [1,-1].forEach(sd => {
      if(skipF(x0,x1,p0,p1)) return;
      const pm=(p0+p1)/2*D2R;
      patch((u,v)=>FP(lerp(x0,x1,u), sd*lerp(p0+0.5,p1-0.5,v)*D2R, 0.018), 2, 3, tone(hsh(i,b,sd+2)), [0,Math.cos(pm),sd*Math.sin(pm)]).name='fuselage panel';
    }));
  }
  // weapons bay doors (rotary launcher bay)
  [1,-1].forEach(sd => patch((u,v)=>FP(lerp(3.6,-6.6,u), sd*lerp(150.5,179.3,v)*D2R, 0.016), 14, 3, tone(4), [0,-1,sd*0.3]).name='bay door');
  patch((u,v)=>FP(lerp(3.6,-6.6,u), lerp(179.3,180.7,v)*D2R, 0.017), 14, 1, lineM, [0,-1,0]);
  // team stripes: segmented band along both sides of the fuselage
  [1,-1].forEach(sd => { for(let k=0;k<7;k++){ const xa=12.3-k*3.665, xb=xa-3.215;
    patch((u,v)=>FP(lerp(xa,xb,u), sd*lerp(49,62,v)*D2R, 0.022), 8, 3, team, [0,0.6,sd*0.8]).name='team stripe'; } });
}
// wings: panels, flaps, ailerons, tabs, tip bands, fences, fairings, dischargers
{
  const zs = [...steps(1.75, 22.6, 36), 23.95, 24.65];
  const fI = [[0.035,0.11],[0.11,0.2],[0.2,0.29],[0.29,0.38],[0.38,0.47],[0.47,0.56],[0.56,0.645],[0.645,0.735]];
  const nearNac = (z0,z1) => [6.4,12.6].some(nz => !(z1 < nz-1.12 || z0 > nz+1.12));
  wings.forEach((L,wi) => {
    const sd = wi===0?1:-1, S0 = z => sOfW(z);
    for(let i=0;i<zs.length-1;i++){
      const z0=zs[i]+0.025, z1=zs[i+1]-0.025;
      if(zs[i]===22.6 || nearNac(z0,z1)) continue;
      fI.forEach(([f0,f1],j) => [1,-1].forEach(side => lsPatch(L, S0(z0), S0(z1), f0+0.004, f1-0.004, side, 0.016, tone(hsh(i,j,side+wi*4)), 2, 3).name='wing panel'));
    }
    // tip team bands (upper and lower)
    [1,-1].forEach(side => lsPatch(L, S0(22.66), S0(23.9), 0.035, 0.735, side, 0.018, team, 3, 8).name='wingtip team band');
    // control surfaces
    const ctl = [[1.75,5.2],[7.6,11.4],[13.8,16.0],[16.3,20.4],[20.6,24.6]];
    ctl.forEach(([za,zb]) => {
      [1,-1].forEach(side => lsPatch(L, S0(za), S0(zb), 0.755, 0.985, side, 0.018, ctrlM, 6, 2).name= za>16?'aileron':'flap');
      lsPatch(L, S0(za), S0(zb), 0.743, 0.752, 1, 0.02, lineM, 6, 1);
    });
    [1,-1].forEach(side => lsPatch(L, S0(17.4), S0(19.3), 0.9, 0.985, side, 0.024, tone(4), 3, 1).name='trim tab');
    // boundary-layer fences
    [8.4, 14.8, 19.8].forEach(z => {
      const s=S0(z), fl=[0,0.04,0.1,0.2,0.3,0.4,0.5,0.6,0.7], hf = f => f<0.3 ? 0.3 : lerp(0.3,0.06,(f-0.3)/0.4);
      const top = fl.map(f => { const p=L.P(s,f,1); return [p[0]+(f===0?0.06:0), p[1]+hf(f)]; });
      const bot = fl.slice(1).reverse().map(f => { const p=L.P(s,f,1); return [p[0], p[1]-0.03]; });
      const lw = L.P(s,0.03,-1);
      extrude([[lw[0],lw[1]+0.02], ...top, ...bot], 0.035, tone(0), sd*z, K.root, 0.008).name='wing fence';
    });
    // flap-track / hinge fairings under the wing
    [3.2,4.8,8.6,10.6,14.6,17.6,20.0,22.4].forEach(z => { const p=L.P(S0(z),0.84,-1); ellipsoid(p[0], p[1]-0.1, sd*z, 0.8, 0.16, 0.12, tone(1), K.root, 12).name='hinge fairing'; });
    // static dischargers
    [21.4, 22.6, 23.8, 24.6].forEach(z => { const p=L.P(S0(z),1,1); rod([p[0]+0.06,p[1],sd*z],[p[0]-0.4,p[1],sd*z],0.012,0.008,dkMetal,6).name='static discharger'; });
    // fuel filler caps
    [[4.5,0.35],[10.4,0.35],[15.0,0.3],[18.6,0.3]].forEach(([z,f]) => { const p=L.Q(S0(z),f,1,0.012); add(cyl(0.1,0.1,0.03,12), lineM, p[0],p[1],sd*z).name='filler cap'; });
    // navigation light on the tip
    { const p=L.P(0.985,0.1,1); ellipsoid(p[0], p[1]-0.01, p[2], 0.14, 0.07, 0.09, sd>0?grnL:redL, K.root, 10).name='nav light'; }
  });
}
// tailplane: panels, elevators, tabs, dischargers
{
  const zs = steps(1.35, 7.25, 10), fI=[[0.04,0.21],[0.21,0.38],[0.38,0.54],[0.54,0.7]];
  tails.forEach((L,wi) => {
    const sd = wi===0?1:-1;
    for(let i=0;i<zs.length-1;i++) fI.forEach(([f0,f1],j) => [1,-1].forEach(side =>
      lsPatch(L, sOfT(zs[i]+0.02), sOfT(zs[i+1]-0.02), f0+0.004, f1-0.004, side, 0.014, tone(hsh(i,j,side+7+wi*3)), 2, 3).name='tailplane panel'));
    [[1.4,4.2],[4.3,7.25]].forEach(([za,zb]) => {
      [1,-1].forEach(side => lsPatch(L, sOfT(za), sOfT(zb), 0.725, 0.985, side, 0.016, ctrlM, 4, 2).name='elevator');
      lsPatch(L, sOfT(za), sOfT(zb), 0.712, 0.72, 1, 0.018, lineM, 4, 1);
    });
    [1,-1].forEach(side => lsPatch(L, sOfT(2.0), sOfT(3.6), 0.9, 0.985, side, 0.021, tone(4), 2, 1).name='elevator tab');
    [6.3, 7.25].forEach(z => { const p=L.P(sOfT(z),1,1); rod([p[0]+0.05,p[1],sd*z],[p[0]-0.35,p[1],sd*z],0.011,0.007,dkMetal,6).name='static discharger'; });
  });
}
// fin: panels, rudder, tab, team bands
{
  const sA=[0.09,0.18,0.27,0.36,0.45,0.515], sB=[0.635,0.72,0.81,0.9,0.98], fI=[[0.04,0.21],[0.21,0.38],[0.38,0.54],[0.54,0.68]];
  [sA,sB].forEach((ss,g) => { for(let i=0;i<ss.length-1;i++) fI.forEach(([f0,f1],j) => [1,-1].forEach(side =>
    lsPatch(fin, ss[i]+0.004, ss[i+1]-0.004, f0+0.004, f1-0.004, side, 0.014, tone(hsh(i+g*9,j,side+11)), 2, 3).name='fin panel')); });
  [[0.09,0.505],[0.645,0.98]].forEach(([sa,sb]) => {
    [1,-1].forEach(side => { lsPatch(fin, sa, sb, 0.705, 0.985, side, 0.016, ctrlM, 4, 2).name='rudder'; lsPatch(fin, sa, sb, 0.692, 0.7, side, 0.018, lineM, 4, 1); });
  });
  [1,-1].forEach(side => {
    lsPatch(fin, 0.2, 0.4, 0.88, 0.985, side, 0.021, tone(4), 2, 1).name='rudder tab';
    lsPatch(fin, 0.525, 0.625, 0.03, 0.985, side, 0.02, team, 2, 10).name='fin team band';
  });
  [0.72, 0.86, 0.99].forEach(s => { const p=fin.P(s,1,1); rod([p[0]+0.05,p[1],0],[p[0]-0.38,p[1],0],0.012,0.008,dkMetal,6).name='static discharger'; });
  { const p=fin.P(1,0.5,1); add(box(fin.ch(1)*0.75, 0.18, 0.32, 0.05), tone(2), p[0], 12.12-0.095, 0).name='fin tip fairing'; }
}
// nacelle detail: cowl panels, latches, louvres
nacelles.forEach((n,ni) => {
  const dLE = 3.37, dTE = n.inner ? 10.91 : 9.38;
  const P = (d0,d1,a0,a1,mat,off=0.015,nu=3,nv=4) => patch((u,v)=>n.NP(lerp(d0,d1,u), lerp(a0,a1,v)*D2R, off), nu, nv, mat, [0, Math.cos((a0+a1)/2*D2R), Math.sin((a0+a1)/2*D2R)]);
  const front = [[0.35,1.4],[1.45,2.45],[2.5,3.3]];
  front.forEach(([d0,d1],i) => { for(let k=0;k<12;k++){ const a0=k*30+1, a1=(k+1)*30-1; P(d0,d1,a0,a1, tone(hsh(ni,i,k))).name='cowl panel'; } });
  const mid = [[3.4,4.6],[4.65,5.85],[5.9,7.1],[7.15,8.35],[8.4,9.4],[9.45,dTE-0.05]].filter(r=>r[1]<=dTE);
  mid.forEach(([d0,d1],i) => [[113,148],[150,178],[182,210],[212,247]].forEach(([a0,a1],k) => P(d0,d1,a0,a1, tone(hsh(ni,i+5,k))).name='nacelle panel'));
  const aft = n.inner ? [[dTE+0.05,12.3],[12.35,13.8]] : [[dTE+0.05,10.0]];
  const aBands = n.inner ? [[-68,-36],[-34,-2],[2,34],[36,68],[70,112],[248,290],[112,148],[212,248]] : [[-68,-36],[-34,-2],[2,34],[36,68],[70,112],[248,290],[112,150],[150,180],[180,210],[210,248]];
  aft.forEach(([d0,d1],i) => aBands.forEach(([a0,a1],k) => P(d0,d1,a0,a1, tone(hsh(ni,i+12,k))).name='nacelle panel'));
  // cowl latches along the cowl seams
  [1.42, 2.47].forEach(d => { for(let k=0;k<12;k++){ const g=group(n.xf-d, n.ay, n.z); g.rotation.x = (k*30+15)*D2R; add(box(0.14,0.035,0.07,0.01), dkMetal, 0, n.rr(d)+0.018, 0, g).name='cowl latch'; } });
  // cooling louvres on both sides
  [1,-1].forEach(sd => { for(let k=0;k<6;k++){ const d=1.6+k*0.28, g=group(n.xf-d, n.ay, n.z); g.rotation.x = sd*(PI/2+0.25); add(box(0.07,0.03,0.3,0.008), holeM, 0, n.rr(d)+0.02, 0, g).name='louvre'; } });
});
// antennas, windows, lights, pitot tubes
function antenna(x, phd, h, len){
  const g = group(x, fy(x), 0); g.rotation.x = phd*D2R; const r = fr(x);
  add(box(len+0.16, 0.05, 0.16, 0.015), dkMetal, 0, r+0.01, 0, g).name='antenna base';
  extrude([[len/2, r+0.02],[-len/2, r+0.02],[-len/2-h*0.55, r+h],[-len/2-h*0.55+len*0.4, r+h]], 0.045, tone(3), 0, g, 0.012).name='antenna';
}
[[10.6,0,0.55,0.5],[8.8,0,0.35,0.4],[6.8,0,0.7,0.8],[3.2,0,0.4,0.45],[-2.8,0,0.45,0.5],[-6.0,0,0.6,0.6],[-8.4,0,0.35,0.4],
 [15.5,180,0.4,0.4],[13.2,180,0.5,0.5],[7.2,180,0.3,0.4],[-7.6,180,0.55,0.55],[-9.8,180,0.4,0.4],[-12.0,180,0.5,0.5],[-15.0,180,0.35,0.4],
 [11.0,35,0.25,0.3],[11.0,-35,0.25,0.3],[6.0,140,0.3,0.35],[6.0,-140,0.3,0.35],[-8.0,140,0.35,0.4],[-8.0,-140,0.35,0.4],[-9.0,38,0.3,0.35],[-9.0,-38,0.3,0.35],
 [-17.0,180,0.3,0.35],[-18.6,165,0.25,0.3],[-18.6,-165,0.25,0.3]].forEach(a => antenna(...a));
function windowAt(x, phd, rad){ const g=group(x, fy(x), 0); g.rotation.x=phd*D2R; const r=fr(x);
  add(cyl(rad+0.05, rad+0.05, 0.03, 18), dkMetal, 0, r+0.012, 0, g).name='window frame';
  add(cyl(rad, rad, 0.04, 18), glassM, 0, r+0.02, 0, g).name='window'; }
[[13.9,74,0.13],[13.1,74,0.13],[13.9,-74,0.13],[13.1,-74,0.13],[18.2,96,0.1],[18.2,-96,0.1],[-12.6,76,0.11],[-12.6,-76,0.11]].forEach(w => windowAt(...w));
[1,-1].forEach(sd => { const g=group(-14.2, fy(-14.2), 0); g.rotation.x = sd*80*D2R; const r=fr(-14.2);
  add(new THREE.TorusGeometry(0.33,0.04,6,20), dkMetal, 0, r+0.01, 0, g).rotation.x = PI/2;
  const b=add(new THREE.SphereGeometry(0.31,14,8,0,2*PI,0,PI/2), glassM, 0, r-0.02, 0, g); b.scale.set(1,0.75,1); b.name='sighting blister'; });
function beacon(x, phd){ const g=group(x, fy(x), 0); g.rotation.x=phd*D2R; const r=fr(x);
  add(cyl(0.12,0.13,0.06,12), dkMetal, 0, r+0.02, 0, g); add(new THREE.SphereGeometry(0.1,10,6,0,2*PI,0,PI/2), redL, 0, r+0.045, 0, g).name='beacon'; }
beacon(1.5, 0); beacon(-8.7, 180);
add(new THREE.SphereGeometry(0.07,8,6), mats.lamp, -23.43, 4.92, 0).name='tail light';
[1,-1].forEach(sd => { const g=group(20.3, fy(20.3), 0); g.rotation.x = sd*62*D2R; const r=fr(20.3);
  add(box(0.3,0.1,0.08,0.02), dkMetal, 0, r+0.02, 0, g); add(box(0.06,0.24,0.045,0.01), dkMetal, 0.1, r+0.14, 0, g);
  rod([0.05,r+0.25,0],[0.75,r+0.25,0],0.025,0.02,metal,8,g).name='pitot';
  add(box(0.03,0.28,0.1,0.005), mats.red, 0.68, r+0.1, 0, g).name='RBF flag'; });
// nose-gear taxi lights
[1,-1].forEach(sd => { add(box(0.12,0.1,0.18,0.02), dkMetal, 9.36, 1.6, sd*0.12); const l=add(cyl(0.07,0.07,0.06,12), mats.lamp, 9.44, 1.6, sd*0.12); l.rotation.z = PI/2; });

// small extras: spinner bolts, heat shields, door jacks, brake discs, drain masts, walkways, hatches
nacelles.forEach(n => {
  for(let k=0;k<8;k++){ const a=k/8*2*PI+0.2, g=group(n.xf+0.6, n.ay, n.z); g.rotation.x=a; add(cyl(0.03,0.03,0.04,6), dkMetal, 0, 0.505, 0, g).name='spinner bolt'; }
  [128,-128].forEach(pd => { const d=(n.inner?10.3:9.0); patch((u,v)=>n.NP(lerp(d-0.4,d+1.6,u), (pd+lerp(-16,16,v)*Math.sign(pd))*D2R, 0.022), 3, 3, dkMetal, [0,Math.cos(pd*D2R),Math.sin(pd*D2R)]).name='heat shield'; });
});
nacelles.filter(n=>n.inner).forEach(n => [-1,1].forEach(e => {
  const zd=n.z+e*0.52; rod([n.xf-10.0, n.ay-n.rr(10.0)+0.1, n.z+e*0.3],[n.xf-10.0, 2.25, zd-e*0.04],0.025,0.025,dkMetal,6).name='door jack';
  rod([n.xf-12.4, n.ay-n.rr(12.4)+0.1, n.z+e*0.25],[n.xf-12.4, 2.4, zd-e*0.04],0.025,0.025,dkMetal,6);
}));
[1,-1].forEach(e => rod([9.8, 2.75, e*0.2],[9.8, 2.25, e*0.45],0.022,0.022,dkMetal,6).name='door jack');
[[-5.2,6.4],[-6.8,6.4],[-5.2,-6.4],[-6.8,-6.4]].forEach(([x,z]) => [-1,1].forEach(w => { const g=cyl(0.33,0.33,0.06,16); g.rotateX(PI/2); add(g, dkMetal, x, 0.75, z+w*0.42-w*0.17).name='brake disc'; }));
[[16.2,150],[16.2,-150],[4.6,152],[4.6,-152],[-7.2,150],[-7.2,-150],[-11.0,175],[-13.5,170],[-13.5,-170],[12.0,130],[12.0,-130],[0.5,22],[0.5,-22],[-1.2,22],[-1.2,-22],[-10.4,140],[-10.4,-140],[14.6,60],[14.6,-60],[-16.0,30]].forEach(([x,ph]) => {
  const g=group(x, fy(x), 0); g.rotation.x = ph*D2R; const r=fr(x);
  add(box(0.12,0.04,0.12,0.01), dkMetal, 0, r+0.015, 0, g); add(box(0.05,0.16,0.03,0.008), dkMetal, -0.02, r+0.08, 0, g).name='drain mast';
});
wings.forEach((L,wi) => { const sd=wi?-1:1; [[0.12,0.135],[0.4,0.415]].forEach(([f0,f1]) => lsPatch(L, sOfW(1.8), sOfW(5.1), f0, f1, 1, 0.02, lineM, 6, 1).name='walkway line'); });
[[9.6,-0.9,0.9],[-9.4,-0.7,0.7]].forEach(([x,a,b]) => { patch((u,v)=>FP(lerp(x+0.45,x-0.45,u), lerp(a,b,v)*0.35, 0.021), 2, 4, tone(4), [0,1,0]).name='escape hatch'; });
}});
