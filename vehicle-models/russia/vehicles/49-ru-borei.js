// Project 955A Borei-A ballistic missile submarine. 1 unit = 1 m: 170 m long, 13.5 m beam, surfaced draught 10 m.
// Sail with a forward-leaning front edge, long flat missile deck behind it with sixteen hatches in two rows, pump-jet.
registerVehicle({ id:'ru-borei', nation:'Russia', name:'Borei-A class', role:'Nuclear ballistic missile submarine, 16 tubes (Project 955A)', naval:true, draft:10,
build(K){
const RR = 6.75, CY = 6.75, BL = 20, BX = 65, BP = 2.3, SX = -36, XE = -80.5, RE = 1.5, WL = 10;
const { THREE:T3, root, group, cyl, box, M, paint, mats } = K, PI = Math.PI, D = PI/180, S0 = {flatShading:false}, SD = [1,-1], tm = mats.team, G = {}, memo = (k,f) => G[k] || (G[k] = f());
let sd0 = 29; const rnd = () => (sd0 = sd0*16807%2147483647)/2147483647, lerp = (a,b,t) => a+(b-a)*t;
// small repeated parts are built one by one, then fused into one mesh per material
let cap = null; const add = (...a) => { const o = K.add(...a); cap && cap.push(o); return o; };
const fuse = fn => { const old = cap, L = cap = [], r = fn(), B = new Map(); cap = old;
  L.forEach(o => { const k = B.get(o.parent) || B.set(o.parent,new Map()).get(o.parent); (k.get(o.material) || k.set(o.material,[]).get(o.material)).push(o); });
  B.forEach((k,p) => k.forEach((l,m) => { if(l.length < 2) return; const P = [], Q = [], U = [], v = new T3.Vector3(), n = new T3.Matrix3();
    l.forEach(o => { o.updateMatrix(); n.getNormalMatrix(o.matrix); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes;
      for(let i=0;i<a.position.count;i++){ v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix); P.push(v.x,v.y,v.z); v.fromBufferAttribute(a.normal,i).applyMatrix3(n).normalize(); Q.push(v.x,v.y,v.z); U.push(a.uv.getX(i),a.uv.getY(i)); } p.remove(o); });
    const g = new T3.BufferGeometry(); [['position',P,3],['normal',Q,3],['uv',U,2]].forEach(([q,a,s]) => g.setAttribute(q,new T3.Float32BufferAttribute(a,s))); add(g,m,0,0,0,p); })); return r; };
const UB = new T3.BoxGeometry(1,1,1);
const bx = (w,h,d,mat,x,y,z=0,p=root) => { const m = add(UB,mat,x,y,z,p); m.scale.set(w,h,d); return m; };
const cy = (rt,rb,h,s,mat,x,y,z=0,p=root) => add(memo('c'+[rt,rb,h,s],() => cyl(rt,rb,h,s)),mat,x,y,z,p);
const lie = (r,l,s,mat,x,y,z=0,p=root) => { const m = cy(r,r,l,s,mat,x,y,z,p); m.rotation.z = PI/2; return m; };
const ring = (r,w,mat,x,y,z=0,p=root,n=40) => { const m = add(memo('r'+[r,w,n],() => new T3.RingGeometry(r-w,r+w,n)),mat,x,y,z,p); m.rotation.x = -PI/2; return m; };
const surf = (rows,mat,p=root,flip=false) => { const n = rows[0].length, pos = [], uv = [], ix = []; rows.forEach(r => r.forEach(q => { pos.push(...q); uv.push(q[0]+q[2]*.7,q[1]); }));
  for(let i=0;i<rows.length-1;i++) for(let j=0;j<n-1;j++){ const a=i*n+j, b=a+n, c=b+1, d=a+1; flip ? ix.push(a,c,b,a,d,c) : ix.push(a,b,c,a,c,d); }
  const g = new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T3.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return mat ? add(g,mat,0,0,0,p) : g; };
const lathe = (pts,seg=20) => new T3.LatheGeometry(pts.map(q => new T3.Vector2(...q)),seg);
// ----- hull of revolution: patches laid on it by angle (0 starboard, 90 top, 180 port) or by height -----
const R = x => x > BX ? RR*Math.pow(Math.max(0,1-Math.pow((x-BX)/BL,BP)),.52) : x > SX ? RR : RR-(RR-RE)*Math.pow(Math.min(1,(SX-x)/(SX-XE)),1.72);
const pt = (x,a,o=0) => { const r = Math.max(.01,R(x))+o; return [x,CY+r*Math.sin(a*D),r*Math.cos(a*D)]; };
const f2 = (a,x) => typeof a === 'function' ? a(x) : a, topY = (x,z=0,o=0) => CY+Math.sqrt(Math.max(0,(R(x)+o)**2-z*z));
const XS = []; for(let i=0;i<=26;i++) XS.push(XE+(SX-XE)*i/26); for(let i=1;i<14;i++) XS.push(SX+(BX-SX)*i/14); for(let i=0;i<=26;i++) XS.push(BX+BL*Math.sin(i/26*PI/2));
const wrap = (x0,x1,a0,a1,o,mat,nx=1,na=4,xs) => { xs = xs || Array.from({length:nx+1},(_,i) => lerp(x0,x1,i/nx)); return surf(xs.map(x => Array.from({length:na+1},(_,j) => pt(x,lerp(f2(a0,x),f2(a1,x),j/na),o))),mat); };
const both = (x0,x1,a0,a1,o,mat,nx,na,xs) => { const F = a => x => 180-f2(a,x); wrap(x0,x1,a0,a1,o,mat,nx,na,xs); return wrap(x0,x1,F(a1),F(a0),o,mat,nx,na,xs); };
const cut = y => x => Math.asin(Math.max(-1,Math.min(1,(y-CY)/Math.max(.01,R(x)))))/D;
const at = (x,y0,y1,w,o,mat,s) => { const f = q => s > 0 ? cut(q) : (z => 180-cut(q)(z)); return s > 0 ? wrap(x-w/2,x+w/2,f(y0),f(y1),o,mat,1,1) : wrap(x-w/2,x+w/2,f(y1),f(y0),o,mat,1,1); };
const SEG = ['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const digits = (str,x,y,h,mat,s,o=.06) => { const w = h*.52, t = h*.15; [...str].forEach((c,i) => { const X = x+s*(i-(str.length-1)/2)*(w+t*2.4); for(const q of SEG[+c]){ const v = 'bcef'.includes(q), dx = 'bc'.includes(q) ? w/2 : 'ef'.includes(q) ? -w/2 : 0, yy = y+{a:h/2,g:0,d:-h/2,b:h/4,c:-h/4,e:-h/4,f:h/4}[q], hh = v ? h/2+t : t; at(X+s*dx,yy-hh/2,yy+hh/2,v?t:w+t,o,mat,s); } }); };
const draught = (x,y0,y1,mat) => { for(const s of SD) fuse(() => { for(let y=y0;y<=y1+.01;y+=.4){ digits(String(Math.round(y*10)).slice(0,3),x,y,.24,mat,s); at(x-.62,y-.03,y+.03,.3,.06,mat,s); at(x-.68,y+.17,y+.23,.18,.06,mat,s); } }); };
// ----- foil sections: sail, fins -----
const FO = u => 10*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4);
const foil = (x0,x1,t,n=14) => { const up = []; for(let i=0;i<=n;i++){ const u = (1-Math.cos(i/n*PI))/2; up.push([x1-(x1-x0)*u,Math.max(0,t*FO(u))]); } return [...up,...up.slice(0,-1).reverse().map(q => [q[0],-q[1]])]; };
const vfin = (lv,mat,p=root,n) => { const r = lv.map(l => foil(l[1],l[2],l[3],n).map(q => [q[0],l[0],q[1]])), c = l => r[0].map(() => [(l[1]+l[2])/2,l[0],0]); return surf([c(lv[0]),...r,c(lv[lv.length-1])],mat,p); };
const hfin = (lv,mat,p=root,flip=false) => { const r = lv.map(l => foil(l[1],l[2],l[3]).map(q => [q[0],q[1],l[0]])), c = l => r[0].map(() => [(l[1]+l[2])/2,0,l[0]]); return surf([c(lv[0]),...r,c(lv[lv.length-1])],mat,p,flip); };
const smooth = (lv,k=4) => { const o = []; for(let i=0;i<lv.length-1;i++){ const a = lv[Math.max(0,i-1)], b = lv[i], c = lv[i+1], d = lv[Math.min(lv.length-1,i+2)]; for(let j=0;j<k;j++){ const t = j/k; o.push(b.map((_,q) => q ? .5*((2*b[q])+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3) : lerp(b[0],c[0],t))); } } o.push(lv[lv.length-1]); return o; };
const finBand = (lv,y0,y1,o,mat,p=root) => { const f = y => { let i = 0; while(i < lv.length-2 && lv[i+1][0] < y) i++; const a = lv[i], b = lv[i+1], t = (y-a[0])/(b[0]-a[0]), q = a.map((v,k) => lerp(v,b[k],t)); return [y,q[1]-o,q[2]+o,q[3]+o]; }; return vfin([f(y0),f(y1)],mat,p); };
const lev = y => { let i = 0; while(i < SL.length-2 && SL[i+1][0] < y) i++; const a = SL[i], b = SL[i+1], t = Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0]))); return a.map((v,q) => lerp(v,b[q],t)); };
const sp = (y,u,o,s) => { const [,x0,x1,t] = lev(y), q = v => { v = Math.max(0,Math.min(1,v)); return [x1-(x1-x0)*v,t*FO(v)]; }, a = q(u-.002), b = q(u+.002), c = q(u); let nx = b[1]-a[1], nz = a[0]-b[0]; const l = Math.hypot(nx,nz)||1; return [c[0]+nx/l*o,y,s*(Math.max(0,c[1])+nz/l*o)]; };
// patch on the sail skin between heights, chord fractions u0 (forward) .. u1 (aft)
const sail = (y0,y1,u0,u1,o,mat,nu=1,ny=1,sides=SD) => { for(const s of sides) surf(Array.from({length:ny+1},(_,i) => Array.from({length:nu+1},(_,j) => sp(lerp(y0,y1,i/ny),lerp(u0,u1,Math.pow(j/nu,u0 < .01 && nu > 4 ? 2 : 1)),o,s))),mat,root,s < 0); };
const sx = (x0,x1,y0,y1,o,mat,n=1,sides) => { const u = x => { const l = lev((y0+y1)/2); return (l[2]-x)/(l[2]-l[1]); }; sail(y0,y1,u(x1),u(x0),o,mat,n,1,sides); };
// ----- shared deck fittings; P(x,z) gives the deck height -----
const bitts = (P,x,z) => fuse(() => { const y = P(x,z); bx(1,.12,.38,rim,x,y+.02,z); for(const d of [-.3,.3]){ cy(.1,.12,.34,10,grey,x+d,y+.2,z); cy(.14,.14,.05,10,pale,x+d,y+.38,z); } });
const rescue = (P,x,r=.42,w=1.15) => fuse(() => { const y = P(x,0); cy(w+.1,w+.16,.12,32,walk,x,y+.02); ring(w,.06,faded,x,y+.095); for(let i=0;i<4;i++){ const a = i*PI/2+PI/4; bx(.3,.03,.1,faded,x+Math.cos(a)*(w-.22),y+.09,Math.sin(a)*(w-.22)).rotation.y = -a; } cy(r+.16,r+.2,.2,22,rim,x,y+.06); cy(r,r+.04,.2,22,tile,x,y+.12); bx(.34,.07,.06,pale,x,y+.25); bx(.2,.16,.34,rim,x-r-.12,y+.12); });
const mast = (x,z,h,r,m,base) => fuse(() => { cy(r*1.8,r*2,.2,14,rim,x,base+.05,z); cy(r*1.35,r*1.35,h*.42,12,steel,x,base+h*.21,z); cy(r,r,h,12,m,x,base+h/2,z); return base+h; });
const rail = (P,x0,x1,z,n) => fuse(() => { const y = P((x0+x1)/2,z)-.03; for(let i=0;i<=n;i++) cy(.028,.034,1,5,pale,lerp(x0,x1,i/n),y+.5,z); for(const h of [.52,.98]) lie(.018,Math.abs(x1-x0),5,pale,(x0+x1)/2,y+h,z); });
const rungs = (x,n,da) => { for(const s of SD) fuse(() => { for(let i=0;i<n;i++){ const a = 32+i*da, q = pt(x,s>0?a:180-a,.07); bx(.42,.05,.07,steel,...q).rotation.x = s*(90-a)*D; } }); };
const locker = (P,x,z) => fuse(() => { const y = P(x,z); bx(.95,.08,.75,rim,x,y+.02,z); bx(.85,.08,.65,tile2,x,y+.05,z); for(const d of [-.3,.3]) bx(.08,.05,.2,grey,x+d,y+.1,z); });
const hull = paint(0x202325,S0), casing = M(0x25292b,S0), tile = paint(0x242729,S0), tile2 = paint(0x1b1e20,S0), walk = paint(0x17191a,S0), red = paint(0x4c2923,S0), boot = paint(0x191b1c,S0), lid = paint(0x25292b,S0), rim = M(0x181a1b,S0), seam = M(0x16181a,S0), slot = M(0x0f1112,S0), steel = M(0x3a4043,S0), grey = M(0x555c5f,S0), pale = M(0x757c7e,S0), faded = M(0x92978f,S0), glass = M(0x1c2b33,{roughness:.3}), brass = M(0x6e5736,{roughness:.5,flatShading:false});
// ===== hull =====
{ const c = cut(WL-.15); wrap(0,0,x => 180-c(x),x => 360+c(x),0,red,1,26,XS); }
both(0,0,cut(WL-.3),cut(WL+.35),.04,boot,1,2,XS); { const c = cut(WL+.35); wrap(0,0,c,x => 180-c(x),.05,hull,1,30,XS); }
const c0 = cut(WL+.35), arc = (x,w,o,m,n=24) => wrap(x,x+w,c0,q => 180-c0(q),o,m,1,n);
fuse(() => { for(const x of [-66,-58,-50,50,60.5]) arc(x,.12,.075,seam); });
for(let k=0;k<7;k++) fuse(() => { for(let x=-70+k*21;x<-49+k*21&&x<76;x+=2.17) if(x < -52 || x > 50) arc(x,.045,.066,tile2,16); else both(x,x+.045,c0,44,.066,tile2,1,4); });
for(const a of [36,42]) both(-58,68,a,a+.4,.066,tile2,34,1); for(const a of [49,56,63,70]) both(50.5,72,a,a+.4,.066,tile2,12,1);
for(let k=0;k<12;k++) fuse(() => { for(let i=0;i<7;i++){ const x = -52+Math.floor(rnd()*54)*2.17, w = rnd()>.5?2.12:1.06; both(x,x+w,36.4,42,.058,rnd()>.45?tile:tile2,1,1); if(x > 51 && x < 66) both(x,x+w,49.4,56,.058,tile,1,1); } });
// ===== missile deck: flat top, steep sides, faired into the hull fore and aft =====
const T = 15, DT = 13.5, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
const cw = x => x > 28 ? 4.35-1.9*sm((x-29)/15) : x > -16 ? 4.35 : 4.35-3.05*sm((-16-x)/48), ct = x => x > 30 ? T-2.5*sm((x-31)/14) : x > -13 ? T : Math.min(T,T+(topY(x)-.12-T)*sm((-13-x)/46));
const foot = x => Math.min(ct(x)-.6,topY(x,Math.min(R(x),cw(x)+1.05*sm((topY(x)+1.6-13)/1.5)))-.2), CX = []; for(let x=-60;x<-12;x+=2.4) CX.push(x); for(let x=-12;x<=28;x+=5) CX.push(x); for(let x=29;x<=45;x+=1.6) CX.push(x);
const sect = (x,s) => { const w = cw(x), t = ct(x), h = foot(x), k = Math.min(1,(t-h)/2.2); return [[x,h,s*(w+1.1*k)],[x,lerp(h,t,.42),s*(w+.5*k)],[x,t-.55*k,s*w],[x,t-.22*k,s*(w-.12*k)],[x,t-.05*k,s*(w-.4*k)],[x,t,s*(w-.75*k)],[x,t+.02,0]]; };
for(const s of SD) surf(CX.map(x => sect(x,s)),casing,root,s < 0);
const P = (x,z=0) => x > -58 && x < 43 && Math.abs(z) < cw(x)-.3 ? Math.max(ct(x)+.03,topY(x,z,.06)) : topY(x,z,.06);
const deck = (x0,x1,z0,z1,o,m,n=1) => surf(Array.from({length:n+1},(_,i) => { const x = lerp(x0,x1,i/n); return [[x,P(x,z1)+o,z1],[x,P(x,z0)+o,z0]]; }),m);
const side = (x0,x1,v0,v1,o,m,n=1) => { for(const s of SD) surf(Array.from({length:n+1},(_,i) => { const x = lerp(x0,x1,i/n), q = sect(x,1), e = v => { const u = v*2, j = Math.min(1,Math.floor(u)), a = q[j], b = q[j+1], t = u-j; return [x,lerp(a[1],b[1],t)+o*.2,s*(lerp(a[2],b[2],t)+o)]; }; return [e(v0),e(v1)]; }),m,root,s < 0); };
deck(-42,29.4,-3.45,3.45,.03,walk,24); wrap(52,69,79,101,.075,walk,14,6);
for(const s of SD) surf(CX.filter(x => x > -47 && x < 33).map(x => { const q = sect(x,s); return [q[2],q[3],q[4]].map((p,i) => [x,p[1]+.02+i*.02,p[2]+s*(.06-i*.02)]); }),tm,root,s < 0);                                                                     // slim team stripe under the deck edge
fuse(() => { for(let x=-40;x<30;x+=2.2) side(x,x+.05,.05,.96,.03,seam); });
for(let k=0;k<4;k++) fuse(() => { for(let x=-36+k*16;x<-20.5+k*16;x+=1.5) side(x,x+.95,.14,.23,.04,slot); });
for(let k=0;k<4;k++) fuse(() => { for(let i=0;i<4;i++){ const x = -33+k*16+i*3.7; side(x,x+1.1,.38,.66,.03,rim); side(x+.08,x+1.02,.42,.62,.05,tile); } });
fuse(() => { for(let x=-40;x<28;x+=2.6) for(const s of SD) deck(x,x+1.7,s*3.3-.05,s*3.3+.05,.05,faded); });    // worn edge lines
fuse(() => { for(let x=52;x<68;x+=1.7) for(const q of [78.4,101]) wrap(x,x+1.15,q,q+.55,.09,faded,1,1); });
wrap(66.6,67.8,79.5,100.5,.095,tm,1,6); deck(-30.9,-29.7,-2.6,2.6,.06,tm,1);                          // small panels on the back
// ===== sixteen launch hatches, two rows of eight, all shut =====
const DX = 4.2; let hn = 0;
for(let i=0;i<8;i++) for(const s of SD){ const x = 23-i*DX, z = s*1.62; hn++;
  fuse(() => { bx(3.1,.08,2.94,rim,x,T+.05,z); for(const d of [-1.62,1.62]) bx(.08,.12,2.94,steel,x+d,T+.05,z); });
  cy(1.4,1.44,.14,32,rim,x,T+.07,z);
  const h = group(x,T+.12,s*2.95); h.name = 'hatch_'+hn; add(memo('lid',() => lathe([[1.27,0],[1.27,.1],[1.12,.16],[.5,.2],[0,.21]],32)),lid,0,.03,-s*1.33,h); bx(.56,.14,.42,rim,0,.04,-s*.08,h); cy(.18,.18,.05,14,rim,0,.23,-s*1.33,h);
  fuse(() => { for(const q of [-1,1]){ bx(.2,.16,.3,steel,x+q*.42,T+.11,s*3.02); cy(.09,.09,.07,10,pale,x+q*1.4,T+.1,s*2.88); cy(.07,.07,.06,8,grey,x+q*1.4,T+.1,s*.34); } }); }
fuse(() => { lie(.03,34,6,grey,8.3,T+.12,0); for(let x=-8;x<26;x+=2.1) bx(.16,.12,.12,steel,x,T+.07,0); });      // safety track
// ===== sail: front edge leans forward =====
const SL = smooth([[12.2,29.2,46.4,2.45],[13.2,29.8,45,2.1],[14,30.2,44.9,1.92],[15.4,30.5,45.7,1.82],[17,30.7,46.7,1.76],[18.6,30.9,47.7,1.7],[19.7,31.2,48.2,1.58],[20.2,31.7,48.1,1.36],[20.42,32.6,47.3,1.04]],3), ST = 20.42;
vfin(SL,tile,root,20);
fuse(() => { for(const y of [15.7,17,18.3]) sail(y,y+.05,.004,.97,.02,seam,24); for(const x of [33,35.4,37.8,40.2,42.6]) for(let i=0;i<4;i++) sx(x,x+.05,14.4+i*1.2,15.6+i*1.2,.022,seam); });
sail(18.82,19.05,.0005,.955,.055,tm,34);
fuse(() => { sail(19.2,19.8,.0005,.15,.045,steel,16); for(let i=0;i<5;i++){ const u = [.0008,.012,.034,.066,.107], v = [.0105,.031,.062,.102,.144]; sail(19.27,19.73,u[i],v[i],.075,glass,3); } });
for(const s of SD) fuse(() => { sx(33.6,34.6,15.5,17.2,.05,rim,1,[s]); sx(33.7,34.5,15.6,17.1,.08,hull,1,[s]); sx(34.32,34.42,16.2,16.45,.11,pale,1,[s]); for(let i=0;i<10;i++) sx(36.1,36.52,15.2+i*.42,15.25+i*.42,.09,steel,1,[s]); sx(38,42.4,17.5,18.05,.045,steel,3,[s]); sx(38.1,42.3,17.58,17.97,.06,tile2,3,[s]);
  for(let i=0;i<7;i++) sx(37.6+i*1.05,38.3+i*1.05,14.6,14.75,.045,slot,1,[s]); for(const [x,y] of [[32.6,17.6],[43.6,16],[45.2,17.6],[35,18.2],[40.2,16.1]]){ sx(x,x+.7,y,y+.5,.045,steel,1,[s]); sx(x+.05,x+.65,y+.05,y+.45,.06,tile,1,[s]); } });
for(const s of SD) fuse(() => { for(let i=0;i<7;i++){ const x = 31.8+i*1.75; for(const d of [0,1.5]) sx(x+d,x+d+.06,15.14,15.32,.1,steel,1,[s]); sx(x,x+1.55,15.25,15.29,.14,steel,2,[s]); } });
for(const s of SD) add(memo('sl',() => new T3.SphereGeometry(.12,8,6)),M(s>0?0x2d6a48:0x7a2d27,S0),...sp(19.1,.2,.06,s)); add(memo('sl',() => 0),mats.lamp,...sp(17.4,.99,.02,1));
vfin([[ST-.06,33.8,46.7,.74],[ST+.03,33.8,46.7,.74]],walk); vfin([[ST-.06,33.2,35.4,.56],[ST+.05,33.2,35.4,.56]],tm);
fuse(() => { bx(1.8,.14,1.1,slot,45.4,ST); for(const s of SD) bx(1.9,.22,.07,steel,45.4,ST+.08,s*.59); bx(.06,.24,1.2,steel,44.44,ST+.08); const w = bx(.05,.48,1.1,glass,46.4,ST+.25); w.rotation.z = -.2; bx(.3,.3,.3,grey,45.9,ST+.2,.2); cy(.05,.05,.5,6,pale,45.95,ST+.42,-.25); });
ring(.86,.04,seam,37.4,ST+.045,0); fuse(() => { cy(.36,.4,.1,18,rim,37.4,ST+.05,0); bx(.3,.05,.05,pale,37.4,ST+.12,0); });   // rescue chamber
fuse(() => { for(const [x,r] of [[43.6,.27],[42.6,.3],[41.5,.32],[40.4,.32],[39.4,.24],[36,.22]]) cy(r+.12,r+.12,.12,18,rim,x,ST+.04,0); });
fuse(() => { const y = mast(43.6,.12,3.4,.14,pale,ST); bx(.42,.6,.36,rim,43.63,y+.22,.12); bx(.05,.26,.22,glass,43.86,y+.27,.12); cy(.04,.04,.35,6,pale,43.55,y+.65,.12); });
{ const y = mast(41.5,-.08,2.2,.17,grey,ST), r = group(41.5,y,-.08); r.name = 'radar_1'; r.rotation.y = -.5; fuse(() => { cy(.15,.18,.24,12,rim,0,.1,0,r); bx(.2,.28,1.7,pale,0,.36,0,r); bx(.1,.12,1.2,rim,-.14,.36,0,r); }); }
fuse(() => { const y = mast(40.4,.1,2.9,.2,tile,ST); cy(.3,.26,.66,16,rim,40.4,y+.15,.1); for(let i=0;i<3;i++) cy(.32,.32,.05,16,grey,40.4,y-.02+i*.17,.1); });
fuse(() => { const y = mast(39.4,-.06,1.4,.12,pale,ST); add(memo('ball',() => new T3.SphereGeometry(.26,12,8)),faded,39.4,y+.12,-.06); cy(.02,.035,2.8,6,grey,33.4,ST+1.35,0); });
// ===== flank arrays, torpedo shutters, folded bow planes, plates, draught marks =====
for(const x of [-40,-22,-4,14]) fuse(() => { both(x,x+15.6,30.4,34.8,.085,rim,6,1); for(let i=0;i<7;i++) both(x+.12+i*2.22,x+2.2+i*2.22,30.8,34.4,.11,tile,1,1); });
for(let i=0;i<2;i++) fuse(() => { const x = 68+i*2.8; both(x,x+2.2,40+i*2,47+i*2,.09,rim,2,2); both(x+.1,x+2.1,40.7+i*2,46.3+i*2,.12,hull,2,2); });
fuse(() => { both(60.8,65.6,41,45,.09,rim,3,1); both(60.92,65.48,41.6,44.4,.12,tile,3,1); both(61.1,65.3,42.8,43.1,.13,pale,3,1); both(64.4,64.9,40.4,45.6,.1,steel,1,1); });
fuse(() => { arc(71.4,.16,.08,grey,28); arc(76.8,.07,.075,seam,20); });
draught(67.6,9.2,12,faded); draught(48,9.2,11.6,faded); draught(-53,9.2,11.6,faded);
for(let k=0;k<3;k++) fuse(() => { for(let i=0;i<10;i++) both(51.2+k*5+i*.5*0+i*.48,51.2+k*5+i*.48+.3,62,65.4,.08,slot,1,1); });
fuse(() => { for(const x of [-64,-60.5]) for(let i=0;i<4;i++) both(x+i*.7,x+i*.7+.45,58,64,.08,slot,1,1); });
for(let i=0;i<16;i++) for(const s of SD){ const x = -54+i*7.6, a = s>0?33:147; if(x < 66 && x > 32 || x < -42) wrap(x,x+.8,a-1.2,a+1.2,.1,i%3?steel:grey,1,1); }
for(const x of [51,-47.6]) rungs(x,9,4.2);
for(let k=0;k<3;k++) fuse(() => { for(let i=0;i<5;i++){ const x = [52,-60,-66][k]+i*(k?1.4:3.1), a = 70-i%2*6; both(x,x+.8,a,a+4,.08,rim,1,1); both(x+.08,x+.7,a+.6,a+3.4,.1,tile,1,1); } });
// ===== deck fittings =====
rescue(P,56.8); rescue(P,-13.4,.5,1.35); rescue(P,-24.6); rescue(P,-45.4,.42,1.1); rescue(P,63.2,.36,.8);
for(const x of [69.4,61,53.8]) for(const s of SD) bitts(P,x,s*1.5); for(const x of [-10.4,-19,-33.4,-41]) for(const s of SD) bitts(P,x,s*Math.min(2.7,cw(x)-.9)); for(const s of SD) bitts(P,-50,s*.95);
for(const x of [65.2,-36.6]) fuse(() => { const y = P(x); cy(.27,.35,.42,16,steel,x,y+.18); cy(.33,.33,.06,16,grey,x,y+.4); bx(.9,.1,.9,rim,x,y,0); });
for(const x of [59.8,-17.6]) fuse(() => { const y = P(x); cy(.66,.7,.12,24,rim,x,y+.02,0); cy(.56,.59,.14,24,faded,x,y+.06,0); cy(.12,.12,.08,10,rim,x,y+.15,0); });
fuse(() => { const x = 54, y = P(x); bx(2.9,.12,1.15,rim,x,y,0); bx(2.74,.12,1,tile,x,y+.05,0); for(const d of [-1,0,1]) bx(.2,.08,.2,pale,x+d,y+.13,.38); });
for(let i=0;i<9;i++) for(const s of SD) fuse(() => { const x = [66.4,58.4,51.6,-11.8,-16,-21.6,-27.4,-34.8,-43][i], z = s*(x>0?1.2:1.9), y = P(x,z); bx(.62,.07,.26,rim,x,y+.01,z); for(const d of [-.18,.18]) bx(.07,.1,.2,grey,x+d,y+.05,z); lie(.03,.5,6,pale,x,y+.1,z); });
for(let i=0;i<8;i++) fuse(() => { const x = [70.4,62,55.6,-15.4,-27.8,-39,-43.8,-54][i], z = (i%2-.5)*1.1, y = P(x,z); cy(.26,.28,.1,16,rim,x,y+.02,z); cy(.2,.2,.14,16,tile,x,y+.02,z); bx(.18,.04,.05,pale,x,y+.1,z); });
[[26.8,1.6],[-9.6,0],[-20.8,-1.2],[-23,1.4],[-31.8,-1],[-38.4,1.2],[-41.6,0],[59.2,1],[66.9,-.9],[52.2,-.8],[-48,0]].forEach(q => locker(P,...q));
rail(P,52.4,68,1.8,14); rail(P,52.4,68,-1.8,14); for(const s of SD){ rail(P,-12,-9,s*3.35,3); rail(P,-20,-13,s*3.2,6); }
fuse(() => { const x = 70, y = P(x); cy(.035,.05,1.7,6,pale,x,y+.8); add(memo('l',() => new T3.SphereGeometry(.1,8,6)),mats.lamp,x,y+1.68,0); });
// ===== tail =====
const RU = [[7,-79.4,-70.2,.55],[11,-79.2,-71.6,.48],[15,-78.9,-73.2,.38],[16.3,-78.7,-73.9,.3],[16.65,-78.2,-74.5,.13]]; vfin(RU,hull); finBand(RU,14.9,15.27,.05,tm); for(const y of [11.2,13.2]) finBand(RU,y,y+.05,.025,seam);
fuse(() => { bx(.06,5.2,.8,seam,-76.4,12.6,0); for(const s of SD) for(let k=0;k<10;k++) bx(.26,.08,.05,faded,-74.6,10.6+k*.4,s*.46); for(const y of [11.9,14]) bx(.4,.22,.94,rim,-76.5,y,0); cy(.05,.06,.7,8,pale,-76.8,16.95,0); add(memo('l',() => new T3.SphereGeometry(.1,8,6)),mats.lamp,-76.8,17.35,0); });
{ const g = group(0,CY,0); g.rotation.x = PI; vfin([[1,-79.4,-70.2,.55],[3.8,-79.2,-72,.44],[6.3,-78.9,-74,.28],[6.6,-78.5,-74.6,.1]],red,g); fuse(() => bx(.06,4.8,.76,seam,-76.4,3.8,0,g)); }
for(const s of SD){ const g = group(0,CY,0); hfin([[s*1,-79.4,-69.6,.55],[s*3.8,-79.2,-71.8,.44],[s*6.4,-78.9,-73.8,.3]],red,g,s>0); fuse(() => bx(.06,.76,5.2,seam,-76.4,0,s*3.8,g)); const e = group(0,CY,s*6.45); vfin([[-1.9,-78.8,-74.6,.05],[-1.7,-79,-74,.17],[1.7,-79,-74,.17],[1.9,-78.8,-74.6,.05]],red,e); }
// pump-jet: shroud, guide vanes, rotor
{ const sh = lathe([[2.3,-85],[2.75,-83],[2.9,-81],[2.78,-79.4],[2.5,-79.4],[2.56,-81.2],[2.42,-83],[2.18,-85],[2.3,-85]],36); sh.rotateZ(-PI/2); add(sh,boot,0,CY,0); const hb = lathe([[0,-84.6],[.35,-84.2],[.8,-82.8],[1.2,-81.2],[1.5,-80.4]],20); hb.rotateZ(-PI/2); add(hb,steel,0,CY,0);
  const p = group(-82.4,CY,0); p.name = 'propeller_1'; fuse(() => { for(let i=0;i<11;i++){ const b = bx(.09,1.7,.62,brass,0,Math.cos(i*PI*2/11)*1.6,Math.sin(i*PI*2/11)*1.6,p); b.rotation.order = 'XYZ'; b.rotation.x = i*PI*2/11; b.rotation.y = .7; } });
  for(let i=0;i<9;i++){ const b = group(-80.6,CY,0); b.rotation.x = i*PI*2/9; bx(.8,1.5,.08,steel,0,2.05,0,b); } }
}});
