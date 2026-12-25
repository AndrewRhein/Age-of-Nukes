// Fateh class coastal submarine, grown a little for its role. 1 unit = 1 m: 50 m long, 6 m hull, surfaced draught 5.3 m.
// Short fat hull with a blunt nose, flat casing, one tall upright slab of a fin amidships, planes on the bow, upright cross tail.
registerVehicle({ id:'ir-fateh', nation:'Iran', name:'Fateh class', role:'Coastal submarine with torpedoes and submarine-launched cruise missiles', naval:true, draft:5.3,
build(K){
const RR = 3, CY = 3, BL = 7.4, BX = 17, BP = 2.3, SX = -5, XE = -22.6, RE = .42, WL = 5.3;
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
// ----- paints: black with a green cast, darker walkways, bare fittings -----
const hull = paint(0x1e2d1d,S0), casing = M(0x233422,S0), tile = paint(0x263826,S0), tile2 = paint(0x1b281a,S0), walk = paint(0x161d13,S0), red = paint(0x452620,S0), boot = paint(0x171d13,S0), lid = paint(0x304230,S0), rim = M(0x191f16,S0), seam = M(0x151b12,S0), slot = M(0x0b0f0d,S0), steel = M(0x38423d,S0), grey = M(0x525c57,S0), pale = M(0x737d78,S0), faded = M(0x8b928a,S0), glass = M(0x1c2b33,{roughness:.3}), brass = M(0x46392a,{roughness:.5,flatShading:false});
// ----- casing: a flat deck on the round back with sloped sides; cw(x) half width, ct(x) deck height, QC size of the edge bevel -----
const nose = (x,a,b) => x < a ? 1 : Math.sqrt(Math.max(0,1-((x-a)/(b-a))**2)), NX = (a,b) => Array.from({length:9},(_,i) => a+(b-a)*Math.sin((i+1)/9*PI/2));
const sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
const foot = x => Math.min(ct(x)-.6*sm((ct(x)-topY(x)+.4)/.8)-.02,topY(x,Math.min(R(x)*.97,cw(x)+1.05*QC*sm((ct(x)-topY(x))/1.1)))-.15);
const sect = (x,s) => { const w = cw(x), t = ct(x), h = foot(x), k = QC*Math.min(1,(t-h)/(2.2*QC),w/(1.3*QC)); return [[x,h,s*Math.min(R(x)*.985,w+1.05*k)],[x,lerp(h,t,.42),s*(w+.45*k)],[x,t-.72*k,s*w],[x,t-.34*k,s*(w-.2*k)],[x,t-.1*k,s*(w-.62*k)],[x,t,s*(w-1.15*k)],[x,t+.02,0]]; };
const P = (x,z=0) => x > CX0 && x < CX1 && Math.abs(z) < cw(x)-.2 ? Math.max(ct(x)+.02,topY(x,z,.06)) : topY(x,z,.06);
const deck = (x0,x1,z0,z1,o,m,n=1) => surf(Array.from({length:n+1},(_,i) => { const x = lerp(x0,x1,i/n), a = f2(z0,x), b = f2(z1,x); return [[x,P(x,b)+o,b],[x,P(x,a)+o,a]]; }),m);
const side = (x0,x1,v0,v1,o,m,n=1,sides=SD) => { for(const s of sides) surf(Array.from({length:n+1},(_,i) => { const x = lerp(x0,x1,i/n), q = sect(x,1), e = v => { const u = v*2, j = Math.min(1,Math.floor(u)), a = q[j], b = q[j+1], t = u-j; return [x,lerp(a[1],b[1],t)+o*.2,s*(lerp(a[2],b[2],t)+o)]; }; return [e(v0),e(v1)]; }),m,root,s < 0); };
// slim team stripe under the deck edge, fading out at both ends
const stripe = (x0,x1) => { for(const s of SD) surf(Array.from({length:145},(_,i) => { const x = lerp(x0,x1,i/144), q = sect(x,s), k = Math.min(1,.06+Math.min(x-x0,x1-x)/4), m = i => q[2].map((v,n) => lerp(v,q[3][n],i)), a = m(.5-.3*k), b = m(.5+.38*k); return [a,b].map((p,i) => [x,p[1]+.02+i*.02,p[2]+s*(.06-i*.01)]); }),tm,root,s < 0); };
const capstan = x => fuse(() => { const y = P(x); cy(.24,.31,.38,16,steel,x,y+.17); cy(.3,.3,.05,16,grey,x,y+.37); bx(.8,.09,.8,rim,x,y+.01,0); });
const dome = x => fuse(() => { const y = P(x); cy(.4,.58,.22,18,rim,x,y+.08); add(memo('dm',() => new T3.SphereGeometry(.4,14,8)),tile,x,y+.16,0).scale.y = .7; });
const port = (x,z) => fuse(() => { const y = P(x,z); cy(.22,.24,.1,16,rim,x,y+.04,z); cy(.17,.17,.14,16,tile,x,y+.04,z); bx(.15,.04,.05,pale,x,y+.12,z); });
const cleat = (x,z) => fuse(() => { const y = P(x,z); bx(.55,.07,.22,rim,x,y+.02,z); for(const d of [-.16,.16]) bx(.06,.1,.17,grey,x+d,y+.06,z); lie(.026,.44,6,pale,x,y+.11,z); });
const loader = (x,L=2.6) => fuse(() => { const y = P(x); bx(L+.16,.12,1.1,rim,x,y+.01,0); bx(L,.12,.95,tile,x,y+.05,0); for(const d of [-.35,0,.35]) bx(.18,.07,.18,pale,x+d*L,y+.12,.36); });
const lifeline = (x0,x1,z) => fuse(() => { for(let x=x0;x<x1-.7;x+=1.4){ lie(.02,1.3,5,grey,x+.7,P(x+.7,z)+.1,z); bx(.06,.12,.08,steel,x,P(x,z)+.05,z); } });
const lampmast = x => fuse(() => { const y = P(x); cy(.03,.045,1.5,6,pale,x,y+.7); add(memo('l',() => new T3.SphereGeometry(.09,8,6)),mats.lamp,x,y+1.48,0); });
// ----- stern: upright cross of four planes, each with its moving after part, and a seven-bladed screw -----
const ptail = (x,rs,c) => { for(let k=0;k<4;k++){ const r = rs[k], g = group(0,CY,0); g.rotation.x = k*PI/2; const L = [[.5,x-.62*c,x+.62*c,.075*c],[r*.45,x-.58*c,x+.45*c,.066*c],[r*.86,x-.54*c,x+.24*c,.05*c],[r*.97,x-.52*c,x+.16*c,.036*c],[r,x-.48*c,x+.1*c,.014*c]]; vfin(L,hull,g); g.name = 'plane_t'+(k+1);
  fuse(() => { bx(.05,r*.5,.13*c,seam,x-.2*c,r*.66,0,g); for(const y of [r*.55,r*.8]) finBand(L,y,y+.04,.02,seam,g); for(const y of [r*.6,r*.86]) bx(.26,.14,.13*c,rim,x-.22*c,y,0,g); if(k === 0) finBand(L,r*.84,r*.89,.035,tm,g); }); } };
const screw = (x,r) => { const rot = m => (m.rotation.z = -PI/2, m), g = group(x,CY,0); g.name = 'propeller_1'; rot(add(lathe([[.01,-1.5],[.12,-1.35],[.3,-.7],[RE*.9,0],[RE,.7],[RE,1.3]],20),brass,0,0,0,g));
  fuse(() => { for(let i=0;i<7;i++){ const b = group(0,0,0,g); b.rotation.x = i/7*PI*2; for(let j=0;j<5;j++){ const t = j/4, q = bx([.62,.85,.95,.8,.42][j],r*.2,.05,brass,-.06*j*j*.5,lerp(RE*.8,r-.1,t),j*j*.05,b); q.rotation.y = 1.0-t*.5; } } }); };
// ----- fin fittings; F holds the roof height and the positions along it -----
const fintop = F => { const ST = F.top, [w0,w1] = F.walk; vfin([[ST-.05,w0,w1,.5],[ST+.03,w0,w1,.5]],walk); vfin([[ST-.05,w0-.2,w0+1.3,.38],[ST+.045,w0-.2,w0+1.3,.38]],tm);
  fuse(() => { const x = F.pit; bx(1.3,.12,.78,slot,x,ST); for(const s of SD) bx(1.4,.2,.06,steel,x,ST+.07,s*.43); bx(.06,.22,.86,steel,x-.7,ST+.07); const w = bx(.05,.42,.84,glass,x+.7,ST+.2); w.rotation.z = .4; bx(.26,.25,.26,grey,x+.35,ST+.15,.15); });
  const m = F.masts; fuse(() => m.forEach((x,i) => cy([.3,.33,.33,.35,.27,.25][i],[.3,.33,.33,.35,.27,.25][i],.1,16,rim,x,ST+.03,0)));
  fuse(() => { const x = m[0], y = mast(x,.05,3.2,.11,pale,ST); cy(.2,.17,.5,14,rim,x,y+.18,.05); bx(.05,.2,.2,glass,x+.19,y+.22,.05); cy(.12,.12,.16,12,grey,x,y+.5,.05); });
  fuse(() => { const x = m[1], y = mast(x,-.05,2.4,.12,grey,ST); bx(.36,.5,.32,rim,x+.02,y+.2,-.05); bx(.05,.22,.2,glass,x+.22,y+.25,-.05); cy(.03,.03,.3,6,pale,x-.05,y+.55,-.05); });
  { const x = m[2], y = mast(x,.05,1.6,.14,grey,ST), r = group(x,y,.05); r.name = 'radar_1'; r.rotation.y = .55; fuse(() => { cy(.13,.15,.2,12,rim,0,.08,0,r); bx(.17,.22,1.2,pale,0,.28,0,r); bx(.09,.1,.9,rim,-.12,.28,0,r); }); }
  fuse(() => { const x = m[3], y = mast(x,-.04,2,.17,tile,ST); cy(.27,.22,.55,16,rim,x,y+.12,-.04); for(let i=0;i<3;i++) cy(.29,.29,.04,16,grey,x,y-.02+i*.15,-.04); });
  fuse(() => { const x = m[4], y = mast(x,.04,1.2,.1,pale,ST); add(memo('ball',() => new T3.SphereGeometry(.24,12,8)),faded,x,y+.12,.04); const q = mast(m[5],-.03,.8,.09,pale,ST); cy(.02,.03,2.2,6,grey,m[5],q+1,-.03); }); };
// door, rungs, vents, access plates and hand rails on both sides of the fin
const finside = F => { const y = F.y, x = F.x, L = F.len; for(const s of SD) fuse(() => { sx(x+1.1,x+1.95,y+.35,y+1.95,.04,rim,1,[s]); sx(x+1.18,x+1.87,y+.43,y+1.87,.065,hull,1,[s]); sx(x+1.7,x+1.79,y+1,y+1.25,.09,pale,1,[s]); for(let i=0;i<F.rungs;i++) sx(x+2.7,x+3.08,y+.4+i*.4,y+.45+i*.4,.075,steel,1,[s]);
  for(let i=0;i<Math.floor(L/1.1)-3;i++) sx(x+3.6+i*1.05,x+4.25+i*1.05,y+.22,y+.35,.04,slot,1,[s]);
  for(const [u,v] of F.plates){ sx(u,u+.55,v,v+.4,.04,steel,1,[s]); sx(u+.05,u+.5,v+.05,v+.35,.055,tile,1,[s]); }
  for(let i=0;i<Math.floor(L/1.7)-1;i++){ const u = x+1+i*1.65; for(const d of [0,1.4]) sx(u+d,u+d+.05,y+2.18,y+2.34,.08,steel,1,[s]); sx(u,u+1.45,y+2.28,y+2.32,.12,steel,2,[s]); } });
  fuse(() => { for(const v of F.seamsY) sail(v,v+.04,.004,.97,.018,seam,24); for(const u of F.seamsX) for(let i=0;i<4;i++) sx(u,u+.04,F.seamsY[0]-1+i*1.1,F.seamsY[0]+.1+i*1.1,.018,seam); });
  fuse(() => { for(const s of SD) add(memo('sl',() => new T3.SphereGeometry(.1,8,6)),M(s>0?0x2d6a48:0x7a2d27,S0),...sp(F.lampY,.2,.04,s)); const t = sp(F.lampY-.4,.985,.02,1); add(memo('sl2',() => new T3.SphereGeometry(.09,8,6)),mats.lamp,t[0]-.04,t[1],0); }); };
// hull skin: bottom paint kept well under the casing foot, one dark coat above it
const shell = y0 => { { const c = cut(y0); wrap(0,0,x => 180-c(x),x => 360+c(x),0,red,1,26,XS); } both(0,0,cut(y0-.12),cut(y0+.12),.03,boot,1,2,XS); { const c = cut(y0+.1); wrap(0,0,c,x => 180-c(x),.04,hull,1,30,XS); } };
// Persian digits painted on the side of the fin; x, y = middle of the number
const PD = {0:[.4,[[.2,.42],[.32,.54],[.2,.66],[.08,.54],[.2,.42]]],1:[.38,[[.04,1],[.24,.62],[.3,0]]],2:[.68,[[.02,1],[.2,.6],[.24,0]],[[.13,.76],[.3,.62],[.5,.66],[.6,1]]],3:[.84,[[.02,1],[.18,.6],[.22,0]],[[.12,.76],[.26,.64],[.4,.7],[.46,.94]],[[.42,.76],[.54,.64],[.7,.7],[.78,1]]],7:[.7,[[.02,1],[.34,0],[.66,1]]],8:[.7,[[.02,0],[.34,1],[.66,0]]],9:[.56,[[.46,.62],[.2,.54],[.06,.74],[.2,.97],[.42,.92],[.46,.62],[.5,0]]]};
const finNum = (str,x,y,h,mat,t=.09) => fuse(() => { const W = [...str].reduce((a,c) => a+PD[c][0]+.16,-.16); for(const s of SD){ let q = -W/2; for(const c of str){ const [w,...L] = PD[c]; for(const l of L) for(let i=0;i<l.length-1;i++){ const a = l[i], b = l[i+1], dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx,dy), n = [-dy/d*t,dx/d*t], e = [dx/d*t*.6,dy/d*t*.6], p = (v,k,j) => { const X = x+s*h*(q+v[0]+k*n[0]+j*e[0]), Y = y+h*(v[1]-.5+k*n[1]+j*e[1]), l = lev(Y); return sp(Y,(l[2]-X)/(l[2]-l[1]),.07,s); }; surf([[p(a,-1,-1),p(b,-1,1)],[p(a,1,-1),p(b,1,1)]],mat,root,true); } q += w+.16; } } });
const QC = .72, CX0 = -17.6, CX1 = 22.7, DT = 6.85;
const cw = x => x > 9 ? (1.72-.62*sm((x-9)/13))*nose(x,19.6,CX1) : x > -4 ? 1.72 : 1.72-1.3*sm((-4-x)/13.6), ct = x => x > 12.5 ? DT-1.0*Math.pow((x-12.5)/10.2,2.4)-.02 : x > -5 ? DT : lerp(DT,topY(x)-.1,sm((-5-x)/12.6));
const CX = []; for(let x=CX0;x<-5;x+=1.05) CX.push(x); for(let x=-5;x<12.5;x+=2.5) CX.push(x); for(let x=12.5;x<19.61;x+=.79) CX.push(x); CX.push(...NX(19.6,CX1));
shell(4.0);
for(const s of SD) surf(CX.map(x => sect(x,s)),casing,root,s < 0);
const wk = x => Math.min(1.08,cw(x)-.32);
deck(10.6,19,x => -wk(x),wk,.03,walk,8); deck(-14.4,.6,x => -wk(x),wk,.03,walk,12);
fuse(() => { for(const [a,b] of [[10.8,18.8],[-14,.4]]) for(let x=a;x<b-.6;x+=1.35) for(const s of SD) deck(x,x+.9,q => s*(wk(q)+.05)-.035,q => s*(wk(q)+.05)+.035,.05,faded); });
fuse(() => { for(let x=-13;x<19;x+=2.1) if(x<.4 || x>10.4) deck(x,x+.05,q => -cw(q)+.5,q => cw(q)-.5,.045,seam); });
fuse(() => { for(let x=-14.6;x<19;x+=1.9) side(x,x+.05,.06,.95,.025,seam); });
for(let k=0;k<3;k++) fuse(() => { for(let i=0;i<11;i++){ const x = -13.6+k*11+i*1.0; side(x,x+.6,.13,.25,.035,slot); if(i%2) side(x,x+.6,.33,.41,.035,slot); } });
for(let k=0;k<3;k++) fuse(() => { for(let i=0;i<3;i++){ const x = -13+k*10.6+i*3.3; side(x,x+.95,.5,.78,.03,rim); side(x+.07,x+.88,.54,.74,.045,tile); } });
fuse(() => { for(let k=0;k<9;k++) side(-13.4+k*3.7,-13.4+k*3.7+.3,.44,.62,.05,k%3?steel:grey); });
stripe(-13.6,19.2); deck(17.6,18.3,x => -wk(x)+.05,x => wk(x)-.05,.05,tm); deck(-12.6,-11.9,x => -wk(x)+.05,x => wk(x)-.05,.05,tm);
for(const x of [-6,4]) fuse(() => both(x,x+8.4,8,21,.05,rim,4,1));
fuse(() => { for(const x of [-15,-6.4,4.4,13]) for(const s of SD) wrap(x,x+.07,s>0?-20:140,s>0?40:200,.05,seam,1,8); });
for(let i=0;i<2;i++) fuse(() => { const x = 18.4+i*1.2; both(x,x+.95,6-i*3,20-i*3,.06,rim,1,2); both(x+.07,x+.88,7-i*3,19-i*3,.08,tile2,1,2); });
draught(19.2,5.5,6.1,faded); draught(-15.6,5.5,5.7,faded);
for(const s of SD){ const g = group(0,4.95,0); g.name = 'plane_'+(s>0?1:2); hfin([[s*1.6,13.4,16.4,.26],[s*2.8,13.5,16.2,.23],[s*3.8,13.7,15.9,.15],[s*4.05,13.95,15.6,.05]],tile,g,s>0); fuse(() => { bx(.05,.4,1.7,seam,14.4,0,s*2.95,g); bx(2.2,.09,.09,steel,15.1,.26,s*2.3,g); for(const q of [2.6,3.3]) bx(2,.02,.04,seam,14.9,.25,s*q,g); bx(1.6,.03,.12,faded,14.9,.2,s*3.65,g); }); }
// ===== fin: tall slab, both ends almost upright, sharp shoulders, small faired foot =====
const SL = smooth([[6.4,-.5,11.0,1.5],[7.0,.2,10.25,1.3],[7.7,.5,9.95,1.2],[9.4,.65,9.75,1.17],[11.4,.75,9.6,1.13],[12.6,.85,9.5,1.08],[13.05,1.05,9.25,.96],[13.25,1.5,8.7,.7]],3), ST = 13.25;
vfin(SL,tile,root,22); sail(12.0,12.2,.0005,.965,.045,tm,34);
fuse(() => { sail(12.36,12.74,.0005,.14,.035,steel,14); for(let i=0;i<4;i++){ const u = [.0008,.014,.04,.08], v = [.012,.036,.074,.125]; sail(12.41,12.69,u[i],v[i],.06,glass,3); } });
finside({x:.4,y:7.5,len:9.4,rungs:11,seamsY:[8.9,10.2,11.5],seamsX:[2,4,6,8],plates:[[1.6,11.1],[8,9.3],[8.2,11.0],[2.4,9.6]],lampY:11.7});
finNum('920',5.4,10.75,1.25,faded);
fintop({top:ST,walk:[1.9,8.4],pit:7.7,masts:[6.6,5.8,5.0,4.2,3.4,2.7]});
fuse(() => { for(const s of SD) for(let i=0;i<4;i++) bx(.5,.05,.07,steel,2.2+i*1.7,ST+.06,s*.5); });
// ===== deck fittings =====
rescue(P,14.6,.38,.9); rescue(P,-3.4,.38,.92); rescue(P,-9.4,.36,.78); loader(12.1,2.2); dome(19.9); dome(-13.9);
for(const x of [18.6,16.2,11.4,-1.4,-6.2,-11.2]) for(const s of SD) bitts(P,x,s*Math.min(1.15,cw(x)-.42));
capstan(17); capstan(-7.4);
[[18.1,-.4],[16.1,.45],[13.2,-.55],[-.6,.6],[-1.9,-.6],[-5.3,.5],[-8.1,-.5],[-10.9,.35],[-12.9+.5,-.2]].forEach(q => locker(P,...q));
for(const x of [18.2,15.6,13,10.9,-2.4,-5,-8.2,-10.4]) for(const s of SD) cleat(x,s*Math.min(1.28,cw(x)-.36));
[[16.2,-.4],[13.4,.6],[-2.0,.2],[-5.6,-.5],[-8.4,.4],[-13,0]].forEach(q => port(...q));
for(const s of SD){ const n = 6, q = i => { const x = 11+i*1.36, z = s*(cw(x)-.34); return [x,P(x,z),z]; }; fuse(() => { for(let i=0;i<=n;i++){ const a = q(i); cy(.028,.034,1,5,pale,a[0],a[1]+.48,a[2]); if(i<n) for(const h of [.5,.96]){ const b = q(i+1), o = lie(.018,Math.hypot(...a.map((v,k) => v-b[k])),5,pale,...a.map((v,k) => (v+b[k])/2+(k===1?h:0))); o.rotation.set(0,-Math.atan2(b[2]-a[2],b[0]-a[0]),PI/2,'YZX'); } } }); rail(P,-5.0,.1,s*1.36,4); }
lifeline(11,18.8,0); lifeline(-12.6,-.2,0); lampmast(21.2);
for(const x of [10,-.8]) for(const s of SD) fuse(() => { for(let i=0;i<5;i++) side(x,x+.42,.1+i*.18,.13+i*.18,.07,steel,1,[s]); });
ptail(-19.6,[3.75,3.7,2.98,3.7],3.9); screw(-23.1,1.55);
}});
