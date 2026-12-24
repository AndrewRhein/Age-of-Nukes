registerVehicle({ id:'us-virginia', nation:'United States', name:'Virginia class', role:'Attack submarine with bow missile tubes and a diver delivery pod', naval:true, draft:7.7,
build(K){
  const { THREE, add, box, cyl, extrude, group, mats, paint, M, root } = K, PI = Math.PI, D = PI/180, S = {flatShading:false}, T = mats.team;
  let sd0 = 17; const rnd = () => (sd0 = sd0*16807 % 2147483647)/2147483647;
  const RR = 5.2, CY = 5.2, HG = RR*PI/2;
  const hullM = paint(0x1f2326,S), sailM = paint(0x23282b,S), walk = paint(0x17191b,S), red = paint(0x54302a,S), podM = paint(0x363c40,S), boot = paint(0x191b1d,S),
    dark = M(0x1f2224,S), grey = M(0x555c60,S), steel = M(0x3b4043,S), pale = M(0x757c7f,S), faded = M(0x92979a,S), glass = M(0x1c2c35,{roughness:.3}), bronze = M(0x6e5736,{roughness:.5,flatShading:false});
  const X0 = -53, X1 = 57.5, BL = 14.5, BX = X1-BL;
  const R = x => x > BX ? RR*Math.pow(Math.max(0,1-Math.pow((x-BX)/BL,2.1)),.52) : x > -20 ? RR : RR*(1-.76*Math.pow(Math.min(1,(-20-x)/33),1.65));
  const xm = u => u < .68 ? X0+(BX-X0)*u/.68 : BX+BL*Math.sin((u-.68)/.32*PI/2);
  // slab wrapped round the hull, angles in degrees (0 starboard, 90 top, 180 port)
  function skin(x0,x1,a0,a1,off,mat,nx=2,na=2,inn=.12,whole){
    const g = new THREE.BoxGeometry(1,1,1,nx,1,na), p = g.attributes.position, uv = g.attributes.uv, f = (a,x) => typeof a === 'function' ? a(x) : a;
    for(let i=0;i<p.count;i++){ const u = p.getX(i)+.5, x = whole ? xm(u) : x0+u*(x1-x0), w = p.getZ(i)+.5, d = f(a1,x)*(1-w)+f(a0,x)*w, a = d*D, r = Math.max(.01, R(x)+(p.getY(i) > 0 ? off : -inn));
      p.setXYZ(i, x, CY+r*Math.sin(a), r*Math.cos(a)); uv.setXY(i, x, (d > 90 ? 180-d : d)/90*HG); }
    g.computeVertexNormals(); return add(g, mat);
  }
  const cut = y => x => Math.asin(Math.max(-1,Math.min(1,(y-CY)/Math.max(.01,R(x)))))/D, port = f => x => 180-f(x);
  const both = (x0,x1,a0,a1,off,mat,nx,na,inn,wh) => { const F = a => typeof a === 'function' ? port(a) : 180-a; skin(x0,x1,a0,a1,off,mat,nx,na,inn,wh); skin(x0,x1,F(a1),F(a0),off,mat,nx,na,inn,wh); };
  // hull
  { const pr = [new THREE.Vector2(0,X0)]; for(let i=0;i<=80;i++){ const x = xm(i/80); pr.push(new THREE.Vector2(Math.max(.001,R(x)),x)); } const g = new THREE.LatheGeometry(pr, 48); g.rotateZ(-PI/2); const u = g.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i, u.getY(i)*110, u.getX(i)*33); add(g, red, 0, CY, 0); }
  const top = cut(7.95), low = cut(7.2);
  skin(0,0,top,port(top),.05,hullM,110,40,.5,1); both(0,0,low,top,.07,boot,110,2,.12,1);
  skin(-22,45.5,73,107,.09,walk,50,8);                                                       // non-skid walkway
  const Y = x => CY+R(x)+.09;
  for(const a of [73.2,106.2]) skin(-22,45.5,a,a+.7,.12,faded,40,1);                         // worn edge lines
  both(-24,45,47.5,52,.12,T,60,1);                                                          // thin team stripe
  // hull joints, dome joint, flank arrays, shutters, flood slots, draught marks
  for(const x of [-34,-20,-6,8,26,43]) skin(x,x+.14,top,port(top),.075,dark,1,30);
  skin(50.3,50.5,top,port(top),.09,grey,1,30);
  for(const x of [-16,-1,14]){ both(x,x+9,16.5,31,.11,dark,5,3); for(let i=0;i<4;i++) both(x+.15+i*2.22,x+2.2+i*2.22,17.5,30,.16,hullM,2,2); }
  for(const x of [41.5,46]) both(x,x+3.4,19,26,.1,steel,4,2), both(x+.15,x+3.25,20,25,.14,hullM,4,2);
  for(let i=0;i<16;i++) both(-19+i*1.05,-18.4+i*1.05,62,64.5,.1,dark,1,1);
  for(let i=0;i<9;i++) both(27+i*1.2,27.75+i*1.2,62,64.5,.1,dark,1,1);
  for(const x of [44,-27]) for(let i=0;i<7;i++) both(x,x+.35,q=>cut(5.9+i*.5)(q),q=>cut(6.12+i*.5)(q),.09,faded,1,1);
  // access plates on the casing, irregular
  for(let i=0;i<26;i++){ const x = -30+i*2.75+rnd(), a = [56,59,67][i%3]; both(x,x+.7+rnd()*.7,a,a+4,.085,dark,1,1); }
  const lie = (geo,m,x,y,z=0,g=root) => { const o = add(geo,m,x,y,z,g); o.rotation.z = PI/2; return o; };
  const cy = (r1,r2,h,m,x,y,z=0,s=20,g=root) => add(cyl(r1,r2,h,s),m,x,y,z,g);
  // missile tubes: forward one closed, after one open with six capped rounds
  const TX = [40.2,36.4], hinge = (g,x,y,z) => { for(const d of [-.45,.45]) add(box(.24,.28,.55,0),steel,x+d,y,z,g); };
  { const [x] = TX, y = Y(x); cy(1.5,1.56,.14,steel,x,y+.02); cy(1.36,1.38,.16,sailM,x,y+.06,0,28); cy(.22,.22,.12,steel,x,y+.12); hinge(root,x,y+.08,-1.45); for(let i=0;i<8;i++){ const a = i*PI/4; add(box(.16,.07,.16,0),dark,x+1.2*Math.cos(a),y+.15,1.2*Math.sin(a)); } }
  { const [,x] = TX, y = Y(x); cy(1.5,1.56,.22,steel,x,y+.04,0,28); cy(1.3,1.3,.06,dark,x,y+.14,0,28); const rg = add(new THREE.TorusGeometry(1.36,.07,6,32),pale,x,y+.16,0); rg.rotation.x = PI/2;
    for(let i=0;i<6;i++){ const a = i*PI/3, X = x+.8*Math.cos(a), Z = .8*Math.sin(a); cy(.38,.38,.12,steel,X,y+.2,Z,14); cy(.31,.31,.1,pale,X,y+.24,Z,16); cy(.1,.1,.06,dark,X,y+.3,Z,8); } cy(.2,.2,.14,steel,x,y+.2);
    const h = group(x,y+.18,-1.55); h.name = 'hatch_1'; h.rotation.x = -PI*.56; add(cyl(1.42,1.46,.2,28),sailM,0,.12,1.55,h); add(cyl(1.25,1.25,.08,28),grey,0,0,1.55,h); const r2 = add(new THREE.TorusGeometry(1.22,.06,6,28),dark,0,-.04,1.55,h); r2.rotation.x = PI/2;
    for(let i=0;i<3;i++) add(box(2.3,.08,.12,0),steel,0,-.06,1.55,h).rotation.y = i*PI/3; for(const d of [-.45,.45]) add(box(.22,.22,.6,0),steel,d,.05,.15,h); hinge(root,x,y+.12,-1.55); }
  // sail: smooth foil
  function foil(x0,x1,w,y0,y1,prof,mat,seg=40){ // prof: [height fraction, width scale, nose add]
    const g = new THREE.CylinderGeometry(1,1,1,seg,prof.length-1), p = g.attributes.position, uv = g.attributes.uv;
    for(let i=0;i<p.count;i++){ const a = Math.atan2(p.getZ(i),p.getX(i)), cen = Math.hypot(p.getX(i),p.getZ(i)) < .5, k = Math.round((p.getY(i)+.5)*(prof.length-1)), [h,ws,na] = prof[k], t = cen ? .45 : (1-Math.cos(a))/2, xa = x0-na*.4, xb = x1+na;
      const th = cen ? 0 : 2.38*Math.sqrt(t)*Math.pow(1-t,.8)*w*ws*Math.sign(Math.sin(a)); p.setXYZ(i, xb-t*(xb-xa), y0+h*(y1-y0), Math.abs(Math.sin(a)) < 1e-3 ? 0 : th); uv.setXY(i, p.getX(i), p.getY(i)); }
    g.computeVertexNormals(); return add(g, mat); }
  const SY = 10.2, ST = 15.5, SX0 = 9.6, SX1 = 20.4;
  foil(SX0,SX1,1.08,SY,ST,[[0,1.35,.5],[.05,1.14,.25],[.12,1.02,.06],[.5,1,0],[.93,.97,-.08],[.98,.92,-.18],[1,.82,-.32]],sailM);
  { const c = add(new THREE.SphereGeometry(1,20,10),sailM,20.6,10.3,0); c.scale.set(2.1,1.35,.62); }                  // cusp at the foot
  foil(SX0+1.1,SX1-3.4,.68,ST-.05,ST+.05,[[0,1,0],[1,1,0]],T);                                                    // team panel, sail roof
  foil(SX0+1.6,SX1-3.9,.5,ST,ST+.09,[[0,1,0],[1,1,0]],dark);
  add(box(1.5,.12,1.1,0),dark,18.2,ST,0); for(const z of [-.58,.58]) add(box(1.6,.2,.07,0),steel,18.2,ST+.06,z); { const w = add(box(.06,.5,1,0),glass,18.95,ST+.26,0); w.rotation.z = .35; }
  // sail sides
  const SEG = {0:'abcdef',2:'abged',8:'abcdefg'};
  const num = (str,h,mat,g,th) => { const w = h*.5, t = h*.13; [...str].forEach((c,i) => { const X = (i-(str.length-1)/2)*(w+t*2.8); for(const q of SEG[c]){ const v = 'bcef'.includes(q), x = 'bc'.includes(q) ? w/2 : 'ef'.includes(q) ? -w/2 : 0, y = {a:h/2,g:0,d:-h/2,b:h/4,c:-h/4,e:-h/4,f:h/4}[q]; add(box(v?t:w+t,v?h/2+t:t,th,0),mat,X+x,y,0,g); } }); };
  for(const s of [1,-1]){ const g = group(16.2,13.1,s*1.05); if(s < 0) g.rotation.y = PI; num('802',.7,faded,g,.12); add(box(3.2,.22,.14,0),T,0,1.35,-.02,g);
    add(box(.85,1.5,.1,0),steel,-2.2*s,-1.3,-.03,g); add(box(.72,1.36,.14,0),sailM,-2.2*s,-1.3,-.02,g); add(box(.07,.2,.18,0),dark,-1.95*s,-1.3,0,g);
    for(let i=0;i<9;i++) add(box(.42,.05,.16,0),steel,2.35*s,-2.3+i*.5,-.08,g); for(let i=0;i<4;i++) add(box(.7,.08,.14,0),dark,-1.2*s,-2.2+i*.16,0,g);
    for(let i=0;i<3;i++) add(box(.9,.35,.12,0),steel,(-2.6+i*1.9)*s,.62*(i%2)-.1-1.2*(i===1),-.05,g);
    add(new THREE.SphereGeometry(.11,8,6), M(s > 0 ? 0x2d6a48 : 0x7a2d27), 19.4,14.6,s*.72); }
  // masts, true thickness
  const mast = (x,z,h,r,m) => { cy(r*1.8,r*2,.16,steel,x,ST+.08,z,14); cy(r*1.35,r*1.35,h*.45,steel,x,ST+h*.225,z,14); cy(r,r,h,m,x,ST+h/2,z,14); return ST+h; };
  let y = mast(16.6,.2,3.7,.15,pale); add(box(.5,.62,.42,.06),dark,16.65,y+.2,.2); add(box(.05,.28,.24,0),glass,16.92,y+.25,.2); cy(.05,.05,.3,pale,16.55,y+.6,.2,6);
  y = mast(15.4,-.24,2.5,.15,pale); add(box(.5,.62,.42,.06),dark,15.45,y+.2,-.24); add(box(.05,.28,.24,0),glass,15.72,y+.25,-.24);
  y = mast(14.2,.16,1.7,.13,grey); { const r = group(14.2,y,.16); r.name = 'radar_1'; r.rotation.y = .6; add(cyl(.13,.16,.2,10),dark,0,.08,0,r); add(box(.18,.24,1.45,.03),pale,0,.28,0,r); }
  y = mast(13,-.12,1.9,.27,sailM); cy(.36,.3,.5,dark,13,y+.1,-.12,16); for(let i=0;i<3;i++) cy(.38,.38,.05,grey,13,y-.05+i*.15,-.12,16);
  y = mast(12,.1,2.2,.1,pale); add(new THREE.SphereGeometry(.24,12,8),faded,12,y+.1,.1); cy(.025,.035,2.2,grey,11.2,ST+1.1,0,6);
  // dry deck shelter
  const PX = 8, PY = Y(0)+2.05, PR = 1.6;
  { const L = [[0,8.0],[.7,7.85],[1.15,7.4],[1.36,6.7],[1.36,5.6],[1.2,5.5],[1.2,5.2],[PR,5],[PR,-4.2],[1.52,-4.2],[1.45,-4]].map(p => new THREE.Vector2(p[0],p[1])).reverse(), g = new THREE.LatheGeometry(L,32); g.rotateZ(-PI/2); const u = g.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i,u.getY(i)*12,u.getX(i)*10); podM.side = THREE.DoubleSide; add(g,podM,0,PY,0); }
  lie(cyl(1.5,1.5,.1,28),dark,-3.2,PY); for(const x of [4.7,2.6,.5,-1.6]) lie(cyl(PR+.06,PR+.06,.16,32),steel,x,PY); lie(cyl(PR+.07,PR+.07,.34,32),T,3.7,PY); lie(cyl(PR+.09,PR+.09,.24,32),steel,-4,PY);
  for(const x of [6.4,4.2,1.8,-.6,-3]) { add(box(.4,.75,2.3,.03),steel,x,PY-1.72,0); for(const s of [1,-1]){ const b = add(box(.22,1.2,.14,0),steel,x,PY-1.35,s*1.18); b.rotation.x = -s*.45; } }
  cy(.5,.55,.24,grey,6.6,PY+1.42,0,18); cy(.4,.4,.1,dark,6.6,PY+1.56,0,18); add(box(7.6,.08,.55,0),walk,.5,PY+PR+.02,0);
  for(const z of [-.42,.42]){ for(let i=0;i<7;i++) cy(.022,.022,.6,pale,-3+i*1.17,PY+PR+.25,z,5); for(const h of [.28,.55]) lie(cyl(.02,.02,7.05,5),pale,.5,PY+PR+h,z); }
  for(const s of [1,-1]){ for(let i=0;i<4;i++) lie(cyl(.14,.14,1.5,10),i%2 ? grey : pale,3.6-i*1.75,PY-.85,s*1.5); for(const h of [.15,.4]) lie(cyl(.045,.045,8.4,6),steel,.4,PY+h,s*(1.62-h*.12)); for(let i=0;i<6;i++) add(box(.12,.4,.1,0),dark,-3.4+i*1.5,PY+.27,s*1.57); }
  { const h = group(-4.15,PY,PR+.1); h.name = 'hatch_2';  lie(cyl(PR,PR,.2,32),podM,-.02,0,-PR-.05,h); lie(cyl(1.3,1.42,.16,32),grey,.12,0,-PR-.05,h); lie(cyl(.2,.2,.14,12),dark,.22,0,-PR-.05,h); for(const q of [-.6,.6]) add(box(.24,.3,.4,0),steel,0,q,-.05,h); }
  // flush hatches with worn rescue rings, bitts, capstans, vents
  const hat = (x,z=0) => { const y = Y(x); const r = add(new THREE.TorusGeometry(1.15,.05,5,36),faded,x,y+.02,z); r.rotation.x = PI/2; cy(.72,.76,.16,steel,x,y+.04,z,22); cy(.62,.62,.12,sailM,x,y+.1,z,22); add(box(.5,.06,.07,0),pale,x,y+.18,z); add(box(.24,.2,.4,0),steel,x-.72,y+.08,z); };
  hat(24); hat(-15.5); hat(30.5);
  { const x = 27.3, y = Y(x); add(box(3.2,.1,1.2,.02),steel,x,y+.02,0); add(box(3,.1,1.05,.02),sailM,x,y+.06,0); }                     // weapon loading hatch
  const bit = (x,z) => { const y = CY+Math.sqrt((R(x)+.09)**2-z*z); add(box(.95,.08,.36,0),steel,x,y,z); for(const d of [-.28,.28]){ cy(.1,.12,.34,grey,x+d,y+.18,z,10); cy(.14,.14,.05,pale,x+d,y+.36,z,10); } };
  for(const x of [43.6,32.8,22.6,-10.6,-20.6]) for(const z of [-1.3,1.3]) bit(x,z);
  for(const x of [42.4,-19.3]){ cy(.26,.34,.42,steel,x,Y(x)+.2,0,14); cy(.32,.32,.06,grey,x,Y(x)+.42,0,14); }
  for(let i=0;i<9;i++){ const x = [44.8,38.3,33.8,28.9,25.7,-12,-13.6,-17.6,-21.4][i]; add(box(.5,.06,.4,0),dark,x,Y(x)+.03,(i%3-1)*.7); cy(.09,.09,.09,pale,x+.5,Y(x)+.03,(i%2-.5)*1.4,8); }
  // light stanchions along the walkway
  const rail = (x0,x1,z,n) => { const y = CY+Math.sqrt((RR+.09)**2-z*z)-.04; for(let i=0;i<=n;i++) cy(.03,.035,1.05,pale,x0+(x1-x0)*i/n,y+.5,z,5); for(const h of [.55,1]) lie(cyl(.02,.02,x1-x0,5),pale,(x0+x1)/2,y+h,z); };
  for(const z of [-1.6,1.6]){ rail(9,33,z,14); rail(-16,-10,z,4); }
  // towed-array fairing on the port shoulder
  for(let i=0;i<11;i++) skin(-30+i*3.4,-26.65+i*3.4,118,121.5,.32,i%5 === 2 ? steel : hullM,2,2);
  for(let i=0;i<10;i++) skin(-26.7+i*3.4,-26.5+i*3.4,117.6,121.9,.38,steel,1,1);
  { const x = 45, y = Y(x); cy(.04,.05,1.6,pale,x,y+.75,0,6); add(new THREE.SphereGeometry(.11,8,6),mats.lamp,x,y+1.58,0); }
  // smooth tapering fins
  function fin(x0,x1,tx0,tx1,len,t,mat,par){ // root chord x0..x1 at 0, tip chord at len along +Y of par
    const g = new THREE.CylinderGeometry(1,1,1,24,6), p = g.attributes.position, uv = g.attributes.uv; for(let i=0;i<p.count;i++){ const h = p.getY(i)+.5, a = Math.atan2(p.getZ(i),p.getX(i)), c = Math.hypot(p.getX(i),p.getZ(i)) < .5, u = c ? .4 : (1-Math.cos(a))/2, A = x0+(tx0-x0)*h, B = x1+(tx1-x1)*h, th = c||Math.abs(Math.sin(a)) < 1e-3 ? 0 : 2.38*Math.sqrt(u)*Math.pow(1-u,.8)*t*(1-.35*h)*Math.sign(Math.sin(a)); p.setXYZ(i,B-u*(B-A),h*len,th); uv.setXY(i,p.getX(i),h*len); } g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  for(const s of [1,-1]){ const g = group(0,7.95,0); g.rotation.x = s*PI/2; fin(43.6,46.4,43.8,45.4,7.1,.17,sailM,g); }                      // bow planes
  const tail = a => { const g = group(0,CY,0); g.rotation.x = a; return g; };
  { const u = tail(0); fin(-51.6,-45,-51.4,-47.2,6.2,.36,sailM,u); add(box(.07,3.6,.76,0),dark,-49.4,3.6,0,u); add(box(1.9,.5,.66,0),T,-48.7,5.15,0,u); for(let i=0;i<8;i++) add(box(.3,.09,.7,0),faded,-48.1,2+i*.36,0,u); cy(.025,.03,.7,pale,-49.4,6.5,0,5,u); add(new THREE.SphereGeometry(.09,6,5),mats.lamp,-49.4,6.88,0,u);
    fin(-51.6,-45,-51.4,-47.2,5.1,.36,red,tail(PI)); }
  for(const s of [1,-1]){ fin(-51.6,-44.6,-51.4,-47.4,6.1,.34,red,tail(s*PI/2)); const e = group(0,CY,s*6.1); fin(-51.8,-47.2,-51.4,-48.4,1.7,.13,sailM,e); const d = group(0,CY,s*6.1); d.rotation.x = PI; fin(-51.8,-47.2,-51.4,-48.4,1.7,.13,red,d); }
  // pump-jet
  { const sh = new THREE.LatheGeometry([[2.05,-57.4],[2.5,-55.4],[2.62,-53.6],[2.5,-52.2],[2.3,-52.2],[2.35,-54],[2.2,-55.6],[1.95,-57.4],[2.05,-57.4]].map(p => new THREE.Vector2(p[0],p[1])),36); sh.rotateZ(-PI/2); add(sh,walk,0,CY,0); lie(cyl(.75,1.3,3,20),steel,-54,CY).rotation.z = -PI/2;
    const p = group(-55,CY,0); p.name = 'propeller_1'; add(new THREE.SphereGeometry(.7,16,10),bronze,-.4,0,0,p).scale.x = 2.4; for(let i=0;i<11;i++){ const b = group(0,0,0,p); b.rotation.x = i*PI*2/11; add(box(.09,1.5,.6,0),bronze,0,1.35,0,b).rotation.y = .7; }
    for(let i=0;i<9;i++){ const b = group(-52.9,CY,0); b.rotation.x = i*PI*2/9; add(box(.8,1.6,.08,0),steel,0,1.7,0,b); } }
}});
