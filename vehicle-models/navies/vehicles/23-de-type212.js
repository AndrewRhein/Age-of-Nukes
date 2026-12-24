// Type 212 submarine. 1 unit = 1 m, true proportions: 57 m long, 6.8 m beam, 11.5 m keel to sail top.
registerVehicle({ id:'de-type212', nation:'Germany', name:'Type 212 submarine', role:'Fuel-cell attack submarine with wire-guided torpedoes', naval:true, draft:6,
build(K){
  const { THREE, add, box, cyl, group, mats, paint, M, root } = K, PI = Math.PI, D = PI/180, S = {flatShading:false}, T = mats.team;
  let sd0 = 29; const rnd = () => (sd0 = sd0*16807 % 2147483647)/2147483647;
  const RR = 3.4, CY = 3.4, HG = RR*PI/2, X0 = -26.6, X1 = 28.6, BL = 9.4, BX = X1-BL;
  const hullM = paint(0x272c2e,S), sailM = paint(0x2b3032,S), walk = paint(0x1c1f20,S), red = paint(0x4a2d29,S), boot = paint(0x191b1c,S),
    dark = M(0x1d2021,S), grey = M(0x4f5659,S), steel = M(0x3a4042,S), pale = M(0x717a7d,S), faded = M(0x868e90,S), glass = M(0x1c2c35,{roughness:.3}), bronze = M(0x6e5736,{roughness:.5,flatShading:false,side:THREE.DoubleSide});
  const R = x => x > BX ? RR*Math.pow(Math.max(0,1-Math.pow((x-BX)/BL,2.1)),.52) : x > -2 ? RR : RR*(1-.8*Math.pow(Math.min(1,(-2-x)/24.6),1.8));
  // walking casing: flat-topped fairing blended into the round pressure hull
  const CH = x => x > 13 ? 4.15*Math.sqrt(Math.max(.002,1-((x-13)/14.4)**2)) : x < -7 ? Math.max(.2,4.15-1.95*Math.pow((-7-x)/9.5,1.5)) : 4.15;
  const rr = (x,a) => { const r = R(x), s = Math.sin(a*D); if(s <= 0) return r; const q = Math.pow(Math.pow(Math.abs(Math.cos(a*D))/1.95,4)+Math.pow(s/CH(x),4),-.25); return r*Math.pow(1+Math.pow(q/Math.max(r,.01),12),1/12); };
  const xm = u => u < .68 ? X0+(BX-X0)*u/.68 : BX+BL*Math.sin((u-.68)/.32*PI/2);
  // slab wrapped round the hull, angles in degrees (0 starboard, 90 top, 180 port)
  function skin(x0,x1,a0,a1,off,mat,nx=2,na=2,inn=.1,whole){
    const g = new THREE.BoxGeometry(1,1,1,nx,1,na), p = g.attributes.position, uv = g.attributes.uv, f = (a,x) => typeof a === 'function' ? a(x) : a;
    for(let i=0;i<p.count;i++){ const u = p.getX(i)+.5, x = whole ? xm(u) : x0+u*(x1-x0), w = p.getZ(i)+.5, d = f(a1,x)*(1-w)+f(a0,x)*w, a = d*D, r = Math.max(.01, rr(x,d)+(p.getY(i) > 0 ? off : -inn));
      p.setXYZ(i, x, CY+r*Math.sin(a), r*Math.cos(a)); uv.setXY(i, x, (d > 90 ? 180-d : d)/90*HG); }
    g.computeVertexNormals(); return add(g, mat);
  }
  const cut = y => x => { let a = -89, b = 89.5; for(let i=0;i<22;i++){ const m = (a+b)/2; CY+rr(x,m)*Math.sin(m*D) < y ? a = m : b = m; } return a; }, port = f => x => 180-f(x);
  const both = (x0,x1,a0,a1,off,mat,nx,na,inn,wh) => { const F = a => typeof a === 'function' ? port(a) : 180-a; return [skin(x0,x1,a0,a1,off,mat,nx,na,inn,wh), skin(x0,x1,F(a1),F(a0),off,mat,nx,na,inn,wh)]; };
  skin(0,0,-90,270,0,red,110,72,.4,1);
  const cap = (f,m) => x => Math.min(f(x),m), top = cap(cut(6.15),58), low = cap(cut(5.6),50);
  skin(0,0,top,port(top),.04,hullM,110,40,.4,1); both(0,0,low,top,.055,boot,110,2,.1,1);
  const Y = x => CY+rr(x,90)+.06, topY = (x,z) => { let a = 90; for(let i=0;i<8;i++) a = Math.acos(Math.max(-1,Math.min(1,z/(rr(x,a)+.06))))/D; return CY+(rr(x,a)+.06)*Math.sin(a*D); };
  skin(-13,21,72,108,.07,walk,50,8);
  for(const a of [72,107.4]) skin(-13,21,a,a+.4,.1,pale,40,1);
  both(-13.5,20,57,59.2,.09,T,60,1);
  // hull joints, sonar window, shutters, flood slots, draught marks
  for(const x of [-15.5,-8,11.5,19.6]) skin(x,x+.09,top,port(top),.06,dark,1,34);
  skin(23.9,24,top,port(top),.065,grey,1,30);
  for(const x of [-10,0,10]){ both(x,x+6,12,27,.09,dark,5,3); for(let i=0;i<3;i++) both(x+.12+i*1.97,x+1.94+i*1.97,13,26,.13,red,2,2); }
  for(let i=0;i<14;i++) both(-11.4+i*.8,-11.08+i*.8,64,66,.08,dark,1,1);
  for(let i=0;i<12;i++) both(11.6+i*.7,11.88+i*.7,64,66,.08,dark,1,1);
  for(const x of [18.8,-8.6]) for(let i=0;i<7;i++) both(x,x+.26,q=>cut(4.4+i*.4)(q),q=>cut(4.56+i*.4)(q),.075,faded,1,1);
  for(let i=0;i<11;i++){ const x = -13.5+i*3+rnd()*.7, a = [61,68,75][i%3]; both(x,x+.4+rnd()*.5,a,a+3.4,.08,dark,1,1); }
  // six bow tubes, all doors shut and flush
  { let n = 4; for(const y of [2.3,4.2]) for(const s of [1,0,-1]){ const x = s ? 25.2 : 27.6, h = group(x-.75,y,s*1.5); h.name = 'hatch_'+(n++);
      const a0 = s ? Math.atan2(y-CY,s*1.75)/D : (y > CY ? 90 : -90), w = s ? 13 : 13, q = (o,k,m) => { const e = skin(x-(s?.7:.45)-k*.1,x+(s?.7:.45)+k*.1,a0-w-k,a0+w+k,o,m,4,4); root.remove(e); h.add(e); e.position.set(-h.position.x,-h.position.y,-h.position.z); };
      q(.055,1.6,dark); q(.075,0,red); } }
  const cy = (r1,r2,h,m,x,y,z=0,s=20,g=root) => add(cyl(r1,r2,h,s),m,x,y,z,g);
  const lie = (geo,m,x,y,z=0,g=root) => { const o = add(geo,m,x,y,z,g); o.rotation.z = PI/2; return o; };
  // ---- sail
  function foil(x0,x1,w,y0,y1,prof,mat,seg=44){
    const g = new THREE.CylinderGeometry(1,1,1,seg,prof.length-1), p = g.attributes.position, uv = g.attributes.uv;
    for(let i=0;i<p.count;i++){ const a = Math.atan2(p.getZ(i),p.getX(i)), cen = Math.hypot(p.getX(i),p.getZ(i)) < .5, k = Math.round((p.getY(i)+.5)*(prof.length-1)), [h,ws,na,ta=na*.5] = prof[k], t = cen ? .45 : (1-Math.cos(a))/2, xa = x0-ta, xb = x1+na;
      const th = cen ? 0 : 2.38*Math.sqrt(t)*Math.pow(1-t,.8)*w*ws*Math.sign(Math.sin(a)); p.setXYZ(i, xb-t*(xb-xa), y0+h*(y1-y0), Math.abs(Math.sin(a)) < 1e-3 ? 0 : th); uv.setXY(i, p.getX(i), p.getY(i)); }
    g.computeVertexNormals(); return add(g, mat); }
  const SY = 7.35, ST = 11.5, SX0 = -1.6, SX1 = 8.4;
  foil(SX0,SX1,.98,SY,ST,[[0,1.95,2.1,1.6],[.05,1.62,1.35,1],[.1,1.4,.9,.65],[.17,1.22,.5,.35],[.26,1.1,.22,.15],[.4,1.03,.06,.04],[.6,1,-.05,0],[.9,.95,-.25,-.05],[.96,.91,-.36,-.12],[.99,.83,-.52,-.25],[1,.74,-.7,-.4]],sailM);
  foil(SX0+1,SX1-3.2,.58,ST-.05,ST+.05,[[0,1,0],[1,1,0]],T); foil(SX0+1.5,SX1-3.6,.42,ST,ST+.08,[[0,1,0],[1,1,0]],dark);
  // open bridge with its hatch shut
  add(box(1.3,.1,.95,0),dark,6.4,ST,0); for(const z of [-.5,.5]) add(box(1.35,.16,.06,0),steel,6.4,ST+.05,z);
  { const h = group(5.85,ST+.06,0); h.name = 'hatch_1'; add(cyl(.36,.38,.08,18),steel,.42,.03,0,h); add(box(.16,.1,.3,0),grey,.04,.03,0,h); }
  { const w = add(box(.05,.42,.85,0),glass,7.02,ST+.18,0); w.rotation.z = .4; }
  const SEG = {S:'afgcd',1:'bc',8:'abcdefg',2:'abged'};
  const num = (str,h,mat,g,th) => { const w = h*.5, t = h*.12; [...str].forEach((c,i) => { const X = (i-(str.length-1)/2)*(w+t*2.8); for(const q of SEG[c]){ const v = 'bcef'.includes(q), x = 'bc'.includes(q) ? w/2 : 'ef'.includes(q) ? -w/2 : 0, y = {a:h/2,g:0,d:-h/2,b:h/4,c:-h/4,e:-h/4,f:h/4}[q]; add(box(v?t:w+t,v?h/2+t:t,th,0),mat,X+x,y,0,g); } }); };
  const at = (X,w=.98) => { const t = (SX1-X)/(SX1-SX0); return 2.38*Math.sqrt(t)*Math.pow(1-t,.8)*w; };
  for(const s of [1,-1]){
    const F = (X,y,w,h,m,o=.05) => { const d = (at(X+.1)-at(X-.1))/.2, e = add(box(w,h,.12,0),m,X,y,s*(at(X)*(y>10.4?.97:1.01)+o-.05)); e.rotation.y = -s*Math.atan(d); return e; };
    { const X = 2.9, g = group(X,10.1,s*(at(X)+.0)); g.rotation.y = (s < 0 ? PI : 0)-s*Math.atan((at(X+.1)-at(X-.1))/.2); num('S182',.46,faded,g,.12); }
    F(.6,8.75,.75,1.35,steel,.03); F(.6,8.75,.63,1.23,sailM,.05); F(.82,8.75,.06,.16,dark,.08);
    for(let i=0;i<8;i++) F(-.35,8.4+i*.36,.34,.05,steel,.07);
    for(let i=0;i<4;i++) F(2.2+i*.7,8.35,.45,.09,dark,.04);
    for(const [x,y,w,h] of [[1.7,9.4,.7,.3],[4.6,8.9,.6,.4],[6.6,9.7,.4,.5],[3.6,11,.9,.16]]) F(x,y,w,h,steel,.035);
    add(new THREE.SphereGeometry(.08,8,6), M(s > 0 ? 0x2d6a48 : 0x7a2d27), 7.2,11,s*.62);
  }
  // masts: two raised, the others housed under their caps
  const mast = (nm,x,z,h,r,m) => { const g = group(x,ST,z); g.name = nm; cy(r*1.9,r*2,.14,steel,0,.07,0,14,g); if(h > .5) cy(r*1.4,r*1.4,h*.45,steel,0,h*.225,0,14,g); cy(r,r,h,m,0,h/2,0,14,g); return g; };
  { let g = mast('periscope_1',4.2,.12,3,.12,pale); add(box(.38,.5,.34,.05),dark,.03,3.15,0,g); add(box(.05,.24,.2,0),glass,.23,3.2,0,g); cy(.04,.04,.24,pale,-.05,3.5,0,6,g);
    g = mast('periscope_2',3.3,-.14,.3,.13,grey); cy(.17,.17,.05,dark,0,.3,0,14,g);
    g = mast('mast_1',2.4,.12,1.6,.1,pale); { const r = group(0,1.6,0,g); r.name = 'radar_1'; r.rotation.y = .6; add(cyl(.1,.13,.16,10),dark,0,.07,0,r); add(box(.15,.2,1.15,.03),pale,0,.24,0,r); }
    g = mast('snorkel_1',1.5,-.05,.34,.24,sailM); cy(.28,.28,.06,dark,0,.33,0,16,g);
    g = mast('mast_2',.6,.04,.26,.1,grey); add(new THREE.SphereGeometry(.13,12,8),faded,0,.28,0,g); }
  // smooth tapering fin, root at 0, tip along +Y
  function fin(x0,x1,tx0,tx1,len,t,mat,par,y0=0){
    const g = new THREE.CylinderGeometry(1,1,1,24,6), p = g.attributes.position, uv = g.attributes.uv; for(let i=0;i<p.count;i++){ const h = p.getY(i)+.5, a = Math.atan2(p.getZ(i),p.getX(i)), c = Math.hypot(p.getX(i),p.getZ(i)) < .5, u = c ? .4 : (1-Math.cos(a))/2, A = x0+(tx0-x0)*h, B = x1+(tx1-x1)*h, th = c||Math.abs(Math.sin(a)) < 1e-3 ? 0 : 2.38*Math.sqrt(u)*Math.pow(1-u,.8)*t*(1-.35*h)*Math.sign(Math.sin(a)); p.setXYZ(i,B-u*(B-A),y0+h*len,th); uv.setXY(i,p.getX(i),h*len); } g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  for(const s of [1,-1]){ const g = group(5.3,9.55,s*.7); g.name = 'plane_'+(s > 0 ? 1 : 2); const f = group(0,0,0,g); f.rotation.x = s*PI/2; fin(-1.05,1,-.75,.55,2.9,.15,sailM,f); add(box(.05,2.2,.33,0),dark,-.38,1.4,0,f); cy(.3,.34,.24,steel,0,.16,0,16,f); }
  // X rudders: fixed root, moving blade
  [45,135,225,315].forEach((a,i) => { const g = group(-22.4,CY,0); g.name = 'rudder_'+(i+1); g.rotation.x = -(a-90)*D; const up = a < 180, m = up ? sailM : red; fin(-1.5,1.7,-1.35,.75,up ? 4.7 : 4.5,.2,m,g); add(box(.06,2.7,.44,0),dark,-.35,2.75,0,g); if(up){ add(box(1.35,.3,.34,0),T,-.35,4.2,0,g); add(box(.5,.06,.4,0),faded,.3,3.4,0,g); } });
  // seven-blade skewed propeller
  { lie(cyl(.5,.72,.7,20),steel,X0-.2,CY).rotation.z = PI/2;
    const p = group(X0-.75,CY,0); p.name = 'propeller_1'; lie(cyl(.5,.5,.8,20),bronze,0,0,0,p); { const c = add(new THREE.SphereGeometry(.5,18,12),bronze,-.4,0,0,p); c.scale.x = 1.7; }
    const rows = 9, pos = [], idx = []; for(let i=0;i<=rows;i++){ const u = i/rows, r = .4+1.5*u, k = .95*Math.pow(u,1.7), c = .5+.75*Math.sin(Math.min(1,u*1.25)*PI*.62)*(1-Math.pow(u,5)*.9), b = .95-.45*u; for(const sg of [1,-1]) for(const o of [.04,-.04]){ const q = k+sg*c*Math.sin(b)/2/r; pos.push(-.28*u+sg*c*Math.cos(b)/2*.75+o,Math.cos(q)*r,Math.sin(q)*r); } }
    for(let i=0;i<rows;i++){ const a = i*4, b = a+4; for(const [m,n] of [[0,2],[3,1],[1,0],[2,3]]) idx.push(a+m,a+n,b+n,a+m,b+n,b+m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(pos.filter((v,i)=>i%3<2),2)); g.setIndex(idx); g.computeVertexNormals();
    for(let i=0;i<7;i++) add(g,bronze,0,0,0,p).rotation.x = i*PI*2/7; }
  // ---- casing fittings: shut hatches with worn rings, bitts, capstans, lockers
  let hn = 2; const hat = x => { const y = Y(x), g = group(x-.52,y,0); g.name = 'hatch_'+(hn++); const r = add(new THREE.TorusGeometry(.85,.035,5,36),faded,x,y,0); r.rotation.x = PI/2; cy(.54,.57,.1,steel,x,y+.02,0,22); add(cyl(.46,.46,.08,22),sailM,.52,.07,0,g); add(box(.36,.05,.05,0),pale,.52,.13,0,g); add(box(.18,.14,.3,0),steel,0,.05,0,g); };
  hat(-6.4); hat(12.4);
  { const x = 15.6, y = Y(x); add(box(2.6,.07,.95,.02),steel,x,y,0); add(box(2.45,.08,.8,.02),sailM,x,y+.03,0); }
  const bit = (x,z) => { const y = topY(x,z); add(box(.7,.07,.28,0),steel,x,y,z); for(const d of [-.2,.2]){ cy(.075,.09,.26,grey,x+d,y+.13,z,10); cy(.105,.105,.04,pale,x+d,y+.27,z,10); } };
  for(const x of [19.4,13.8,-4.6,-10.6]) for(const z of [-1,1]) bit(x,z);
  for(const x of [18.4,-9.4]){ cy(.2,.26,.32,steel,x,Y(x)+.14,0,14); cy(.24,.24,.05,grey,x,Y(x)+.3,0,14); }
  for(let i=0;i<9;i++){ const x = [20.3,17.5,14,11,-3.9,-5.1,-7.9,-8.7,-11.6][i]; add(box(.4,.05,.32,0),dark,x,Y(x)+.02,(i%3-1)*.5); cy(.07,.07,.07,pale,x+.35,Y(x)+.02,(i%2-.5)*1.1,8); }
  const rail = (x0,x1,z,n) => { const P = Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n; return [x,topY(x,z)-.03]; }); P.forEach(([x,y]) => cy(.022,.026,.95,grey,x,y+.46,z,5));
    for(const h of [.5,.92]) for(let i=0;i<n;i++){ const [a,b] = P[i], [c,d] = P[i+1], o = add(cyl(.014,.014,Math.hypot(c-a,d-b)+.02,5),grey,(a+c)/2,(b+d)/2+h,z); o.rotation.z = PI/2+Math.atan2(d-b,c-a); } };
  for(const z of [-1.3,1.3]){ rail(10.6,17,z,5); rail(-8.4,-3.6,z,4); }
  // bow light mast and flank intercept domes
  { const x = 21.4, y = Y(x); cy(.03,.04,1.3,pale,x,y+.6,0,6); add(new THREE.SphereGeometry(.08,8,6),mats.lamp,x,y+1.28,0); }
  { const x = 20.6, y = Y(x); cy(.34,.42,.36,sailM,x,y+.12,0,18); const d = add(new THREE.SphereGeometry(.34,16,8),sailM,x,y+.3,0); d.scale.y = .5; }
  { const x = -12.4, y = Y(x); cy(.025,.03,1,pale,x,y+.46,0,6); add(new THREE.SphereGeometry(.07,8,6),mats.lamp,x,y+.98,0); }
}});
