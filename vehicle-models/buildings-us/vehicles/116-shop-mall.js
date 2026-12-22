registerVehicle({ id:'shop-mall', name:'Shopping Mall', nation:'United States', role:'Business · enclosed mall with glass vault, dome and two department stores', build(K){
  const {THREE, box, cyl, extrude, group, paint, M, mats, team, root} = K, PI = Math.PI;
  const add = (g,m,x,y,z,p) => K.add(g,m,x,y,z,p||root);
  // ---------- materials ----------
  const cream = paint(0xeee4cc), white = paint(0xf4f2ea), sand = paint(0xd9bf92), terra = paint(0xc07a52), stone = paint(0xc3b8a0), padM = paint(0xbab4a6),
    iron = mats.steel, dark = mats.dark, glass = mats.glass, metal = paint(0xa9adab), roofW = paint(0xe6e4da), roofG = paint(0x8d9291), roofT = paint(0xb7a37c),
    g1 = M(0x58b4c6,{roughness:.3}), g2 = M(0x7fd0dc,{roughness:.3}), g3 = M(0x3f94ab,{roughness:.3}), warm = M(0xffd98a,{emissive:0x7a5010}), lite = M(0x6fb0c4,{roughness:.35}), gold = paint(0xe0a92e), coral = paint(0xd2543a), teal = paint(0x2b8a82), yellow = paint(0xe8b23a);
  const pane = i => [g1,g2,g1,g3][((i*7919)>>2)%4];
  // ---------- cached geometry ----------
  const cache = {}, G = (k,f) => cache[k] || (cache[k] = f());
  const B = (w,h,d,b=0) => G('b'+[w,h,d,b].map(v=>v.toFixed(3)), () => b ? box(w,h,d,b) : new THREE.BoxGeometry(w,h,d));
  const C = (a,b,h,s=12) => G('c'+[a,b,h,s], () => cyl(a,b,h,s));
  const bx = (g,m,w,h,d,x,y,z,b=0) => add(B(w,h,d,b), m, x, y, z, g);
  const up = (g,m,w,h,d,x,y,z,b=0) => add(B(w,h,d,b), m, x, y+h/2, z, g);
  const ring = (ri,ro,d,n=24) => G('r'+[ri,ro,d], () => { const s = new THREE.Shape(); s.absarc(0,0,ro,0,PI,false); s.absarc(0,0,ri,PI,0,true); return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:n}); });
  const half = (r,d) => G('h'+[r,d], () => { const s = new THREE.Shape(); s.absarc(0,0,r,0,PI,false); return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:24}); });
  const face = (rot,x,z,y=0) => { const g = group(x,y,z); g.rotation.y = rot; return g; };   // local x right, y up, z out of wall
  const FX = PI/2, BX = -PI/2, FZ = 0, BZ = PI;
  // ---------- lettering ----------
  const L = {M:[0,0,0,1,0,1,.5,.4,.5,.4,1,1,1,0,1,1],A:[0,0,.5,1,.5,1,1,0,.22,.36,.78,.36],L:[0,0,0,1,0,0,1,0],H:[0,0,0,1,1,0,1,1,0,.5,1,.5],O:[0,0,0,1,1,0,1,1,0,1,1,1,0,0,1,0],E:[0,0,0,1,0,1,1,1,0,.5,.8,.5,0,0,1,0],
    S:[0,1,1,1,0,.5,0,1,0,.5,1,.5,1,0,1,.5,0,0,1,0],T:[0,1,1,1,.5,0,.5,1],Y:[0,1,.5,.5,1,1,.5,.5,.5,0,.5,.5]};
  function text(g, str, cx, y, h, m, z, dp=.2){
    const w = h*.72, st = w+h*.38, t = h*.2; let x = cx-(str.length*st-h*.38)/2;
    for(const ch of str){ const p = L[ch]; for(let i=0;i<p.length;i+=4){ const [a,b,c,d] = [p[i]*w,p[i+1]*h,p[i+2]*w,p[i+3]*h], q = bx(g,m, Math.hypot(c-a,d-b)+t,t,dp, x+(a+c)/2,y+(b+d)/2,z); q.rotation.z = Math.atan2(d-b,c-a); } x += st; }
  }
  // ---------- parts ----------
  function hvac(x,y,z,s=1,r=0){ const g = group(x,y,z); g.scale.setScalar(s); g.rotation.y = r;
    up(g,iron, 3.1,.2,1.6, 0,0,0); up(g,metal, 3,1.2,1.5, 0,.2,0,.05); up(g,metal, .9,.8,1, 1.9,.0,0);
    for(const s of [-.8,.8]){ add(C(.55,.55,.16,14), dark, s,1.47,0,g); add(C(.13,.13,.22,8), metal, s,1.5,0,g); for(const r of [0,PI/2]) bx(g,metal, 1,.05,.1, s,1.57,0).rotation.y = r; }
    for(const q of [-1,1]) for(let i=0;i<4;i++) bx(g,iron, 2.6,.07,.06, 0,.45+i*.23,q*.76); }
  function skylight(x,y,z,w,d){ up(0,white, w,.45,d, x,y,z); up(0,lite, w-.24,.12,d-.24, x,y+.42,z); up(0,white, .1,.17,d-.1, x,y+.42,z); up(0,white, w-.1,.17,.1, x,y+.42,z); }
  const vent = (x,y,z,h=.9) => { add(C(.15,.15,h,8), metal, x,y+h/2,z); add(C(.05,.3,.22,8), iron, x,y+h+.05,z); };
  function block(x0,x1,z0,z1,H,m,roof,cop,p=1){
    const w = x1-x0, d = z1-z0, cx = (x0+x1)/2, cz = (z0+z1)/2;
    up(0,m, w,H-.25,d, cx,.25,cz,.03);
    for(const s of [-1,1]){ up(0,m, w,p,.4, cx,H-.02,cz+s*(d/2-.2)); up(0,cop, w+.14,.24,.62, cx,H+p-.02,cz+s*(d/2-.24)); up(0,m, .4,p,d-.8, cx+s*(w/2-.2),H-.02,cz); up(0,cop, .62,.24,d-.9, cx+s*(w/2-.24),H+p-.02,cz); }
    up(0,roof, w-.8,.12,d-.8, cx,H,cz);
    const n = Math.floor(w/2.6); for(let i=1;i<n;i++) up(0,iron, .06,.045,d-.9, x0+w*i/n,H+.1,cz);
  }
  const wedge = (s,p,h) => G('w'+[s,p,h], () => { const q = new THREE.Shape([[0,0],[p,0],[p,.34],[0,h]].map(a => new THREE.Vector2(...a))), e = new THREE.ExtrudeGeometry(q,{depth:s,bevelEnabled:false}); e.rotateY(-PI/2); e.translate(s/2,0,0); return e; });
  const awning = (g,x,y,w,m,p=1.3,h=1.2) => { const n = Math.max(5,Math.round(w/.6)|1), s = w/n; for(let i=0;i<n;i++) add(wedge(s,p,h), i%2?white:m, x-w/2+s*(i+.5),y,0,g); };
  // glazed shop bay: two storeys, awning, upper window band
  function bay(g, x, w, c, dr){
    up(g,stone, w,.55,.2, x,.3,.08); up(g,glass, w-.3,2.9,.08, x,.85,.04); up(g,warm, w-.5,.4,.05, x,1.0,.08);
    for(let i=0;i<=3;i++) up(g,white, .12,2.95,.17, x-(w-.3)/2+(w-.3)*i/3,.85,.1); bx(g,white, w-.2,.13,.19, x,2.95,.1);
    if(dr){ up(g,white, 2.2,2.6,.1, x,.3,.16); for(const s of [-.52,.52]){ up(g,glass, .84,2.2,.06, x+s,.5,.22); up(g,gold, .06,.6,.08, x+s*.25,1.2,.27); } }
    awning(g,x,3.1,w-.2,c); up(g,c, w-.2,.7,.2, x,4.45,.08);
    up(g,glass, w-.5,1.7,.08, x,5.75,.04); for(let i=0;i<=4;i++) up(g,white, .1,1.8,.17, x-(w-.5)/2+(w-.5)*i/4,5.7,.09); up(g,white, w-.2,.2,.34, x,5.55,.16); up(g,white, w-.2,.22,.3, x,7.45,.14);
  }
  // blank department-store wall: panel joints, pilasters, team band, base and cornice
  function blank(g, w, H, m, acc){
    const n = Math.round(w/3); up(g,stone, w,1.1,.18, 0,.3,.07);
    for(let i=1;i<n;i++) up(g,acc, .07,H-3.6,.08, -w/2+w*i/n,1.4,.02);
    for(let k=1;k<4;k++) bx(g,acc, w-.1,.07,.08, 0,1.4+(H-3.6)*k/4,.02);
    for(const s of [-1,1]) up(g,m, 1.1,H,.36, s*(w/2-.55),.3,.14,.03);
    up(g,team, w-.2,1.1,.42, 0,H-2.2,.16,.03); up(g,white, w,.18,.52, 0,H-2.42,.2); up(g,white, w,.18,.52, 0,H-1.1,.2); up(g,white, w+.3,.35,.55, 0,H+.72,.2);
    for(let i=0;i<n;i++){ const x = -w/2+w*(i+.5)/n; up(g,iron, .3,.22,.3, x,1.75,.14); up(g,mats.lamp, .22,.08,.22, x,1.97,.16); }
  }
  // ---------- pad ----------
  up(0,padM, 44,.3,32, 0,0,0,.03); for(let i=0;i<16;i++) up(0,stone, 1.9,.05,.08, 21,.28,-15+i*2); for(let i=0;i<21;i++) for(const s of [-1,1]) up(0,stone, .08,.05,.7, -20+i*2,.28,s*15.6);

  // ---------- massing: spine along X, dome at the middle, stores on opposite corners, low shops on the other two ----------
  const SW = 5, SH = 10.6, lo = 8.3, HA = 14.6, HB = 13, zi = SW-.05, zo = 15;
  block(-21,18.9,-SW,SW,SH-.6,cream,roofW,white,.6);
  block(-21,-4.5,zi,zo,HA,terra,roofT,white);         // store A, rear right
  block(2.5,19.6,-zo,-zi,HB,sand,roofG,white);        // store B, front left
  block(-4.6,19.2,zi,zo-.6,lo,cream,roofW,team,.8);     // shops, front right
  block(-21,2.6,-zo+.6,-zi,lo,cream,roofW,team,.8);     // shops, rear left

  // ---------- barrel vault ----------
  const R = 4.55, vy = SH+.35, x0 = -20.6, x1 = 18.4, NB = 26, bw = (x1-x0)/NB, NS = 9, ribG = ring(R-.05,R+.16,.2);
  for(const s of [-1,1]) up(0,white, x1-x0+.5,.75,.55, (x0+x1)/2,SH-.35,s*R);
  const dx = -1.2;                                    // dome centre
  const seg = 2*R*Math.sin(PI/NS/2);
  for(let i=0;i<=NB;i++){ const X = x0+i*bw; if(Math.abs(X-dx)<6) continue; add(ribG, white, X-.1,vy,0).rotation.y = PI/2; }
  for(let i=0;i<NB;i++){ const X = x0+(i+.5)*bw; if(Math.abs(X-dx)<5.2) continue; for(let k=0;k<NS;k++){ const a = (k+.5)/NS*PI, p = bx(0,pane(i*13+k*5+3), bw,.12,seg+.02, X,vy+Math.sin(a)*R*.985,Math.cos(a)*R*.985); p.rotation.x = PI/2-a; } }
  for(let k=0;k<=NS;k++){ const a = k/NS*PI; for(const [p,q] of [[x0,dx-5.4],[dx+5.4,x1]]){ const b = bx(0,white, q-p,.13,.13, (p+q)/2,vy+Math.sin(a)*(R+.04),Math.cos(a)*(R+.04)); b.rotation.x = -a; } }
  // rear glazed gable of the vault
  { const g = face(BX,-20.75,0); add(half(R,.12), g1, 0,vy,0,g); add(ring(R-.3,R+.3,.5), white, 0,vy,-.1,g); for(let i=1;i<6;i++){ const a = i*PI/6, b = bx(g,white, R,.12,.12, Math.cos(a)*R/2,vy+Math.sin(a)*R/2,.16); b.rotation.z = a; } add(ring(1.4,1.55,.12), white, 0,vy,.12,g); }

  // ---------- dome ----------
  { const d = group(dx,0,0), DR = 6.5, y0 = 11.2, dH = 13.8, oct = (r1,r2,h,y,m,s=16) => add(cyl(r1,r2,h,s).rotateY(PI/s), m, 0,y+h/2,0,d);
    oct(7,7,dH-y0+1.8,y0-1.8,cream); oct(7.3,7.1,.4,dH-.35,white); oct(7.12,7.12,.75,y0+1.25-.0,team); oct(7.25,7.05,.3,y0-.0,white);
    for(let i=0;i<16;i++){ const f = group(0,0,0,d); f.rotation.y = i*PI/8; up(f,glass, 1.9,.85,.1, 0,y0+.36,6.87); up(f,white, .22,1.9,.3, 1.36,y0+.1,6.86); up(f,white, .1,.85,.16, 0,y0+.36,6.9); }
    const NA = 20, bands = 5, sy = 1.02, a0 = 0;
    for(let b=0;b<bands;b++) for(let i=0;i<NA;i++){ const t0 = PI/2*(1-(b+1)/bands)+(b===bands-1?.12:0), t1 = PI/2/bands*(b===bands-1?.62:1), geo = G('dome'+b, () => new THREE.SphereGeometry(DR,1,1,0,2*PI/NA,t0,t1)); const m = add(geo, pane(i*5+b*11+1), 0,dH,0,d); m.rotation.y = i*2*PI/NA; m.scale.y = sy; }
    const arc = G('arc', () => new THREE.TorusGeometry(DR+.02,.11,4,14,PI/2-.1)); for(let i=0;i<NA;i++){ const m = add(arc, i%5===0?team:white, 0,dH,0,d); m.rotation.y = i*2*PI/NA; if(i%5===0) m.scale.set(1.012,1.012,2.6); }
    for(let b=0;b<bands;b++){ const a = PI/2*b/bands; const m = add(new THREE.TorusGeometry(Math.cos(a)*(DR+.03),.1,4,40), white, 0,dH+Math.sin(a)*DR*sy+.02,0,d); m.rotation.x = PI/2; }
    const ty = dH+DR-.25; oct(1.25,1.45,.5,ty,white); oct(.95,.95,1.1,ty+.45,lite,8); for(let i=0;i<8;i++) up(d,white, .14,1.15,.14, Math.cos(i*PI/4)*.98,ty+.45,Math.sin(i*PI/4)*.98); oct(1.3,1.3,.18,ty+1.55,white,8); add(new THREE.ConeGeometry(1.35,1.3,8), team, 0,ty+2.35,0,d); add(new THREE.SphereGeometry(.2,10,8), gold, 0,ty+3.05,0,d); }

  // ---------- grand entrance arch ----------
  { const g = face(FX,18.6,0), ar = 5.3, ay = 9.6;
    add(half(ar,.3), g3, 0,ay,1.0,g); up(g,g3, ar*2,ay-.3,.3, 0,.3,1.15);
    const lg = (ri,ro,z,dp,m) => { add(ring(ri,ro,dp), m, 0,ay,z,g); for(const s of [-1,1]) up(g,m, ro-ri,ay-.25,dp, s*(ri+ro)/2,.3,z+dp/2); };
    lg(ar-.1,ar+1.45,-1.6,3.9,cream); lg(ar+.25,ar+1.1,-1.75,4.35,team); lg(ar-.15,ar+.12,0,2.55,white); 
    for(const s of [-1,1]){ up(g,stone, 1.9,1.1,4.3, s*(ar+.68),.3,.4,.04); }
    for(let i=1;i<8;i++){ const a = i*PI/8, b = bx(g,white, ar-1.6,.16,.2, Math.cos(a)*(ar+1.6)/2,ay+Math.sin(a)*(ar+1.6)/2,1.4); b.rotation.z = a; }
    add(ring(1.5,1.75,.22), white, 0,ay,1.28,g); add(ring(3.35,3.5,.18), white, 0,ay,1.28,g); add(half(1.5,.12), gold, 0,ay,1.28,g);
    up(g,white, ar*2,.35,.45, 0,ay-.2,1.3); for(let i=-4;i<=4;i++) up(g,white, .15,ay-.6,.22, i*1.15,.3,1.36); for(const y of [5.15]) up(g,white, ar*2,.15,.2, 0,y,1.4);
    // sign board and canopy
    up(g,team, 9.2,3,.4, 0,6,1.65,.03); up(g,white, 9.5,.2,.55, 0,5.85,1.65); up(g,white, 9.5,.2,.55, 0,8.95,1.65); text(g,'MALL',0,6.5,1.95,white,1.95,.3);
    up(g,white, 9.6,.4,1.9, 0,4.0,2.3,.03); up(g,team, 9.7,.22,1.98, 0,4.09,2.3); up(g,mats.lamp, 9,.08,1.2, 0,3.95,2.3); 
    for(let i=0;i<4;i++){ const x = -3.45+i*2.3; up(g,white, 2.1,3,.16, x,.3,1.42); for(const s of [-.49,.49]){ up(g,glass, .86,2.55,.08, x+s,.5,1.52); up(g,gold, .07,.8,.1, x+s*.25,1.2,1.6); } } for(const x of [-4.4,4.4]) add(C(.16,.16,3.8,10), white, x,2.15,3,g);
  }

  // ---------- department stores ----------
  { const s = face(FZ,-12.75,15); blank(s,16.5,HA,terra,sand); text(s,'HOME',0,6.2,2.6,white,.16,.34);
    const r = face(BX,-21,10); blank(r,10,HA,terra,sand); const f = face(FX,-4.5,10); up(f,team, 9.8,1.1,.42, 0,HA-2.2,.16,.03); up(f,white, 10,.18,.52, 0,HA-2.42,.2); up(f,white, 10,.18,.52, 0,HA-1.1,.2); up(f,white, 10.3,.35,.55, 0,HA+.72,.2); bx(f,sand, 9.9,.07,.08, 0,10.6,.02); for(let i=1;i<4;i++) up(f,sand, .07,3.4,.08, -5+i*2.5,8.9,.02);
    up(s,white, 5.2,3.7,.3, 0,.3,.14); for(const x of [-1.8,-.6,.6,1.8]){ up(s,glass, 1.05,2.7,.08, x,.4,.31); up(s,gold, .06,.7,.08, x+.35,1.2,.37); } up(s,team, 5.8,.5,.95, 0,3.7,.45,.03);
    const q = face(BZ,11.05,-15); blank(q,17.1,HB,sand,terra); text(q,'STYLE',0,5.4,2.4,coral,.16,.34); up(q,white, 5.2,3.7,.3, 0,.3,.14); for(const x of [-1.8,-.6,.6,1.8]){ up(q,glass, 1.05,2.7,.08, x,.4,.31); up(q,gold, .06,.7,.08, x+.35,1.2,.37); } up(q,team, 5.8,.5,.95, 0,3.7,.45,.03);
    const p = face(FX,19.6,-11.2); blank(p,7.6,HB,sand,terra); for(let i=0;i<2;i++){ const x = i?1.7:-1.7; up(p,white, 2.9,3.8,.22, x,1.4,.1); up(p,glass, 2.5,3.4,.08, x,1.6,.2); bx(p,white,.1,3.4,.1,x,3.3,.24); up(p,coral, 3,.4,.9, x,5.2,.44); } add(half(1.5,.2), coral, 0,7,.05,p); add(half(1.1,.3), white, 0,7,.05,p);
    const u = face(BX,2.5,-10); up(u,team, 9.8,1.1,.42, 0,HB-2.2,.16,.03); up(u,white, 10,.18,.52, 0,HB-2.42,.2); up(u,white, 10,.18,.52, 0,HB-1.1,.2); up(u,white, 10.3,.35,.55, 0,HB+.72,.2);
    // loading docks at the back of store A
    for(const x of [-2.6,1.1]){ up(r,white, 3.2,3.9,.24, x,.3,.12); up(r,metal, 2.7,3.4,.1, x,.4,.24); for(let k=0;k<7;k++) up(r,iron, 2.7,.05,.06, x,.8+k*.42,.3); for(const s of [-1,1]) up(r,dark, .3,.8,.35, x+s*1.2,.3,.35); up(r,team, 3.4,.3,.8, x,4.25,.4); } up(r,teal, 1,2.4,.12, 3.55,.3,.36);
  }
  // ---------- shop wings ----------
  const cols = [coral,teal,yellow,team];
  { const s = face(FZ,7.3,zo-.6); for(let i=0;i<5;i++) bay(s,-9.5+i*4.76,4.1,cols[i%4],i%2===1); for(let i=0;i<=5;i++) up(s,sand, .6,8.5,.42, -11.88+.3+i*4.632,.3,.18,.03); up(s,team, 23.7,.5,.24, 0,8.0,.1);
    const f = face(FX,19.2,10.85); for(let i=0;i<2;i++) bay(f,-1.72+i*3.4,2.9,cols[(i+1)%4],i===0); for(let i=0;i<3;i++) up(f,sand, .55,8.5,.42, -3.25+i*3.25,.3,.18,.03); up(f,team, 7,.5,.24, 0,8.0,.1);
    const b = face(BZ,-9.2,-zo+.6); for(let i=0;i<5;i++) bay(b,-9.4+i*4.7,4.05,cols[(i+2)%4],i%2===0); for(let i=0;i<=5;i++) up(b,sand, .6,8.5,.42, -11.75+.3+i*4.58,.3,.18,.03); up(b,team, 23.5,.5,.24, 0,8.0,.1);
    const k = face(BX,-21,-9.7); for(let i=0;i<=3;i++) up(k,sand, .5,8.5,.36, -4.4+i*2.95,.3,.14,.03); up(k,team, 9.2,.5,.24, 0,8.0,.1); for(let i=0;i<3;i++){ const x = -2.95+i*2.95; up(k,glass, 1.7,1.7,.08, x,5.4,.04); for(const s of [-.85,0,.85]) up(k,white, .12,1.8,.16, x+s,5.35,.08); up(k,white, 2,.18,.3, x,5.25,.14); up(k,white, 2,.2,.26, x,7.1,.12); if(i!==1){ up(k,metal, 2.1,3,.12, x,.3,.05); for(let j=0;j<6;j++) up(k,iron, 2.1,.05,.07, x,.7+j*.43,.1); } else { up(k,teal, 1.2,2.4,.12, x,.3,.05); up(k,white, 1.7,.2,.6, x,2.85,.28); } }
    const m = face(BX,-21,0); up(m,glass, 7,6,.08, 0,.3,.04); for(let i=0;i<=6;i++) up(m,white, .14,6.1,.18, -3.5+i*7/6,.3,.1); for(const y of [3,6.3]) up(m,white, 7.2,.2,.22, 0,y,.12); up(m,white, 7.6,.3,.9, 0,3.25,.4); up(m,team, 9.6,.6,.24, 0,8.4,.1); }
  // ---------- roofs ----------
  const yA = HA+.12, yB = HB+.12, yL = lo+.12;
  for(const x of [-18,-13.6,-9.2]) hvac(x,yA,12.6,1.15); up(0,team, 13.6,.5,3.3, -12.75,yA,8.2,.03); up(0,white, 13,.62,2.7, -12.75,yA,8.2); for(let i=0;i<5;i++) skylight(-17.9+i*2.58,yA+.5,8.2,2.2,2.1); 
  for(const x of [6,10.6,15.2]) hvac(x,yB,-12.6,1.15); up(0,team, 14,.5,3.3, 11.05,yB,-8.2,.03); up(0,white, 13.4,.62,2.7, 11.05,yB,-8.2); for(let i=0;i<5;i++) skylight(5.75+i*2.65,yB+.5,-8.2,2.2,2.1);
  for(const x of [7.4,11.4,15.4]) skylight(x,yL,11.6,2.8,2.4); for(const x of [8,14]) hvac(x,yL,8,.95); 
  for(const x of [-17,-13,-9]) skylight(x,yL,-11.6,2.8,2.4); for(const x of [-16,-10]) hvac(x,yL,-8,.95); hvac(-1,yL,-11.4,.95,PI/2); hvac(1.8-.2,yL,11.6,.95,PI/2);
  for(let i=0;i<8;i++){ vent(-19.6+i*1.95,yA,10.5,.8); vent(4+i*2,yB,-10.4,.8); if(i<6){ vent(6.6+i*2.2,yL,13.4,.7); vent(-19+i*2.2,yL,-13.4,.7); } }
  // roof-access huts
  for(const [x,y,z,m] of [[-6.4,yA,12.9,terra],[4.6,yB,-10.4,sand]]){ up(0,m, 2.6,2.4,2.2, x,y,z,.03); up(0,team, 3,.25,2.6, x,y+2.4,z); up(0,teal, .1,1.9,.9, x+1.32,y,z); }
  // service ladder on store A
  { const l = face(BX,-21,14.2); for(const s of [-.25,.25]) up(l,iron, .07,HA+.6,.07, s,.3,.5); for(let i=0;i<38;i++) up(l,iron, .5,.05,.05, 0,.6+i*.38,.5); for(let i=0;i<5;i++) bx(l,iron, .6,.06,.3, 0,1.5+i*3,.38); }
  // ---------- finishing detail ----------
  { // dentils under the store cornices
    const run = (rot,x,z,w,H,m) => { const g = face(rot,x,z), n = Math.round(w/.75); for(let i=0;i<n;i++) up(g,m, .34,.42,.3, -w/2+.4+(w-.8)*i/(n-1),H+.3,.14); };
    run(FZ,-12.75,15,16.5,HA,white); run(BX,-21,10,10,HA,white); run(FX,-4.5,10,10,HA,white); run(BZ,11.05,-15,17.1,HB,white); run(FX,19.6,-10,10,HB,white); run(BX,2.5,-10,10,HB,white);
    // marquee bulbs and stone joints on the entrance arch
    const g = face(FX,18.6,0), r = 5.3+.675; for(let i=0;i<=20;i++){ const a = i*PI/20, b = add(C(.17,.17,.16,8), mats.lamp, Math.cos(a)*r,9.6+Math.sin(a)*r,2.64,g); b.rotation.x = PI/2; }
    for(let i=0;i<10;i++) for(const q of [-1,1]) add(C(.17,.17,.16,8), mats.lamp, q*r,1.1+i*.86,2.64,g).rotation.x = PI/2;
    for(let i=1;i<14;i++){ const a = i*PI/14, b = bx(g,stone, .06,.08,3.8, Math.cos(a)*(5.3+1.46),9.6+Math.sin(a)*(5.3+1.46),.35); b.rotation.z = a+PI/2; }
    // guard rail round the dome drum
    for(let i=0;i<32;i++){ const a = i*PI/16; up(0,iron, .06,.75,.06, dx+Math.cos(a)*7.0,14.1,Math.sin(a)*7.0); } add(new THREE.TorusGeometry(7,.05,4,48).rotateX(PI/2), iron, dx,14.85,0);
    // paver walkways on every flat roof
    for(let i=0;i<14;i++){ up(0,stone, .8,.1,.8, -19.6+i*1.03,yA,5.95); up(0,stone, .8,.1,.8, 4+i*1.05,yB,-5.95); if(i<12){ up(0,stone, .8,.1,.8, 6+i*1.06,yL,5.85); up(0,stone, .8,.1,.8, -19.6+i*1.06,yL,-5.85); } }
    // gas pipes on blocks along the roofs, downpipes on the walls
    for(const [x,w,y,z] of [[-12.4,13,yA,10.55],[11,13.5,yB,-10.9+.35]]){ const p = add(C(.09,.09,w,8), gold, x,y+.3,z+.3); p.rotation.z = PI/2; for(let i=0;i<8;i++) up(0,dark, .25,.24,.35, x-w/2+.5+i*(w-1)/7,y,z+.3); }
    for(const [rot,x,z,h] of [[BX,-21,-5.3,8],[BX,-21,-14,8],[BX,-21,5.35,12.2]]){ const d = face(rot,x,z); add(C(.1,.1,h,8), iron, 0,h/2+.3,.42,d); for(let k=0;k<4;k++) up(d,iron, .34,.09,.44, 0,1+k*(h-1.5)/3,.22); }
    // fins and louvred vents on the vault kerb, joints in the store copings
    for(let i=0;i<=NB;i++){ const X = x0+i*bw; if(Math.abs(X-dx)<7.2) continue; for(const q of [-1,1]){ up(0,white, .22,1.0,.2, X,SH-.62,q*(R+.32)); if(i%3===1) for(let k=0;k<3;k++) up(0,iron, .9,.07,.12, X+bw/2,SH-.22+k*.17,q*(R+.3)); } }
    for(const [a,b,z,z2,H,m] of [[-21,-4.5,5.3,14.75,HA,stone],[2.5,19.6,-14.75,-5.3,HB,stone]]) for(let i=1;i<9;i++) for(const q of [z,z2]) up(0,m, .07,.06,.66, a+(b-a)*i/9,H+1.2,q);
    // storefront lamps between the shop bays
    for(const [rot,x,z,n,o,st] of [[FZ,7.3,zo-.6,6,-11.58,4.632],[BZ,-9.2,-zo+.6,6,-11.45,4.58]]){ const g = face(rot,x,z); for(let i=0;i<n;i++){ const X = o+i*st; up(g,iron, .18,.5,.12, X,3.6,.42); add(C(.14,.2,.35,8), mats.lamp, X,3.9,.56,g); add(C(.05,.24,.16,8), iron, X,4.14,.56,g); up(g,white, .75,.3,.56, X,8.0,.2); up(g,stone, .75,.6,.56, X,.3,.2); } }
  }
}});
