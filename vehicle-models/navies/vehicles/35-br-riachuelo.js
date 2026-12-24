// Riachuelo class (S-BR, stretched Scorpene). 1 unit = 1 m, true proportions: 70.6 m long, 6.2 m hull diameter, 12 m keel to sail top.
registerVehicle({ id:'br-riachuelo', nation:'Brazil', name:'Riachuelo class', role:'Diesel-electric attack submarine', naval:true, draft:5.5,
build(K){
  const { THREE, add, box, cyl, group, mats, paint, M, root } = K, PI = Math.PI, D = PI/180, S = {flatShading:false}, T = mats.team;
  let sd0 = 71; const rnd = () => (sd0 = sd0*16807 % 2147483647)/2147483647;
  const RR = 3.1, CY = 3.1, HG = RR*PI/2, X0 = -33.3, X1 = 35.3, BL = 9.6, BX = X1-BL;
  const hullM = paint(0x24282a,S), sailM = paint(0x272b2d,S), walk = paint(0x1a1d1e,S), red = paint(0x452a27,S), boot = paint(0x17191a,S),
    dark = M(0x1a1d1e,S), grey = M(0x4b5254,S), steel = M(0x363c3e,S), pale = M(0x6d7678,S), faded = M(0x7f8688,S), glass = M(0x1c2c35,{roughness:.3}), bronze = M(0x6e5736,{roughness:.5,flatShading:false,side:THREE.DoubleSide});
  const R = x => x > BX ? RR*Math.pow(Math.max(0,1-Math.pow((x-BX)/BL,2.5)),.52) : x > -10 ? RR : RR*(1-.82*Math.pow(Math.min(1,(-10-x)/23.3),1.75));
  // long flat-topped casing, steep-sided, blended into the round pressure hull
  const CH = x => x > 21 ? 3.95*Math.sqrt(Math.max(.002,1-((x-21)/14.1)**2.7)) : x < -15 ? Math.max(.2,3.95-2.1*Math.pow((-15-x)/9,1.6)) : 3.95;
  const rr = (x,a) => { const r = R(x), s = Math.sin(a*D); if(s <= 0) return r; const q = Math.pow(Math.pow(Math.abs(Math.cos(a*D))/1.85,6)+Math.pow(s/CH(x),6),-1/6); return r*Math.pow(1+Math.pow(q/Math.max(r,.01),14),1/14); };
  const xm = u => u < .74 ? X0+(BX-X0)*u/.74 : BX+BL*Math.sin((u-.74)/.26*PI/2);
  // slab wrapped round the hull, angles in degrees (0 starboard, 90 top, 180 port)
  function skin(x0,x1,a0,a1,off,mat,nx=2,na=2,inn=.1,whole){
    const g = new THREE.BoxGeometry(1,1,1,nx,1,na), p = g.attributes.position, uv = g.attributes.uv, f = (a,x) => typeof a === 'function' ? a(x) : a;
    for(let i=0;i<p.count;i++){ const u = p.getX(i)+.5, x = whole ? xm(u) : x0+u*(x1-x0), w = p.getZ(i)+.5, d = f(a1,x)*(1-w)+f(a0,x)*w, a = d*D, r = Math.max(.01, rr(x,d)+(p.getY(i) > 0 ? off : -inn));
      p.setXYZ(i, x, CY+r*Math.sin(a), r*Math.cos(a)); uv.setXY(i, x, (d > 90 ? 180-d : d)/90*HG); }
    g.computeVertexNormals(); return add(g, mat);
  }
  const cut = y => x => { let a = -89, b = 89.5; for(let i=0;i<22;i++){ const m = (a+b)/2; CY+rr(x,m)*Math.sin(m*D) < y ? a = m : b = m; } return a; }, port = f => x => 180-f(x);
  const both = (x0,x1,a0,a1,off,mat,nx,na,inn,wh) => { const F = a => typeof a === 'function' ? port(a) : 180-a; return [skin(x0,x1,a0,a1,off,mat,nx,na,inn,wh), skin(x0,x1,F(a1),F(a0),off,mat,nx,na,inn,wh)]; };
  skin(0,0,-90,270,0,red,130,72,.4,1);
  const cap = (f,m) => x => Math.min(f(x),m), top = cap(cut(5.75),58), low = cap(cut(5.2),50);
  skin(0,0,top,port(top),.04,hullM,130,44,.4,1); both(0,0,low,top,.055,boot,130,2,.1,1);
  const Y = x => CY+rr(x,90)+.06, topY = (x,z) => { let a = 90; for(let i=0;i<8;i++) a = Math.acos(Math.max(-1,Math.min(1,z/(rr(x,a)+.06))))/D; return CY+(rr(x,a)+.06)*Math.sin(a*D); };
  skin(-19,27.5,71,109,.07,walk,60,10);
  both(-19,25,cut(6.12),cut(6.3),.08,T,70,1);
  // hull joints, drain slots, draught marks, small access plates
  for(const x of [-21,-12.5,-1.5,13,20.5,26.4]) skin(x,x+.07,top,port(top),.055,dark,1,40);
  for(const [a,n] of [[-18.4,18],[11.9,16]]) for(let i=0;i<n;i++) both(a+i*.82,a+.34+i*.82,cut(6.48),cut(6.62),.07,dark,1,1);
  for(const x of [23.6,-15.2]) for(let i=0;i<7;i++) both(x,x+.22,q=>cut(4.1+i*.36)(q),q=>cut(4.23+i*.36)(q),.075,faded,1,1);
  for(let i=0;i<12;i++){ const x = -17.5+i*3.5+rnd()*.7; both(x,x+.45+rnd()*.5,74+(i%3)*4,76.6+(i%3)*4,.095,dark,1,1); }
  // flank arrays under water
  for(const x of [-9,1,11]){ both(x,x+6,8,22,.09,dark,5,3); for(let i=0;i<3;i++) both(x+.12+i*1.97,x+1.94+i*1.97,9,21,.13,red,2,2); }
  // six bow tubes, every shutter closed and flush
  { let n = 4; for(const y of [1.9,3.6]) for(const s of [1,0,-1]){ const x = s ? 32 : 34, h = group(x-.7,y,s*1.4); h.name = 'hatch_'+(n++);
      const a0 = s > 0 ? Math.atan2(y-CY,1.7)/D : s < 0 ? 180-Math.atan2(y-CY,1.7)/D : (y > CY ? 90 : -90), q = (o,k,m) => { const e = skin(x-(s?.65:.35)-k*.1,x+(s?.65:.35)+k*.1,a0-12-k,a0+12+k,o,m,4,4); root.remove(e); h.add(e); e.position.set(-h.position.x,-h.position.y,-h.position.z); };
      q(.055,1.6,dark); q(.075,0,red); } }
  const cy = (r1,r2,h,m,x,y,z=0,s=20,g=root) => add(cyl(r1,r2,h,s),m,x,y,z,g);
  const lie = (geo,m,x,y,z=0,g=root) => { const o = add(geo,m,x,y,z,g); o.rotation.z = PI/2; return o; };
  // ---- sail: tall, slab-sided, rounded nose
  function foil(x0,x1,w,y0,y1,prof,mat,seg=44){
    const g = new THREE.CylinderGeometry(1,1,1,seg,prof.length-1), p = g.attributes.position, uv = g.attributes.uv;
    for(let i=0;i<p.count;i++){ const a = Math.atan2(p.getZ(i),p.getX(i)), cen = Math.hypot(p.getX(i),p.getZ(i)) < .5, k = Math.round((p.getY(i)+.5)*(prof.length-1)), [h,ws,na,ta=na*.5] = prof[k], t = cen ? .45 : (1-Math.cos(a))/2, xa = x0-ta, xb = x1+na;
      const th = cen ? 0 : 2.38*Math.sqrt(t)*Math.pow(1-t,.8)*w*ws*Math.sign(Math.sin(a)); p.setXYZ(i, xb-t*(xb-xa), y0+h*(y1-y0), Math.abs(Math.sin(a)) < 1e-3 ? 0 : th); uv.setXY(i, p.getX(i), p.getY(i)); }
    g.computeVertexNormals(); return add(g, mat); }
  const SY = 6.85, ST = 12, SX0 = .4, SX1 = 11.2;
  foil(SX0,SX1,.98,SY,ST,[[0,1.32,.75,.9],[.04,1.18,.42,.5],[.09,1.09,.2,.25],[.16,1.03,.07,.1],[.3,1,0,0],[.6,.97,-.08,-.12],[.9,.92,-.2,-.26],[.95,.88,-.3,-.34],[.985,.8,-.45,-.48],[1,.7,-.62,-.62]],sailM,56);
  foil(SX0+.95,SX1-4,.56,ST-.05,ST+.05,[[0,1,0],[1,1,0]],T); foil(SX0+1.35,SX1-4.35,.43,ST,ST+.08,[[0,1,0],[1,1,0]],dark);
  add(box(1.25,.1,.95,0),dark,8.7,ST,0); for(const z of [-.5,.5]) add(box(1.3,.18,.05,0),steel,8.7,ST+.06,z);
  { const h = group(8.15,ST+.06,0); h.name = 'hatch_1'; add(cyl(.36,.38,.08,18),steel,.42,.03,0,h); add(box(.16,.1,.3,0),grey,.04,.03,0,h); }
  { const w = add(box(.04,.36,.82,0),glass,9.35,ST+.16,0); w.rotation.z = .4; }
  const SEG = {S:'afgcd',4:'fgbc',0:'abcdef'};
  const num = (str,h,mat,g,th) => { const w = h*.5, t = h*.12; [...str].forEach((c,i) => { const X = (i-(str.length-1)/2)*(w+t*2.8); for(const q of SEG[c]){ const v = 'bcef'.includes(q), x = 'bc'.includes(q) ? w/2 : 'ef'.includes(q) ? -w/2 : 0, y = {a:h/2,g:0,d:-h/2,b:h/4,c:-h/4,e:-h/4,f:h/4}[q]; add(box(v?t:w+t,v?h/2+t:t,th,0),mat,X+x,y,0,g); } }); };
  const at = (X,w=.98) => { const t = (SX1-X)/(SX1-SX0); return 2.38*Math.sqrt(t)*Math.pow(1-t,.8)*w; };
  for(const s of [1,-1]){
    const F = (X,y,w,h,m,o=.05) => { const d = (at(X+.1)-at(X-.1))/.2, k = y > 11.4 ? .93 : y > 9.9 ? .955 : y > 8.4 ? .985 : 1.02, e = add(box(w,h,.12,0),m,X,y,s*(at(X)*k+o-.05)); e.rotation.y = -s*Math.atan(d); return e; };
    { const X = 4.9, g = group(X,10.35,s*(at(X)*.957+.01)); g.rotation.y = (s < 0 ? PI : 0)-s*Math.atan((at(X+.1)-at(X-.1))/.2); num('S40',.62,faded,g,.12); }
    F(3,8.05,.72,1.4,steel,.03); F(3,8.05,.6,1.28,sailM,.05); F(3.2,8.05,.06,.16,dark,.08);
    for(let i=0;i<9;i++) F(1.75,7.75+i*.4,.32,.045,steel,.07);
    for(let i=0;i<7;i++) F(4.4+i*.62,7.42,.4,.09,dark,.03);
    for(let i=0;i<5;i++) F(2.9,10.6+i*.13,.75,.06,dark,.035);
    for(const [x,y,w,h] of [[4.6,8.7,.6,.35],[6.3,8.5,.45,.45],[7,11.3,.7,.2],[9.6,8.6,.3,.5]]) F(x,y,w,h,steel,.03);
    F(4.2,9.4,3.4,.04,dark,.025); F(9.2,11.15,.18,.1,M(s > 0 ? 0x2d6a48 : 0x7a2d27),.06);
  }
  // masts: two raised, the rest housed under their caps
  const mast = (nm,x,z,h,r,m) => { const g = group(x,ST,z); g.name = nm; cy(r*1.9,r*2,.14,steel,0,.07,0,16,g); if(h > .5) cy(r*1.4,r*1.4,h*.4,steel,0,h*.2,0,16,g); cy(r,r,h,m,0,h/2,0,16,g); return g; };
  { let g = mast('periscope_1',5.9,.1,2.9,.11,pale); add(cyl(.17,.17,.5,16),dark,0,3.05,0,g); add(box(.06,.22,.18,0),glass,.15,3.1,0,g); cy(.1,.16,.16,dark,0,3.36,0,16,g); cy(.02,.02,.4,pale,0,3.6,0,6,g);
    g = mast('periscope_2',5.1,-.12,.3,.12,grey); cy(.16,.16,.05,dark,0,.3,0,14,g);
    g = mast('radar_mast',4.2,.1,1.45,.09,pale); { const r = group(0,1.45,0,g); r.name = 'radar_1'; r.rotation.y = .6; add(cyl(.1,.13,.16,12),dark,0,.07,0,r); add(box(.15,.18,1.1,.03),pale,0,.23,0,r); }
    g = mast('snorkel_1',3.2,-.02,.34,.22,sailM); cy(.26,.26,.06,dark,0,.33,0,18,g);
    g = mast('esm_mast',2.3,.03,.24,.1,grey); add(new THREE.SphereGeometry(.13,12,8),faded,0,.26,0,g);
    cy(.012,.018,1.7,grey,2,ST+.8,-.1,6); }
  // smooth tapering fin, root at 0, tip along +Y
  function fin(x0,x1,tx0,tx1,len,t,mat,par,y0=0){
    const g = new THREE.CylinderGeometry(1,1,1,24,6), p = g.attributes.position, uv = g.attributes.uv; for(let i=0;i<p.count;i++){ const h = p.getY(i)+.5, a = Math.atan2(p.getZ(i),p.getX(i)), c = Math.hypot(p.getX(i),p.getZ(i)) < .5, u = c ? .4 : (1-Math.cos(a))/2, A = x0+(tx0-x0)*h, B = x1+(tx1-x1)*h, th = c||Math.abs(Math.sin(a)) < 1e-3 ? 0 : 2.38*Math.sqrt(u)*Math.pow(1-u,.8)*t*(1-.35*h)*Math.sign(Math.sin(a)); p.setXYZ(i,B-u*(B-A),y0+h*len,th); uv.setXY(i,p.getX(i),h*len); } g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  // sail planes, just ahead of mid-sail
  for(const s of [1,-1]){ const g = group(8.1,9.6,s*.8); g.name = 'plane_'+(s > 0 ? 1 : 2); const f = group(0,0,0,g); f.rotation.x = s*PI/2; fin(-.95,.95,-.75,.6,2.6,.13,sailM,f); /* its shadow on the black sail reads as a hole */ add(box(.04,1.9,.28,0),dark,-.42,1.3,0,f); cy(.28,.32,.22,steel,0,.12,0,18,f); f.traverse(o => { if(o.isMesh){ o.castShadow = false; o.userData.keep = true; } }); }
  // cross tail: fixed roots, hinged blades
  { const g = (a,len,m,nm,rt) => { const f = group(-27.6,CY,0); f.rotation.x = a; fin(-.6,2.3,-.5,1.05,len,.24,m,f); const h = group(-.45,0,0,f); h.name = nm; fin(-1.5,.12,-1.2,.1,len,.16,m,h,0); if(rt){ add(box(.95,.3,.34,0),T,-.62,len-.75,0,h); for(let i=0;i<5;i++) add(box(.22,.08,.42,0),faded,.55,len-2.4+i*.32,0,f); } };
    g(0,5.6,sailM,'rudder_1',1); g(PI,3.0,red,'rudder_2'); g(PI/2,4.2,red,'plane_3'); g(-PI/2,4.2,red,'plane_4'); }
  // seven-blade skewed propeller
  { lie(cyl(.5,.72,.7,20),steel,X0-.2,CY).rotation.z = PI/2;
    const p = group(X0-.75,CY,0); p.name = 'propeller_1'; lie(cyl(.5,.5,.8,20),bronze,0,0,0,p); { const c = add(new THREE.SphereGeometry(.5,18,12),bronze,-.4,0,0,p); c.scale.x = 1.7; }
    const rows = 9, pos = [], idx = []; for(let i=0;i<=rows;i++){ const u = i/rows, r = .4+1.5*u, k = .95*Math.pow(u,1.7), c = .5+.75*Math.sin(Math.min(1,u*1.25)*PI*.62)*(1-Math.pow(u,5)*.9), b = .95-.45*u; for(const sg of [1,-1]) for(const o of [.04,-.04]){ const q = k+sg*c*Math.sin(b)/2/r; pos.push(-.28*u+sg*c*Math.cos(b)/2*.75+o,Math.cos(q)*r,Math.sin(q)*r); } }
    for(let i=0;i<rows;i++){ const a = i*4, b = a+4; for(const [m,n] of [[0,2],[3,1],[1,0],[2,3]]) idx.push(a+m,a+n,b+n,a+m,b+n,b+m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(pos.filter((v,i)=>i%3<2),2)); g.setIndex(idx); g.computeVertexNormals();
    for(let i=0;i<7;i++) add(g,bronze,0,0,0,p).rotation.x = i*PI*2/7; }
  // ---- casing fittings: shut hatches, bitts, capstans, cleats
  let hn = 2; const hat = (x,rg) => { const y = Y(x), g = group(x-.52,y,0); g.name = 'hatch_'+(hn++); if(rg){ const r = add(new THREE.TorusGeometry(.85,.03,5,40),pale,x,y,0); r.rotation.x = PI/2; } cy(.54,.57,.1,steel,x,y+.02,0,24); add(cyl(.46,.46,.08,24),sailM,.52,.07,0,g); add(box(.36,.05,.05,0),grey,.52,.13,0,g); add(box(.18,.14,.3,0),steel,0,.05,0,g); };
  hat(-10.4,1); hat(17.2,1); hn = 10; hat(-3.2,0);
  for(const [x,l,w] of [[21.6,3,.9],[14.2,1.5,.8],[-6.6,2.2,.95],[-14.4,1.8,.9]]){ const y = Y(x); add(box(l,.06,w,.02),steel,x,y,0); add(box(l-.12,.07,w-.12,.02),walk,x,y+.03,0); for(const d of [-.3,.3]) add(box(.14,.03,.06,0),grey,x+d*l,y+.075,w*.3); }
  const bit = (x,z) => { const y = topY(x,z); add(box(.6,.06,.25,0),steel,x,y,z); for(const d of [-.18,.18]){ cy(.065,.08,.24,grey,x+d,y+.12,z,12); cy(.09,.09,.035,grey,x+d,y+.25,z,12); } };
  for(const x of [25,19.2,12.6,-2,-12.4,-17.2]) for(const z of [-1.05,1.05]) bit(x,z);
  for(const x of [24,-16.2]){ cy(.18,.24,.3,steel,x,Y(x)+.13,0,16); cy(.22,.22,.05,grey,x,Y(x)+.28,0,16); }
  for(let i=0;i<14;i++){ const x = [26.6,23.2,19.8,18.7,15.6,13.2,12.2,-1.2,-4.7,-5.3,-8.6,-11.9,-13.2,-15.6][i]; add(box(.38,.05,.3,0),dark,x,Y(x)+.01,(i%3-1)*.55); cy(.06,.06,.07,grey,x+.35,Y(x)+.01,(i%2-.5)*1.2,10); }
  const rail = (x0,x1,z,n) => { const P = Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n; return [x,topY(x,z)-.03]; }); P.forEach(([x,y]) => cy(.022,.026,.95,grey,x,y+.46,z,5));
    for(const h of [.5,.92]) for(let i=0;i<n;i++){ const [a,b] = P[i], [c,d] = P[i+1], o = add(cyl(.014,.014,Math.hypot(c-a,d-b)+.02,5),grey,(a+c)/2,(b+d)/2+h,z); o.rotation.z = PI/2+Math.atan2(d-b,c-a); } };
  for(const z of [-1.3,1.3]){ rail(13,22.5,z,7); rail(-12,-.8,z,8); }
  { const x = 27.2, y = Y(x); cy(.03,.04,1.2,pale,x,y+.55,0,6); add(new THREE.SphereGeometry(.07,8,6),mats.lamp,x,y+1.18,0); }
  { const x = 26, y = Y(x); cy(.32,.4,.34,sailM,x,y+.11,0,20); const d = add(new THREE.SphereGeometry(.32,18,8),sailM,x,y+.28,0); d.scale.y = .5; }
  { const x = -18.3, y = Y(x); cy(.025,.03,1,pale,x,y+.46,0,6); add(new THREE.SphereGeometry(.06,8,6),mats.lamp,x,y+.98,0); }
}});
