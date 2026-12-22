registerVehicle({ id:'shop-mainstreet', name:'Main Street Block', nation:'United States', role:'Business · small-town storefront row with a corner clock tower', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats, team} = K, PI = Math.PI;
  // ---------- materials ----------
  const cream = paint(0xeee3c8), white = paint(0xf3f0e6), stone = paint(0xcfc4aa), slate = paint(0x3f454c), pad = paint(0xb9b2a2),
    iron = mats.steel, dark = mats.dark, glass = mats.glass, green = paint(0x24523c), red = paint(0xa8281f), gold = paint(0xe0a92e),
    warm = M(0xffd98a, {emissive:0x7a5010}), metal = paint(0xa9adab), lite = M(0x6fb0c4, {roughness:0.35}), wood = paint(0x6d4327), copper = paint(0x5d9c85);
  // ---------- cached geometry ----------
  const cache = {}, G = (k, f) => cache[k] || (cache[k] = f());
  const B = (w,h,d,b=0) => G('b'+[w,h,d,b].map(v=>v.toFixed(3)), () => b ? box(w,h,d,b) : new THREE.BoxGeometry(w,h,d));
  const C = (a,b,h,s=12) => G('c'+[a,b,h,s], () => cyl(a,b,h,s));
  const bx = (g,m,w,h,d,x,y,z,b=0) => add(B(w,h,d,b), m, x, y, z, g);           // centre placed
  const up = (g,m,w,h,d,x,y,z,b=0) => add(B(w,h,d,b), m, x, y+h/2, z, g);       // stands on y
  const ring = (ri,ro,d) => G('r'+[ri,ro,d], () => { const s = new THREE.Shape(); s.absarc(0,0,ro,0,PI,false); s.absarc(0,0,ri,PI,0,true);
    return new THREE.ExtrudeGeometry(s, {depth:d, bevelEnabled:false, curveSegments:10}); });
  const half = (r,d) => G('h'+[r,d], () => { const s = new THREE.Shape(); s.absarc(0,0,r,0,PI,false); return new THREE.ExtrudeGeometry(s, {depth:d, bevelEnabled:false, curveSegments:10}); });
  // wall frame: local x = right as seen from outside, y = up, z = out of the wall
  const face = (rot,x,z,y=0) => { const g = group(x,y,z); g.rotation.y = rot; return g; };
  const FX = PI/2, BX = -PI/2, FZ = 0, BZ = PI;

  // ---------- block lettering ----------
  const L = {A:[0,0,.5,1,.5,1,1,0,.22,.38,.78,.38],B:[0,0,0,1,0,1,.9,1,0,.5,.9,.5,0,0,.9,0,.95,0,.95,1],K:[0,0,0,1,0,.45,1,1,.25,.55,1,0],D:[0,0,0,1,0,1,.7,1,0,0,.7,0,.7,1,1,.7,1,.7,1,.3,1,.3,.7,0],
    E:[0,0,0,1,0,1,1,1,0,.5,.8,.5,0,0,1,0],H:[0,0,0,1,1,0,1,1,0,.5,1,.5],N:[0,0,0,1,0,1,1,0,1,0,1,1],O:[0,0,0,1,1,0,1,1,0,1,1,1,0,0,1,0],R:[0,0,0,1,0,1,1,1,1,1,1,.5,0,.5,1,.5,.4,.5,1,0],
    S:[0,1,1,1,0,.5,0,1,0,.5,1,.5,1,0,1,.5,0,0,1,0],T:[0,1,1,1,.5,0,.5,1],W:[0,1,.25,0,.25,0,.5,.7,.5,.7,.75,0,.75,0,1,1],Y:[0,1,.5,.5,1,1,.5,.5,.5,0,.5,.5]};
  function text(g, str, cx, y, h, m, z){
    const w = h*.66, st = w + h*.36, t = h*.19; let x = cx - (str.length*st - h*.36)/2;
    for(const ch of str){ const p = L[ch];
      for(let i=0;i<p.length;i+=4){ const [a,b,c,d] = [p[i]*w, p[i+1]*h, p[i+2]*w, p[i+3]*h], q = bx(g,m, Math.hypot(c-a,d-b)+t, t, .12, x+(a+c)/2, y+(b+d)/2, z); q.rotation.z = Math.atan2(d-b,c-a); }
      x += st; }
  }
  // ---------- windows, cornices, awnings, shopfronts ----------
  function win(g, x, y, w, h, trim, o={}){
    bx(g,glass, w,h,.08, x,y+h/2,.05);
    for(const s of [-1,1]) bx(g,trim, .16,h,.24, x+s*(w/2+.04),y+h/2,.1);
    up(g,trim, w+.6,.2,.42, x,y-.2,.2); bx(g,white, .07,h,.05, x,y+h/2,.11); bx(g,white, w,.1,.07, x,y+h*.5,.12);
    if(o.arch){ add(half(w/2,.08), glass, x,y+h,.01,g); add(ring(w/2-.04,w/2+.3,.26), trim, x,y+h,0,g); bx(g,trim, .28,.5,.42, x,y+h+w/2+.12,.2); bx(g,white, w,.09,.07, x,y+h,.12); }
    else if(o.hood){ up(g,trim, w+.5,.3,.3, x,y+h,.14); up(g,trim, w+.8,.16,.5, x,y+h+.3,.24); }
    else up(g,trim, w+.5,.36,.26, x,y+h,.12);
  }
  const row = (g,x0,x1,n,y,w,h,trim,o) => { for(let i=0;i<n;i++) win(g, x0+(x1-x0)*(n===1?.5:i/(n-1)), y, w, h, trim, o); };
  function cornice(g, x0, x1, y, m, o={}){
    const w = x1-x0, c = (x0+x1)/2, d = o.d||.9, n = Math.max(2, Math.round(w/(o.step||.8)));
    up(g,m, w,.25,.24, c,y-1.1,.1); up(g,o.band||m, w,.62,.14, c,y-.85,.06); up(g,m, w+.1,.26,d*.75, c,y-.1,d*.37); up(g,m, w+.2,.24,d, c,y+.16,d*.5);
    for(let i=0;i<n;i++) up(g,o.br||m, .2,.7,d*.55, x0+.25+(w-.5)*i/(n-1), y-.8, d*.27);
  }
  const wedge = (s,p,h) => G('w'+[s,p,h], () => { const q = new THREE.Shape([[0,0],[p,0],[p,.34],[0,h]].map(a => new THREE.Vector2(...a)));
    const e = new THREE.ExtrudeGeometry(q, {depth:s, bevelEnabled:false}); e.rotateY(-PI/2); e.translate(s/2,0,0); return e; });
  function awning(g, x, y, w, m1, m2, p=2.3, h=1.7){
    const n = Math.max(5, Math.round(w/.62)|1), s = w/n;
    for(let i=0;i<n;i++){ const X = x-w/2+s*(i+.5), m = i%2 ? m2 : m1; add(wedge(s,p,h), m, X, y, 0, g); const c = add(C(s/2,s/2,.09,10), m, X, y+.02, p-.05, g); c.rotation.x = PI/2; }
  }
  function lampArm(g, x, y){ const a = bx(g,iron, .07,.07,.85, x,y+.3,.4); a.scale.z = .85; a.rotation.x = -.25; bx(g,iron,.16,.16,.1,x,y+.2,.03); add(C(.08,.24,.22,8), iron, x,y+.3,.68,g); add(C(.15,.15,.06,8), mats.lamp, x,y+.17,.68,g); }
  function door(g, x, w, h, m){ up(g,m, w,h,.12, x,.3,.06); up(g,glass, w-.4,h-1.1,.06, x,1.1,.13); up(g,gold, .07,.5,.1, x+w/2-.12,1.2,.16); up(g,stone, w+.3,.14,.6, x,.3,.3); }
  function shop(g, w, word, m, a1, a2, side=1){   // full-width ground-floor shopfront under a sign and a striped awning
    for(const s of [-1,1]){ up(g,m, .5,5.6,.4, s*(w/2-.25),.3,.16,.04); up(g,m, .66,.4,.52, s*(w/2-.25),.3,.2); up(g,m, .66,.3,.56, s*(w/2-.25),5.6,.22); }
    const W = w-1, dx = side*(W/2-.7), gw = W-1.5, gx = -side*.75;
    up(g,m, gw,.7,.24, gx,.3,.1); up(g,glass, W,3.6,.08, 0,.9,.04); up(g,warm, gw-.2,.5,.05, gx,1.05,.07);
    for(let i=0;i<=3;i++) up(g,m, .12,2.9,.16, gx-gw/2+gw*i/3,1,.1);
    bx(g,m, W,.16,.2, 0,3.2,.1); for(let i=0;i<4;i++) up(g,m, .6,.36,.05, gx-gw/2+gw*(i+.5)/4,.46,.23);
    door(g, dx, 1.25, 2.75, m);
    up(g,m, w-.3,.25,.5, 0,4.45,.22); up(g,m, w-.7,1.15,.28, 0,4.7,.12); up(g,m, w,.22,.62, 0,5.85,.28);
    const th = Math.min(.68, (w-1.1)/(word.length*1.02-.36)); text(g, word, 0, 5.27-th/2, th, cream, .3);
    awning(g, 0, 3.0, w-.35, a1, a2, 2.5, 1.55);
  }
  // ---------- roof kit ----------
  function hvac(x,y,z,s=1,r=0){ const g = group(x,y,z); g.scale.setScalar(s); g.rotation.y = r;
    up(g,iron, 2.3,.2,1.5, 0,0,0); up(g,metal, 2.2,1.1,1.4, 0,.2,0,.05);
    for(const s of [-.52,.52]){ add(C(.42,.42,.14,14), dark, s,1.36,0,g); add(C(.1,.1,.2,8), metal, s,1.38,0,g); for(const r of [0,PI/2]) bx(g,metal, .76,.05,.09, s,1.45,0).rotation.y = r; }
    for(let i=0;i<4;i++) bx(g,iron, 1.9,.06,.06, 0,.42+i*.2,.71); }
  function skylight(x,y,z,w,d){ up(null||undefined,white, w,.45,d, x,y,z); up(undefined,lite, w-.24,.12,d-.24, x,y+.42,z); const n = Math.max(1,Math.round(w/1.1)-1); for(let i=0;i<n;i++) up(undefined,white, .1,.17,d-.1, x-w/2+w*(i+1)/(n+1),y+.42,z); up(undefined,white, w-.1,.17,.1, x,y+.42,z); }
  const vent = (x,y,z,h=.9) => { add(C(.13,.13,h,8), metal, x,y+h/2,z); add(C(.05,.27,.2,8), iron, x,y+h+.05,z); };
  function chimney(x,y,z,m,h=2.4){ up(undefined,m, 1.5,h,.95, x,y,z,.03); up(undefined,stone, 1.75,.22,1.2, x,y+h-.5,z); up(undefined,stone, 1.8,.25,1.25, x,y+h,z); for(const s of [-.38,.38]) add(C(.18,.22,.6,8), red, x+s,y+h+.5,z); }
  function hut(x,y,z,m,rm){ up(undefined,m, 3,2.5,2.2, x,y,z,.03); up(undefined,rm, 3.4,.22,2.6, x,y+2.5,z); up(undefined,green, .1,2,.95, x-1.52,y,z); up(undefined,stone, .14,.15,1.25, x-1.52,y+2.02,z); }
  // box volume with parapet, coping and coloured roof deck
  function block(x0,x1,z0,z1,H,m,roof,p=.9){
    const w = x1-x0, d = z1-z0, cx = (x0+x1)/2, cz = (z0+z1)/2;
    up(undefined,m, w,H-.25,d, cx,.25,cz,.03);
    for(const s of [-1,1]){ up(undefined,m, w,p,.35, cx,H-.02,cz+s*(d/2-.175)); up(undefined,stone, w+.1,.18,.5, cx,H+p-.02,cz+s*(d/2-.2)); up(undefined,m, .35,p,d-.7, cx+s*(w/2-.175),H-.02,cz); up(undefined,stone, .5,.18,d-.8, cx+s*(w/2-.2),H+p-.02,cz); }
    up(undefined,roof, w-.7,.12,d-.7, cx,H,cz);
    const n = Math.floor(w/3); for(let i=1;i<n;i++) up(undefined,iron, .07,.05,d-.8, x0+w*i/n,H+.1,cz);
  }
  // ---------- base ----------
  up(undefined,pad, 44,.3,32, 0,0,0,.03); up(undefined,stone, 3.3,.06,31.6, 20.2,.28,0);
  for(let i=0;i<16;i++) up(undefined,pad, 3.3,.03,.06, 20.2,.33,-15+i*2);
  up(undefined,paint(0x8f8a7e), .3,.1,31.8, 21.8,.28,0);

  // ---------- the five buildings (z from left to right as seen from behind the lot) ----------
  const F = 18, brickR = paint(0x9c3b27), brickO = paint(0xc9793f), brickB = paint(0x6b3a2c), pale = paint(0xe3c878), blueG = paint(0x9fb7ad);
  const rRust = paint(0x7f3a2b), rWhite = paint(0xe9e6db), rTan = paint(0xb99f70), rGrey = paint(0x767b7c), rGreen = paint(0x4d6b58);
  const Bd = [ // z0, z1, H, xBack of main, wing H, wall, roof, trim
    [-14.9,-9.3,15.2,-11,8.4,brickO,rGreen,cream], [-9.3,-3.9,11.6,-20,0,blueG,rWhite,white], [-3.9,1.7,16.4,-6,10,brickB,rTan,stone],
    [1.7,7.1,10.8,-15,6,pale,rRust,white], [7.1,14.6,13.6,-21,0,brickR,rGrey,cream]];
  Bd.forEach(([z0,z1,H,xb,wh,m,r]) => { block(xb,F,z0,z1,H,m,r); if(wh) block(-21,xb+.2,z0,z1,wh,m,r,.6); });
  const front = i => face(FX, F, (Bd[i][0]+Bd[i][1])/2), wd = i => Bd[i][1]-Bd[i][0];
  const quoins = (g,w,y0,y1,m) => { for(let y=y0,k=0;y<y1-.4;y+=.62,k++) for(const s of [-1,1]) up(g,m, k%2?.45:.75,.5,.14, s*(w/2-(k%2?.24:.39)),y,.06); };

  { // A: orange brick, arched windows, triangular pediment
    const g = front(0), w = wd(0); shop(g,w,'HARDWARE',green,gold,white,1); quoins(g,w,6.2,14,cream);
    row(g,-1.5,1.5,3,7,.95,1.9,cream,{arch:1}); row(g,-1.5,1.5,3,11,.95,1.8,cream,{arch:1}); up(g,cream, w,.25,.24, 0,10.25,.1);
    cornice(g,-w/2,w/2,15,cream,{d:1.1,band:team});
    extrude([[-w/2,15.35],[w/2,15.35],[0,18]], .7, brickO, 0, g, .02);
    for(const s of [-1,1]){ const r = bx(g,cream, 3.95,.3,1.2, s*1.42,16.78,.05); r.rotation.z = -s*.757+(s*.0); add(C(.05,.42,.9,8), cream, s*(w/2-.3),16.0,.2,g); add(new THREE.SphereGeometry(.3,10,8), cream, s*(w/2-.3),16.55,.2,g); }
    const c = add(C(.62,.62,.2,16), cream, 0,16.3,.4,g); c.rotation.x = PI/2; const c2 = add(C(.44,.44,.24,16), team, 0,16.3,.42,g); c2.rotation.x = PI/2;
  }
  { // B: pale green storefront with a big arched parapet
    const g = front(1), w = wd(1); shop(g,w,'BAKERY',red,red,white,-1);
    row(g,-1.55,1.55,2,7,1.7,2.4,white,{hood:1}); for(const s of [-1,0,1]) up(g,white, .4,4.6,.2, s*(w/2-.2),6.1,.08);
    cornice(g,-w/2,w/2,11.5,white,{d:.95,band:red});
    add(half(2.25,.6), blueG, 0,11.8,-.3,g); add(ring(2.2,2.62,.95), white, 0,11.8,-.4,g); add(ring(1.35,1.5,.1), white, 0,11.8,.28,g);
    for(let i=1;i<6;i++){ const a = i/6*PI, r = bx(g,white, .7,.12,.1, Math.cos(a)*1.85,11.8+Math.sin(a)*1.85,.33); r.rotation.z = a; } add(half(.62,.12), gold, 0,11.85,.28,g);
    for(const s of [-1,1]){ up(g,white, .55,1.3,.7, s*(w/2-.3),11.8,.05,.03); add(new THREE.SphereGeometry(.34,10,8), white, s*(w/2-.3),13.3,.05,g); }
  }
  { // C: tall brown brick with a slate mansard and dormers
    const g = front(2), w = wd(2); shop(g,w,'BOOKS',team,team,white,1);
    for(const [y,h] of [[6.9,2],[10.3,1.9]]) row(g,-1.6,1.6,3,y,1,h,stone,{hood:1}); up(g,stone, w,.25,.24, 0,9.75,.1);
    for(const s of [-1,1]) up(g,brickB, .45,7.4,.2, s*(w/2-.23),6.1,.08);
    cornice(g,-w/2,w/2,14,stone,{d:1.1});
    // mansard sits in front of and over the top storey
    const zc = -1.1, sl = [[.9,14.4],[.1,17.9],[-3.4,17.9],[-3.4,14.4]].map(p => new THREE.Vector2(...p));
    const mg = new THREE.ExtrudeGeometry(new THREE.Shape(sl), {depth:w-.1, bevelEnabled:false}); mg.rotateY(-PI/2); mg.translate((w-.1)/2,0,0); add(mg, slate, 0,0,0,g);
    for(let k=1;k<7;k++) bx(g,iron, w-.1,.05,.08, 0,14.4+k*.5,.9-k*.5*.229+.01); 
    for(let i=0;i<9;i++) for(let k=0;k<6;k++) bx(g,iron, .05,.46,.06, -2.5+i*.62+(k%2)*.3,14.68+k*.5,.9-(k*.5+.28)*.229+.02).rotation.x = -.225;
    for(const s of [-1.35,1.35]){ up(g,white, 1.5,2,1.2, s,14.7,.45); up(g,glass, .95,1.4,.08, s,15,1.06); bx(g,white, .07,1.4,.06, s,15.7,1.12); bx(g,white, .95,.07,.06, s,15.7,1.12); up(g,white, 1.3,.12,.3, s,14.86,1.1);
      extrude([[s-.95,16.65],[s+.95,16.65],[s,17.4]], 1.5, team, .5, g, .02); }
    up(g,stone, w+.1,.25,.5, 0,17.85,0); up(g,stone, w+.1,.25,.4, 0,17.85,-3.3); for(let i=0;i<13;i++){ up(g,iron, .06,.6,.06, -2.6+i*5.2/12,18.05,0); } bx(g,iron, 5.3,.07,.07, 0,18.6,0); bx(g,iron, 5.3,.06,.06, 0,18.3,0);
  }
  { // D: yellow stucco with stepped parapet
    const g = front(3), w = wd(3); shop(g,w,'TOYS',red,red,gold,-1);
    row(g,-1.5,1.5,3,6.9,.95,2.1,white,{}); cornice(g,-w/2,w/2,10.6,white,{d:.6,band:red,step:.6});
    [[w,.8],[3.8,1.6],[2.1,2.5]].forEach(([a,h]) => { up(g,pale, a,h,.6, 0,10.95,-.1); up(g,white, a+.2,.2,.85, 0,10.95+h,-.1); });
    const s = add(C(.6,.6,.2,8), red, 0,12.3,.26,g); s.rotation.x = PI/2; for(let i=0;i<4;i++) bx(g,gold, .95,.13,.1, 0,12.3,.38).rotation.z = i*PI/4;
  }
  // E: corner bank, long street side
  { const g = face(FX,F,8.4), w = 2.5;
    win(g,0,6.9,1.05,1.9,cream,{arch:1}); win(g,0,10,1.05,1.5,cream,{hood:1}); up(g,cream, w,.25,.24, 0,9.65,.1); up(g,cream, w,.4,.34, 0,5.7,.16); up(g,team, w,.5,.16, 0,5.15,.1); up(g,stone, w,1,.2, 0,.3,.08);
    up(g,glass, 1.7,2.3,.08, 0,1.4,.04); for(const k of [-.85,0,.85]) up(g,green, .13,2.4,.18, k,1.35,.1); up(g,green, 1.9,.2,.24, 0,1.25,.1); awning(g,0,3.3,2.3,team,white,1.8,1.5);
    cornice(g,-1.25,1.25,13.4,cream,{d:1,band:team});
    const s = face(FZ,0,14.6);
    for(let i=0;i<11;i++){ const x = -19.4+i*3.2; row(s,x,x,1,6.9,1.2,1.9,cream,{arch:1}); row(s,x,x,1,10,1.2,1.5,cream,{hood:1}); }
    for(let i=0;i<=11;i++){ const x = Math.min(-21+i*3.2+.05,14.3); up(s,brickR, .5,12.1,.22, x,.3,.1); up(s,cream, .66,.5,.34, x,.3,.16); up(s,cream, .62,.25,.34, x,5.5,.16); }
    up(s,cream, 35.2,.25,.24, -3.4,9.65,.1); up(s,cream, 35.2,.4,.34, -3.4,5.7,.16); up(s,team, 35.2,.5,.16, -3.4,5.15,.1);
    cornice(s,-21,14.3,13.4,cream,{d:1,band:team,step:.9});
    for(let i=0;i<11;i++){ const x = -19.4+i*3.2; if(i%4===3){ door(s,x,1.3,2.8,green); up(s,cream, 1.7,.3,.4, x,3.1,.2); lampArm(s,x,3.5); }
      else { up(s,green, 2.3,.65,.2, x,.3,.08); up(s,glass, 2.2,2.9,.08, x,.95,.04); for(const k of [-1.1,-.37,.37,1.1]) up(s,green, .1,2.9,.16, x+k,.95,.1); bx(s,green, 2.3,.12,.18, x,3.05,.1); awning(s,x,3.05,2.55,team,white,1.25,1.4); } }
  }
  { // corner clock tower, square clock stage turned to face the street corner
    const X = 16.5, Z = 12.35, t = group(X,0,Z), oc = (r1,r2,h,y,m) => { const o = add(cyl(r1*1.055,r2*1.055,h,8).rotateY(PI/8), m, 0,y+h/2,0,t); return o; };
    oc(2.8,2.8,15.6,.25,brickR); oc(2.98,3.05,1,.25,stone); oc(3.02,3.02,.3,5.7,cream); oc(2.98,2.98,.25,9.65,cream); oc(2.95,2.95,.55,5.12,team); oc(3.1,2.85,.5,13.3,cream); oc(2.9,2.9,.6,12.6,team); oc(3.1,2.8,.7,15.3,cream);
    const ap = 2.954*Math.cos(PI/8);
    for(const a of [0,1,2]){ const f = group(0,0,0,t); f.rotation.y = a*PI/4; const o = group(0,0,ap,f);
      win(o,0,6.8,1,1.9,cream,{arch:1}); win(o,0,10.3,1,1.5,cream,{hood:1});
      if(a===1){ door(o,0,1.5,3,green); up(o,cream, 2.1,.35,.7, 0,3.4,.35); extrude([[-1.1,3.75],[1.1,3.75],[0,4.5]],.6,cream,.3,o,.02); for(const s of [-.95,.95]) add(C(.13,.16,3.1,8), cream, s,1.85,.45,o); up(o,cream, 2.35,1.1,.3, 0,4.6,.25); up(o,team, 2.15,.9,.32, 0,4.7,.28); text(o,'BANK',0,4.88,.54,cream,.46); }
      else { up(o,glass, 1.4,2.6,.08, 0,1.4,.04); for(const s of [-.7,0,.7]) up(o,green, .12,2.7,.16, s,1.35,.1); up(o,green, 1.6,.2,.24, 0,4,.1); up(o,green, 1.6,.2,.24, 0,1.25,.1); } }
    const q = group(0,16,0,t); q.rotation.y = PI/4;
    up(q,cream, 4.7,.35,4.7, 0,0,0); up(q,brickR, 4.2,4.5,4.2, 0,.3,0,.03); up(q,cream, 4.75,.3,4.75, 0,4.75,0); up(q,cream, 5.05,.25,5.05, 0,5.0,0);
    for(const a of [-1,1]) for(const b of [-1,1]){ up(q,cream, .6,4.45,.6, a*2.02,.33,b*2.02); }
    const face12 = mats.lamp;
    for(let k=0;k<4;k++){ const f = group(0,2.55,0,q); f.rotation.y = k*PI/2; const c = group(0,0,2.1,f), disc = (r,d,m) => { const o = add(C(r,r,d,28), m, 0,0,d/2,c); o.rotation.x = PI/2; };
      disc(1.95,.16,dark); disc(1.88,.22,gold); disc(1.68,.28,face12);
      for(let i=0;i<12;i++){ const a = i*PI/6, b = bx(c,dark, i%3?.11:.2,i%3?.28:.42,.08, Math.sin(a)*1.38,Math.cos(a)*1.38,.3); b.rotation.z = -a; }
      const hr = bx(c,dark, .22,.95,.08, -.36,.24,.33); hr.rotation.z = .98; const mn = bx(c,dark, .16,1.35,.08, .46,.3,.37); mn.rotation.z = -1.0; add(C(.16,.16,.2,10), gold, 0,0,.34,c).rotation.x = PI/2; }
    const roof = add(new THREE.ConeGeometry(3.55,4.2,4), team, 0,16+5.24+2.1,0,t);
    for(let k=0;k<4;k++){ const a = PI/4+k*PI/2, l = Math.hypot(3.55,4.2), r = group(0,0,0,q); r.rotation.y = a; const m = bx(r,white, .16,l,.16, 0,7.34,1.775); m.rotation.x = -Math.atan2(3.55,4.2); }
    add(C(.1,.24,.5,8), gold, 0,9.5,0,q); add(new THREE.SphereGeometry(.26,10,8), gold, 0,9.8,0,q); add(C(.02,.06,.7,6), gold, 0,10.2,0,q);
  }
  { // left street side of building A
    const s = face(BZ,0,-14.9);
    for(let i=0;i<9;i++){ const x = -16.2+i*3.2; row(s,x,x,1,11,1.1,1.8,cream,{arch:1}); if(i>4||i<1) row(s,x,x,1,7,1.1,1.9,cream,{arch:1}); up(s,glass, 1.5,1.5,.08, x,2.6,.04); for(const k of [-.8,0,.8]) up(s,cream, .14,1.5,.18, x+k,2.6,.08); up(s,cream, 2,.2,.4, x,2.4,.18); up(s,cream, 2,.3,.24, x,4.1,.1); }
    up(s,cream, 11.4,2.7,.1, -8.3,6.7,.16); up(s,red, 11,2.3,.14, -8.3,6.9,.18); text(s,'HARDWARE',-8.3,7.35,1.3,cream,.28);
    for(let i=0;i<=9;i++) up(s,brickO, .45,13.55,.18, -17.75+i*3.2-(i===9?.1:0),.3,.08);
    cornice(s,-18,11,15,cream,{d:.8,band:team,step:.9}); up(s,cream, 29,.25,.22, -3.5,10.3,.1); up(s,team, 38.9,.5,.2, 1.5,5.25,.09); up(s,cream, 38.9,.2,.26, 1.5,5.75,.12);
    for(let i=0;i<3;i++){ const x = 12.6+i*3.1; win(s,x,2.6,1.2,1.7,cream,{}); } cornice(s,11,21,8.3,cream,{d:.5,step:.9});
  }
  // ---------- rear ----------
  Bd.forEach(([z0,z1,H,xb,wh,m,r,tr],i) => { const x = wh ? -21 : xb, g = face(BX,x,(z0+z1)/2), w = z1-z0, top = wh||H;
    door(g,-w/4,1.2,2.5,i%2?red:green); up(g,tr, 1.6,.25,.3, -w/4,2.85,.14); up(g,metal, 2.1,2.7,.12, w/5,.3,.05); for(let k=0;k<6;k++) up(g,iron, 2.1,.05,.07, w/5,.7+k*.4,.1); up(g,tr, 2.5,.25,.3, w/5,3.05,.14); lampArm(g,-w/4,3.2);
    for(let y=4.2;y+2.2<top;y+=3.2) row(g,-w/4,w/4,2,y,1,1.6,tr,{});
    if(wh) { const u = face(BX,xb,(z0+z1)/2); for(let y=wh+1.3;y+2.2<H;y+=3) row(u,-w/4,w/4,2,y,1,1.6,tr,{}); }
    up(g,team, w-.3,.35,.14, 0,top-.75,.06);
    add(C(.09,.09,top-.4,8), iron, w/2-.35,top/2+.05,.12,g); up(g,iron, .45,.4,.35, w/2-.35,top-.5,.17); });
  { // fire escape on the brown building's rear wing and a ladder on the bank
    const g = face(BX,-21,-1.1); for(const y of [3.9,7.1]){ bx(g,iron, 4.2,.1,.95, 0,y,.48); for(let i=0;i<9;i++) up(g,iron, .05,.95,.05, -2.05+i*.51,y,.92); bx(g,iron, 4.2,.07,.07, 0,y+.95,.92); for(const s of [-1,1]){ bx(g,iron, .06,.07,.9, s*2.05,y+.95,.48); up(g,iron,.05,.95,.05,s*2.05,y,.6);} }
    for(const s of [-.17,.17]) bx(g,iron, .08,3.9,.08, .1+s*0,5.5,.45+s*2).rotation.z = .6; for(let i=0;i<9;i++) bx(g,iron, .34,.05,.75, 1.05-i*.24,4.1+i*.37,.45);
    const l = face(BX,-21,13.9); for(const s of [-.25,.25]) up(l,iron, .07,14.4,.07, s,.3,.25); for(let i=0;i<36;i++) up(l,iron, .5,.05,.05, 0,.6+i*.39,.25); for(let i=0;i<5;i++) bx(l,iron, .6,.06,.3, 0,1.5+i*2.9,.13);
  }
  // ---------- roofs ----------
  const Y = Bd.map(b => b[2]+.12), Zc = Bd.map(b => (b[0]+b[1])/2);
  hut(-7,Y[0],Zc[0]-.8,brickO,rGreen); skylight(5,Y[0],Zc[0],5,2.4); hvac(-1.6,Y[0],Zc[0]); hvac(11.5,Y[0],Zc[0],.9,PI/2); chimney(14.3,Y[0],-10,brickO,2.6); chimney(-4,Y[0],-10,brickO,2.4);
  skylight(8.5,Y[1],Zc[1],6,2.6); skylight(-10,Y[1],Zc[1],6,2.6); hvac(0,Y[1],Zc[1]+.4,1.1); hvac(-4.4,Y[1],Zc[1]+.4,1.1); hut(-16.6,Y[1],Zc[1],blueG,rRust); 
  hut(-2.7,Y[2],Zc[2],brickB,slate); hvac(3.3,Y[2],Zc[2],1.05); hvac(9.6,Y[2],Zc[2]+.8,.95); hvac(9.6,Y[2],Zc[2]-1.1,.95); chimney(6.7,Y[2],1.05,brickB,2.6); chimney(12.8,Y[2],-3.25,brickB,2.6);
  skylight(6,Y[3],Zc[3],7,2.7); hvac(-1.5,Y[3],Zc[3],1.05); hvac(-5.2,Y[3],Zc[3],1.05); hut(-11.6,Y[3],Zc[3],pale,rRust); hvac(13.2,Y[3],Zc[3],.95,PI/2);
  for(const x of [-15.5,-9,4.6]) skylight(x,Y[4],Zc[4],4.6,3.2); hvac(-3.8,Y[4],Zc[4]+1.5,1.15); hvac(-3.8,Y[4],Zc[4]-1.4,1.15); hvac(-.2,Y[4],Zc[4]+1.5,1.15); hvac(-.2,Y[4],Zc[4]-1.4,1.15); chimney(10,Y[4],7.8,brickR,2.8); chimney(-12.3,Y[4],7.8,brickR,2.6); hut(-19+.2,Y[4],12.6,brickR,rRust);
  skylight(-16,8.52,Zc[0],5,2.4); hvac(-12.9,8.52,Zc[0],.9,PI/2); skylight(-11,10.12,Zc[2],5,2.4); hvac(-16.4,10.12,Zc[2],1.05); hvac(-18,6.12,Zc[3],1);
  Bd.forEach((b,i) => { for(let k=0;k<5;k++) vent(b[3]+2+k*(F-b[3]-6)/4+.6, Y[i], (k%2?b[0]+.9:b[1]-.9), .7+.2*(k%3)); });
}});
