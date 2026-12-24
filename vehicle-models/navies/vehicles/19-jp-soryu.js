registerVehicle({ id:'jp-soryu', nation:'Japan', name:'Soryu-type Submarine', role:'Air-independent attack submarine with X tail', naval:true, draft:7.9,
build(K){
  const { THREE, add, box, cyl, group, mats, paint, M, root } = K, PI = Math.PI, D = PI/180, S = {flatShading:false}, T = mats.team;
  let sd0 = 23; const rnd = () => (sd0 = sd0*16807 % 2147483647)/2147483647;
  const RR = 4.55, CY = 4.55, HG = RR*PI/2, cl = v => Math.max(0,Math.min(1,v)), sm = v => { v = cl(v); return v*v*(3-2*v); };
  const hullM = paint(0x202427,S), sailM = paint(0x24292c,S), walk = paint(0x181b1d,S), red = paint(0x54302a,S), boot = paint(0x1a1c1e,S),
    dark = M(0x1c1f21,S), grey = M(0x555c60,S), steel = M(0x3b4043,S), pale = M(0x757c7f,S), faded = M(0x8b9396,S), glass = M(0x1c2c35,{roughness:.3}), bronze = M(0x6e5736,{roughness:.5,flatShading:false});
  const X0 = -40, X1 = 42, BL = 11.5, BX = X1-BL;
  // pressure hull radius, plus the low rounded casing that rides on its back
  const R = x => x > BX ? RR*Math.pow(Math.max(0,1-Math.pow((x-BX)/BL,2.25)),.54) : x > -11 ? RR : RR*(1-.79*Math.pow(Math.min(1,(-11-x)/29),2.35));
  const cas = x => 1.2*sm((x+34)/15)*sm((40.5-x)/9);
  const Rd = (x,a) => R(x)+cas(x)*sm((Math.sin(a)-.62)/.3);
  const xm = u => u < .68 ? X0+(BX-X0)*u/.68 : BX+BL*Math.sin((u-.68)/.32*PI/2);
  function skin(x0,x1,a0,a1,off,mat,nx=2,na=2,inn=.12,whole){
    const g = new THREE.BoxGeometry(1,1,1,nx,1,na), p = g.attributes.position, uv = g.attributes.uv, f = (a,x) => typeof a === 'function' ? a(x) : a;
    for(let i=0;i<p.count;i++){ const u = p.getX(i)+.5, x = whole ? xm(u) : x0+u*(x1-x0), w = p.getZ(i)+.5, d = f(a1,x)*(1-w)+f(a0,x)*w, a = d*D, r = Math.max(.01, Rd(x,a)+(p.getY(i) > 0 ? off : -inn));
      p.setXYZ(i, x, CY+r*Math.sin(a), r*Math.cos(a)); uv.setXY(i, x, (d > 90 ? 180-d : d)/90*HG); }
    g.computeVertexNormals(); return add(g, mat);
  }
  const cut = y => x => { let lo = -90, hi = 90; for(let i=0;i<22;i++){ const m = (lo+hi)/2; CY+Rd(x,m*D)*Math.sin(m*D) < y ? lo = m : hi = m; } return lo; }, port = f => x => 180-f(x);
  const both = (x0,x1,a0,a1,off,mat,nx,na,inn,wh) => { const F = a => typeof a === 'function' ? port(a) : 180-a; skin(x0,x1,a0,a1,off,mat,nx,na,inn,wh); skin(x0,x1,F(a1),F(a0),off,mat,nx,na,inn,wh); };
  // height of the casing surface at (x,z)
  const Y = x => CY+Rd(x,PI/2)+.07, YZ = (x,z) => { let lo = 10*D, hi = PI/2; for(let i=0;i<22;i++){ const m = (lo+hi)/2; Rd(x,m)*Math.cos(m) > Math.abs(z) ? lo = m : hi = m; } return CY+Rd(x,lo)*Math.sin(lo)+.05; };
  // hull
  { const pr = [new THREE.Vector2(0,X0)]; for(let i=0;i<=80;i++){ const x = xm(i/80); pr.push(new THREE.Vector2(Math.max(.001,R(x)),x)); } const g = new THREE.LatheGeometry(pr, 48); g.rotateZ(-PI/2); const u = g.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i, u.getY(i)*82, u.getX(i)*29); add(g, red, 0, CY, 0); }
  const top = cut(8.15), low = cut(7.4);
  skin(0,0,top,port(top),.05,hullM,110,48,.5,1); both(0,0,low,top,.07,boot,110,2,.12,1);
  skin(-25,34,72,108,.08,walk,60,10);                                                       // non-skid walkway
  for(const a of [72.2,107.2]) skin(-25,34,a,a+.6,.1,grey,40,1);                            // worn edge lines
  both(-25,33,54.4,57.2,.11,T,60,2);                                                          // thin team stripe
  // tile courses as faint seams, casing joints
  for(const x of [-29,-22,-15,-8,-1,16.5,23,29.5,35]) skin(x,x+.09,top,port(top),.07,dark,1,34);
  both(-28,37,63.6,64,.07,dark,50,1);
  skin(38.2,38.35,top,port(top),.08,grey,1,30);
  // flood slots along the casing foot, access plates, draught marks
  for(let i=0;i<18;i++) both(-21+i*1.15,-20.3+i*1.15,59.6,61.6,.09,dark,1,1);
  for(let i=0;i<11;i++) both(17+i*1.2,17.75+i*1.2,59.6,61.6,.09,dark,1,1);
  for(let i=0;i<24;i++){ const x = -26+i*2.45+rnd(); if(x > 1 && x < 16) continue; const a = [66,69,75][i%3]; both(x,x+.6+rnd()*.7,a,a+3.4,.11,dark,1,1); }
  for(const x of [32.6,-25]) for(let i=0;i<4;i++) if(8.6+i*.4 < CY+Rd(x,1.1)*Math.sin(1.1)) both(x,x+.3,q=>cut(8.25+i*.4)(q),q=>cut(8.43+i*.4)(q),.1,faded,1,1);
  // flank sonar strakes and torpedo shutters, under water
  for(const x of [-14,-5,4,13]) both(x,x+8.2,14,27,.1,dark,5,3);
  for(const a of [16,27]) both(34.6,37.6,a,a+6,.1,steel,4,2);
  const lie = (geo,m,x,y,z=0,g=root) => { const o = add(geo,m,x,y,z,g); o.rotation.z = PI/2; return o; };
  const cy = (r1,r2,h,m,x,y,z=0,s=20,g=root) => add(cyl(r1,r2,h,s),m,x,y,z,g);
  function foil(x0,x1,w,y0,y1,prof,mat,seg=40){ // prof: [height fraction, width scale, nose add]
    const g = new THREE.CylinderGeometry(1,1,1,seg,prof.length-1), p = g.attributes.position, uv = g.attributes.uv;
    for(let i=0;i<p.count;i++){ const a = Math.atan2(p.getZ(i),p.getX(i)), cen = Math.hypot(p.getX(i),p.getZ(i)) < .5, k = Math.round((p.getY(i)+.5)*(prof.length-1)), [h,ws,na] = prof[k], t = cen ? .45 : (1-Math.cos(a))/2, xa = x0-na*.4, xb = x1+na;
      const th = cen ? 0 : 2.38*Math.sqrt(t)*Math.pow(1-t,.8)*w*ws*Math.sign(Math.sin(a)); p.setXYZ(i, xb-t*(xb-xa), y0+h*(y1-y0), Math.abs(Math.sin(a)) < 1e-3 ? 0 : th); uv.setXY(i, p.getX(i), p.getY(i)); }
    g.computeVertexNormals(); return add(g, mat); }
  const SEG = {0:'abcdef',1:'bc',5:'afgcd'};
  const num = (str,h,mat,g,th) => { const w = h*.5, t = h*.13; [...str].forEach((c,i) => { const X = (i-(str.length-1)/2)*(w+t*2.8); for(const q of SEG[c]){ const v = 'bcef'.includes(q), x = 'bc'.includes(q) ? w/2 : 'ef'.includes(q) ? -w/2 : 0, y = {a:h/2,g:0,d:-h/2,b:h/4,c:-h/4,e:-h/4,f:h/4}[q]; add(box(v?t:w+t,v?h/2+t:t,th,0),mat,X+x,y,0,g); } }); };
  function fin(x0,x1,tx0,tx1,len,t,mat,par){ // root chord x0..x1 at 0, tip chord at len along +Y of par
    const g = new THREE.CylinderGeometry(1,1,1,24,6), p = g.attributes.position, uv = g.attributes.uv; for(let i=0;i<p.count;i++){ const h = p.getY(i)+.5, a = Math.atan2(p.getZ(i),p.getX(i)), c = Math.hypot(p.getX(i),p.getZ(i)) < .5, u = c ? .4 : (1-Math.cos(a))/2, A = x0+(tx0-x0)*h, B = x1+(tx1-x1)*h, th = c||Math.abs(Math.sin(a)) < 1e-3 ? 0 : 2.38*Math.sqrt(u)*Math.pow(1-u,.8)*t*(1-.35*h)*Math.sign(Math.sin(a)); p.setXYZ(i,B-u*(B-A),h*len,th); uv.setXY(i,p.getX(i),h*len); } g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  // sail: slim foil, with the long fillet at its front foot
  const SY = 9.7, ST = 15.9, SX0 = 2.6, SX1 = 14.6;
  foil(SX0,SX1,1.02,SY,ST,[[0,1.4,.5],[.08,1.16,.22],[.16,1.02,.05],[.5,.99,0],[.93,.95,-.08],[.98,.9,-.18],[1,.8,-.34]],sailM);
  { const g = new THREE.SphereGeometry(1,24,14); const c = add(g,sailM,13.2,9.9,0); c.scale.set(4.6,2.3,.74); }
  foil(SX0+1.1,SX1-4.4,.62,ST-.05,ST+.05,[[0,1,0],[1,1,0]],T);                              // team panel, sail roof
  foil(SX0+1.5,SX1-4.8,.44,ST,ST+.09,[[0,1,0],[1,1,0]],dark);
  add(box(1.4,.12,1,0),dark,12.4,ST,0); for(const z of [-.52,.52]) add(box(1.5,.18,.06,0),steel,12.4,ST+.06,z); { const w = add(box(.06,.45,.9,0),glass,13.1,ST+.24,0); w.rotation.z = .35; }
  for(const s of [1,-1]){ const g = group(6.4,13.4,s*.99); if(s < 0) g.rotation.y = PI; num('501',.62,faded,g,.1); 
    const d = group(9.6,11.4,s*1.03); add(box(.8,1.5,.1,0),steel,0,0,-.02,d); add(box(.68,1.36,.16,0),sailM,0,0,-.02,d); add(box(.07,.2,.2,0),dark,.22,0,0,d);
    for(let i=0;i<11;i++) add(box(.4,.045,.2,0),steel,4.4,10.7+i*.45,s*.86); for(let i=0;i<4;i++) add(box(.65,.07,.16,0),dark,7.6,11+i*.16,s*1.03);
    for(const [x,y] of [[8.2,14.5],[5.6,12],[11,14.9]]) add(box(.8,.32,.14,0),steel,x,y,s*(x > 10 ? .93 : .97));
    for(let i=0;i<3;i++) add(box(.34,.26,.12,0),glass,12.3+i*.5,15.3,s*(.82-i*.1)).rotation.y = s*.2;
    add(new THREE.SphereGeometry(.1,8,6), M(s > 0 ? 0x2d6a48 : 0x7a2d27), 12.9,14.7,s*.76); }
  { const w = add(box(.12,.3,.55,0),glass,14.35,15.3,0); }
  // sail planes
  for(const s of [1,-1]){ const g = group(9.9,13.7,s*.75); g.name = 'plane_'+(s > 0 ? 1 : 2); g.rotation.x = s*PI/2; fin(-1.3,1.25,-1.15,.75,3.3,.13,sailM,g); add(box(1.7,.24,.3,0),T,-.2,3.05,0,g); }
  // masts, true thickness
  const mast = (x,z,h,r,m) => { cy(r*1.8,r*2,.16,steel,x,ST+.06,z,14); cy(r*1.35,r*1.35,h*.45,steel,x,ST+h*.225-.03,z,14); cy(r,r,h,m,x,ST+h/2-.03,z,14); return ST+h-.03; };
  let y = mast(10.8,.2,3.3,.13,pale); add(box(.44,.55,.38,.06),dark,10.85,y+.18,.2); add(box(.05,.25,.22,0),glass,11.09,y+.22,.2);
  y = mast(9.6,-.2,1.5,.13,pale); add(box(.44,.55,.38,.06),dark,9.65,y+.18,-.2); add(box(.05,.25,.22,0),glass,9.89,y+.22,-.2);
  y = mast(8.4,.12,1.2,.11,grey); { const r = group(8.4,y,.12); r.name = 'radar_1'; r.rotation.y = .6; add(cyl(.11,.14,.2,10),dark,0,.08,0,r); add(box(.16,.2,1.3,.03),pale,0,.26,0,r); }
  y = mast(6.9,0,1.3,.27,sailM); cy(.36,.3,.5,dark,6.9,y+.1,0,16); for(let i=0;i<3;i++) cy(.38,.38,.05,grey,6.9,y-.05+i*.15,0,16);
  cy(.025,.035,2.2,grey,5.6,ST+1.1,0,6);
  // flush deck hatches with worn rescue rings
  const hat = (x,ringOn) => { const y = Y(x); if(ringOn){ const r = add(new THREE.TorusGeometry(1.05,.05,5,36),faded,x,y+.03,0); r.rotation.x = PI/2; } cy(.68,.72,.16,steel,x,y+.04,0,22); cy(.58,.58,.12,sailM,x,y+.1,0,22); add(box(.45,.06,.07,0),pale,x,y+.18,0); add(box(.24,.2,.4,0),steel,x-.68,y+.08,0); };
  hat(20.5,1); hat(-13.5,1); hat(-4.2); hat(28.6);
  { const x = 24.6, y = Y(x); add(box(3,.12,1.15,.02),steel,x,y+.02,0); add(box(2.8,.12,1,.02),sailM,x,y+.06,0); add(box(.1,.1,1,0),dark,x,y+.1,0); }   // weapon loading hatch
  for(const x of [-8.6,-18.4]){ const y = Y(x); add(box(1.9,.1,.95,.02),dark,x,y+.02,0); for(let i=0;i<6;i++) add(box(.1,.06,.85,0),steel,x-.75+i*.3,y+.08,0); }   // engine-room gratings
  skin(-23.6,-22.7,72,108,.11,T,2,10);                                                       // team bar on the after deck
  // bitts, capstans, small vents
  const bit = (x,z) => { const y = YZ(x,z); add(box(.85,.1,.32,0),steel,x,y,z); for(const d of [-.25,.25]){ cy(.09,.11,.32,grey,x+d,y+.17,z,10); cy(.125,.125,.05,pale,x+d,y+.33,z,10); } };
  for(const x of [32,22.6,17.4,-6.4,-16.2,-21.6]) for(const z of [-1.15,1.15]) bit(x,z);
  for(const x of [30.8,-20.4]){ cy(.24,.31,.4,steel,x,Y(x)+.18,0,14); cy(.3,.3,.06,grey,x,Y(x)+.4,0,14); }
  for(let i=0;i<10;i++){ const x = [33.4,26.9,22.4,18.6,-1.2,-2.6,-6.2,-11.4,-15.8,-21.9][i]; add(box(.45,.08,.36,0),dark,x,YZ(x,(i%3-1)*.6)+.02,(i%3-1)*.6); cy(.08,.08,.12,pale,x+.5,YZ(x+.5,(i%2-.5)*1.3)+.04,(i%2-.5)*1.3,8); }
  // light stanchions
  const rail = (x0,x1,z,n) => { const y = YZ((x0+x1)/2,z); for(let i=0;i<=n;i++) cy(.028,.034,1.05,pale,x0+(x1-x0)*i/n,y+.48,z,5); for(const h of [.55,.98]) lie(cyl(.018,.018,x1-x0,5),pale,(x0+x1)/2,y+h,z); };
  for(const z of [-1.45,1.45]){ rail(16.6,27,z,8); rail(-12,-1,z,8); }
  // sonar dome housing forward, towed-array tube on the starboard shoulder
  { const x = 33.6, y = Y(x); const o = add(new THREE.SphereGeometry(.55,18,12),sailM,x,y+.05,0); o.scale.set(1.5,.95,.85); cy(.035,.045,1.5,pale,x+1.4,Y(x+1.4)+.7,0,6); add(new THREE.SphereGeometry(.1,8,6),mats.lamp,x+1.4,Y(x+1.4)+1.46,0); }
  for(let i=0;i<8;i++) skin(-28+i*3.3,-24.8+i*3.3,48.5,51.5,.24,hullM,2,2);
  for(let i=0;i<7;i++) skin(-24.85+i*3.3,-24.65+i*3.3,48.1,51.9,.29,steel,1,1);
  // X tail: upper pair breaks the surface
  for(let i=0;i<4;i++){ const g = group(0,CY,0), up = i == 0 || i == 3, m = up ? sailM : red; g.rotation.x = PI/4+i*PI/2; fin(-34,-29.6,-33.9,-31.3,up ? 6.2 : 5.8,.27,m,g);
    const f = group(-34.05,0,0,g); f.name = 'fin_'+(i+1); fin(-1.9,.05,-1.45,.05,up ? 6.1 : 5.7,.13,m,f); add(box(.08,4,.5,0),dark,-33.98,3.7,0,g);
    if(up){ add(box(1.9,.42,.46,0),T,-32.7,5.6,0,g); for(let k=0;k<5;k++) add(box(.25,.07,.46,0),faded,-31.9,4.2+k*.24,0,g); } }
  // seven-bladed skewed screw
  { lie(cyl(.62,.95,1.4,20),steel,-40.4,CY); const p = group(-41.4,CY,0); p.name = 'propeller_1'; const h = add(new THREE.SphereGeometry(.62,18,12),bronze,-.1,0,0,p); h.scale.x = 1.7;
    for(let i=0;i<7;i++){ const b = group(0,0,0,p); b.rotation.x = i*PI*2/7; const s = new THREE.Shape(); s.moveTo(-.3,.4); s.quadraticCurveTo(-.55,1.3,-.1,2.1); s.quadraticCurveTo(.3,2.5,.75,2.35); s.quadraticCurveTo(.75,1.4,.3,.4); const q = add(new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false,curveSegments:8}),bronze,0,0,0,b); q.rotation.y = .75; } }
}});
