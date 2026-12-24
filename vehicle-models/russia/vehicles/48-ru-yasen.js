// Project 885M Yasen-M attack submarine. 1 unit = 1 m: 130 m long, 13 m beam, surfaced draught 9.4 m.
// Long round hull, low swept sail, eight shut launch hatches behind it, cross tail and a skewed propeller.
registerVehicle({ id:'ru-yasen', nation:'Russia', name:'Yasen-M class', role:'Nuclear attack submarine with eight vertical missile launchers (Project 885M)', naval:true, draft:9.4,
build(K){
const RR = 6.5, CY = 6.5, BL = 18, BX = 47, BP = 2.25, SX = -14, XE = -61.6, RE = .95, WL = 9.4;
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
const P = (x,z=0) => topY(x,z,.06);
// ===== hull =====
{ const c = cut(WL-.15); wrap(0,0,x => 180-c(x),x => 360+c(x),0,red,1,26,XS); wrap(XE,XE+.01,0,360,0,red,1,24); const d = add(memo('cap',() => new T3.CircleGeometry(RE+.05,24)),red,XE,CY,0); d.rotation.y = -PI/2; }
both(0,0,cut(WL-.3),cut(WL+.35),.04,boot,1,2,XS); { const c = cut(WL+.35); wrap(0,0,c,x => 180-c(x),.05,hull,1,30,XS); }
const c0 = cut(WL+.35), arc = (x,w,o,m,n=24) => wrap(x,x+w,c0,q => 180-c0(q),o,m,1,n);
// section joints, then faint rubber tile courses: thin rings and long lines
fuse(() => { for(const x of [-40,-26,-10,8,33,46]) arc(x,.12,.075,seam); });
for(let k=0;k<8;k++) fuse(() => { for(let x=-52+k*13;x<-39+k*13&&x<56;x+=2.17) arc(x,.045,.066,tile2,16); });
for(const a of [40,47,54,61.5]) both(-44,50,a,a+.4,.066,tile2,30,1);
// odd replaced tiles in slightly different tones
for(let k=0;k<12;k++) fuse(() => { for(let i=0;i<7;i++){ const x = -44+Math.floor(rnd()*42)*2.17, a = 40+Math.floor(rnd()*3)*7, w = rnd()>.5?2.12:1.06; both(x,x+w,a+.4,a+7,.058,rnd()>.45?tile:tile2,1,1); } });
// walkway along the back with worn edge lines
wrap(33,50.5,79,101,.075,walk,14,6); wrap(-44,8.4,75,105,.075,walk,30,6);
fuse(() => { for(const [a,b] of [[33,50.5],[-44,8.4]]) for(let x=a;x<b-.8;x+=1.7) for(const q of [a>0?78.4:74.4,a>0?101:105]) wrap(x,x+1.15,q,q+.55,.09,faded,1,1); });
// slim team stripe on each shoulder, small panels on the back
both(-30,40,45.2,48.6,.09,tm,40,1); wrap(47.6,48.7,79.5,100.5,.095,tm,1,6); wrap(-37.6,-36.5,76,104,.095,tm,1,6);
// ===== flood slots, vents, plates =====
for(const [a,n,x] of [[33,13,-34],[33,9,33],[62,10,-33],[64,7,34]]) fuse(() => { for(let i=0;i<n;i++) both(x+i*1.15,x+i*1.15+.78,a,a+1.5,.085,slot,1,1); });
fuse(() => { for(const x of [-40,-21,-6,43]) for(let i=0;i<3;i++) both(x+i*.62,x+i*.62+.42,56,60,.08,slot,1,1); });
for(let k=0;k<4;k++) fuse(() => { for(let i=0;i<6;i++){ const x = -42+k*23+i*3.6+rnd(), a = [57,65,69][i%3]; both(x,x+.7+rnd()*.6,a,a+4.2,.08,rim,1,1); both(x+.08,x+.6,a+.6,a+3.6,.1,tile,1,1); } });
// flank arrays, torpedo shutters ahead of the sail, folded bow planes
for(const x of [-24,-9,6]) fuse(() => { both(x,x+13.4,28.2,39,.085,rim,6,2); for(let i=0;i<6;i++) both(x+.12+i*2.22,x+2.2+i*2.22,28.8,38.4,.11,tile,1,2); });
for(let i=0;i<4;i++) fuse(() => { const x = 24.4+i*2.6; both(x,x+2.1,30.5,37.5,.09,rim,1,2); both(x+.1,x+2,31.2,36.8,.12,hull,1,2); both(x+1.8,x+1.9,31.2,36.8,.125,slot,1,1); });
fuse(() => { both(41,45.8,38.6,42.6,.09,rim,3,1); both(41.12,45.68,39.2,42,.12,tile,3,1); both(41.3,45.5,40.5,40.8,.13,pale,3,1); both(44.6,45.1,38,43.2,.1,steel,1,1); });
fuse(() => { arc(51.4,.16,.08,grey,28); arc(56.8,.07,.075,seam,20); });                                       // sonar dome joint
draught(48.6,8.4,11.2,faded); draught(-41,8.4,10.8,faded);
// ===== eight launch hatches, two rows of four, shut and flush with the round back =====
for(let i=0;i<4;i++) for(const s of SD) fuse(() => { const x = 5.1-i*3.45, a = 90-s*15.2, g = group(...pt(x,a,.04)); g.name = 'silo_'+(i*2+(s>0?1:2)); g.rotation.x = (90-a)*D;
  const sq = (w,h,m,y) => { const p = [], c = w*.2; for(const [X,Z] of [[1,1],[-1,1],[-1,-1],[1,-1]]) for(let q=0;q<=3;q++){ const b = (Math.atan2(Z,X)-PI/4)+q/3*PI/2; p.push([X*(w/2-c)+Math.cos(b)*c,Z*(w/2-c)+Math.sin(b)*c]); } p.push(p[0]); surf([p.map(q => [0,y+h,0]),p.map(q => [q[0]*.96,y+h,q[1]*.96]),p.map(q => [q[0],y+h-.05,q[1]]),p.map(q => [q[0],y-.25,q[1]])],m,g,true); };
  sq(3,.05,rim,0); sq(2.72,.12,seam,0); sq(2.56,.19,i%3===1?hull:tile,0); ring(.98,.03,seam,0,.2,0,g,28); cy(.13,.13,.05,12,rim,0,.2,0,g); for(const d of [-.6,.6]){ bx(.42,.16,.3,rim,d,.12,s*1.36,g); bx(.5,.05,.07,grey,d,.2,s*1.36,g); } for(const d of [-1.05,1.05]) for(const e of [-1.05,1.05]) cy(.07,.07,.05,8,pale,d,.2,e,g); });
fuse(() => { for(let i=0;i<9;i++) bx(1.1,.05,.1,pale,6.6-i*1.7,P(0)+.06,0); });
// ===== sail: low, long, raked front, blended foot =====
const SL = smooth([[11.2,6.4,35.4,3.2],[12.2,7.6,32.9,2.6],[12.9,8.6,30.7,2.24],[13.6,9.2,28.9,2.02],[14.5,9.6,27.2,1.88],[15.6,9.95,25.6,1.78],[16.6,10.3,24.3,1.68],[17.3,10.7,23.3,1.55],[17.75,11.2,22.4,1.34],[17.95,12,21.2,1.02]],3), ST = 17.95;
vfin(SL,tile,root,20);
fuse(() => { for(const y of [14.3,15.4,16.5]) sail(y,y+.05,.004,.97,.02,seam,24); for(const x of [12.6,14.9,17.2,19.5,21.8]) for(let i=0;i<4;i++) sx(x,x+.05,13.3+i*.98,14.28+i*.98,.022,seam); });
sail(16.84,17.06,.0005,.955,.055,tm,34);                                                                            // slim team stripe
// bridge windows round the upper front, viewports below
fuse(() => { sail(17.14,17.66,.0005,.15,.045,steel,16); for(let i=0;i<5;i++){ const u = [.0008,.012,.034,.066,.107], v = [.0105,.031,.062,.102,.144]; sail(17.2,17.6,u[i],v[i],.075,glass,3); } });
// door, ladder rungs, flood slots, sonar windows, hand rail, side lamps
for(const s of SD) fuse(() => { sx(12.9,13.9,13.35,15,.05,rim,1,[s]); sx(13,13.8,13.45,14.9,.08,hull,1,[s]); sx(13.62,13.72,14,14.25,.11,pale,1,[s]); for(let i=0;i<8;i++) sx(15.2,15.62,13.35+i*.42,13.4+i*.42,.09,steel,1,[s]); sx(16.4,19.6,15.72,16.2,.045,steel,3,[s]); sx(16.5,19.5,15.8,16.12,.06,tile2,3,[s]);
  for(let i=0;i<7;i++) sx(17+i*1.05,17.7+i*1.05,13.42,13.56,.045,slot,1,[s]); for(const [x,y] of [[11.6,15.6],[21.6,14.8],[23.6,15.7],[14.6,16.3]]){ sx(x,x+.6,y,y+.42,.045,steel,1,[s]); sx(x+.05,x+.55,y+.05,y+.37,.06,tile,1,[s]); } });
fuse(() => { for(const s of SD){ const q = sp(17.1,.2,.05,s); add(memo('sl',() => new T3.SphereGeometry(.11,8,6)),M(s>0?0x2d6a48:0x7a2d27,S0),...q); const t = sp(14.9,.985,.02,s); if(s>0) add(memo('sl2',() => new T3.SphereGeometry(.1,8,6)),mats.lamp,t[0]-.05,t[1],0); } });
// roof: non-skid, team panel, rescue chamber outline, bridge well
vfin([[ST-.06,13.2,20.6,.72],[ST+.03,13.2,20.6,.72]],walk); vfin([[ST-.06,12.5,14.4,.55],[ST+.05,12.5,14.4,.55]],tm);
fuse(() => { bx(1.7,.14,1.02,slot,19.6,ST); for(const s of SD) bx(1.8,.22,.07,steel,19.6,ST+.08,s*.55); bx(.06,.24,1.1,steel,18.68,ST+.08); const w = bx(.05,.46,1.06,glass,20.52,ST+.24); w.rotation.z = .4; bx(.3,.28,.3,grey,20.05,ST+.18,.2); cy(.05,.05,.5,6,pale,20.1,ST+.4,-.25); });
fuse(() => { for(const [x,r] of [[18,.26],[17.2,.3],[16.3,.3],[15.4,.3],[14.65,.2]]) { cy(r+.12,r+.12,.12,18,rim,x,ST+.04,(x*7%2-1)*.12); } });
// masts at true thickness: two periscopes, radar, comms, snorkel stub, whip
fuse(() => { const y = mast(18,.12,3.6,.14,pale,ST); bx(.42,.6,.36,rim,18.03,y+.22,.12); bx(.05,.26,.22,glass,18.26,y+.27,.12); cy(.04,.04,.35,6,pale,17.95,y+.65,.12); });
fuse(() => { const y = mast(17.2,-.14,2.7,.15,grey,ST); cy(.22,.19,.62,14,rim,17.2,y+.2,-.14); bx(.05,.22,.2,glass,17.41,y+.28,-.14); });
{ const y = mast(16.3,.1,1.9,.17,grey,ST), r = group(16.3,y,.1); r.name = 'radar_1'; r.rotation.y = .55; fuse(() => { cy(.15,.18,.24,12,rim,0,.1,0,r); bx(.2,.26,1.5,pale,0,.34,0,r); bx(.1,.12,1.1,rim,-.14,.34,0,r); }); }
fuse(() => { const y = mast(15.4,-.08,2.3,.2,tile,ST); cy(.3,.26,.62,16,rim,15.4,y+.15,-.08); for(let i=0;i<3;i++) cy(.32,.32,.05,16,grey,15.4,y-.02+i*.17,-.08); });
fuse(() => { const y = mast(14.65,.06,1.3,.11,pale,ST); add(memo('ball',() => new T3.SphereGeometry(.23,12,8)),faded,14.65,y+.1,.06); cy(.02,.035,2.6,6,grey,12.2,ST+1.25,0); });
// ===== fittings on the back =====
rescue(P,37.4); rescue(P,-14.6); rescue(P,-29.2,.5,1.3); rescue(P,43.8,.36,.8);
for(const x of [46.2,40.4,34.6,-10.8,-22.4,-33.6]) for(const s of SD) bitts(P,x,s*1.45);
for(const x of [45.4,-25.6]) fuse(() => { const y = P(x); cy(.27,.35,.42,16,steel,x,y+.18); cy(.33,.33,.06,16,grey,x,y+.4); bx(.9,.1,.9,rim,x,y,0); });
fuse(() => { const x = 34.7, y = P(x); bx(2.9,.12,1.15,rim,x,y,0); bx(2.74,.12,1,tile,x,y+.05,0); for(const d of [-1,0,1]) bx(.2,.08,.2,pale,x+d,y+.13,.38); });                     // weapon loading hatch
for(const x of [40.6,-18.6]) fuse(() => { const y = P(x); cy(.62,.66,.12,24,rim,x,y+.02,0); cy(.52,.55,.14,24,faded,x,y+.06,0); cy(.12,.12,.08,10,rim,x,y+.15,0); });          // rescue buoys
fuse(() => { for(let i=0;i<10;i++){ const x = [48.9,42.2,38.9,35.9,33.6,-12.6,-17,-21,-27.4,-32.2][i], z = (i%3-1)*.75; bx(.5,.08,.4,rim,x,P(x,z)+.02,z); cy(.08,.08,.1,8,pale,x+.5,P(x,.9)+.03,(i%2-.5)*1.8); } });
// boarding rungs down the side, flush cleats, anodes, grab rails round the sail foot
for(const x of [32.2,-11.6,-34.8]) rungs(x,9,4.4);
[[36.4,.8],[39.4,-.8],[42.2,.7],[47.6,0],[9,0],[-12,.9],[-16.8,-.9],[-19.4,.8],[-23.8,-.8],[-27,.9],[-31.4,-.8],[-35,.7]].forEach(q => locker(P,...q));
for(let i=0;i<9;i++) for(const s of SD) fuse(() => { const x = [43.1,38.4,36,-13,-17.4,-20,-24.6,-31.2,-35.6][i], z = s*1.18, y = P(x,z); bx(.62,.07,.26,rim,x,y+.01,z); for(const d of [-.18,.18]) bx(.07,.1,.2,grey,x+d,y+.05,z); lie(.03,.5,6,pale,x,y+.1,z); });
for(let i=0;i<14;i++) for(const s of SD){ const x = -46+i*7.1, a = s>0?23:157; if(x < 47) wrap(x,x+.8,a-1.3,a+1.3,.1,i%3?steel:grey,1,1); }
for(const s of SD) fuse(() => { for(let i=0;i<8;i++){ const x = 11.2+i*1.75; for(const d of [0,1.5]) sx(x+d,x+d+.06,14.02,14.2,.1,steel,1,[s]); sx(x,x+1.55,14.13,14.17,.14,steel,2,[s]); } });
for(let i=0;i<6;i++) fuse(() => { const x = [50.2,47.2,41.7,-16.2,-27.4,-38.4][i], z = (i%2-.5)*1.1, y = P(x,z); cy(.26,.28,.1,16,rim,x,y+.02,z); cy(.2,.2,.14,16,tile,x,y+.02,z); bx(.18,.04,.05,pale,x,y+.1,z); });
rail(P,33.4,47,1.75,12); rail(P,33.4,47,-1.75,12); rail(P,-32,-12,1.75,16); rail(P,-32,-12,-1.75,16);
fuse(() => { const x = 49.8, y = P(x); cy(.035,.05,1.7,6,pale,x,y+.8); add(memo('l',() => new T3.SphereGeometry(.1,8,6)),mats.lamp,x,y+1.68,0); });
fuse(() => { const p = []; for(let x=33;x<49;x+=1.6) p.push(x); for(const x of p) lie(.022,1.5,5,grey,x+.8,P(x+.8)+.04,0); });                                       // safety track
// ===== tail =====
const RU = [[7.2,-59.8,-51.6,.5],[10.5,-59.6,-52.7,.44],[14.2,-59.3,-54.2,.34],[15.3,-59.1,-54.8,.27],[15.6,-58.7,-55.3,.12]];
vfin(RU,hull); finBand(RU,14.05,14.4,.05,tm); for(const y of [10.6,12.4]) finBand(RU,y,y+.05,.025,seam);
fuse(() => { bx(.06,4.6,.72,seam,-57,12.1,0);  for(const s of SD) for(let k=0;k<9;k++) bx(.26,.08,.05,faded,-55.6,10+k*.4,s*.41); for(const y of [11.2,13.2]) bx(.4,.22,.84,rim,-57.1,y,0); cy(.05,.06,.7,8,pale,-57.4,15.9,0); add(memo('l',() => new T3.SphereGeometry(.1,8,6)),mats.lamp,-57.4,16.3,0); });
{ const g = group(0,CY,0); g.rotation.x = PI; vfin([[.7,-59.8,-51.6,.5],[3.4,-59.6,-53,.42],[6,-59.3,-54.6,.26],[6.3,-59,-55.2,.1]],red,g); fuse(() => bx(.06,4.6,.7,seam,-57,3.6,0,g)); }
for(const s of SD){ const g = group(0,CY,0); hfin([[s*.7,-59.8,-50.8,.5],[s*3.4,-59.6,-52.6,.42],[s*6.3,-59.4,-54.6,.26],[s*6.62,-59.1,-55.2,.1]],red,g,s>0); fuse(() => bx(.06,.7,5.2,seam,-57,0,s*3.8,g)); }
// seven-bladed skewed propeller
{ const pr = group(-62,CY,0); pr.name = 'propeller_1'; add(lathe([[0,-3],[.2,-2.7],[.55,-1.7],[.82,-.7],[.95,.1],[.95,.7],[0,.7]]),brass,0,0,0,pr).rotation.z = -PI/2;
  for(let k=0;k<7;k++){ const b = group(0,0,0,pr); b.rotation.x = k*PI*2/7; add(memo('bl',() => { const rows = []; for(let i=0;i<=9;i++){ const u = i/9, r = .6+2.35*u, c = .5+.72*Math.sin(u*PI*.8)*(1-u*.35)-(u>.9?.45:0), an = -.95*u*u, a = .95-.5*u; rows.push([[-c,0],[0,-.07],[c,0],[0,.07],[-c,0]].map(q => { const z = q[0]*Math.sin(a), p = an+z/r; return [q[0]*Math.cos(a)+q[1]-u*.35,r*Math.cos(p),r*Math.sin(p)]; })); } return surf(rows,null); }),brass,0,0,0,b); } }
}});
