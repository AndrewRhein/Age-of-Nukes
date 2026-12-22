registerVehicle({ id:'home-colonial', name:'Colonial House', nation:'United States', role:'Brick colonial home with a columned portico', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI, T = mats.team;
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const pickOf = a => a[Math.floor(rnd()*a.length)];
  // cached plain boxes / cylinders: b(w,h,d) centred, sharing geometry
  const cache = new Map(), memo = (k, f) => { if(!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  const R = v => Math.round(v*100)/100;
  const b = (P, w,h,d, mat, x,y,z) => { w=R(w);h=R(h);d=R(d); return add(memo('b'+w+','+h+','+d, () => new THREE.BoxGeometry(w,h,d)), mat, x,y,z, P); };
  const c = (P, rt,rb,h,seg, mat, x,y,z) => add(memo('c'+[rt,rb,h,seg], () => cyl(rt,rb,h,seg)), mat, x,y,z, P);
  // wall frame: local +X points out of the wall. dir: 0 = street, 1 = +Z side, 2 = rear, 3 = -Z side
  const YAW = [0, -PI/2, PI, PI/2];
  const face = (x,y,z, dir=0, P) => { const g = group(x,y,z, P); g.rotation.y = YAW[dir]; return g; };
  const turned = (x,y,z, yaw, P) => { const g = group(x,y,z, P); g.rotation.y = yaw; return g; };
  // horizontal courses (brick or clapboard) on a wall frame; span(y) -> [z0,z1]
  function courses(G, y0, y1, pitch, gap, mat, span, thick=0.05, tilt=0){
    const n = Math.round((y1-y0)/pitch), p = (y1-y0)/n;
    for(let i=0;i<n;i++){ const y = y0+p*(i+0.5), s = span(y+p/2); if(s[1]-s[0] < 0.15) continue;
      const m = b(G, thick, p-gap, s[1]-s[0], mat, thick/2-0.01, y, (s[0]+s[1])/2); if(tilt) m.rotation.z = tilt; }
  }
  // one roof slope. frame origin = ridge, local +X runs down the slope, local Z along the ridge
  function slope(P, yaw, half, rise, z0, z1, o){
    const g = group(0,0,0,P), s = group(0,0,0,g); g.rotation.y = yaw; s.rotation.z = -Math.atan2(rise, half);
    if(yaw){ const t = z0; z0 = -z1; z1 = -t; }
    const L = Math.hypot(half, rise), W = z1-z0, mid = (z0+z1)/2;
    b(s, L, 0.14, W, o.under, L/2, -0.07, mid);
    b(s, L-0.06, 0.05, W-0.06, o.trim, L/2, -0.15, mid);   // painted soffit
    const n = Math.max(3, Math.round(L/(o.row||0.44))), p = L/n;
    for(let i=0;i<n;i++){
      const blue = o.blue && o.blue.includes(n-1-i);
      let z = z0; while(z < z1-0.01){
        let w = blue ? 1.2 : (o.tile||1.0)*(0.6+rnd()*0.9); if(z1-z-w < 0.4) w = z1-z;
        const m = b(s, p+0.02, 0.05, w-(blue?0.03:0), blue ? T : pickOf(o.tiles), p*(i+0.5), 0.035, z+w/2); m.rotation.z = 0.07; z += w; }
    }
    for(const e of [z0, z1]) { if(o.noBack && e*(yaw?-1:1) < 0) continue; b(s, L+0.04, 0.3, 0.1, o.trim, L/2, -0.09, e+(e===z0?-0.04:0.04)); }
    if(o.gutter !== false) b(s, 0.12, 0.2, W+0.18, o.trim, L+0.03, -0.08, mid);
    return s;
  }
  // gable roof with solid gable wall under it. local Z = ridge direction, origin = ridge top; wall from w0..w1, roof from z0..z1
  function gable(G, half, rise, z0, z1, w0, w1, wallMat, o){
    slope(G, 0, half, rise, z0, z1, o); slope(G, PI, half, rise, z0, z1, o);
    const over = o.over||0.4, k = rise/half;
    extrude([[-(half-over), -rise+over*k-0.17*Math.hypot(1,k)-0.05], [half-over, -rise+over*k-0.17*Math.hypot(1,k)-0.05], [0, -0.16*Math.hypot(1,k)]], w1-w0, wallMat, (w0+w1)/2, G, 0);
    b(G, 0.3, 0.12, z1-z0+0.12, o.ridge||o.under, 0, 0.07, (z0+z1)/2);
  }
  const brick = paint(0xa04a34), brickD = paint(0x7c3425), brickL = paint(0xb96048), mortar = paint(0x6b3126);
  const white = paint(0xf3efe4), stone = paint(0xc9c2b2), lawn = paint(0x5d8f3a), walk = paint(0xb7a58c), deck = paint(0x9a948a);
  const slate = [0x56606b, 0x4c5560, 0x626d78, 0x515b63, 0x5b626c].map(h => paint(h)), slateD = paint(0x3b434c);
  const shut = paint(0x22332f), black = M(0x23282b), glass = mats.glass, brass = mats.brass, lamp = mats.lamp, clay = paint(0xb5653f);
  const X0=-6.35, X1=3.6, ZW=8.65, F=0.75, WT=7.45, CX=(X0+X1)/2, EY=7.8, HALF=(X1-X0)/2+0.45, RISE=5.4, RY=EY+RISE, KS=RISE/HALF;
  const roofY = x => RY-Math.abs(x-CX)*KS;
  const ro = {under:slateD, tiles:slate, trim:white, ridge:slateD, over:0.45};

  // ---- pad, foundation, body ----
  b(undefined, 14,0.12,20, lawn, 0,0.06,0);
  b(undefined, X1-X0+0.24, F-0.1, ZW*2+0.24, stone, CX, F/2+0.05, 0);
  b(undefined, X1-X0, WT-F+0.3, ZW*2, mortar, CX, (WT+F)/2+0.15, 0);
  b(undefined, X1-X0+0.3, 0.12, ZW*2+0.3, white, CX, F, 0);
  const G = [face(X1,0,0,0), face(CX,0,ZW,1), face(X0,0,0,2), face(CX,0,-ZW,3)], HW = [ZW, (X1-X0)/2, ZW, (X1-X0)/2];
  G.forEach((g,i) => {
    const w = HW[i], end = i%2;
    courses(g, F+0.06, 6.9, 0.3, 0.05, brick, () => [-w, w]);
    for(let k=0;k<(end?50:80);k++) b(g, 0.05, 0.22, 0.5, rnd()<0.5?brickL:brickD, 0.035+rnd()*0.03, F+0.21+0.293*Math.floor(rnd()*20.9), (rnd()*2-1)*(w-0.5));
    // belt course, team frieze, cornice with dentils
    b(g, 0.16, 0.26, w*2+0.2, white, 0.06, 4.05, 0);
    b(g, 0.14, 0.5, w*2+0.2, T, 0.06, 7.1, 0);
    b(g, 0.2, 0.12, w*2+0.3, white, 0.08, 6.82, 0); 
    b(g, 0.3, 0.14, w*2+0.5, white, 0.12, 7.42, 0);
    if(!end){ b(g, 0.46, 0.22, w*2+0.6, white, 0.2, 7.64, 0); for(let z=-w+0.15;z<w;z+=0.36) if(i===2||Math.abs(z)>4.6) b(g, 0.14, 0.16, 0.18, white, 0.3, 7.44, z); }
    // corner quoins
    for(const s of [-1,1]) for(let k=0;k<13;k++) b(g, 0.12, 0.34, k%2?0.62:0.4, white, 0.05, F+0.3+k*0.46, s*(w+0.04-(k%2?0.31:0.2)));
  });

  // ---- windows ----
  function win(g, y, z, w, h, o={}){
    const f = group(0, y, z, g), nC = o.cols||3, nR = o.rows||4, tr = o.trim||white;
    b(f, 0.08,h,w, glass, 0.06,0,0);
    for(let i=1;i<nC;i++) b(f, 0.05,h,0.05, white, 0.11,0,-w/2+w*i/nC);
    for(let i=1;i<nR;i++) b(f, i*2===nR?0.09:0.05, i*2===nR?0.1:0.05, w, white, 0.12, -h/2+h*i/nR, 0);
    for(const s of [-1,1]) b(f, 0.18,h+0.24,0.13, tr, 0.08,0,s*(w/2+0.06));
    b(f, 0.18,0.14,w+0.2, tr, 0.09,h/2+0.06,0);
    b(f, 0.28,0.12,w+0.42, tr, 0.12,-h/2-0.08,0);
    if(o.key!==false){ b(f, 0.16,0.24,w+0.5, white, 0.07,h/2+0.24,0); b(f, 0.24,0.36,0.22, white, 0.09,h/2+0.27,0); }
    if(o.shut) for(const s of [-1,1]){ const zz = s*(w/2+0.42);
      b(f, 0.08,h+0.1,0.54, shut, 0.08,0,zz);
      for(const yy of [-h/4,h/4]) for(let k=-2;k<=2;k++) b(f, 0.05,0.07,0.38, shut, 0.13,yy+k*h*0.085,zz).rotation.z = -0.5;
      b(f, 0.06,0.09,0.54, shut, 0.12,0,zz); b(f, 0.05,0.16,0.06, black, 0.12,-h/2+0.2,zz+s*0.22); }
    return f;
  }
  for(const g of [G[0],G[2]]) for(const z of [-6.45,-3.15,0,3.15,6.45]) for(const y of [2.45,5.5]){
    if(z===0 && (y<3 || g===G[0])) continue;
    win(g, y, z, 1.25, y<3?2.1:1.9, {shut:true});
  }
  for(const g of [G[1],G[3]]) for(const s of [-1,1]) for(const y of [2.45,5.5]) win(g, y, s*3.1, 1.15, y<3?2.1:1.9, {shut:true});

  // ---- main roof, gable ends ----
  const roof = group(CX, RY, 0);
  gable(roof, HALF, RISE, -ZW-0.3, ZW+0.3, -ZW, ZW, mortar, Object.assign({blue:[2,3], tile:0.95, row:0.42}, ro));
  for(const i of [1,3]){ const g = G[i], hw = y => Math.max(0, (RY-y-0.32)/KS-0.12);
    courses(g, 7.55, RY-0.6, 0.3, 0.05, brick, y => [-hw(y), hw(y)]);
    for(const s of [-1,1]){ // round attic lights beside the stack
      const q = group(0, 8.75, s*1.72, g), disc = (r,t,m) => { c(q, r,r,t,20, m, 0.06,0,0).rotation.z = PI/2; };
      disc(0.62,0.16,white); disc(0.47,0.22,glass);
      for(let k=0;k<4;k++) b(q, 0.05,0.94,0.05, white, 0.18,0,0).rotation.x = k*PI/4;
      for(let k=0;k<4;k++){ const a = k*PI/2; b(q, 0.22,0.26,0.2, white, 0.07,Math.sin(a)*0.66,Math.cos(a)*0.66); }
    } }
  // snow guards on both slopes
  for(const s of [-1,1]) for(let z=-8.2;z<=8.2;z+=0.55) if(s<0 || Math.abs(z)>4.9) b(undefined, 0.1,0.14,0.08, black, CX+s*(HALF-0.45), roofY(CX+HALF-0.45)+0.14, z);

  // ---- end chimneys ----
  for(const s of [-1,1]){
    const g = group(CX, 0, s*(ZW+0.42)), top = 15.0;
    b(g, 2.7,0.7,1.02, stone, 0,0.4,0);
    b(g, 2.4,3.6,0.84, mortar, 0,2.5,0);
    frustum([[-1.2,-0.42],[1.2,-0.42],[1.2,0.42],[-1.2,0.42]], [[-0.9,-0.42],[0.9,-0.42],[0.9,0.42],[-0.9,0.42]], 4.3, 5.2, brickD, g);
    b(g, 1.8,top-5.2,0.84, mortar, 0,(top+5.2)/2,0);
    const up = group(0,0,-s*0.2,g); b(up, 1.8,2.6,1.24, mortar, 0,top-1.3,0);          // stack thickens where it clears the roof
    for(let y=0.92;y<4.2;y+=0.3) b(g, 2.5,0.25,0.94, brick, 0,y,0);
    for(let y=5.36;y<top-2.6;y+=0.3) b(g, 1.9,0.25,0.94, brick, 0,y,0);
    for(let y=top-2.5;y<top-0.1;y+=0.3) b(up, 1.9,0.25,1.34, brick, 0,y,0);
    for(let k=0;k<26;k++){ const y = 5.36+0.3*Math.floor(rnd()*23); b(g, 0.5,0.22,0.08, rnd()<0.5?brickL:brickD, (rnd()-0.5)*1.2, y, s*(0.45+rnd()*0.03)); }
    b(up, 2.06,0.62,1.5, T, 0,top-1.25,0); for(const y of [top-1.62,top-0.88]) b(up, 2.14,0.12,1.58, white, 0,y,0);
    b(up, 2.1,0.16,1.54, brickD, 0,top-0.2,0); b(up, 2.3,0.18,1.7, brick, 0,top-0.04,0); b(up, 2.5,0.16,1.9, white, 0,top+0.12,0);
    for(const x of [-0.62,0,0.62]){ c(up, 0.2,0.25,0.55,10, clay, x,top+0.45,0); c(up, 0.26,0.26,0.1,10, clay, x,top+0.72,0); c(up, 0.15,0.15,0.03,10, black, x,top+0.78,0); }
    for(const x of [-1,1]) for(let k=0;k<4;k++) b(g, 0.16,0.24,0.94, brick, x*(1.17-k*0.078),4.42+k*0.23,0);
  }

  // ---- dormers: three front, three rear ----
  function dormer(dir, z){
    const s = dir?-1:1, x = CX+s*3.35, y0 = roofY(x)-0.1, g = face(x, y0, z, dir), h = 1.75, w = 1.75;
    b(g, 2.6,h,w, white, -1.3,h/2,0);
    for(const t of [-1,1]) for(let k=0;k<6;k++) b(g, 2.4,0.2,0.06, white, -1.2, 0.35+k*0.24, t*(w/2+0.02)).rotation.x = -t*0.12;
    win(g, 0.98, 0, 0.95, 1.2, {key:false, rows:4});
    for(const t of [-1,1]){ b(g, 0.16,h,0.24, white, 0.05,h/2,t*(w/2-0.1)); }
    b(g, 0.2,0.24,w+0.1, T, 0.05,h-0.02,0); b(g, 0.26,0.1,w+0.26, white, 0.08,h+0.12,0); b(g, 0.3,0.12,w+0.16, white, 0.08,0.24,0);
    const r = turned(0,h+1.02,0, PI/2, g);
    gable(r, 1.18, 0.95, -2.9, 0.3, -2.7, 0.06, white, Object.assign({}, ro, {over:0.26, row:0.36, tile:0.8, noBack:true}));
    c(g, 0.2,0.2,0.1,10, T, 0.1,h+0.42,0).rotation.z = PI/2;
  }
  for(const d of [0,2]) for(const z of [-5.5,0,5.5]) dormer(d, z);

  // ---- two-storey portico ----
  const PW = 4.45, PX = 5.75, PO = 6.05;
  b(undefined, PO-X1,F-0.06,PW*2, brick, (PO+X1)/2,F/2,0); b(undefined, PO-X1+0.12,0.12,PW*2+0.2, stone, (PO+X1)/2+0.02,F,0);
  for(let y=0.2;y<F-0.1;y+=0.2) b(undefined, PO-X1+0.06,0.05,PW*2+0.06, mortar, (PO+X1)/2,y,0);
  for(let i=0;i<4;i++){ const h = F-(i+1)*0.15; b(undefined, 0.23*(i+1),0.15,4.6, stone, PO+0.115*(i+1),h,0); }
  for(const s of [-1,1]){ b(undefined, 0.8,0.62,0.5, brick, PO+0.42,0.4,s*2.5); b(undefined, 0.88,0.12,0.6, stone, PO+0.42,0.76,s*2.5);
    c(undefined, 0.1,0.14,0.2,8, black, PO+0.42,0.9,s*2.5); b(undefined, 0.26,0.4,0.26, lamp, PO+0.42,1.2,s*2.5); c(undefined, 0.05,0.26,0.18,4, black, PO+0.42,1.48,s*2.5); }
  const colZ = [-3.95,-1.5,1.5,3.95], y0 = F+0.06, yT = 6.85;
  colZ.forEach(z => {
    const g = group(PX-0.15,0,z); b(g, 0.98,0.2,0.98, white, 0,y0+0.1,0); c(g, 0.44,0.47,0.16,16, white, 0,y0+0.28,0); c(g, 0.33,0.39,yT-y0-0.8,16, white, 0,(yT+y0)/2-0.04,0);
    for(let k=0;k<12;k++){ const a = k/12*2*PI, m = b(g, 0.05,yT-y0-1.0,0.07, white, Math.cos(a)*0.37,(yT+y0)/2-0.04,Math.sin(a)*0.37); m.rotation.y = -a; }
    c(g, 0.42,0.36,0.14,16, white, 0,yT-0.42,0);
    for(const s of [-1,1]) c(g, 0.17,0.17,0.86,10, white, 0,yT-0.27,s*0.4).rotation.z = PI/2;
    b(g, 0.94,0.16,1.02, white, 0,yT-0.08,0);
    const p = b(undefined, 0.16,yT-y0,0.6, white, X1+0.1,(yT+y0)/2,z); b(undefined, 0.24,0.3,0.76, white, X1+0.13,yT-0.15,z); b(undefined, 0.24,0.3,0.76, white, X1+0.13,y0+0.15,z);
  });
  // entablature, ceiling, pediment
  b(undefined, PO-X1+0.05,0.28,PW*2, white, (PO+X1)/2,yT+0.14,0); b(undefined, PO-X1+0.12,0.4,PW*2+0.14, T, (PO+X1)/2,yT+0.46,0);
  b(undefined, PO-X1+0.3,0.2,PW*2+0.5, white, (PO+X1)/2+0.05,yT+0.78,0);
  for(let z=-PW;z<=PW+0.01;z+=PW/13) b(undefined, 0.14,0.16,0.18, white, PO+0.16,yT+0.62,z);
  for(const s of [-1,1]) for(let x=X1+0.6;x<PO;x+=0.36) b(undefined, 0.18,0.16,0.14, white, x,yT+0.62,s*(PW+0.12));
  const PR = 2.3, ped = turned(PO, 7.72+PR, 0, PI/2);
  gable(ped, PW+0.4, PR, -4.4, 0.4, -4.2, 0.02, white, Object.assign({}, ro, {over:0.4, row:0.42, tile:0.9, noBack:true, blue:[1]}));
  const tf = face(PO+0.03,8.62,0,0); const orb = (r,t,m,x) => { const o = c(tf, r,r,t,20, m, x,0,0); o.rotation.z = PI/2; };
  orb(0.72,0.14,white,0.04); orb(0.58,0.2,T,0.05); 
  for(let k=0;k<4;k++) b(tf, 0.06,1.14,0.06, white, 0.17,0,0).rotation.x = k*PI/4;
  for(const s of [-1,1]) for(let k=0;k<9;k++) { const z = 0.65+k*0.42; b(tf, 0.14,0.12,0.16, white, 0.1, 9.82-z*PR/(PW+0.4)-8.62-0.16, s*z); }

  // ---- entrance, balcony, back door ----
  function door(g, y, tall){ const f = group(0,y,0,g);
    b(f, 0.12,2.3,1.1, T, 0.1,1.15,0); for(const [yy,h] of [[0.45,0.5],[1.15,0.6],[1.85,0.5]]) for(const s of [-1,1]) b(f, 0.06,h,0.36, T, 0.18,yy,s*0.25);
    c(f, 0.06,0.06,0.1,8, brass, 0.22,1.05,0.42).rotation.z = PI/2; b(f, 0.05,0.14,0.14, brass, 0.2,1.5,0);
    for(const s of [-1,1]){ b(f, 0.22,2.35,0.14, white, 0.1,1.17,s*0.64);
      if(tall){ b(f, 0.08,1.7,0.36, glass, 0.08,1.4,s*0.9); b(f, 0.1,0.5,0.36, white, 0.08,0.27,s*0.9); for(let k=1;k<4;k++) b(f, 0.05,0.05,0.36, white, 0.14,0.55+k*0.42,s*0.9); b(f, 0.26,2.6,0.24, white, 0.1,1.3,s*1.2); } }
    b(f, 0.3,0.22,tall?2.8:1.6, white, 0.12,2.45,0); 
    if(tall){ const fan = add(new THREE.CylinderGeometry(1.0,1.0,0.14,16,1,false,0,PI), glass, 0.1,2.56,0, f); fan.rotation.set(0,0,PI/2); 
      for(let k=0;k<=6;k++){ const a = k*PI/6; b(f, 0.06,0.95,0.05, white, 0.19,2.56+Math.sin(a)*0.48,Math.cos(a)*0.48).rotation.x = PI/2-a; }
      for(let k=0;k<9;k++){ const a = (k+0.5)*PI/9; b(f, 0.24,0.17,0.38, white, 0.1,2.56+Math.sin(a)*1.05,Math.cos(a)*1.05).rotation.x = -(a-PI/2)*1; } }
    return f; }
  door(G[0], y0, true);
  for(const s of [-1,1]){ b(G[0], 0.12,0.1,0.12, black, 0.1,2.9,s*1.62); b(G[0], 0.22,0.42,0.22, lamp, 0.24,2.72,s*1.62); b(G[0], 0.28,0.08,0.28, black, 0.24,2.97,s*1.62); }
  const bal = group(X1,4.3,0); b(bal, 1.1,0.16,2.8, white, 0.55,0,0); for(const z of [-1.1,0,1.1]) b(bal, 0.7,0.22,0.14, white, 0.38,-0.16,z);
  const rail = (P,x0,z0,x1,z1,y,h=0.9) => { const L = Math.hypot(x1-x0,z1-z0), g = turned((x0+x1)/2,y,(z0+z1)/2, -Math.atan2(z1-z0,x1-x0), P);
    b(g, L,0.09,0.12, white, 0,h,0); b(g, L,0.07,0.09, white, 0,0.12,0); const n = Math.round(L/0.2); for(let i=1;i<n;i++) b(g, 0.05,h-0.14,0.05, white, -L/2+i*L/n,h/2+0.05,0); };
  rail(bal,1.02,-1.34,1.02,1.34,0.06); for(const s of [-1,1]){ rail(bal,0.05,s*1.34,1.02,s*1.34,0.06); b(bal, 0.13,1.05,0.13, white, 1.02,0.55,s*1.34); }
  { const f = group(0,5.6,0,G[0]); b(f, 0.08,2.3,1.5, glass, 0.07,0,0); for(const z of [-0.8,0,0.8]) b(f, 0.18,2.5,0.12, white, 0.09,0,z); for(let k=1;k<5;k++) b(f, 0.05,0.05,1.5, white, 0.13,-1.15+k*0.46,0); for(const z of [-0.4,0.4]) b(f, 0.05,2.3,0.05, white, 0.13,0,z); b(f, 0.24,0.2,1.95, white, 0.1,1.2,0); }
  for(const [a,z] of [[-3.95,-2.75],[3.95,2.75]]) rail(undefined, PX-0.15,a+(a<0?0.4:-0.4),PX-0.15,z, y0);
  for(const s of [-1,1]){ b(undefined, 0.16,1.05,0.16, white, PX-0.15,y0+0.52,s*2.75); rail(undefined, X1+0.2,s*(PW-0.15),PX-0.6,s*(PW-0.15), y0); }
  // rear door with hood and stoop (inside the lot)
  door(G[2], F, false); { const g = G[2]; b(g, 0.5,F-0.1,2.2, stone, 0.3,F/2,0); b(g, 0.56,0.1,2.3, stone, 0.3,F-0.04,0); 
    b(g, 0.55,0.14,2.3, white, 0.3,3.42,0); b(g, 0.5,0.12,2.1, slateD, 0.3,3.54,0); for(const s of [-1,1]) b(g, 0.4,0.5,0.14, white, 0.24,3.1,s*0.95); }
  // downpipes, cellar lights, meter, vents
  for(const sx of [0,2]) for(const s of [-1,1]){ const g = G[sx]; b(g, 0.12,6.6,0.14, white, 0.16,4.0,s*(ZW-0.85)); b(g, 0.3,0.12,0.14, white, 0.24,0.7,s*(ZW-0.85)); for(const y of [1.6,3.4,5.6]) b(g, 0.17,0.08,0.22, white, 0.15,y,s*(ZW-0.85)); }
  for(const g of G) for(const s of [-1,1]) { b(g, 0.08,0.32,0.8, black, 0.14,0.4,s*(g===G[0]?6.45:3.1)); for(let k=-1;k<2;k++) b(g, 0.05,0.32,0.05, white, 0.2,0.4,s*(g===G[0]?6.45:3.1)+k*0.2); }
  b(G[2], 0.2,0.5,0.35, deck, 0.12,1.7,-4.75); c(G[2], 0.12,0.12,0.12,10, glass, 0.26,1.75,-4.75).rotation.z = PI/2; c(G[2], 0.04,0.04,1.1,6, deck, 0.12,0.95,-4.75);
  for(const z of [-2.8,2.8]){ c(undefined, 0.09,0.09,0.7,8, white, CX-1.6,roofY(CX-1.6)+0.3,z); c(undefined, 0.15,0.15,0.08,8, slateD, CX-1.6,roofY(CX-1.6)+0.66,z); }
}});
