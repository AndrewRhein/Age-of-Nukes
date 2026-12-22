registerVehicle({ id:'trawler', nation:'Russia', name:'SRTM-type stern trawler', role:'Fishing boat (Soviet-built medium freezer trawler)', naval:true, draft:4.0, build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z), UP = V3(0,1,0);

  // ---------------- palette ----------------
  const C = {
    hull:0x1c2633, anti:0x7a2e24, boot:0x161616, cream:0xe4ddc6, deckRed:0x6e3426, wood:0x7d5a38,
    ochre:0xc4922c, orange:0xe8601c, net:0x47603c, black:0x1a1a1a, rust:0x5a3a2a,
  };
  const mCream = paint(C.cream), mAnti = paint(C.anti), mBoot = paint(C.boot), mHullP = paint(C.hull);
  const mDeckR = paint(C.deckRed), mOchre = paint(C.ochre), mOrange = M(C.orange, {roughness:0.7});
  const mNet = paint(C.net), mBlack = paint(C.black), mDoor = paint(0x3b322d), mWhite = paint(0xf0ede4);
  const mWire = M(0x202020), mSteel = mats.steel, mGlass = mats.glass, mTeam = mats.team, mDark = mats.dark;

  // ---------------- textures ----------------
  const XU = x => (x + 28) / 56; // hull texture u from x
  function hullTex(streaks, seed){
    const w = 2048, h = 256, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); let s = seed; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    g.fillStyle = '#1c2633'; g.fillRect(0,0,w,h);
    // plate seams
    g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 2;
    for(let x = 0; x < w; x += 92){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); }
    for(const y of [h*0.33, h*0.66]){ g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); }
    // general grime
    for(let i=0;i<500;i++){ g.fillStyle = `rgba(110,60,35,${0.05+r()*0.08})`; g.fillRect(r()*w, r()*h, 2+r()*5, 2+r()*14); }
    // rust streaks: {x, v0 (0 bottom..1 top), len (in v), wid (px), a}
    streaks.forEach(st => {
      const cx = XU(st.x) * w, y0 = (1 - st.v0) * h, y1 = Math.min(h, y0 + st.len * h);
      for(let k=0;k<(st.n||5);k++){
        const ox = cx + (r()-0.5) * st.wid, ww = 2 + r()*st.wid*0.25, yy = y0 + (y1-y0)*(0.35 + r()*0.65);
        const gr = g.createLinearGradient(0, y0, 0, yy);
        gr.addColorStop(0, `rgba(150,72,30,${st.a})`); gr.addColorStop(0.5, `rgba(125,58,28,${st.a*0.7})`); gr.addColorStop(1, 'rgba(110,50,25,0)');
        g.fillStyle = gr; g.fillRect(ox - ww/2, y0, ww, yy - y0);
      }
      g.fillStyle = `rgba(140,66,28,${st.a})`; g.fillRect(cx - st.wid*0.4, y0, st.wid*0.8, 5);
    });
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  function texMat(tex){ const m = M(0xffffff, {map:tex, vertexColors:true, side:THREE.DoubleSide}); m.userData.ao = true; return m; }
  function plankTex(){
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#7d5a38'; g.fillRect(0,0,256,256);
    let s = 7; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    for(let i=0;i<4;i++){ g.fillStyle = `rgba(${90+r()*40},${60+r()*20},${35},0.35)`; g.fillRect(0, i*64, 256, 64); }
    g.fillStyle = 'rgba(30,18,10,0.8)'; for(let i=0;i<4;i++) g.fillRect(0, i*64, 256, 3);
    for(let i=0;i<4;i++){ const x = r()*256; g.fillRect(x, i*64, 3, 64); }
    for(let i=0;i<300;i++){ g.fillStyle = `rgba(40,25,15,${r()*0.15})`; g.fillRect(r()*256, r()*256, 6+r()*20, 1); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(0.5, 1);
    return t;
  }
  function textTex(txt){
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d');
    g.clearRect(0,0,512,128); g.fillStyle = '#f2efe6'; g.font = 'bold 104px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 256, 68);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  }

  // ---------------- hull lines ----------------
  const lerpT = (tab, y) => { if(y <= tab[0][0]) return tab[0][1]; for(let i=1;i<tab.length;i++){ if(y <= tab[i][0]){ const [a,b] = [tab[i-1], tab[i]]; return a[1] + (b[1]-a[1])*(y-a[0])/(b[0]-a[0]); } } return tab[tab.length-1][1]; };
  const XS = [[0,-21],[0.6,-21.2],[2.0,-21.8],[2.9,-23.0],[3.5,-25.0],[4.0,-26.4],[4.6,-27.0],[10,-27.1]];
  const XB = [[0,23.6],[1,24.5],[4,25.7],[6.5,26.5],[10,27.4]];
  const SEC = [[0,0.12],[0.35,0.5],[1.0,0.8],[2.0,0.94],[3.0,0.99],[4,1.0],[10,1.03]];
  const TR = [[0,0.06],[2,0.1],[3,0.35],[4,0.7],[5,0.82],[10,0.86]];
  const HB = 4.9, DECK = 6.0, FC = 8.5;
  const xs = y => lerpT(XS, y), xb = y => lerpT(XB, y);
  const cl = v => Math.max(0, Math.min(1, v));
  function hw(x, y){
    const a = xs(y), b = xb(y), u = cl((x - a) / (b - a));
    const v = cl((u - 0.45) / 0.55), bowF = Math.pow(Math.max(0, 1 - Math.pow(v, 1.8 + 0.9*Math.min(y,9)/9)), 0.55);
    const v2 = cl((0.22 - u) / 0.22), sternF = 1 - (1 - lerpT(TR, y)) * Math.pow(v2, 1.6);
    return Math.max(0.015, HB * lerpT(SEC, y) * bowF * sternF);
  }
  // loft: levels ys, x range per level, optional extra top points
  function loft(ys, xFrom, xTo, N, mat, topExtra){
    const st = [];
    for(let k=0;k<=N;k++){
      const t = 0.5 - 0.5*Math.cos(Math.PI*k/N);
      const pts = [];
      const lv = ys.map(y => { const x = xFrom(y) + t*(xTo(y) - xFrom(y)); return [x, y, hw(x, y)]; });
      lv.forEach(p => pts.push([p[0], p[1], p[2]]));
      if(topExtra){ const p = lv[lv.length-1]; topExtra(p[0], p[1], p[2]).forEach(q => pts.push([p[0], q[1], q[0]])); }
      for(let i=lv.length-1;i>=0;i--){ const p = lv[i]; pts.push([p[0], p[1], -p[2]]); }
      st.push(pts);
    }
    const pos = [], uv = [], y0 = ys[0], y1 = ys[ys.length-1];
    const P = p => { pos.push(p[0], p[1], p[2]); uv.push(XU(p[0]), (p[1]-y0)/(y1-y0)); };
    const n = st[0].length;
    for(let k=0;k<N;k++) for(let i=0;i<n;i++){
      const j = (i+1)%n, a = st[k][i], b = st[k][j], c = st[k+1][j], d = st[k+1][i];
      P(a); P(b); P(c); P(a); P(c); P(d);
    }
    for(const s of [st[0], st[N]]){
      const tri = THREE.ShapeUtils.triangulateShape(s.map(p => new THREE.Vector2(p[2], p[1])), []);
      tri.forEach(f => f.forEach(i => P(s[i])));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return add(g, mat);
  }

  // freeing ports / scuppers positions (also used for rust streaks)
  const FP = [-24.5,-21.5,-17.5,-14,-10.5,-7,-3.5,0,3.5,7,10.5];
  const upStreaks = FP.map(x => ({x, v0:1, len:0.75, wid:10, a:0.55, n:4}))
    .concat([{x:24.2, v0:1, len:0.9, wid:26, a:0.6, n:7}, {x:-26.6, v0:1, len:0.6, wid:30, a:0.45, n:6}, {x:12.5, v0:0.55, len:0.5, wid:8, a:0.5, n:3}, {x:-4, v0:0.55, len:0.5, wid:8, a:0.5, n:3}]);
  const fcStreaks = [{x:24.2, v0:0.55, len:0.6, wid:24, a:0.75, n:8}, {x:18, v0:1, len:0.5, wid:10, a:0.45, n:4}, {x:15.5, v0:1, len:0.4, wid:8, a:0.4, n:3}, {x:21, v0:1, len:0.35, wid:8, a:0.4, n:3}];
  const mHullUp = texMat(hullTex(upStreaks, 11)), mHullFc = texMat(hullTex(fcStreaks, 23));
  mAnti.side = THREE.DoubleSide; mBoot.side = THREE.DoubleSide;

  const RAMP_X = -19.5, RAMP_LOW = 4.75;
  const rampY = x => x >= RAMP_X ? DECK : DECK - (RAMP_X - x) / (RAMP_X + 27.1) * (DECK - RAMP_LOW) * -1;
  loft([0.15,0.45,1.0,1.8,2.6,3.3,3.75], xs, xb, 64, mAnti).name = 'hull-antifouling';
  loft([3.75,4.05,4.3], xs, xb, 64, mBoot).name = 'boot-topping';
  loft([4.3,5.0,5.6,DECK], xs, xb, 64, mHullUp, (x, y, z) => {
    if(x < RAMP_X){ const ry = DECK - (RAMP_X - x) / (RAMP_X + 27.1) * (DECK - RAMP_LOW); return [[2.2,DECK],[2.0,ry],[-2.0,ry],[-2.2,DECK]]; }
    const a = Math.min(2.2, 0.45*z), b = Math.min(2.0, 0.4*z); return [[a,DECK],[b,DECK],[-b,DECK],[-a,DECK]];
  }).name = 'hull-upper';
  const FCX = 13.8;
  loft([5.9,7.2,FC], () => FCX, xb, 28, mHullFc).name = 'forecastle';

  // keel, bilge keels, skeg
  add(box(44.6, 0.32, 0.32, 0.05), mAnti, 1.1, 0.16, 0);
  add(box(4.8, 0.3, 0.34, 0.05), mAnti, -23.2, 0.15, 0).name = 'sole piece';
  for(const s of [1,-1]){
    const z = hw(0, 0.75) * s;
    const bk = add(box(16, 0.06, 0.5, 0.01), mAnti, 0, 0.62, z + 0.12*s); bk.rotation.x = 0.75*s;
  }
  // propeller in nozzle
  const PX = -22.7, PY = 1.75;
  const noz = new THREE.LatheGeometry([[1.22,-0.62],[1.4,-0.55],[1.44,0.15],[1.34,0.62],[1.25,0.62],[1.22,0.0]].map(p => new THREE.Vector2(p[0], p[1])), 14);
  const nz = add(noz, mSteel, PX, PY, 0); nz.rotation.z = Math.PI/2; nz.material = M(0x5a4a3a, {side:THREE.DoubleSide});
  add(box(0.25, 0.42, 0.22, 0.03), mAnti, PX, 3.05, 0).name = 'nozzle head';
  add(box(0.25, 0.4, 0.22, 0.03), mAnti, PX, 0.38, 0).name = 'nozzle heel';
  const sh = add(cyl(0.16,0.16,1.6,8), mSteel, PX + 0.75, PY, 0); sh.rotation.z = Math.PI/2;
  const hub = add(cyl(0.26,0.32,0.7,8), mats.brass, PX, PY, 0); hub.rotation.z = Math.PI/2;
  for(let i=0;i<4;i++){
    const a = i*Math.PI/2 + 0.4, bl = add(box(0.12, 1.0, 0.5, 0.02), mats.brass, PX, PY + Math.cos(a)*0.72, Math.sin(a)*0.72);
    bl.rotation.x = -a; bl.rotation.y = 0.5;
  }
  extrude([[-24.6,0.3],[-26.0,0.3],[-26.0,3.3],[-24.6,3.4]], 0.32, mAnti, 0, undefined, 0.06).name = 'rudder';
  add(cyl(0.15,0.15,1.2,8), mSteel, -24.8, 3.9, 0).name = 'rudder stock';

  // ---------------- decks ----------------
  const pk = plankTex(), mWood = M(0xffffff, {map:pk, vertexColors:true}); mWood.userData.ao = true;
  {
    const pts = [], xsT = [];
    for(let x = FCX + 0.05; x > -27.0; x -= 1.0) xsT.push(x); xsT.push(-27.0);
    xsT.forEach(x => pts.push([x, hw(x, DECK) - 0.03]));
    pts.push([-27.0, 2.25], [RAMP_X, 2.25], [RAMP_X, -2.25], [-27.0, -2.25]);
    xsT.slice().reverse().forEach(x => pts.push([x, -(hw(x, DECK) - 0.03)]));
    plate(pts, DECK - 0.02, DECK + 0.06, mWood, undefined, 0.01).name = 'main deck';
    const fp = [];
    const xe = xb(FC) - 0.15, fx = [];
    for(let x = FCX; x < xe; x += 0.8) fx.push(x); fx.push(xe);
    fx.forEach(x => fp.push([x, hw(x, FC) - 0.03]));
    fx.slice().reverse().forEach(x => fp.push([x, -(hw(x, FC) - 0.03)]));
    plate(fp, FC - 0.02, FC + 0.06, mDeckR, undefined, 0.01).name = 'forecastle deck';
  }
  // stern ramp
  {
    const len = Math.hypot(RAMP_X + 27.1, DECK - RAMP_LOW), ang = Math.atan2(DECK - RAMP_LOW, RAMP_X + 27.1);
    const rg = group((RAMP_X - 27.1)/2, (DECK + RAMP_LOW)/2 + 0.04, 0); rg.rotation.z = ang;
    add(box(len, 0.08, 4.0, 0.01), mSteel, 0, 0, 0, rg).name = 'ramp';
    for(let i=0;i<9;i++) add(box(0.12, 0.08, 3.9, 0.01), mDark, -len/2 + 0.5 + i*(len-1)/8, 0.07, 0, rg);
    for(const s of [1,-1]) add(box(len, 0.5, 0.1, 0.02), mOchre, 0, 0.25, 1.95*s, rg).name = 'ramp guard';
    // codend of the net lying on the ramp
    const cd = add(cyl(0.75, 0.55, 3.6, 10), mNet, -0.6, 0.72, 0, rg); cd.rotation.z = Math.PI/2; cd.scale.z = 0.8;
    for(let i=0;i<4;i++){ const rr = add(new THREE.TorusGeometry(0.7 - i*0.04, 0.05, 4, 10), mDark, -1.9 + i*0.9, 0.72, 0, rg); rr.rotation.y = Math.PI/2; rr.scale.y = 0.8; }
  }

  // ---------------- small helpers ----------------
  function rod(a, b, r, mat, seg=6){
    const A = V3(...a), B = V3(...b), d = B.clone().sub(A), len = d.length();
    const m = add(cyl(r, r, len, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  function beam(a, b, w, d, mat){
    const A = V3(...a), B = V3(...b), dir = B.clone().sub(A), len = dir.length();
    const m = add(box(w, len, d, 0.03), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UP, dir.normalize()); return m;
  }
  const linkGeo = (s) => { const g = new THREE.TorusGeometry(0.07*s, 0.024*s, 4, 8); g.scale(1, 1.6, 1); return g; };
  function chain(a, b, s, mat=mSteel){
    const A = V3(...a), B = V3(...b), d = B.clone().sub(A), len = d.length(), dir = d.clone().normalize();
    const pitch = 0.17*s, n = Math.max(2, Math.round(len / pitch)), g = linkGeo(s);
    for(let i=0;i<=n;i++){
      const p = A.clone().addScaledVector(d, i/n), m = add(g, mat, p.x, p.y, p.z);
      m.quaternion.setFromUnitVectors(UP, dir);
      if(i % 2) m.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.PI/2));
    }
  }
  function rail(pts, y, h=1.0, sp=1.1, mat=mWhite){
    for(let i=0;i<pts.length-1;i++){
      const [x0,z0] = pts[i], [x1,z1] = pts[i+1], L = Math.hypot(x1-x0, z1-z0), n = Math.max(1, Math.round(L/sp));
      for(let k=(i===0?0:1);k<=n;k++){ const t = k/n; add(cyl(0.03,0.03,h,5), mat, x0+(x1-x0)*t, y + h/2, z0+(z1-z0)*t); }
      rod([x0, y+h, z0], [x1, y+h, z1], 0.035, mat, 5);
      rod([x0, y+h*0.5, z0], [x1, y+h*0.5, z1], 0.025, mat, 5);
    }
  }
  const segRot = (dx, dz) => Math.atan2(-dz, dx);
  function lifering(x, y, z, ry){
    const r = add(new THREE.TorusGeometry(0.33, 0.08, 5, 12), mOrange, x, y, z); r.rotation.y = ry;
    add(box(0.12, 0.12, 0.12, 0.02), mSteel, x, y + 0.36, z);
  }
  function porthole(x, y, z, side){
    const g = add(cyl(0.2, 0.2, 0.08, 10), mSteel, x, y, z + side*0.02); g.rotation.x = Math.PI/2;
    const gl = add(cyl(0.15, 0.15, 0.1, 10), mGlass, x, y, z + side*0.04); gl.rotation.x = Math.PI/2;
  }

  // ---------------- bulwarks with freeing ports, team band ----------------
  function bulwark(xsList, yBase, hFn, yHull, side, band, ports){
    for(let i=0;i<xsList.length-1;i++){
      const x0 = xsList[i], x1 = xsList[i+1], z0 = hw(x0, yHull)*side, z1 = hw(x1, yHull)*side;
      const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), nx = -dz/L*side, nz = dx/L*side;
      const xm = (x0+x1)/2, zm = (z0+z1)/2, h = hFn(xm), ry = segRot(dx, dz);
      const b = add(box(L + 0.02, h, 0.12, 0.02), mHullP, xm - nx*0.06, yBase + h/2, zm - nz*0.06); b.rotation.y = ry;
      const cap = add(box(L + 0.02, 0.06, 0.2, 0.01), mHullP, xm - nx*0.06, yBase + h + 0.03, zm - nz*0.06); cap.rotation.y = ry;
      if(band && L > 0.8){ const t = add(box(L*0.78, 0.32, 0.04, 0.01), mTeam, xm + nx*0.01, yBase + h - 0.25, zm + nz*0.01); t.rotation.y = ry; }
      if(ports){ ports.forEach(px => { if(px >= Math.min(x0,x1) && px < Math.max(x0,x1)){ const zp = z0 + (z1-z0)*(px-x0)/dx; const p = add(box(0.9, 0.3, 0.06, 0.01), mDark, px + nx*0.01, yBase + 0.17, zp + nz*0.01); p.rotation.y = ry; } }); }
    }
  }
  for(const s of [1,-1]){
    const xl = []; for(let x = -27.0; x < FCX; x += 1.6) xl.push(x); xl.push(FCX + 0.1);
    bulwark(xl, DECK, () => 1.1, DECK, s, true, FP);
    const xe = xb(FC) - 0.02, fl = []; for(let x = FCX - 0.1; x < xe - 0.6; x += 1.4) fl.push(x); fl.push(xe - 0.35); fl.push(xe);
    bulwark(fl, FC, x => 1.05 + 0.55*cl((x - FCX)/(xe - FCX)), FC, s, true, null);
    // transom bulwark beside the ramp
    const zE = hw(-27.0, DECK);
    add(box(0.12, 1.1, zE - 2.25, 0.02), mHullP, -26.95, DECK + 0.55, s*(2.25 + zE)/2);
    add(box(0.2, 0.06, zE - 2.25, 0.01), mHullP, -26.95, DECK + 1.13, s*(2.25 + zE)/2);
  }

  // ---------------- hull fittings: portholes, registry number, tyres, anchors ----------------
  for(const s of [1,-1]){
    for(let x = -1.5; x <= 12.5; x += 1.75){ const z = hw(x, 5.2)*s; porthole(x, 5.2, z, s); }
    for(let x = 15.5; x <= 21.5; x += 2.0){ const z = hw(x, 7.4)*s; porthole(x, 7.4, z, s); }
    // registry number on the bow
    const nx = 19.8, z1 = hw(nx - 1.2, 6.9), z2 = hw(nx + 1.2, 6.9), zc = hw(nx, 6.9);
    const pl = add(new THREE.PlaneGeometry(3.6, 0.9), M(0xffffff, {map:textTex('МК-0317'), transparent:true, roughness:0.8}), nx, 6.9, s*(zc + 0.03));
    pl.rotation.y = segRot(2.4, s*(z2 - z1)) + (s < 0 ? Math.PI : 0);
    // tyre fenders hanging on chains
    for(let x = -22; x <= 12; x += 3.4){
      const zt = hw(x, 5.1)*s, ztop = hw(x, DECK)*s;
      const ty = add(new THREE.TorusGeometry(0.42, 0.16, 5, 10), mats.rubber, x, 5.15, zt + s*0.17);
      ty.rotation.y = segRot(1, 0);
      chain([x, 5.72, zt + s*0.17], [x, 7.12, ztop + s*0.02], 1.5);
    }
    // anchor in hawse pipe
    const ax = 23.6, ay = 7.0, za = hw(ax, ay), dz = (hw(ax + 0.5, ay) - hw(ax - 0.5, ay)), ry = segRot(1, s*dz);
    const ag = group(ax, ay, s*(za + 0.12)); ag.rotation.y = ry + (s < 0 ? Math.PI : 0);
    const hp = add(cyl(0.38, 0.42, 0.2, 10), mSteel, 0, 0.55, -0.06, ag); hp.rotation.x = Math.PI/2;
    add(box(0.26, 1.5, 0.2, 0.04), mDark, 0, -0.2, 0.04, ag).name = 'anchor shank';
    add(box(1.2, 0.36, 0.26, 0.06), mDark, 0, -0.95, 0.04, ag).name = 'anchor crown';
    for(const k of [1,-1]){ const f = add(box(0.24, 0.8, 0.22, 0.04), mDark, k*0.5, -0.6, 0.06, ag); f.rotation.z = -k*0.35; }
  }

  // ---------------- forecastle: windlass, chain, bitts, foremast/derrick ----------------
  {
    const wx = 21.4;
    add(box(1.6, 0.5, 3.2, 0.05), mDark, wx, FC + 0.3, 0).name = 'windlass bed';
    add(box(1.1, 0.9, 1.0, 0.08), mats.olive, wx - 0.1, FC + 0.95, 0).name = 'windlass motor';
    const ax = add(cyl(0.12, 0.12, 3.6, 8), mSteel, wx, FC + 0.95, 0); ax.rotation.x = Math.PI/2;
    for(const s of [1,-1]){
      const gy = add(cyl(0.45, 0.45, 0.35, 10), mDark, wx, FC + 0.95, s*1.2); gy.rotation.x = Math.PI/2;
      const br = add(cyl(0.55, 0.55, 0.06, 10), mSteel, wx, FC + 0.95, s*0.98); br.rotation.x = Math.PI/2;
      const wh = add(cyl(0.3, 0.36, 0.35, 8), mSteel, wx, FC + 0.95, s*1.75); wh.rotation.x = Math.PI/2;
      // chain: hawse deck pipe -> gypsy -> chain pipe
      const zh = s*Math.min(1.35, hw(23.6, FC) - 0.6);
      add(cyl(0.32, 0.36, 0.25, 10), mSteel, 23.6, FC + 0.12, zh).name = 'deck hawse';
      chain([23.55, FC + 0.2, zh], [wx + 0.42, FC + 1.3, s*1.2], 1.25);
      add(cyl(0.25, 0.25, 0.22, 8), mSteel, wx - 0.75, FC + 0.12, s*1.2).name = 'chain pipe';
      chain([wx - 0.4, FC + 1.25, s*1.2], [wx - 0.75, FC + 0.25, s*1.2], 1.25);
      // stopper
      add(box(0.6, 0.3, 0.4, 0.04), mDark, 22.6, FC + 0.2, s*1.25).name = 'chain stopper';
      // bitts
      for(const bx of [16.0, 24.8]){
        const bz = s*(hw(bx, FC) - 0.6);
        add(box(1.0, 0.1, 0.45, 0.02), mDark, bx, FC + 0.1, bz);
        for(const o of [-0.28, 0.28]) add(cyl(0.15, 0.15, 0.6, 8), mDark, bx + o, FC + 0.4, bz);
      }
      // fairleads in bulwark
      for(const fx of [17.5, 23.0]) add(box(0.5, 0.3, 0.35, 0.04), mDark, fx, FC + 0.3, s*(hw(fx, FC) - 0.15));
      // mushroom vents
      add(cyl(0.12, 0.12, 0.7, 6), mCream, 18.8, FC + 0.4, s*2.4);
      add(cyl(0.3, 0.3, 0.18, 8), mCream, 18.8, FC + 0.78, s*2.4);
    }
    // forward fish/cargo hatch
    add(box(2.0, 0.55, 2.0, 0.06), mHullP, 18.6, FC + 0.3, 0).name = 'fc hatch coaming';
    add(box(2.1, 0.12, 2.1, 0.03), mOchre, 18.6, FC + 0.62, 0).name = 'fc hatch lid';
    for(const k of [-0.6, 0, 0.6]) add(box(2.15, 0.05, 0.08, 0.01), mDark, 18.6, FC + 0.7, k);
    // foremast + derrick
    const mx = 15.2;
    add(cyl(0.22, 0.32, 7.6, 10), mOchre, mx, FC + 3.8, 0).name = 'foremast';
    add(box(0.4, 0.4, 2.6, 0.04), mOchre, mx, FC + 5.8, 0).name = 'foremast crosstree';
    add(cyl(0.12, 0.12, 1.2, 6), mOchre, mx, FC + 8.2, 0);
    add(box(0.3, 0.3, 0.3, 0.04), mats.lamp, mx, FC + 8.9, 0).name = 'masthead light';
    add(box(0.6, 0.4, 0.6, 0.05), mOchre, mx + 0.3, FC + 1.2, 0).name = 'gooseneck';
    rod([mx + 0.5, FC + 1.25, 0], [20.8, FC + 3.8, 0], 0.14, mOchre, 8).name = 'fore derrick';
    rod([mx, FC + 7.4, 0], [20.7, FC + 3.85, 0], 0.03, mWire).name = 'topping lift';
    rod([20.75, FC + 3.75, 0], [20.75, FC + 1.6, 0], 0.025, mWire);
    add(box(0.25, 0.4, 0.2, 0.03), mDark, 20.75, FC + 1.4, 0).name = 'cargo hook';
    rod([mx, FC + 7.4, 0], [xb(FC + 1.4) - 0.2, FC + 1.45, 0], 0.03, mWire).name = 'forestay';
    for(const s of [1,-1]){
      rod([mx, FC + 5.8, s*1.25], [mx - 0.4, FC + 1.1, s*(hw(mx, FC) - 0.12)], 0.03, mWire).name = 'shroud';
      rod([mx + 0.3, FC + 5.8, s*1.2], [mx + 1.3, FC + 1.1, s*(hw(mx + 1.3, FC) - 0.12)], 0.03, mWire);
      // forecastle rail on bulwark top near bow
    }
    // jackstaff
    add(cyl(0.05, 0.06, 2.0, 6), mWhite, xb(FC) - 0.9, FC + 1.9, 0).name = 'jackstaff';
  }

  // ---------------- superstructure ----------------
  const L1 = {x0:1.5, x1:FCX + 0.05, y0:DECK, y1:FC, z:4.0};
  add(box(L1.x1 - L1.x0, L1.y1 - L1.y0, 2*L1.z, 0.06), mCream, (L1.x0 + L1.x1)/2, (L1.y0 + L1.y1)/2, 0).name = 'deckhouse L1';
  add(box(L1.x1 - L1.x0 + 0.1, 0.08, 2*L1.z + 0.1, 0.01), mDeckR, (L1.x0 + L1.x1)/2, FC + 0.03, 0).name = 'boat deck';
  const Y2 = 10.9, Y3 = 13.3;
  add(box(9.0, Y2 - FC, 7.2, 0.06), mCream, 8.0, (FC + Y2)/2, 0).name = 'deckhouse L2';
  add(box(9.1, 0.07, 7.3, 0.01), mCream, 8.0, Y2 + 0.03, 0);
  frustum([[12.4,3.4],[12.4,-3.4],[8.4,-3.4],[8.4,3.4]], [[12.85,3.45],[12.85,-3.45],[8.4,-3.45],[8.4,3.45]], Y2, Y3, mCream).name = 'wheelhouse';
  add(box(4.7, 0.12, 7.2, 0.02), mCream, 10.65, Y3 + 0.06, 0).name = 'wheelhouse roof';
  // wheelhouse windows (raked front)
  const rake = Math.atan2(0.45, Y3 - Y2);
  for(let i=0;i<7;i++){
    const z = -2.85 + i*0.95, y = 12.35, x = 12.4 + 0.45*(y - Y2)/(Y3 - Y2) + 0.03;
    const w = add(box(0.06, 1.0, 0.78, 0.01), mGlass, x, y, z); w.rotation.z = -rake;
  }
  add(box(0.7, 0.06, 7.0, 0.01), mCream, 13.15, Y3 - 0.05, 0).name = 'sun visor';
  for(const s of [1,-1]){
    for(let i=0;i<3;i++) add(box(0.8, 0.9, 0.06, 0.01), mGlass, 9.2 + i*1.1, 12.35, s*3.43);
    for(let i=0;i<6;i++) add(box(0.85, 0.7, 0.06, 0.01), mGlass, 4.4 + i*1.35, 9.95, s*3.61);
    for(let i=0;i<7;i++) porthole(2.6 + i*1.55, 7.55, s*4.0, s);
    // watertight doors
    for(const dx of [2.3, 12.6]){ add(box(0.85, 1.8, 0.08, 0.02), mSteel, dx, DECK + 1.0, s*4.02); add(box(0.08, 0.08, 0.1, 0.01), mDark, dx + 0.28, DECK + 1.0, s*4.07); }
    add(box(0.8, 1.8, 0.08, 0.02), mSteel, 3.9, FC + 1.0, s*3.62);
    // bridge wings
    add(box(1.9, 0.1, 1.3, 0.02), mCream, 11.5, Y2 + 0.05, s*4.2).name = 'bridge wing';
    add(box(1.9, 1.05, 0.08, 0.02), mCream, 11.5, Y2 + 0.6, s*4.82);
    add(box(0.08, 1.05, 1.3, 0.02), mCream, 12.42, Y2 + 0.6, s*4.2);
    beam([11.5, Y2, s*4.7], [11.5, FC + 0.9, s*3.6], 0.15, 0.15, mCream).name = 'wing strut';
    add(box(0.3, 0.3, 0.3, 0.04), mDark, 12.2, Y2 + 1.25, s*4.6).name = 'repeater';
    lifering(10.8, Y2 + 0.6, s*4.88, 0);
    // life rings on deckhouse
    lifering(6.0, DECK + 1.4, s*4.06, 0); lifering(-1.0, DECK + 0.75, s*(hw(-1, DECK) - 0.14), 0);
    // inclined ladders main deck -> boat deck at aft face of L1
    const lz = s*3.2, lg = group(L1.x0 - 0.9, (DECK + FC)/2, lz);
    lg.rotation.z = -Math.atan2(FC - DECK, 1.8);
    const ll = Math.hypot(FC - DECK, 1.8);
    for(const o of [-0.35, 0.35]) add(box(ll, 0.12, 0.05, 0.01), mWhite, 0, 0, o, lg);
    for(let k=0;k<7;k++) add(box(0.1, 0.03, 0.7, 0.005), mSteel, -ll/2 + 0.3 + k*(ll - 0.6)/6, 0, 0, lg);
  }
  for(let i=0;i<4;i++) add(box(0.06, 0.75, 0.8, 0.01), mGlass, 12.52, 9.95, -2.2 + i*1.45);
  for(let i=0;i<3;i++) add(box(0.06, 0.8, 0.8, 0.01), mGlass, 8.37, 12.35, -1.4 + i*1.4);
  add(box(0.08, 1.8, 0.8, 0.02), mSteel, 3.48, FC + 1.0, 1.6).name = 'L2 aft door';
  // vertical ladder L2 roof -> wheelhouse roof on aft face
  for(const o of [-0.25, 0.25]) add(box(0.05, Y3 - Y2 + 0.9, 0.05, 0.01), mWhite, 8.3, (Y2 + Y3)/2 + 0.45, -1.9 + o);
  for(let k=0;k<6;k++) add(box(0.05, 0.03, 0.5, 0.005), mSteel, 8.3, Y2 + 0.35 + k*0.4, -1.9);

  // railings: boat deck, L2 roof, wheelhouse top
  for(const s of [1,-1]){
    rail([[L1.x0 + 0.05, s*3.92], [L1.x1 - 0.3, s*3.92]], FC + 0.06, 1.0, 1.15);
    rail([[3.55, s*3.55], [8.35, s*3.55]], Y2 + 0.06, 0.95, 1.1);
  }
  rail([[L1.x0 + 0.05, 3.92], [L1.x0 + 0.05, 2.75]], FC + 0.06, 1.0, 1.0);
  rail([[L1.x0 + 0.05, -3.92], [L1.x0 + 0.05, -2.75]], FC + 0.06, 1.0, 1.0);
  rail([[L1.x0 + 0.05, 1.3], [L1.x0 + 0.05, -1.3]], FC + 0.06, 1.0, 0.9);
  rail([[3.55, 3.55], [3.55, -3.55]], Y2 + 0.06, 0.95, 1.2);
  rail([[8.45, 3.45], [12.9, 3.45], [12.9, -3.45], [8.45, -3.45], [8.45, 3.45]], Y3 + 0.12, 0.9, 1.1);

  // funnel
  {
    const fo = (x0, x1, hz) => [[x1, hz*0.7],[x1 - 0.35, hz],[x0 + 0.35, hz],[x0, hz*0.7],[x0, -hz*0.7],[x0 + 0.35, -hz],[x1 - 0.35, -hz],[x1, -hz*0.7]];
    const lean = (y) => -(y - Y2) * 0.12;
    const seg = (y0, y1, mat, grow=0) => frustum(fo(3.7 + lean(y0) - grow, 6.5 + lean(y0) + grow, 1.25 + grow), fo(3.7 + lean(y1) - grow, 6.5 + lean(y1) + grow, 1.15 + grow), y0, y1, mat);
    seg(Y2, 13.2, mCream).name = 'funnel';
    seg(13.2, 14.2, mTeam, 0.04).name = 'funnel band';
    seg(14.2, 14.9, mCream);
    seg(14.9, 15.8, mBlack, 0.02).name = 'funnel top';
    for(const z of [-0.45, 0.45]) add(cyl(0.2, 0.2, 1.2, 8), mDark, 4.6 + lean(16), 16.1, z).name = 'exhaust';
    add(cyl(0.14, 0.14, 0.9, 8), mDark, 5.6 + lean(16), 16.0, 0);
    for(const s of [1,-1]) add(box(1.0, 0.5, 0.06, 0.01), mDark, 5.5 + lean(Y2 + 0.8), Y2 + 0.8, s*1.27).name = 'funnel louvre';
    // whistle
    add(box(0.3, 0.3, 0.3, 0.03), mats.brass, 6.6 + lean(14.5), 14.5, 0);
  }
  // ventilators on L2 roof
  for(const [vx, vz] of [[7.6, 2.6], [7.6, -2.6], [3.95, 2.6], [3.95, -2.6]]){
    add(cyl(0.18, 0.18, 0.9, 6), mCream, vx, Y2 + 0.5, vz);
    const hd = add(cyl(0.3, 0.3, 0.45, 8), mCream, vx + 0.15, Y2 + 1.05, vz); hd.rotation.z = Math.PI/2;
  }
  // liferaft canisters on boat deck aft corners
  for(const s of [1,-1]) for(let i=0;i<2;i++){
    const cx = 2.05 + i*0.0, cz = s*(2.85 - i*0.95);
    add(box(1.05, 0.12, 0.72, 0.02), mSteel, 2.55, FC + 0.12, cz).name = 'raft cradle';
    const c = add(cyl(0.32, 0.32, 1.0, 10), mWhite, 2.55, FC + 0.5, cz); c.rotation.z = Math.PI/2;
    for(const o of [-0.3, 0.3]){ const b = add(new THREE.TorusGeometry(0.33, 0.025, 4, 10), mOrange, 2.55 + o, FC + 0.5, cz); b.rotation.y = Math.PI/2; }
  }

  // lifeboats in davits
  for(const s of [1,-1]){
    const bz = s*4.75, by = 9.15;
    const bg = group(8.0, by, bz);
    const bot = [[3.0,0],[2.4,0.55],[-2.4,0.55],[-3.0,0],[-2.4,-0.55],[2.4,-0.55]], top = [[3.3,0],[2.7,1.05],[-2.7,1.05],[-3.3,0],[-2.7,-1.05],[2.7,-1.05]];
    frustum(bot, top, -0.5, 0.45, mWhite, bg).name = 'lifeboat hull';
    frustum(top.map(([x,z]) => [x*0.9, z*0.92]), top.map(([x,z]) => [x*0.75, z*0.6]), 0.45, 1.1, mOrange, bg).name = 'lifeboat canopy';
    add(box(0.8, 0.5, 0.8, 0.05), mOrange, 0.6, 1.2, 0, bg).name = 'coxswain hatch';
    for(let i=0;i<4;i++) add(box(0.35, 0.18, 0.05, 0.01), mGlass, -1.5 + i*1.0, 0.85, s*0.78, bg);
    add(box(6.4, 0.08, 0.06, 0.01), mTeam, 0, 0.25, s*0.98, bg);
    for(const dx of [-2.1, 2.1]){
      const x = 8.0 + dx;
      add(box(0.6, 0.25, 0.7, 0.03), mDark, x, FC + 0.18, s*3.75).name = 'davit base';
      beam([x, FC + 0.2, s*3.75], [x, 10.7, s*4.15], 0.22, 0.22, mWhite).name = 'davit';
      beam([x, 10.6, s*4.15], [x, 11.0, s*4.85], 0.18, 0.18, mWhite).name = 'davit arm';
      add(cyl(0.14, 0.14, 0.12, 8), mSteel, x, 10.95, s*4.85);
      rod([x, 10.9, s*4.85], [x, by + 1.0, s*4.85], 0.025, mWire);
      add(box(0.2, 0.15, 0.2, 0.02), mDark, x, by + 0.95, s*4.85);
    }
    add(box(0.4, 0.4, 0.5, 0.04), mDark, 8.0, FC + 0.25, s*3.7).name = 'boat winch';
  }

  // ---------------- wheelhouse top: radar mast, radars, searchlights, antennas ----------------
  {
    const mx = 10.0, top = Y3 + 0.12;
    add(box(0.8, 0.6, 0.8, 0.05), mCream, mx, top + 0.3, 0).name = 'mast base';
    add(cyl(0.16, 0.24, 7.5, 8), mWhite, mx, top + 4.1, 0).name = 'radar mast';
    // tripod legs
    for(const s of [1,-1]) rod([mx - 1.2, top + 0.05, s*1.3], [mx, top + 4.2, 0], 0.09, mWhite).name = 'mast leg';
    // radar 1 platform on mast
    add(box(1.4, 0.1, 1.2, 0.02), mWhite, mx + 0.55, top + 3.6, 0).name = 'radar platform';
    beam([mx, top + 2.7, 0], [mx + 1.1, top + 3.55, 0], 0.1, 0.1, mWhite);
    add(box(0.5, 0.45, 0.5, 0.04), mDark, mx + 0.7, top + 3.88, 0).name = 'radar1 pedestal';
    add(box(0.18, 0.18, 2.6, 0.03), mats.lamp, mx + 0.7, top + 4.2, 0).name = 'radar1 array';
    // yard + lights
    add(box(0.18, 0.18, 3.2, 0.03), mWhite, mx, top + 6.0, 0).name = 'mast yard';
    for(const s of [1,-1]){ add(cyl(0.03, 0.03, 0.6, 5), mWhite, mx, top + 5.7, s*1.45); add(box(0.2, 0.25, 0.2, 0.03), mats.lamp, mx, top + 5.35, s*1.45); }
    add(box(0.25, 0.3, 0.25, 0.03), mats.lamp, mx, top + 7.95, 0).name = 'masthead lamp';
    add(cyl(0.025, 0.04, 2.4, 5), mWhite, mx, top + 9.2, 0).name = 'top whip';
    // wire aerial to funnel top
    rod([mx, top + 6.0, 1.5], [5.3, 15.85, 1.0], 0.015, mWire);
    // radar 2 on pedestal aft
    add(box(0.7, 1.0, 0.7, 0.05), mCream, 8.95, top + 0.5, 0.0).name = 'radar2 pedestal';
    add(box(0.45, 0.35, 0.45, 0.04), mDark, 8.95, top + 1.17, 0);
    add(box(0.16, 0.16, 1.9, 0.03), mats.lamp, 8.95, top + 1.44, 0).name = 'radar2 array';
    // searchlights
    for(const s of [1,-1]){
      add(cyl(0.08, 0.1, 0.6, 6), mDark, 12.5, top + 0.3, s*2.9);
      const sl = add(cyl(0.22, 0.22, 0.45, 10), mWhite, 12.55, top + 0.75, s*2.9); sl.rotation.z = Math.PI/2;
      const ln = add(cyl(0.19, 0.19, 0.05, 10), mats.lamp, 12.79, top + 0.75, s*2.9); ln.rotation.z = Math.PI/2;
      // whip antennas
      add(cyl(0.08, 0.1, 0.3, 6), mDark, 9.0, top + 0.15, s*3.0);
      add(cyl(0.02, 0.03, 4.0, 5), mWhite, 9.0, top + 2.3, s*3.0).name = 'whip';
    }
    // binnacle / compass
    add(cyl(0.2, 0.25, 0.9, 8), mats.brass, 11.6, top + 0.45, 0).name = 'binnacle';
    add(cyl(0.3, 0.3, 0.2, 8), mats.brass, 11.6, top + 0.95, 0);
    // horn & DF loop
    add(box(0.4, 0.4, 0.4, 0.04), mDark, 10.6, top + 0.2, 1.7);
    const df = add(new THREE.TorusGeometry(0.35, 0.04, 4, 10), mDark, 10.6, top + 0.8, 1.7); df.rotation.y = 0.3;
    add(cyl(0.04, 0.04, 0.3, 5), mDark, 10.6, top + 0.4, 1.7);
  }

  // ---------------- trawl deck ----------------
  const D = DECK + 0.06;
  // trawl winch (twin warp drums) aft of deckhouse
  {
    const wx = 0.4;
    add(box(1.6, 0.4, 5.0, 0.05), mDark, wx, D + 0.2, 0).name = 'winch bed';
    add(box(1.3, 1.3, 1.2, 0.08), mats.olive, wx, D + 1.05, 0).name = 'winch gearbox';
    add(box(0.9, 0.8, 0.9, 0.06), mats.olive, wx + 0.3, D + 2.0, 0).name = 'winch motor';
    for(const s of [1,-1]){
      const dr = add(cyl(0.45, 0.45, 1.3, 10), mDark, wx, D + 1.05, s*1.35); dr.rotation.x = Math.PI/2;
      const wire = add(cyl(0.58, 0.58, 1.1, 10), mWire, wx, D + 1.05, s*1.35); wire.rotation.x = Math.PI/2;
      for(const o of [0.62, 2.08]){ const f = add(cyl(0.85, 0.85, 0.08, 12), mOchre, wx, D + 1.05, s*o); f.rotation.x = Math.PI/2; }
      add(box(0.5, 1.05, 0.25, 0.04), mats.olive, wx, D + 0.6, s*2.3).name = 'winch pedestal';
      // warp from drum to gantry block
      rod([wx - 0.3, D + 1.5, s*1.35], [-25.6, 13.35, s*1.15], 0.03, mWire).name = 'trawl warp';
      // guide rollers on deck
      add(box(0.5, 0.6, 0.5, 0.04), mDark, -8.5, D + 0.3, s*1.75);
      const gr = add(cyl(0.18, 0.18, 0.5, 8), mSteel, -8.5, D + 0.7, s*1.75); gr.rotation.x = Math.PI/2;
    }
  }
  // goalpost mast with derricks
  {
    const gx = -1.6, gtop = 14.2;
    for(const s of [1,-1]){
      add(box(0.45, gtop - D, 0.45, 0.05), mOchre, gx, (D + gtop)/2, s*2.7).name = 'goalpost leg';
      add(box(0.9, 0.12, 0.9, 0.02), mDark, gx, D + 0.06, s*2.7);
      // derrick boom
      add(box(0.6, 0.5, 0.6, 0.05), mOchre, gx - 0.35, D + 1.8, s*2.7).name = 'gooseneck';
      rod([gx - 0.6, D + 1.8, s*2.7], [-9.5, 11.2, s*2.2], 0.13, mOchre, 8).name = 'aft derrick';
      rod([gx, gtop - 0.3, s*2.6], [-9.45, 11.25, s*2.2], 0.03, mWire);
      rod([-9.5, 11.1, s*2.2], [-9.5, 8.6, s*2.2], 0.025, mWire);
      add(box(0.3, 0.45, 0.25, 0.03), mDark, -9.5, 8.4, s*2.2).name = 'hook';
      // lamp & ladder rungs
      add(box(0.3, 0.3, 0.3, 0.03), mats.lamp, gx - 0.35, 12.5, s*2.7);
      for(let k=0;k<12;k++) add(box(0.05, 0.04, 0.45, 0.005), mSteel, gx + 0.27, D + 1.0 + k*0.6, s*2.7);
    }
    add(box(0.5, 0.6, 5.9, 0.05), mOchre, gx, gtop + 0.3, 0).name = 'goalpost beam';
    for(const s of [1,-1]) add(box(0.3, 0.3, 0.3, 0.03), mats.lamp, gx + 0.35, gtop + 0.3, s*1.5).name = 'deck floodlight';
    add(cyl(0.12, 0.12, 2.0, 6), mOchre, gx, gtop + 1.6, 0).name = 'aft mast topmast';
    add(box(0.25, 0.25, 0.25, 0.03), mats.lamp, gx, gtop + 2.7, 0);
  }
  // fish hatches
  for(const hx of [-5.2, -11.0]){
    add(box(2.0, 0.5, 2.0, 0.06), mHullP, hx, D + 0.25, 0).name = 'fish hatch coaming';
    add(box(1.7, 0.12, 1.7, 0.03), mSteel, hx, D + 0.56, 0);
    for(const s of [1,-1]) add(box(0.12, 0.1, 0.4, 0.01), mDark, hx + s*0.6, D + 0.65, 0);
  }
  // net drum near ramp head
  {
    const nx = -17.0, ny = D + 1.5;
    const core = add(cyl(0.95, 0.95, 3.4, 12), mNet, nx, ny, 0); core.rotation.x = Math.PI/2; core.name = 'net on drum';
    for(let i=0;i<5;i++){ const r = add(cyl(0.98, 0.98, 0.12, 12), mOrange, nx, ny, -1.3 + i*0.65); r.rotation.x = Math.PI/2; }
    for(const s of [1,-1]){
      const f = add(cyl(1.35, 1.35, 0.1, 12), mOchre, nx, ny, s*1.75); f.rotation.x = Math.PI/2;
      add(box(0.4, 0.4, 0.4, 0.04), mDark, nx, ny, s*1.95).name = 'drum bearing';
      for(const o of [-1, 1]) rod([nx + o*0.9, D, s*1.95], [nx, ny, s*1.95], 0.1, mOchre).name = 'drum support';
      add(box(2.2, 0.12, 0.5, 0.02), mDark, nx, D + 0.06, s*1.95);
    }
    add(box(0.7, 0.6, 0.6, 0.05), mats.olive, nx, ny, -2.4).name = 'drum motor';
  }
  // net heap with floats, and spare floats
  {
    const heap = [[-13.4, 2.6, 1.6], [-13.8, 1.2, 1.3], [-14.6, 2.2, 1.1]];
    heap.forEach(([x, z, r], i) => { const h = add(new THREE.IcosahedronGeometry(r, 0), mNet, x, D + r*0.25, z); h.scale.set(1.2, 0.42, 0.9); h.rotation.y = i; });
    let s = 5; const rn = () => (s = (s*16807) % 2147483647) / 2147483647;
    const fg = new THREE.IcosahedronGeometry(0.17, 0);
    for(let i=0;i<34;i++){
      const a = rn()*Math.PI*2, rr = rn(), [hx, hz, R] = heap[i % 3];
      const x = hx + Math.cos(a)*rr*R*0.95, z = hz + Math.sin(a)*rr*R*0.7;
      const yTop = D + R*0.25 + R*0.42*Math.sqrt(Math.max(0, 1 - rr*rr)) * 0.9;
      add(fg, mOrange, x, yTop, z);
    }
    // float line along the net
    for(let i=0;i<10;i++) add(fg, mOrange, -12.2 + i*0.45, D + 0.17, 0.9 + Math.sin(i*0.9)*0.35);
    // coil of rope
    for(let k=0;k<3;k++){ const c = add(new THREE.TorusGeometry(0.55 - k*0.12, 0.07, 4, 12), mats.canvas, -7.2, D + 0.07 + k*0.1, -3.0); c.rotation.x = Math.PI/2; }
  }
  // headline floats strung across deck at ramp head
  for(let i=0;i<12;i++) add(new THREE.IcosahedronGeometry(0.19, 0), mOrange, -19.0, D + 0.19, -2.75 + i*0.5);
  rod([-19.0, D + 0.19, -2.9], [-19.0, D + 0.19, 2.9], 0.03, mWire);
  // bollards / bitts along main deck
  for(const s of [1,-1]) for(const bx of [-25.5, -21.0, -9.0, -3.2]){
    const bz = s*(hw(bx, DECK) - 0.65);
    add(box(1.0, 0.1, 0.45, 0.02), mDark, bx, D + 0.05, bz).name = 'bitts';
    for(const o of [-0.28, 0.28]) add(cyl(0.15, 0.15, 0.6, 8), mDark, bx + o, D + 0.35, bz);
  }
  // fairleads, gooseneck vents, deck lockers, pound boards
  for(const s of [1,-1]){
    for(const fx of [-23.0, -6.0]) add(box(0.5, 0.3, 0.35, 0.04), mDark, fx, D + 0.3, s*(hw(fx, DECK) - 0.15));
    for(const vx of [-12.5, -2.6]){
      const vz = s*(hw(vx, DECK) - 0.5);
      add(cyl(0.14, 0.14, 0.9, 6), mHullP, vx, D + 0.45, vz);
      const g = add(new THREE.TorusGeometry(0.2, 0.12, 4, 8, Math.PI), mHullP, vx, D + 0.9, vz + s*0.2); g.rotation.y = Math.PI/2;
    }
    add(box(1.6, 0.9, 0.8, 0.05), mOchre, -6.8, D + 0.45, s*3.5).name = 'deck locker';
    // pound boards
    for(let k=0;k<3;k++) add(box(0.08, 0.6, 2.4, 0.01), mWood, -3.6 - k*1.8, D + 0.3, s*2.6);
  }
  // ---------------- stern gantry, blocks, otter boards ----------------
  {
    const gx0 = -24.6, gx1 = -25.6, gtop = 14.2;
    for(const s of [1,-1]){
      const z = s*3.3;
      add(box(1.1, 0.2, 1.0, 0.03), mDark, gx0, D + 0.1, z).name = 'gantry foot';
      beam([gx0, D + 0.1, z], [gx1, gtop, z], 0.6, 0.6, mOchre).name = 'gantry leg';
      // hydraulic ram
      add(box(0.6, 0.35, 0.6, 0.04), mDark, -21.8, D + 0.18, z);
      rod([-21.8, D + 0.3, z], [-23.4, 8.3, z], 0.16, mSteel, 8).name = 'ram cylinder';
      rod([-23.3, 8.2, z], [gx0 - 0.55, 10.0, z], 0.08, M(0xc8c8c8, {roughness:0.4}), 6).name = 'ram rod';
      // ladder rungs on leg
      for(let k=0;k<10;k++){ const y = D + 0.8 + k*0.7, x = gx0 + (gx1 - gx0)*(y - D)/(gtop - D) + 0.32; add(box(0.05, 0.04, 0.4, 0.005), mSteel, x, y, z); }
      // knee bracing
      beam([gx1 + 0.05, gtop - 1.6, z], [gx1, gtop + 0.1, s*2.0], 0.3, 0.3, mOchre);
      // gantry blocks
      add(cyl(0.05, 0.05, 0.7, 5), mSteel, gx1, gtop - 0.3, s*1.15);
      const blk = add(cyl(0.45, 0.45, 0.3, 10), mOchre, gx1, 13.4, s*1.15); blk.rotation.x = Math.PI/2; blk.name = 'gantry block';
      add(box(0.25, 0.9, 0.36, 0.03), mDark, gx1, 13.5, s*1.15);
      // otter board hanging on chains outboard
      const dz = s*4.75;
      add(box(0.4, 0.4, 0.5, 0.04), mDark, gx1, gtop + 0.3, s*4.6).name = 'door bracket';
      chain([gx1, gtop + 0.1, dz], [gx1 - 1.05, 11.45, dz], 1.1);
      chain([gx1, gtop + 0.1, dz], [gx1 + 1.05, 11.45, dz], 1.1);
      const dg = group(gx1, 10.6, dz);
      const R = 0.5, W = 1.45, H = 0.85, pts = [];
      for(let i=0;i<=16;i++){ const a = i/16*Math.PI*2; const cx = Math.cos(a) > 0 ? W - R : -(W - R), cy = Math.sin(a) > 0 ? H - R : -(H - R); pts.push([cx + Math.cos(a)*R, cy + Math.sin(a)*R]); }
      extrude(pts, 0.14, mDoor, 0, dg, 0.03).name = 'otter board';
      add(box(2.9, 0.18, 0.3, 0.03), mSteel, 0, -0.85, 0, dg).name = 'door shoe';
      for(const o of [-0.8, 0, 0.8]) add(box(0.12, 1.5, 0.22, 0.02), mDoor, o, 0, s*0.05, dg);
      for(const o of [-1.05, 1.05]) add(box(0.25, 0.25, 0.28, 0.03), mSteel, o, 0.82, 0, dg);
      add(box(2.4, 0.06, 0.02, 0.005), mTeam, 0, 0.35, s*0.18, dg);
      // fender pad on hull behind door
    }
    add(box(0.8, 0.75, 9.8, 0.06), mOchre, gx1, gtop + 0.37, 0).name = 'gantry beam';
    add(box(0.4, 0.35, 9.6, 0.04), mOchre, gx1 + 0.15, gtop + 0.92, 0);
    // centre net block
    add(cyl(0.05, 0.05, 0.8, 5), mSteel, gx1, gtop - 0.35, 0);
    const cb = add(cyl(0.6, 0.6, 0.35, 10), mOchre, gx1, 13.3, 0); cb.rotation.x = Math.PI/2; cb.name = 'net block';
    add(box(0.3, 1.1, 0.45, 0.03), mDark, gx1, 13.4, 0);
    rod([gx1, 12.8, 0], [-24.0, 6.4, 0], 0.035, mWire).name = 'codend wire';
    // floodlights on beam
    for(const s of [1,-1]) for(const z of [0.6, 2.6]){ add(box(0.35, 0.3, 0.3, 0.03), mats.lamp, gx1 + 0.55, gtop + 0.3, s*z); }
    add(cyl(0.05, 0.05, 1.8, 5), mOchre, gx1, gtop + 1.8, 0);
    add(box(0.2, 0.2, 0.2, 0.03), mats.lamp, gx1, gtop + 2.75, 0).name = 'stern light';
    // stern rail across gantry walkway
    rail([[gx1 - 0.35, 4.9], [gx1 - 0.35, -4.9]], gtop + 0.75, 0.8, 1.2, mOchre);
  }
  // stern name / life rings on transom bulwark
  for(const s of [1,-1]){ lifering(-27.08, DECK + 0.55, s*3.3, Math.PI/2); }
}});
