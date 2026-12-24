// Astute class attack submarine with a dry deck shelter. 1 unit = 1 m, true proportions: 97 m long, 11.3 m beam.
registerVehicle({ id:'uk-astute', nation:'United Kingdom', name:'Astute-type Submarine', role:'Nuclear attack submarine with dry-deck shelter', naval:true, draft:9.5,
build(K){
  const { THREE, add, box, cyl, group, mats, paint, M, root } = K, PI = Math.PI, D = PI/180, S = {flatShading:false}, T = mats.team;
  let sd0 = 23; const rnd = () => (sd0 = sd0*16807 % 2147483647)/2147483647;
  const RR = 5.65, CY = 5.65, HG = RR*PI/2;
  const hullM = paint(0x24282a,S), hull2 = paint(0x202426,S), sailM = paint(0x272b2e,S), walk = paint(0x1a1c1e,S), red = paint(0x4a2c27,S), podM = paint(0x3a4043,S), boot = paint(0x1a1c1d,S),
    dark = M(0x1c1f21,S), grey = M(0x555c60,S), steel = M(0x3b4043,S), pale = M(0x70777a,S), faded = M(0x858c8f,S), glass = M(0x1c2c35,{roughness:.3}), bronze = M(0x6e5736,{roughness:.5,flatShading:false});
  const X0 = -44, X1 = 48, BL = 17, BX = X1-BL, cl = v => Math.max(0,Math.min(1,v)), sm = v => { v = cl(v); return v*v*(3-2*v); };
  const R = x => x > BX ? RR*Math.pow(Math.max(0,1-Math.pow((x-BX)/BL,2.15)),.54) : x > -13 ? RR : RR*(1-.74*Math.pow(Math.min(1,(-13-x)/31),1.6));
  const xm = u => u < .66 ? X0+(BX-X0)*u/.66 : BX+BL*Math.sin((u-.66)/.34*PI/2);
  // section: round below, broad flat-topped casing with soft shoulders above
  const cs = x => sm((x+37)/15)*sm((46-x)/13), up = x => R(x)+.5*cs(x), ex = x => 2+.95*cs(x);
  const pt = (x,a,o=0) => { const s = Math.sin(a*D), c = Math.cos(a*D), k = 2/ex(x), r = Math.max(.01,R(x)+o); return s > 0 ? [x, CY+(up(x)+o)*Math.pow(s,k), r*Math.sign(c)*Math.pow(Math.abs(c),s > .001 ? 1+(k-1)*Math.min(1,s*3) : 1)] : [x, CY+r*s, r*c]; };
  const patch = (x0,x1,a0,a1,off,mat,nx,na,inn,whole) => {
    const g = new THREE.BoxGeometry(1,1,1,nx,1,na), p = g.attributes.position, uv = g.attributes.uv, f = (a,x) => typeof a === 'function' ? a(x) : a;
    for(let i=0;i<p.count;i++){ const u = p.getX(i)+.5, x = whole ? xm(u) : x0+u*(x1-x0), w = p.getZ(i)+.5, d = f(a1,x)*(1-w)+f(a0,x)*w; p.setXYZ(i, ...pt(x,d,p.getY(i) > 0 ? off : -inn)); uv.setXY(i, x, (d > 90 ? 180-d : d)/90*HG); }
    g.computeVertexNormals(); return add(g, mat); };
  const skin = (x0,x1,a0,a1,off,mat,nx=2,na=2,inn=.12,wh) => patch(x0,x1,a0,a1,off,mat,nx,na,inn,wh);
  const cut = y => x => { const h = y-CY, q = Math.max(-1,Math.min(1,h/Math.max(.01,h > 0 ? up(x) : R(x)))); return Math.asin(q > 0 ? Math.pow(q,ex(x)/2) : q)/D; }, port = f => x => 180-f(x);
  const both = (x0,x1,a0,a1,off,mat,nx,na,inn,wh) => { const F = a => typeof a === 'function' ? port(a) : 180-a; skin(x0,x1,a0,a1,off,mat,nx,na,inn,wh); skin(x0,x1,F(a1),F(a0),off,mat,nx,na,inn,wh); };
  const yz = (x,z) => { let lo = 5, hi = 90; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(x,m)[2] > Math.abs(z) ? lo = m : hi = m; } return pt(x,lo)[1]+.09; };
  // hull
  { const N = 90, W = 56, P = [], I = [], uv = []; for(let i=0;i<=N;i++) for(let j=0;j<=W;j++){ const x = xm(i/N), a = -90+j*360/W, q = pt(x,a); P.push(...q); uv.push(x, j*.6); if(i < N && j < W){ const a0 = i*(W+1)+j, b0 = a0+W+1; I.push(a0,a0+1,b0+1,a0,b0+1,b0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(I); g.computeVertexNormals(); add(g,red); }
  const WL = 9.5, top = cut(WL+.25), low = cut(WL-.6), Y = x => CY+up(x)+.09;
  skin(0,0,top,port(top),.05,hullM,110,44,.5,1); both(0,0,low,top,.07,boot,110,2,.12,1);
  skin(-24,38,72,108,.09,walk,50,8);
  for(const a of [72.2,107.2]) skin(-24,38,a,a+.6,.115,grey,40,1);
  both(-24,33.5,53,57,.12,T,60,1);
  // soft seams of the rubber coating, joints, casing edge line
  for(let i=0;i<13;i++){ const x = -30+i*5.6; skin(x,x+.09,top,port(top),.07,hull2,1,34); }
  both(-28,36,44,44.5,.075,hull2,40,1); both(-28,36,65,65.5,.075,hull2,40,1);
  skin(41.4,41.55,top,port(top),.09,dark,1,30);
  // flank arrays, closed torpedo shutters, flood slots, draught marks, access plates
  for(const x of [-14,0,14]){ both(x,x+10,4,17,.11,dark,5,3); for(let i=0;i<4;i++) both(x+.15+i*2.47,x+2.45+i*2.47,5,16,.16,hull2,2,2); }
  for(const a of [-8,2,12]) both(38.4,40.6,a,a+6,.09,steel,4,2), both(38.55,40.45,a+.7,a+5.3,.13,red,4,2);
  for(let i=0;i<18;i++) both(-21+i*1.05,-20.4+i*1.05,61,63.2,.1,dark,1,1);
  for(let i=0;i<10;i++) both(18+i*1.2,18.75+i*1.2,61,63.2,.1,dark,1,1);
  for(const x of [35.6,-25]) for(let i=0;i<6;i++) both(x,x+.2,q=>cut(8+i*.45)(q),q=>cut(8.14+i*.45)(q),.1,pale,1,1);
  for(let i=0;i<24;i++){ const x = -28+i*2.65+rnd(), a = [47.5,59,67][i%3]; both(x,x+.6+rnd()*.8,a,a+3.4,.085,dark,1,1); }
  const lie = (geo,m,x,y,z=0,g=root) => { const o = add(geo,m,x,y,z,g); o.rotation.z = PI/2; return o; };
  const cy = (r1,r2,h,m,x,y,z=0,s=20,g=root) => add(cyl(r1,r2,h,s),m,x,y,z,g);
  function foil(x0,x1,w,y0,y1,prof,mat,seg=40){ // prof: [height fraction, width scale, nose add]
    const g = new THREE.CylinderGeometry(1,1,1,seg,prof.length-1), p = g.attributes.position, uv = g.attributes.uv;
    for(let i=0;i<p.count;i++){ const a = Math.atan2(p.getZ(i),p.getX(i)), cen = Math.hypot(p.getX(i),p.getZ(i)) < .5, k = Math.round((p.getY(i)+.5)*(prof.length-1)), [h,ws,na] = prof[k], t = cen ? .45 : (1-Math.cos(a))/2, xa = x0-na*.4, xb = x1+na;
      const th = cen ? 0 : 2.38*Math.sqrt(t)*Math.pow(1-t,.8)*w*ws*Math.sign(Math.sin(a)); p.setXYZ(i, xb-t*(xb-xa), y0+h*(y1-y0), Math.abs(Math.sin(a)) < 1e-3 ? 0 : th); uv.setXY(i, p.getX(i), p.getY(i)); }
    g.computeVertexNormals(); return add(g, mat); }
  const SY = 11.3, ST = 17.6, SX0 = 1.4, SX1 = 14.6;
  foil(SX0,SX1,1.35,SY,ST,[[0,1.32,1.5],[.05,1.15,1],[.13,1.04,.6],[.5,1,0],[.92,.94,-.55],[.975,.88,-.72],[1,.77,-.95]],sailM,48);
  foil(SX0+1,SX1-4.2,.8,ST-.05,ST+.05,[[0,1,0],[1,1,0]],T);
  foil(SX0+1.6,SX1-4.8,.6,ST,ST+.09,[[0,1,0],[1,1,0]],dark);
  // cockpit well with screen, closed mast covers
  add(box(1.6,.12,1.2,0),dark,11.6,ST,0); for(const z of [-.64,.64]) add(box(1.7,.22,.07,0),steel,11.6,ST+.06,z); { const w = add(box(.06,.5,1.1,0),glass,12.4,ST+.26,0); w.rotation.z = .35; }
  for(const [x,w,d] of [[8.2,1.1,.5],[4.4,1.2,.5],[3.2,.6,.4]]) add(box(w,.07,d,.02),steel,x,ST+.1,0);
  // sail sides: door, rungs, grilles, side lights, seams
  const zs = (x,y) => { const h = (y-SY)/(ST-SY), t = cl((SX1-x)/(SX1-SX0)); return 2.38*Math.sqrt(t)*Math.pow(1-t,.8)*1.35*(1.02-.08*h); };
  const on = (x,y,s,w,h,th,m,o=0) => { const e = .3, b = add(box(w,h,th,0),m,x,y,s*(zs(x,y)+o)); b.rotation.y = -Math.atan2(s*(zs(x+e,y)-zs(x-e,y)),2*e); return b; };
  for(const s of [1,-1]){
    on(4.6,13,s,.9,1.6,.1,steel); on(4.6,13,s,.76,1.44,.16,sailM); on(4.9,13,s,.07,.2,.24,dark);
    for(let i=0;i<14;i++) on(3.6,12.1+i*.38,s,.42,.05,.2,steel,.03); for(let i=0;i<9;i++) on(12.4,13+i*.45,s,.38,.05,.2,steel,.03);
    for(let i=0;i<4;i++) on(8,12.3+i*.16,s,.9,.08,.12,dark,.01); for(const [x,y] of [[6.6,14.4],[9.6,13.6],[10.8,15.4]]){ on(x,y,s,.95,.4,.08,steel,-.01); on(x,y,s,.85,.3,.12,sailM,-.01); }
    for(const x of [6,8.8,11.4]) on(x,14.7,s,.06,5.2,.07,hull2,-.01); for(const y of [13.8,16]) for(let i=0;i<4;i++) on(4.4+i*2.1,y,s,2.1,.05,.09,hull2,-.02);
    on(7.4,16.75,s,3.6,.2,.1,T,.01); add(new THREE.SphereGeometry(.11,8,6), M(s > 0 ? 0x2d6a48 : 0x7a2d27),12.6,16.7,s*(zs(12.6,16.7)-.02)); }
  // two thin optronic masts up, a low radar and a whip aerial
  const mast = (x,z,h,r,m) => { cy(r*1.8,r*2,.16,steel,x,ST+.08,z,14); cy(r*1.35,r*1.35,h*.45,steel,x,ST+h*.225,z,14); cy(r,r,h,m,x,ST+h/2,z,14); return ST+h; };
  let y = mast(9.9,.24,3.4,.15,pale); { const g = group(9.9,y,.24); g.name = 'periscope_1'; add(box(.5,.62,.42,.06),dark,.05,.2,0,g); add(box(.05,.28,.24,0),glass,.32,.25,0,g); cy(.05,.05,.3,pale,-.05,.6,0,6,g); }
  y = mast(8.9,-.26,2.2,.15,pale); { const g = group(8.9,y,-.26); g.name = 'periscope_2'; add(box(.5,.62,.42,.06),dark,.05,.2,0,g); add(box(.05,.28,.24,0),glass,.32,.25,0,g); }
  y = mast(7.2,.1,1.2,.12,grey); { const r = group(7.2,y,.1); r.name = 'radar_1'; r.rotation.y = .6; add(cyl(.13,.16,.2,10),dark,0,.08,0,r); add(box(.18,.24,1.3,.03),pale,0,.28,0,r); }
  cy(.36,.4,.5,sailM,6,ST+.25,0,18); cy(.4,.4,.06,grey,6,ST+.52,0,18); cy(.025,.035,2.4,grey,2.7,ST+1.2,0,6);
  { const pre = new Set(root.children);
  // dry deck shelter
  const PY = Y(-6)+1.84, PR = 1.6, DG = root;
  { const L = [[0,8.0],[.7,7.85],[1.15,7.4],[1.36,6.7],[1.36,5.6],[1.2,5.5],[1.2,5.2],[PR,5],[PR,-4.2],[1.52,-4.2],[1.45,-4]].map(p => new THREE.Vector2(p[0],p[1])).reverse(), g = new THREE.LatheGeometry(L,32); g.rotateZ(-PI/2); const u = g.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i,u.getY(i)*12,u.getX(i)*10); podM.side = THREE.DoubleSide; add(g,podM,0,PY,0); }
  lie(cyl(1.5,1.5,.1,28),dark,-3.2,PY); for(const x of [4.7,2.6,.5,-1.6]) lie(cyl(PR+.06,PR+.06,.16,32),steel,x,PY); lie(cyl(PR+.07,PR+.07,.34,32),T,3.7,PY); lie(cyl(PR+.09,PR+.09,.24,32),steel,-4,PY);
  for(const x of [6.4,4.2,1.8,-.6,-3]) { add(box(.4,.75,2.3,.03),steel,x,PY-1.72,0); for(const s of [1,-1]){ const b = add(box(.22,1.2,.14,0),steel,x,PY-1.35,s*1.18); b.rotation.x = -s*.45; } }
  cy(.5,.55,.24,grey,6.6,PY+1.42,0,18); cy(.4,.4,.1,dark,6.6,PY+1.56,0,18); add(box(7.6,.08,.55,0),walk,.5,PY+PR+.02,0);
  for(const z of [-.42,.42]){ for(let i=0;i<7;i++) cy(.022,.022,.6,pale,-3+i*1.17,PY+PR+.25,z,5); for(const h of [.28,.55]) lie(cyl(.02,.02,7.05,5),pale,.5,PY+PR+h,z); }
  for(const s of [1,-1]){ for(let i=0;i<4;i++) lie(cyl(.14,.14,1.5,10),i%2 ? grey : pale,3.6-i*1.75,PY-.85,s*1.5); for(const h of [.15,.4]) lie(cyl(.045,.045,8.4,6),steel,.4,PY+h,s*(1.62-h*.12)); for(let i=0;i<6;i++) add(box(.12,.4,.1,0),dark,-3.4+i*1.5,PY+.27,s*1.57); }
  { const h = group(-4.15,PY,PR+.1,DG); h.name = 'hatch_2';  lie(cyl(PR,PR,.2,32),podM,-.02,0,-PR-.05,h); lie(cyl(1.3,1.42,.16,32),grey,.12,0,-PR-.05,h); lie(cyl(.2,.2,.14,12),dark,.22,0,-PR-.05,h); for(const q of [-.6,.6]) add(box(.24,.3,.4,0),steel,0,q,-.05,h); }
    root.children.filter(o => !pre.has(o)).forEach(o => o.position.x -= 7.4); }
  // flush hatches, loading hatch, bitts, capstans, vents
  const hat = x => { const y = Y(x); const r = add(new THREE.TorusGeometry(1.1,.04,5,36),grey,x,y+.02,0); r.rotation.x = PI/2; cy(.7,.74,.16,steel,x,y+.04,0,22); cy(.6,.6,.12,sailM,x,y+.1,0,22); add(box(.5,.06,.07,0),pale,x,y+.18,0); add(box(.24,.2,.4,0),steel,x-.7,y+.08,0); };
  hat(18.6); hat(-15.4); hat(30.6);
  { const x = 25, y = Y(x); add(box(3.2,.1,1.2,.02),steel,x,y+.02,0); add(box(3,.1,1.05,.02),sailM,x,y+.06,0); for(const d of [-1,1]) add(box(.3,.1,.2,0),steel,x+d,y+.12,.5); }
  const bit = (x,z) => { const y = yz(x,z); add(box(.95,.1,.36,0),steel,x,y,z); for(const d of [-.28,.28]){ cy(.1,.12,.34,grey,x+d,y+.18,z,10); cy(.14,.14,.05,pale,x+d,y+.36,z,10); } };
  for(const x of [35.4,28,21.4,-13.2,-22]) for(const z of [-1.7,1.7]) bit(x,z);
  for(const x of [33.6,-20]){ cy(.26,.34,.42,steel,x,Y(x)+.2,0,14); cy(.32,.32,.06,grey,x,Y(x)+.42,0,14); }
  [36.6,32,28.4,22,20.6,-12.6,-17.6,-21.2,-23].forEach((x,i) => { add(box(.5,.1,.4,0),dark,x,Y(x)+.02,(i%3-1)*.7); cy(.09,.09,.14,pale,x+.5,Y(x)+.02,(i%2-.5)*1.4,8); });
  const rail = (x0,x1,z,n) => { const y = yz((x0+x1)/2,z)-.06; for(let i=0;i<=n;i++) cy(.03,.035,1.1,pale,x0+(x1-x0)*i/n,y+.5,z,5); for(const h of [.55,1]) lie(cyl(.02,.02,x1-x0,5),pale,(x0+x1)/2,y+h,z); };
  for(const z of [-2,2]) rail(16,27,z,8);
  // towed-array fairing on the port shoulder
  for(let i=0;i<9;i++) skin(-29+i*3.4,-25.65+i*3.4,113.5,116.5,.3,i%5 === 2 ? steel : hullM,2,2);
  { const x = 36.8, y = Y(x); cy(.04,.05,1.6,pale,x,y+.7,0,6); add(new THREE.SphereGeometry(.1,8,6),mats.lamp,x,y+1.53,0); }
  // intercept sonar blister on the bow
  { const o = add(new THREE.SphereGeometry(1,18,10),hullM,39,Y(39)-.25,0); o.scale.set(1.5,.75,.7); }
  function fin(x0,x1,tx0,tx1,len,t,mat,par){ // root chord x0..x1 at 0, tip chord at len along +Y of par
    const g = new THREE.CylinderGeometry(1,1,1,24,6), p = g.attributes.position, uv = g.attributes.uv; for(let i=0;i<p.count;i++){ const h = p.getY(i)+.5, a = Math.atan2(p.getZ(i),p.getX(i)), c = Math.hypot(p.getX(i),p.getZ(i)) < .5, u = c ? .4 : (1-Math.cos(a))/2, A = x0+(tx0-x0)*h, B = x1+(tx1-x1)*h, th = c||Math.abs(Math.sin(a)) < 1e-3 ? 0 : 2.38*Math.sqrt(u)*Math.pow(1-u,.8)*t*(1-.35*h)*Math.sign(Math.sin(a)); p.setXYZ(i,B-u*(B-A),h*len,th); uv.setXY(i,p.getX(i),h*len); } g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  for(const s of [1,-1]){ const g = group(29.4,10,0); g.name = s > 0 ? 'plane_1' : 'plane_2'; g.rotation.x = s*PI/2; fin(-1.5,1.5,-1,.7,7.3,.17,sailM,g); }
  const tail = a => { const g = group(0,CY,0); g.rotation.x = a; return g; };
  { const u = tail(0); fin(-42.4,-35.6,-42.2,-38,7.3,.38,sailM,u); add(box(.07,4,.8,0),dark,-40.2,4.6,0,u); add(box(1.8,.5,.7,0),T,-39.6,6.2,0,u); for(let i=0;i<7;i++) add(box(.3,.08,.74,0),grey,-38.9,4+i*.3,0,u); cy(.025,.03,.8,pale,-40.2,7.6,0,5,u); add(new THREE.SphereGeometry(.09,6,5),mats.lamp,-40.2,8.02,0,u);
    fin(-42.4,-35.6,-42.2,-38,5.6,.36,red,tail(PI)); }
  for(const s of [1,-1]) fin(-42.4,-35.4,-42.2,-38.4,6.4,.34,red,tail(s*PI/2));
  // pump-jet
  { const sh = new THREE.LatheGeometry([[2.05,-48.9],[2.45,-47],[2.6,-45],[2.5,-43.3],[2.3,-43.3],[2.35,-45.2],[2.2,-47],[1.95,-48.9],[2.05,-48.9]].map(p => new THREE.Vector2(p[0],p[1])),36); sh.rotateZ(-PI/2); add(sh,walk,0,CY,0); lie(cyl(.75,1.45,3,20),steel,-45.3,CY).rotation.z = -PI/2;
    const p = group(-46.4,CY,0); p.name = 'propeller_1'; add(new THREE.SphereGeometry(.7,16,10),bronze,-.4,0,0,p).scale.x = 2.4; for(let i=0;i<11;i++){ const b = group(0,0,0,p); b.rotation.x = i*PI*2/11; add(box(.09,1.5,.6,0),bronze,0,1.35,0,b).rotation.y = .7; }
    for(let i=0;i<9;i++){ const b = group(-44.1,CY,0); b.rotation.x = i*PI*2/9; add(box(.8,1.6,.08,0),steel,0,1.7,0,b); } }
}});
