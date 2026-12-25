// Le Triomphant ballistic missile submarine. 1 unit = 1 m: 138 m long, 12.5 m hull, surfaced draught 10.6 m.
// Tall slim sail with diving planes well forward, smooth missile hump behind it with sixteen opening hatches in two banks, pump-jet.
registerVehicle({ id:'fr-triomphant2', nation:'France', name:'Le Triomphant', role:'Nuclear ballistic missile submarine, 16 tubes', naval:true, draft:10.6,
build(K){
const RR = 6.25, CY = 6.25, BL = 22, BX = 47, BP = 2.25, SX = -25, XE = -63, RE = 1.15, WL = 10.6;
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
both(0,0,cut(WL-.3),cut(WL+.3),.04,boot,1,2,XS); { const c = cut(WL+.3); wrap(0,0,c,x => 180-c(x),.05,hull,1,30,XS); }
const c0 = cut(WL+.3), arc = (x,w,o,m,n=24) => wrap(x,x+w,c0,q => 180-c0(q),o,m,1,n);
fuse(() => { for(const x of [-47.5,40.5,49.5]) arc(x,.11,.075,seam); });
for(let k=0;k<5;k++) fuse(() => { for(let x=-52+k*21;x<-31+k*21&&x<58;x+=2) if(x < -44 || x > 37) arc(x,.04,.066,tile2,16); });
for(const a of [52,59,66,73]) both(37.5,55,a,a+.45,.066,tile2,14,1);
for(let k=0;k<8;k++) fuse(() => { for(let i=0;i<6;i++){ const x = 38+Math.floor(rnd()*8)*2, a = [52.5,59.5,66.5][Math.floor(rnd()*3)], w = rnd()>.5?1.95:.98; both(x,x+w,a,a+6.4,.058,rnd()>.45?tile:tile2,1,1); } });
// ===== missile hump: broad and smooth, runs forward under the sail and fades away aft =====
const T = 14.15, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
const cw = x => x > 17 ? 4.3-1.7*sm((x-17)/21) : x > -16 ? 4.3 : 4.3-3.1*sm((-16-x)/29), ct = x => x > 17 ? T-1.62*sm((x-18)/19) : x > -17 ? T : Math.min(T,T+(topY(x)-.12-T)*sm((-17-x)/28));
const foot = x => Math.min(ct(x)-.6*sm((ct(x)-topY(x)+.4)/.8)-.02,topY(x,Math.min(R(x),cw(x)+1.05*sm((ct(x)-topY(x))/1.5)))-.2), CX = []; for(let x=-45;x<-16;x+=1.8) CX.push(x); for(let x=-16;x<=17;x+=5.5) CX.push(x); for(let x=18.4;x<=38.4;x+=1.6) CX.push(x);
const sect = (x,s) => { const w = cw(x), t = ct(x), h = foot(x), k = Math.min(1,(t-h)/2.2); return [[x,h,s*(w+1.05*k)],[x,lerp(h,t,.42),s*(w+.45*k)],[x,t-.72*k,s*w],[x,t-.34*k,s*(w-.2*k)],[x,t-.1*k,s*(w-.62*k)],[x,t,s*(w-1.15*k)],[x,t+.02,0]]; };
for(const s of SD) surf(CX.map(x => sect(x,s)),casing,root,s < 0);
const P = (x,z=0) => x > -43 && x < 37 && Math.abs(z) < cw(x)-.3 ? Math.max(ct(x)+.03,topY(x,z,.06)) : topY(x,z,.06);
const deck = (x0,x1,z0,z1,o,m,n=1) => surf(Array.from({length:n+1},(_,i) => { const x = lerp(x0,x1,i/n); return [[x,P(x,z1)+o,z1],[x,P(x,z0)+o,z0]]; }),m);
const side = (x0,x1,v0,v1,o,m,n=1) => { for(const s of SD) surf(Array.from({length:n+1},(_,i) => { const x = lerp(x0,x1,i/n), q = sect(x,1), e = v => { const u = v*2, j = Math.min(1,Math.floor(u)), a = q[j], b = q[j+1], t = u-j; return [x,lerp(a[1],b[1],t)+o*.2,s*(lerp(a[2],b[2],t)+o)]; }; return [e(v0),e(v1)]; }),m,root,s < 0); };
deck(-32,20.6,-3.1,3.1,.03,walk,22); wrap(39.5,57,80,100,.075,walk,14,6);
for(const s of SD) surf(CX.filter(x => x > -36 && x < 22).map(x => { const q = sect(x,s), k = Math.min(1,.06+Math.max(0,21.6-x)/5,.06+Math.max(0,x+35.4)/8), m = i => q[2].map((v,n) => lerp(v,q[3][n],i)), a = m(.5-.5*k), b = m(.5+.5*k); return [a,b].map((p,i) => [x,p[1]+.02+i*.02,p[2]+s*(.06-i*.01)]); }),tm,root,s < 0);   // slim team stripe under the deck edge
fuse(() => { for(let x=-31;x<21;x+=2.1) side(x,x+.05,.05,.96,.03,seam); });
for(let k=0;k<3;k++) fuse(() => { for(let x=-30+k*17;x<-13.5+k*17;x+=1.5) side(x,x+.95,.2,.28,.04,slot); });
for(let k=0;k<3;k++) fuse(() => { for(let i=0;i<4;i++){ const x = -27+k*16+i*3.8; side(x,x+1.1,.42,.7,.03,rim); side(x+.08,x+1.02,.46,.66,.05,tile); } });
fuse(() => { for(let x=-31;x<19.6;x+=2.6) for(const s of SD) deck(x,x+1.7,s*3.0-.05,s*3.0+.05,.05,faded); });    // worn edge lines
fuse(() => { for(let x=39.5;x<56;x+=1.7) for(const q of [79.4,100]) wrap(x,x+1.15,q,q+.6,.09,faded,1,1); });
wrap(54.6,55.7,80.5,99.5,.095,tm,1,6); deck(-24.6,-23.5,-2.4,2.4,.06,tm,1);                          // small panels on the back
// ===== sixteen launch hatches in two banks of eight, all shut =====
const DX = 4.45; let hn = 0;
for(let i=0;i<8;i++) for(const s of SD){ const x = 14.6-i*DX, z = s*1.5; hn++;
  fuse(() => { bx(3.1,.08,2.84,rim,x,T+.05,z); for(const d of [-1.62,1.62]) bx(.08,.12,2.84,steel,x+d,T+.05,z); });
  cy(1.4,1.44,.14,32,rim,x,T+.07,z);
  const h = group(x,T+.12,s*2.83); h.name = 'hatch_'+hn; add(memo('lid',() => lathe([[1.27,0],[1.27,.1],[1.12,.16],[.5,.2],[0,.21]],32)),lid,0,.03,-s*1.33,h); bx(.56,.14,.42,rim,0,.04,-s*.08,h); cy(.18,.18,.05,14,rim,0,.23,-s*1.33,h);
  fuse(() => { for(const q of [-1,1]){ bx(.2,.16,.24,steel,x+q*.42,T+.11,s*2.93); cy(.09,.09,.07,10,pale,x+q*1.45,T+.1,s*2.78); cy(.07,.07,.06,8,grey,x+q*1.45,T+.1,s*.26); } }); }
fuse(() => { for(const s of SD){ lie(.03,36.5,6,grey,-1,T+.12,s*3.28); for(let x=-18;x<17;x+=2.225) bx(.14,.12,.1,steel,x,T+.07,s*3.28); } });      // safety tracks
// ===== sail: tall, slim, nearly upright, blended into the hump =====
const SL = smooth([[12.2,20.8,38.2,2.6],[13.1,21.4,37,2.05],[14,22,36,1.72],[15.2,22.5,35.4,1.5],[17,22.95,34.9,1.4],[19.3,23.3,34.5,1.33],[20.3,23.6,34.2,1.2],[20.75,24.1,33.8,1],[20.92,25,33,.74]],3), ST = 20.92;
vfin(SL,tile,root,20);
fuse(() => { for(const y of [15.4,16.8,18.2]) sail(y,y+.05,.004,.97,.02,seam,24); for(const x of [24.6,26.6,28.6,30.6,32.6]) for(let i=0;i<4;i++) sx(x,x+.05,14.2+i*1.3,15.5+i*1.3,.022,seam); });
sail(19.18,19.4,.0005,.955,.055,tm,34);
fuse(() => { sail(19.62,20.16,.0005,.12,.045,steel,16); for(let i=0;i<4;i++){ const u = [.0008,.013,.036,.07], v = [.0112,.032,.065,.108]; sail(19.69,20.09,u[i],v[i],.075,glass,3); } });
for(const s of SD) fuse(() => { sx(24.6,25.55,14.7,16.4,.05,rim,1,[s]); sx(24.7,25.45,14.8,16.3,.08,hull,1,[s]); sx(25.28,25.37,15.4,15.65,.11,pale,1,[s]); for(let i=0;i<12;i++) sx(26.6,27.02,14.5+i*.42,14.55+i*.42,.09,steel,1,[s]);
  for(let i=0;i<6;i++) sx(25.6+i*1.1,26.3+i*1.1,14,14.14,.045,slot,1,[s]); for(const [x,y] of [[23.9,17.2],[33.2,15.6],[27.8,18.4],[24.2,18.5],[33.4,17.9]]){ sx(x,x+.65,y,y+.46,.045,steel,1,[s]); sx(x+.05,x+.6,y+.05,y+.41,.06,tile,1,[s]); } });
for(const s of SD) fuse(() => { for(let i=0;i<6;i++){ const x = 24+i*1.75; for(const d of [0,1.5]) sx(x+d,x+d+.06,14.44,14.62,.1,steel,1,[s]); sx(x,x+1.55,14.55,14.59,.14,steel,2,[s]); } });
for(const s of SD) add(memo('sl',() => new T3.SphereGeometry(.12,8,6)),M(s>0?0x2d6a48:0x7a2d27,S0),...sp(18.9,.2,.06,s)); add(memo('sl',() => 0),mats.lamp,...sp(17.6,.99,.02,1));
// diving planes on the sail
for(const s of SD){ const g = group(30.4,17.5,0); g.name = 'plane_'+(s>0?1:2); hfin([[s*1.2,-1.75,1.75,.29],[s*3.2,-1.6,1.45,.25],[s*5.2,-1.42,1.12,.18],[s*5.45,-1.2,.8,.07]],hull,g,s>0); const o = lie(.62,.16,22,rim,0,0,s*1.42,g); o.rotation.set(PI/2,0,0); fuse(() => { bx(.05,.5,3.4,seam,-.55,0,s*3.3,g); bx(1.9,.07,.09,faded,-.15,.24,s*4.4,g); for(const q of [2.2,3.1]) bx(2.5,.02,.04,seam,-.1,.27,s*q,g); }); }
vfin([[ST-.06,25.9,32.6,.58],[ST+.03,25.9,32.6,.58]],walk); vfin([[ST-.06,25.4,27,.42],[ST+.05,25.4,27,.42]],tm);
fuse(() => { bx(1.5,.14,.95,slot,31.9,ST); for(const s of SD) bx(1.6,.22,.07,steel,31.9,ST+.08,s*.52); bx(.06,.24,1.05,steel,31.1,ST+.08); const w = bx(.05,.44,.98,glass,32.7,ST+.22); w.rotation.z = .3; bx(.28,.28,.28,grey,32.3,ST+.18,.18); });
fuse(() => { for(const [x,r] of [[30.5,.24],[29.6,.28],[28.7,.28],[27.8,.28],[26.9,.2],[26.2,.18]]) cy(r+.1,r+.1,.12,18,rim,x,ST+.04,0); });
fuse(() => { const y = mast(30.5,.1,3.6,.13,pale,ST); bx(.4,.56,.34,rim,30.53,y+.2,.1); bx(.05,.24,.2,glass,30.74,y+.25,.1); cy(.04,.04,.32,6,pale,30.45,y+.6,.1); });
fuse(() => { const y = mast(29.6,-.08,2.7,.13,grey,ST); cy(.2,.17,.5,14,rim,29.6,y+.18,-.08); bx(.05,.2,.2,glass,29.79,y+.22,-.08); });
{ const y = mast(28.7,.06,1.9,.16,grey,ST), r = group(28.7,y,.06); r.name = 'radar_1'; r.rotation.y = -.5; fuse(() => { cy(.15,.18,.22,12,rim,0,.1,0,r); bx(.2,.26,1.6,pale,0,.34,0,r); bx(.1,.12,1.1,rim,-.14,.34,0,r); }); }
fuse(() => { const y = mast(27.8,-.06,2.4,.18,tile,ST); cy(.28,.24,.6,16,rim,27.8,y+.14,-.06); for(let i=0;i<3;i++) cy(.3,.3,.05,16,grey,27.8,y-.02+i*.16,-.06); });
fuse(() => { const y = mast(26.9,.05,1.3,.11,pale,ST); add(memo('ball',() => new T3.SphereGeometry(.25,12,8)),faded,26.9,y+.12,.05); cy(.02,.035,2.8,6,grey,26.2,ST+1.35,0); });
// ===== flank arrays, torpedo shutters, plates, draught marks =====
for(const x of [-22,-6,10]) fuse(() => { both(x,x+15.2,-1,6,.085,rim,6,1); });
for(let i=0;i<2;i++) fuse(() => { const x = 52+i*3.4; both(x,x+2.6,30,38,.07,rim,1,2); both(x+.1,x+2.5,30.8,37.2,.09,red,1,2); });
fuse(() => { arc(57.6,.14,.08,grey,28); arc(61.4,.06,.075,seam,20); });
draught(55.4,10.9,12,faded); draught(39.6,10.9,12,faded); draught(-44,10.9,11.7,faded);
for(let k=0;k<2;k++) fuse(() => { for(let i=0;i<9;i++) both(39.4+k*8+i*.5,39.4+k*8+i*.5+.3,62,65.4,.08,slot,1,1); });
fuse(() => { for(const x of [-49.5,-46.4]) for(let i=0;i<4;i++) both(x+i*.65,x+i*.65+.4,60,66,.08,slot,1,1); });
for(const x of [39,-46]) rungs(x,5,3.6);
for(let k=0;k<3;k++) fuse(() => { for(let i=0;i<5;i++){ const x = [40.5,-46,-52][k]+i*(k?1.1:3), a = 72-i%2*6; both(x,x+.75,a,a+4,.08,rim,1,1); both(x+.08,x+.66,a+.6,a+3.4,.1,tile,1,1); } });
for(const x of [59.4,37.9]) fuse(() => { const y = topY(x); cy(.45,.66,.24,18,rim,x,y+.08); add(memo('dm',() => new T3.SphereGeometry(.44,14,8)),tile,x,y+.17,0).scale.y = .7; });   // listening bumps
// towed-array fairing on the port shoulder
surf([-9,-10.5,-13,-20,-28,-35,-40,-42].map((x,i) => { const r = [.04,.2,.27,.27,.27,.25,.2,.04][i], w = cw(x)+.12, y = lerp(foot(x),ct(x),.62), o = []; for(let j=0;j<=10;j++){ const q = j/10*PI*2; o.push([x,y+Math.sin(q)*r,-w+Math.cos(q)*r]); } return o; }),tile,root,true);
// ===== deck fittings =====
rescue(P,44.6); rescue(P,18.6,.38,.95); rescue(P,-20.2,.45,1.15); rescue(P,-28); rescue(P,51.4,.36,.8);
for(const x of [56.6,48.6,41.6]) for(const s of SD) bitts(P,x,s*1.35); for(const x of [-18.4,-26,-33]) for(const s of SD) bitts(P,x,s*Math.min(2.5,cw(x)-.95)); for(const s of SD) bitts(P,-41,s*.8);
for(const x of [53.2,-31]) fuse(() => { const y = P(x); cy(.27,.35,.42,16,steel,x,y+.18); cy(.33,.33,.06,16,grey,x,y+.4); bx(.9,.1,.9,rim,x,y,0); });
for(const x of [47.4,-22.6]) fuse(() => { const y = P(x); cy(.62,.66,.12,24,rim,x,y+.03,0); cy(.52,.55,.14,24,faded,x,y+.07,0); cy(.12,.12,.08,10,rim,x,y+.16,0); });
fuse(() => { const x = 41.6, y = P(x); bx(2.8,.12,1.1,rim,x,y,0); bx(2.64,.12,.95,tile,x,y+.05,0); for(const d of [-1,0,1]) bx(.2,.08,.2,pale,x+d,y+.13,.36); });
for(let i=0;i<8;i++) for(const s of SD) fuse(() => { const x = [55.2,50,46,39.6,-19.4,-24.8,-29.6,-35][i], z = s*(x>0?1.15:1.8), y = P(x,z); bx(.62,.07,.26,rim,x,y+.01,z); for(const d of [-.18,.18]) bx(.07,.1,.2,grey,x+d,y+.05,z); lie(.03,.5,6,pale,x,y+.1,z); });
for(let i=0;i<8;i++) fuse(() => { const x = [57.4,49.8,43.2,-24,-29.6,-32.6,-36.4,-44][i], z = (i%2-.5)*1.1, y = P(x,z); cy(.26,.28,.1,16,rim,x,y+.02,z); cy(.2,.2,.14,16,tile,x,y+.02,z); bx(.18,.04,.05,pale,x,y+.1,z); });
[[19.8,1.6],[19.6,-1.7],[-19.2,1.1],[-22,-1.5],[-25.8,-1],[-26.4,1.1],[-30,-1.3],[-34.2,.9],[-38,0],[46.6,1],[54.6,-.8],[40,-.8],[49.4,-1]].forEach(q => locker(P,...q));
rail(P,40,56.4,1.75,14); rail(P,40,56.4,-1.75,14); for(const s of SD) rail(P,-24.6,-18.4,s*2.7,5);
fuse(() => { const x = 58.4, y = P(x); cy(.035,.05,1.7,6,pale,x,y+.8); add(memo('l',() => new T3.SphereGeometry(.1,8,6)),mats.lamp,x,y+1.68,0); });
fuse(() => { for(let x=40.4;x<56;x+=1.4) lie(.02,1.3,5,grey,x+.7,P(x+.7)+.1,-.55); for(let x=-33;x<-19.4;x+=1.4) lie(.02,1.3,5,grey,x+.7,P(x+.7)+.1,-.55); });
// ===== tail: upright rudder, stern planes with end plates, shrouded pump-jet =====
const RU = [[6.8,-61.4,-53.2,.55],[10.4,-61.1,-54.4,.47],[13.4,-60.7,-55.6,.37],[14.6,-60.5,-56.1,.28],[14.95,-60.1,-56.6,.12]]; vfin(RU,hull); finBand(RU,13.5,13.82,.05,tm); for(const y of [10.8,12.4]) finBand(RU,y,y+.05,.025,seam);
fuse(() => { bx(.06,4.4,.74,seam,-59,11.6,0); for(const s of SD) for(let k=0;k<8;k++) bx(.26,.08,.05,faded,-57.4,10.9+k*.36,s*.44); for(const y of [11.5,13]) bx(.4,.22,.84,rim,-59.1,y,0); cy(.05,.06,.7,8,pale,-59.4,15.2,0); add(memo('l',() => new T3.SphereGeometry(.1,8,6)),mats.lamp,-59.4,15.6,0); });
{ const g = group(0,CY,0); g.rotation.x = PI; vfin([[1,-61.4,-53.4,.52],[3.6,-61.1,-55,.42],[5.9,-60.7,-56.6,.26],[6.15,-60.4,-57,.1]],red,g); fuse(() => bx(.06,4.4,.72,seam,-59,3.6,0,g)); }
for(const s of SD){ const g = group(0,CY,0); hfin([[s*.9,-61.4,-53,.52],[s*3.6,-61.1,-54.6,.42],[s*5.9,-60.7,-55.9,.28]],red,g,s>0); fuse(() => bx(.06,.72,4.7,seam,-59,0,s*3.5,g)); const e = group(0,CY,s*5.95); vfin([[-2.5,-60.7,-56.7,.05],[-2.3,-60.9,-56.2,.17],[2.3,-60.9,-56.2,.17],[2.5,-60.7,-56.7,.05]],red,e); }
{ const pj = paint(0x2b2422,S0), sh = lathe([[2.1,-68.9],[2.24,-68.8],[2.58,-67],[2.76,-65.2],[2.7,-63.8],[2.5,-63.2],[2.32,-63.3],[2.34,-64.6],[2.24,-66.6],[2.02,-68.6],[2.1,-68.9]],36); sh.rotateZ(-PI/2); add(sh,pj,0,CY,0); const hb = lathe([[0,-68.6],[.3,-68.2],[.7,-66.8],[1,-65],[1.18,-63.4],[1.18,-62.8]],20); hb.rotateZ(-PI/2); add(hb,steel,0,CY,0);
  const p = group(-66.2,CY,0); p.name = 'propeller_1'; fuse(() => { for(let i=0;i<11;i++){ const b = bx(.09,1.5,.6,brass,0,Math.cos(i*PI*2/11)*1.45,Math.sin(i*PI*2/11)*1.45,p); b.rotation.x = i*PI*2/11; b.rotation.y = .7; } });
  fuse(() => { for(let i=0;i<9;i++){ const b = group(-64.2,CY,0); b.rotation.x = i*PI*2/9; bx(.9,1.5,.08,steel,0,1.75,0,b); } for(const x of [-64,-65.6,-67.4]) lie(x<-67?2.56:2.79,.05,36,rim,x,CY,0); }); }
}});
