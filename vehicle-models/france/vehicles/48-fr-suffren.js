// Suffren class (Barracuda) attack submarine. 1 unit = 1 m: 99.5 m long, 8.8 m hull, surfaced draught 7.3 m.
// Blunt round hull with a low flat casing, slim straight fin, bow planes on the hull, dry-deck shelter, X tail and pump-jet.
registerVehicle({ id:'fr-suffren', nation:'France', name:'Suffren class', role:'Nuclear attack submarine with cruise missiles and a commando deck shelter', naval:true, draft:7.3,
build(K){
const RR = 4.4, CY = 4.4, BL = 12.5, BX = 37.25, BP = 2.3, SX = -19, XE = -45.6, RE = 1.05, WL = 7.3;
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
const hull = paint(0x1f2224,S0), tile = paint(0x232628,S0), tile2 = paint(0x1b1e20,S0), walk = paint(0x17191a,S0), red = paint(0x4c2923,S0), boot = paint(0x191b1c,S0), rim = M(0x181a1b,S0), seam = M(0x16181a,S0), slot = M(0x0f1112,S0), steel = M(0x3a4043,S0), grey = M(0x555c5f,S0), pale = M(0x757c7e,S0), faded = M(0x92978f,S0), glass = M(0x1c2b33,{roughness:.3}), brass = M(0x6e5736,{roughness:.5,flatShading:false});
// low flat casing on the round back; D(x) is its deck line
const CA = 40.5, CB = -33.5, ease = v => { v = Math.max(0,Math.min(1,v)); return v*v*(3-2*v); }, D0 = x => topY(x)+.14*ease((CA-x)/5)*ease((x-CB)/7), CW = x => .5+1.05*ease((CA-x)/6)*ease((x-CB)/9);
const P = (x,z=0) => { const w = CW(x), a = Math.abs(z), h = topY(x,z); return x > CA || x < CB ? h : a <= w ? Math.max(h,D0(x)) : Math.max(h,lerp(D0(x),topY(x,w+.75),Math.min(1,(a-w)/.75))); };
const strip = (x0,x1,z0,z1,o,mat,nx) => { nx = nx || Math.max(1,Math.round((x1-x0)/2)); return surf(Array.from({length:nx+1},(_,i) => { const x = lerp(x0,x1,i/nx); return Array.from({length:3},(_,j) => { const z = lerp(z1,z0,j/2); return [x,P(x,z)+o,z]; }); }),mat); };
// ===== hull =====
{ const c = cut(WL-.12); wrap(0,0,x => 180-c(x),x => 360+c(x),0,red,1,26,XS); }
both(0,0,cut(WL-.25),cut(WL+.25),.03,boot,1,2,XS); { const c = cut(WL+.25); wrap(0,0,c,x => 180-c(x),.04,hull,1,30,XS); }
surf(Array.from({length:49},(_,i) => { const x = lerp(CB,CA,i/48), w = CW(x), Z = [-w-.75,-w-.5,-w-.22,-w,-w*.5,0,w*.5,w,w+.22,w+.5,w+.75]; return Z.reverse().map((z,j) => [x,P(x,z)+(j && j<10?.05:-.02),z]); }),hull);
const c0 = cut(WL+.25), arc = (x,w,o,m,n=24) => wrap(x,x+w,c0,q => 180-c0(q),o,m,1,n);
// section joints and faint rubber tile courses
fuse(() => { for(const x of [-38,-27,-9,4,27,36]) for(const s of SD) s>0 ? wrap(x,x+.09,c0,58,.06,seam,1,6) : wrap(x,x+.09,122,q => 180-c0(q),.06,seam,1,6); });
for(let k=0;k<6;k++) fuse(() => { for(let x=-36+k*12.4;x<-23.6+k*12.4&&x<38;x+=1.55){ wrap(x,x+.035,c0,59,.053,tile2,1,5); wrap(x,x+.035,121,q => 180-c0(q),.053,tile2,1,5); } });
for(const a of [44,49.5,55]) both(-36,38,a,a+.45,.053,tile2,24,1);
for(let k=0;k<10;k++) fuse(() => { for(let i=0;i<6;i++){ const x = -34+Math.floor(rnd()*45)*1.55, a = [44,49.5][Math.floor(rnd()*2)], w = rnd()>.5?1.5:.75; both(x,x+w,a+.5,a+5.4,.047,rnd()>.45?tile:tile2,1,1); } });
// walkway on the casing with worn edge lines, panel joints and flood slots along its foot
strip(24.8,37.6,-1.05,1.05,.075,walk); strip(-29,8.2,-1.05,1.05,.075,walk);
fuse(() => { for(const [a,b] of [[24.8,37.4],[-29,8]]) for(let x=a;x<b-.6;x+=1.35) for(const s of SD) strip(x,x+.9,s*1.1-.04,s*1.1+.04,.085,faded,1); });
fuse(() => { for(let x=-28;x<37;x+=3.1) if(x<8 || x>25) strip(x,x+.05,-1.5,1.5,.082,seam,1); });
for(let k=0;k<4;k++) fuse(() => { for(let i=0;i<12;i++){ const x = [-30,-13.6,-1,25][k]+i*[1.35,1.05,.8,1.05][k]; both(x,x+.62,59.5,61.8,.075,slot,1,1); } });
// slim team stripe on each shoulder, small panels on the deck
both(-24,31,45.8,48.6,.07,tm,34,1); strip(37.7,38.5,-1.05,1.05,.085,tm,1); strip(-30.2,-29.4,-1,1,.085,tm,1);
// flank sonar panels, side hatches and vents, torpedo shutters near the bow
for(const x of [-20,-8,4]) fuse(() => { both(x,x+10.6,42.4,44.6,.075,rim,5,1); });
for(let k=0;k<4;k++) fuse(() => { for(let i=0;i<6;i++){ const x = -31+k*16+i*2.5+rnd(), a = [51,54.5,57][i%3]; both(x,x+.55+rnd()*.5,a,a+3.2,.065,rim,1,1); both(x+.07,x+.48,a+.5,a+2.7,.08,tile,1,1); } });
for(let i=0;i<2;i++) fuse(() => { const x = 40.2+i*2.3; both(x,x+1.8,43.5,50,.08,rim,1,2); both(x+.08,x+1.72,44.1,49.4,.1,hull,1,2); });
fuse(() => { arc(39.4,.12,.07,grey,26); arc(43.6,.06,.065,seam,20); });
draught(38.2,6.5,8.1,faded); draught(-33,6.5,7.7,faded);
// intercept sonar bumps on the nose and back
for(const x of [38.9,-31.2]) fuse(() => { const y = P(x); cy(.42,.6,.22,18,rim,x,y+.08); add(memo('dm',() => new T3.SphereGeometry(.4,14,8)),tile,x,y+.16,0).scale.y = .7; });
// bow planes on the upper hull
for(const s of SD){ const g = group(0,7.72,0); hfin([[s*2.45,28.3,31.6,.24],[s*3.3,28.5,31.3,.21],[s*4.25,28.8,30.7,.13],[s*4.38,29,30.5,.05]],hull,g,s>0); fuse(() => { bx(.05,.4,1.7,seam,29.35,0,s*3.4,g); bx(2.2,.08,.08,steel,30,.23,s*2.75,g); both(27.7,32.2,46.5,54,.075,rim,4,2); }); }
// ===== fin: slim, upright, small cusp at the foot =====
const SL = smooth([[8.3,8,26.4,1.7],[8.75,8.5,24.4,1.36],[9.4,8.9,22.8,1.16],[10.4,9.15,21.9,1.07],[11.8,9.35,21.4,1.02],[13.1,9.55,21,.97],[13.75,9.8,20.7,.86],[14.02,10.4,20,.6]],3), ST = 14.02;
vfin(SL,tile,root,20);
fuse(() => { for(const y of [10.2,11.3,12.4]) sail(y,y+.04,.004,.97,.018,seam,24); for(const x of [10.8,12.7,14.6,16.5,18.4,20.2]) for(let i=0;i<4;i++) sx(x,x+.04,9.3+i*1.1,10.4+i*1.1,.018,seam); });
sail(12.86,13.04,.0005,.955,.045,tm,34);
// lookout windows at the front of the fin, door, rungs, sonar windows, vents
fuse(() => { sail(13.16,13.52,.0005,.1,.035,steel,14); for(let i=0;i<4;i++){ const u = [.0008,.011,.03,.058], v = [.0095,.027,.054,.09]; sail(13.21,13.47,u[i],v[i],.06,glass,3); } });
for(const s of SD) fuse(() => { sx(10.6,11.45,9.35,10.95,.04,rim,1,[s]); sx(10.68,11.37,9.43,10.87,.065,hull,1,[s]); sx(11.2,11.29,10,10.25,.09,pale,1,[s]); for(let i=0;i<9;i++) sx(12.3,12.68,9.35+i*.4,9.4+i*.4,.075,steel,1,[s]);
  sx(13.6,17.6,11.6,12,.04,steel,3,[s]); sx(13.7,17.5,11.67,11.93,.05,tile2,3,[s]); for(let i=0;i<7;i++) sx(13.8+i*.95,14.4+i*.95,9.3,9.42,.04,slot,1,[s]);
  for(const [x,y] of [[10.3,12.1],[18.8,11.5],[19.6,10.6],[13.3,12.3],[17.9,10.6]]){ sx(x,x+.5,y,y+.36,.04,steel,1,[s]); sx(x+.05,x+.45,y+.05,y+.31,.05,tile,1,[s]); }
  for(let i=0;i<6;i++){ const x = 10+i*1.6; for(const d of [0,1.35]) sx(x+d,x+d+.05,9.98,10.14,.08,steel,1,[s]); sx(x,x+1.4,10.08,10.12,.12,steel,2,[s]); } });
fuse(() => { for(const s of SD) add(memo('sl',() => new T3.SphereGeometry(.1,8,6)),M(s>0?0x2d6a48:0x7a2d27,S0),...sp(12.6,.2,.04,s)); const t = sp(12.2,.985,.02,1); add(memo('sl2',() => new T3.SphereGeometry(.09,8,6)),mats.lamp,t[0]-.04,t[1],0); });
vfin([[ST-.05,11.2,19.4,.46],[ST+.02,11.2,19.4,.46]],walk); vfin([[ST-.05,10.8,12.2,.34],[ST+.035,10.8,12.2,.34]],tm);
fuse(() => { bx(1.3,.12,.72,slot,18.5,ST); for(const s of SD) bx(1.4,.2,.06,steel,18.5,ST+.07,s*.4); bx(.06,.22,.8,steel,17.8,ST+.07); const w = bx(.05,.4,.78,glass,19.2,ST+.2); w.rotation.z = .4; bx(.26,.25,.26,grey,18.85,ST+.15,.14); });
fuse(() => { for(const [x,r] of [[17.2,.22],[16.4,.24],[15.5,.24],[14.6,.24],[13.7,.18],[12.9,.16]]) cy(r+.09,r+.09,.1,16,rim,x,ST+.03,0); });
// masts: two camera masts (no periscope), radar, satellite dome, snorkel, whip
fuse(() => { const y = mast(17.2,.05,3.1,.11,pale,ST); cy(.2,.17,.5,14,rim,17.2,y+.18,.05); bx(.05,.2,.2,glass,17.39,y+.22,.05); cy(.12,.12,.16,12,grey,17.2,y+.5,.05); });
fuse(() => { const y = mast(16.4,-.05,2.4,.12,grey,ST); bx(.36,.5,.32,rim,16.42,y+.2,-.05); bx(.05,.22,.2,glass,16.62,y+.25,-.05); cy(.03,.03,.3,6,pale,16.35,y+.55,-.05); });
{ const y = mast(15.5,.05,1.6,.14,grey,ST), r = group(15.5,y,.05); r.name = 'radar_1'; r.rotation.y = .55; fuse(() => { cy(.13,.15,.2,12,rim,0,.08,0,r); bx(.17,.22,1.2,pale,0,.28,0,r); bx(.09,.1,.9,rim,-.12,.28,0,r); }); }
fuse(() => { const y = mast(14.6,-.04,2,.16,tile,ST); cy(.25,.21,.5,16,rim,14.6,y+.12,-.04); for(let i=0;i<3;i++) cy(.27,.27,.04,16,grey,14.6,y-.02+i*.14,-.04); });
fuse(() => { const y = mast(13.7,.04,1.2,.1,pale,ST); add(memo('ball',() => new T3.SphereGeometry(.24,12,8)),faded,13.7,y+.12,.04); const q = mast(12.9,-.03,.8,.09,pale,ST); cy(.02,.03,2.2,6,grey,12.9,q+1,-.03); });
// ===== dry-deck shelter behind the fin =====
{ const y = D0(1)+1.62, r = 1.36, X0 = -4.6, X1 = 5.2, g = group(0,y,0); g.name = 'deck_shelter'; const sh = paint(0x2a2e30,S0);
  add(lathe([[.01,X0-.42],[.7,X0-.36],[1.16,X0-.18],[r,X0],[r,X1],[1.28,X1+.5],[1.02,X1+.95],[.6,X1+1.25],[.01,X1+1.36]],28),sh,0,0,0,g).rotation.z = -PI/2;
  fuse(() => { for(const x of [X0+.1,-2.4,.4,3,X1-.1]) lie(r+.07,.16,28,rim,x,0,0,g); lie(r+.12,.34,28,steel,X0+.22,0,0,g); for(let i=0;i<14;i++){ const a = i/14*PI*2; bx(.3,.14,.14,grey,X0+.05,Math.sin(a)*(r+.1),Math.cos(a)*(r+.1),g).rotation.x = -a; } });
  // cradle, tie-downs, tunnel to the hull hatch
  fuse(() => { for(const x of [-3.6,-1,1.7,4.3]){ bx(.42,.85,2,tile2,x,-1.24,0,g); for(const s of SD){ const k = bx(.36,.12,1.1,rim,x,-1.02,s*1.02,g); k.rotation.x = -s*.75; bx(.5,.1,.4,steel,x,-1.6,s*1.2,g); } } cy(.62,.7,1.2,18,rim,2.9,-1.3,0,g); bx(8.8,.3,1.5,tile2,.3,-1.5,0,g); });
  // walkway, hand rails, bottles, pipes, hinge and door wheel
  fuse(() => { bx(8.6,.07,.8,walk,.3,r-.01,0,g); for(const s of SD){ for(let i=0;i<6;i++) cy(.02,.024,.75,5,pale,-3.6+i*1.6,r+.34,s*.46,g); for(const h of [.4,.72]) lie(.016,8.1,5,pale,.4,r+h,s*.46,g); lie(.05,8.4,8,grey,.2,.62,s*1.27,g); lie(.035,8.4,8,steel,.2,.42,s*1.34,g); lie(.17,1.9,12,tile,-2.6,-.62,s*1.36,g); lie(.17,1.9,12,tile,.1,-.62,s*1.36,g); lie(.17,1.9,12,tile,2.8,-.62,s*1.36,g); for(let i=0;i<5;i++) bx(.12,.34,.12,rim,-3.4+i*1.75,-.6,s*1.3,g); }
    bx(.5,.6,.5,steel,X0+.05,.2,1.42,g); bx(.5,.6,.5,steel,X0+.05,-.7,1.3,g); bx(1.1,.09,.9,tm,3.9,r+.03,0,g); cy(.36,.4,.18,18,rim,1.8,r+.08,0,g); cy(.28,.3,.12,18,faded,1.8,r+.17,0,g); });
  fuse(() => { const o = add(memo('whl',() => new T3.TorusGeometry(.34,.04,6,18)),pale,X0-.44,0,0,g); o.rotation.y = PI/2; for(const q of [0,PI/3,-PI/3]){ const b = bx(.05,.66,.05,pale,X0-.44,0,0,g); b.rotation.x = q; } lie(.1,.2,10,grey,X0-.4,0,0,g); }); }
// ===== fittings on the casing =====
rescue(P,30.4,.4,1); rescue(P,-9.6,.4,1); rescue(P,-21.4,.4,1);
for(const x of [36,32.8,26.4,-7.2,-14.8,-24.8]) for(const s of SD) bitts(P,x,s*1.32);
for(const x of [34.6,-18]) fuse(() => { const y = P(x); cy(.24,.3,.38,16,steel,x,y+.17); cy(.29,.29,.05,16,grey,x,y+.37); bx(.8,.09,.8,rim,x,y+.02,0); });
fuse(() => { const x = 27.4, y = P(x); bx(2.5,.12,1.05,rim,x,y+.02,0); bx(2.34,.12,.9,tile,x,y+.06,0); for(const d of [-.8,0,.8]) bx(.18,.07,.18,pale,x+d,y+.13,.34); });
for(const x of [33.6,-12.4]) fuse(() => { const y = P(x); cy(.52,.56,.12,22,rim,x,y+.05,0); cy(.44,.46,.14,22,faded,x,y+.08,0); cy(.1,.1,.08,10,rim,x,y+.16,0); });
[[37,.4],[35.4,-.8],[31.8,.8],[28.9,-.75],[25.2,.6],[-7.9,-.6],[-11.2,.75],[-13.6,-.75],[-16.4,.75],[-19.6,-.75],[-23.4,.7],[-26.2,-.7],[-27.8,.5]].forEach(q => locker(P,...q));
for(let i=0;i<8;i++) for(const s of SD) fuse(() => { const x = [35,31.6,28.6,-6.4,-11.4,-16.8,-20,-26.6][i], z = s*1.42, y = P(x,z); bx(.55,.07,.22,rim,x,y+.03,z); for(const d of [-.16,.16]) bx(.06,.1,.17,grey,x+d,y+.07,z); lie(.026,.44,6,pale,x,y+.12,z); });
for(let i=0;i<6;i++) fuse(() => { const x = [38.6,29.2,24.9,-8.4,-15.6,-28.4][i], z = (i%2-.5)*.7, y = P(x,z); cy(.22,.24,.1,16,rim,x,y+.05,z); cy(.17,.17,.14,16,tile,x,y+.05,z); bx(.15,.04,.05,pale,x,y+.13,z); });
rail(P,25.4,37,1.5,10); rail(P,25.4,37,-1.5,10); rail(P,-26,-7,1.5,15); rail(P,-26,-7,-1.5,15);
for(const x of [26,-12.8,-27.2]) rungs(x,8,3.4);
for(let i=0;i<11;i++) both(-32+i*6.2,-32+i*6.2+.6,46,48.2,.085,i%3?steel:grey,1,1);
fuse(() => { const x = 39, y = P(x); cy(.03,.045,1.5,6,pale,x-.6,y+.7); add(memo('l',() => new T3.SphereGeometry(.09,8,6)),mats.lamp,x-.6,y+1.48,0); });
fuse(() => { for(let x=25;x<37.6;x+=1.4) lie(.02,1.3,5,grey,x+.7,P(x+.7)+.1,0); for(let x=-28;x<-6.6;x+=1.4) lie(.02,1.3,5,grey,x+.7,P(x+.7)+.1,0); });
// towed-array fairing running aft along the back
fuse(() => { const n = 14; for(let i=0;i<n;i++){ const x = lerp(-29.6,-41.4,(i+.5)/n), y = topY(x), d = Math.atan2(topY(x+.4)-topY(x-.4),.8), o = lie(.17,.95,10,i%4?tile:rim,x,y+.06,.55); o.rotation.z = PI/2+d; } });
// ===== X tail and pump-jet =====
for(let k=0;k<4;k++){ const g = group(0,CY,0); g.rotation.x = PI/4+k*PI/2; const up = k === 0 || k === 3, L = [[.8,-45.4,-39.6,.42],[2.6,-45.2,-40.6,.36],[4.9,-45,-41.9,.25],[5.68,-44.8,-42.4,.18],[5.85,-44.5,-42.8,.08]]; vfin(L,up?hull:red,g);
  fuse(() => { bx(.05,3.6,.5,seam,-43.6,4,0,g); for(const y of [2.9,4.6]) finBand(L,y,y+.04,.02,seam,g); for(const y of [3.2,5]) bx(.3,.16,.62,rim,-43.65,y,0,g); if(up) finBand(L,5.1,5.36,.035,tm,g); }); }
{ const pj = group(0,CY,0); pj.name = 'pumpjet'; const rot = m => (m.rotation.z = -PI/2, m), pjm = paint(0x2b2422,S0);
  rot(add(lathe([[2.02,-49.72],[2.16,-49.6],[2.42,-48.4],[2.52,-47.2],[2.46,-46.2],[2.3,-45.7],[2.16,-45.75],[2.1,-46.4],[2.06,-47.6],[1.94,-49.2],[2.02,-49.72]],36),pjm,0,0,0,pj));
  rot(add(lathe([[.01,-49.4],[.3,-49.1],[.62,-48],[.9,-46.6],[1.06,-45.5],[1.06,-45.1]],24),rim,0,0,0,pj));
  fuse(() => { for(let i=0;i<11;i++){ const b = group(0,0,0,pj); b.rotation.x = i/11*PI*2; bx(1,1.35,.08,steel,-46.1,1.62,0,b).rotation.y = .3; } for(const x of [-46.4,-47.6,-48.7]) { const o = lie(x<-48?2.4:2.55,.05,36,rim,x,0,0,pj); o.scale.y = 1; } });
  const pr = group(-47.6,0,0,pj); pr.name = 'propeller_1'; fuse(() => { for(let i=0;i<9;i++){ const b = group(0,0,0,pr); b.rotation.x = i/9*PI*2; bx(.75,1.4,.07,brass,0,1.3,0,b).rotation.y = .75; } }); }
}});
