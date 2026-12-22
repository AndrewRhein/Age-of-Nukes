registerVehicle({ id:'home-victorian', name:'Victorian House', nation:'United States', role:'Queen Anne home with a corner turret', build(K){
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
  // fish-scale shingles on a wall frame, rows from y0 to y1, clipped to span(y)
  const scaleGeo = new THREE.CylinderGeometry(0.32,0.32,0.05,10); scaleGeo.rotateZ(PI/2);
  function scales(G, y0, y1, span, matsList, x=0.05){
    let i = 0; for(let y=y0;y<y1;y+=0.4,i++){ const s = span(y+0.1), mid = (s[0]+s[1])/2;
      for(let z=mid-Math.ceil((mid-s[0])/0.61)*0.61+(i%2)*0.305; z<s[1]-0.29; z+=0.61) if(z>s[0]+0.29) add(scaleGeo, matsList[Math.floor(i/2)%matsList.length], x,y,z, G).rotation.z = 0.12; }
  }
  const wallY = paint(0xe9b94a), wallD = paint(0xd6a23a), cream = paint(0xfbf3df), plum = paint(0x7a3358), teal = paint(0x3f9c92), tealD = paint(0x2f7f79), tealL = paint(0x6dbcae);
  const stone = paint(0x9d8f86), lawn = paint(0x5d8f3a), deck = paint(0xa9805a), brick = paint(0x9c4a38), brickD = paint(0x743528), iron = M(0x23262b);
  const roofs = [0x5d4668, 0x54405f, 0x684f73, 0x5a4a69, 0x4e3a58].map(h => paint(h)), roofD = paint(0x3d2d47), glass = mats.glass, lamp = mats.lamp, brass = mats.brass, clay = paint(0xb5653f);
  const X0=-6.45, X1=2.9, Z0=-9.35, Z1=5.3, F=0.85, WT=7.5, CX=(X0+X1)/2, CZ=(Z0+Z1)/2, HX=(X1-X0)/2, HZ=(Z1-Z0)/2;
  const HALF=HX+0.45, RISE=6.3, RY=WT+0.05+RISE, KS=RISE/HALF, TX=2.65, TZ=5.55, TR=2.15;      // T* = turret centre and radius
  const ro = {under:roofD, tiles:roofs, trim:cream, ridge:plum, over:0.45, row:0.46, tile:1.3};

  // ---- pad and main body ----
  b(undefined, 14,0.12,20, lawn, 0,0.06,0);
  b(undefined, X1-X0+0.2,F,Z1-Z0+0.2, stone, CX,F/2+0.02,CZ);
  b(undefined, X1-X0,WT-F+0.2,Z1-Z0, wallD, CX,(WT+F)/2+0.1,CZ);
  const G = [face(X1,0,CZ,0), face(CX,0,Z1,1), face(X0,0,CZ,2), face(CX,0,Z0,3)], HW = [HZ,HX,HZ,HX];
  function trimWall(g, w){       // clapboard, corner boards, belt course, team frieze, brackets
    courses(g, F+0.1, 4.1, 0.23, 0.02, wallY, () => [-w,w], 0.06, 0.08); courses(g, 4.5, 6.85, 0.23, 0.02, wallY, () => [-w,w], 0.06, 0.08);
    for(const s of [-1,1]){ b(g, 0.16,WT-F,0.26, cream, 0.06,(WT+F)/2,s*(w-0.06)); b(g, 0.2,0.3,0.36, plum, 0.07,F+0.2,s*(w-0.06)); }
    b(g, 0.2,0.16,w*2+0.16, cream, 0.06,F+0.02,0);
    b(g, 0.12,0.3,w*2+0.1, teal, 0.05,4.3,0); for(const y of [4.1,4.5]) b(g, 0.2,0.1,w*2+0.2, cream, 0.07,y,0);
    b(g, 0.12,0.42,w*2+0.1, T, 0.06,7.08,0); b(g, 0.18,0.1,w*2+0.2, cream, 0.07,6.83,0); b(g, 0.3,0.14,w*2+0.4, cream, 0.1,7.36,0);
    const n = Math.round(w*2/0.75); for(let i=0;i<=n;i++){ const z = -w+0.12+(w*2-0.24)*i/n; b(g, 0.3,0.16,0.12, cream, 0.2,7.22,z); b(g, 0.16,0.24,0.12, plum, 0.14,7.06,z); }
  }
  G.forEach((g,i) => trimWall(g, HW[i]));

  // ---- windows: tall sashes with hood moulds ----
  function win(g, y, z, w, h, o={}){
    const f = group(o.x||0, y, z, g);
    b(f, 0.08,h,w, glass, 0.08,0,0); b(f, 0.08,0.1,w, cream, 0.13,0,0); b(f, 0.05,h/2,0.05, cream, 0.13,-h/4,0); 
    b(f, 0.05,0.05,w, cream, 0.13,h/4,0); for(const s of [-1,1]) b(f, 0.05,h/2,0.05, cream, 0.13,h/4,s*w/6);
    for(const s of [-1,1]){ b(f, 0.2,h+0.2,0.14, cream, 0.09,0,s*(w/2+0.07)); b(f, 0.22,0.2,0.18, plum, 0.1,h/2+0.02,s*(w/2+0.07)); }
    b(f, 0.28,0.12,w+0.44, cream, 0.12,-h/2-0.07,0); b(f, 0.14,0.16,w+0.16, plum, 0.08,-h/2-0.21,0);
    b(f, 0.24,0.18,w+0.36, cream, 0.1,h/2+0.15,0);
    if(!o.plain){ b(f, 0.32,0.1,w+0.56, plum, 0.14,h/2+0.29,0); for(const s of [-1,1]) b(f, 0.26,0.1,w/2+0.32, cream, 0.12,h/2+0.42,s*(w/4+0.06)).rotation.x = s*0.42; b(f, 0.18,0.16,w*0.7, teal, 0.09,h/2+0.38,0); }
    return f;
  }
  for(const y of [2.45,5.75]) { const h = 1.85;
    for(const z of [-5.6,-2.0,2.0,5.6]) if(!(y<3 && z===-2.0)) win(G[2], y, z, 1.05, h);
    for(const x of [-2.9,0,2.9]) win(G[3], y, x, 1.05, h);
    for(const x of [2.9,0.3]) win(G[1], y, x, 1.05, h);     // +Z side: local z runs toward the rear
    win(G[0], y, 0.6, 1.0, h); if(y>3) win(G[0], y, 2.75, 1.0, h);
  }

  // ---- roofs ----
  const main = group(CX, RY, 0);
  gable(main, HALF, RISE, Z0-0.5, Z1+0.5, Z0, Z1, tealD, Object.assign({blue:[2,3]}, ro));
  // decorated gable wall: scales, attic window, sunburst peak and gingerbread rake
  function deco(g, ry, half, rise, winH, front){
    const k = rise/half, hw = y => Math.max(0,(ry-y-0.35)/k), base = ry-rise+0.1;
    scales(g, base+0.25, ry-1.1, y => [-hw(y),hw(y)], [teal, tealL, teal, plum]);
    if(winH){ const y = base+0.55+winH/2; for(const z of half>3?[-0.62,0.62]:[0]) win(g, y, z, half>3?0.85:0.8, winH, {plain:half>3||half<2, x:0.05}); if(half>3) b(g, 0.34,0.2,2.6, plum, 0.16,y+winH/2+0.32,0); }
    // sunburst panel at the peak
    const p = ry-1.55*Math.min(1,half/3.2), hh = ry-p-0.3, pw = hh/k; b(g, 0.16,0.12,pw*2, cream, 0.2,p,0);
    extrude([[-pw,0],[pw,0],[0,hh]], 0.14, T, 0, turned(0.14,p+0.03,0,PI/2,g), 0);
    for(let a=0.35;a<2.9;a+=0.4){ const L = 0.88/(Math.sin(a)/hh+Math.abs(Math.cos(a))/pw); b(g, 0.06,0.07,L, cream, 0.24,p+0.05+Math.sin(a)*L/2,Math.cos(a)*L/2).rotation.x = -a; }
    // pierced bargeboard: beads and drops hung on the rake overhang
    const L = Math.hypot(half,rise), n = Math.round(L/0.52), an = Math.atan2(rise,half);
    for(const s of [-1,1]) for(let i=2;i<n;i++){ const t = i/n; c(g, 0.13,0.13,0.1,8, i%2?cream:plum, front-0.02, ry-t*rise-0.36, s*t*half).rotation.z = PI/2; }
    b(g, 0.12,1.5,0.12, cream, front,ry+0.05,0); add(memo('fin',()=>new THREE.SphereGeometry(0.16,8,6)), T, front,ry+0.85,0, g); b(g, 0.1,0.12,half*0.52, cream, front,ry-rise*0.3,0);
  }
  deco(G[1], RY, HALF, RISE, 1.5, 0.46); deco(G[3], RY, HALF, RISE, 1.5, 0.46);
  // iron cresting on the ridge
  for(let z=Z0-0.2;z<Z1+0.3;z+=0.34){ b(undefined, 0.05,0.42,0.05, iron, CX,RY+0.3,z); b(undefined, 0.05,0.12,0.16, iron, CX,RY+0.42,z); } b(undefined, 0.05,0.05,Z1-Z0+0.4, iron, CX,RY+0.24,CZ);

  // cross gables: big one over the front bay, smaller front wall gable, rear gable
  const BZ=-6.05, BW=2.85, BX=4.3;
  b(undefined, BX-X1+0.6,F,BW*2+0.16, stone, (BX+X1)/2-0.22,F/2+0.02,BZ); b(undefined, BX-X1+0.5,WT-F+0.2,BW*2, wallD, (BX+X1)/2-0.25,(WT+F)/2+0.1,BZ);
  const bf = face(BX,0,BZ,0); trimWall(bf, BW);
  for(const s of [-1,1]) { const f = face((BX+X1)/2,0,BZ+s*BW,s>0?1:3); trimWall(f, (BX-X1)/2); }
  const cross = (x, ry, z, dir, half, rise, back, over, o) => { const g = turned(x,ry,z, dir?-PI/2:PI/2); gable(g, half, rise, -back, over, -back+0.1, 0, tealD, Object.assign({}, ro, {noBack:true}, o)); return g; };
  cross(BX+0.9, 12.35, BZ, 0, BW+0.4, 4.8, 6.5, 0.45, {blue:[1]}); deco(face(BX+0.9,0,BZ,0), 12.35, BW+0.4, 4.8, 1.5, 0.42);
  // two-storey canted bay under the front gable
  { const pts = [[BX-0.1,BZ-2.1],[BX+1.15,BZ-1.15],[BX+1.15,BZ+1.15],[BX-0.1,BZ+2.1]];
    plate(pts, 0.1, F+0.05, stone, undefined, 0); plate(pts, F, 7.2, wallD, undefined, 0);
    const big = k => [[BX-0.1,BZ-2.1-k*1.6],[BX+1.15+k,BZ-1.15-k*0.5],[BX+1.15+k,BZ+1.15+k*0.5],[BX-0.1,BZ+2.1+k*1.6]];
    for(const [y,h,k,m] of [[F,0.16,0.12,cream],[4.12,0.12,0.14,cream],[4.24,0.3,0.06,teal],[4.54,0.12,0.14,cream],[6.72,0.12,0.14,cream],[6.84,0.44,0.07,T],[7.28,0.22,0.2,cream]]) plate(big(k), y, y+h, m, undefined, 0);
    plate(big(0.2), 7.5, 7.62, roofD, undefined, 0);
    const a = Math.atan2(1.25,0.95), fs = [[face(BX+1.15,0,BZ,0),1.15]]; for(const s of [-1,1]) fs.push([turned(BX+0.525,0,BZ+s*1.625, -s*a), 0.785]);
    fs.forEach(([f,w],i) => { for(const [ya,yb] of [[F+0.2,1.35],[3.5,4.1],[4.7,4.85],[6.62,6.72]]) courses(f, ya, yb, 0.23, 0.02, wallY, () => [-w,w], 0.05, 0.05);
      for(const y of [2.45,5.75]) for(const z of i?[0]:[-0.55,0.55]) win(f, y, z, i?0.86:0.78, 1.85, {plain:true});
      for(const y of [1.28,4.86]) for(let z=-w+0.2;z<w;z+=0.36) b(f, 0.08,0.22,0.2, plum, 0.05,y-(y<2?0.02:0.12),z);
      for(const s of [-1,1]) for(const y of [2.45,5.7]) b(f, 0.12,y<3?3.1:2.2,0.12, cream, 0.06,y,s*w); });
    // brackets carrying the overhanging gable
    for(const s of [-1,1]){ const f = group(BX,0,BZ+s*(BW-0.1)); b(f, 1.0,0.16,0.16, cream, 0.5,7.28,0); b(f, 1.2,0.14,0.14, cream, 0.42,6.85,0).rotation.z = 0.8; c(f, 0.12,0.05,0.4,8, plum, 0.92,7.05,0); }
    b(undefined, 1.1,0.16,BW*2+0.3, cream, BX+0.42,7.56,BZ);
  }
  const g2 = cross(X1+0.15, 10.6, 0.2, 0, 1.85, 2.9, 3.6, 0.45, {}); deco(face(X1+0.15,0,0.2,0), 10.6, 1.85, 2.9, 1.0, 0.42);
  const g3 = cross(X0-0.02, 11.3, CZ, 1, 2.9, 3.75, 4.2, 0.36, {blue:[1]}); { const f = face(X0-0.02,0,CZ,2); deco(f, 11.3, 2.9, 3.75, 1.3, 0.34); }

  // ---- turret ----
  const tw = group(TX,0,TZ), TT = 10.4, N = 16;
  c(tw, TR+0.12,TR+0.16,F,N, stone, 0,F/2+0.03,0); c(tw, TR,TR,TT-F,N, wallD, 0,(TT+F)/2,0);
  const ring = (y,h,r,m) => c(tw, r,r,h,N, m, 0,y,0);
  for(let y=F+0.3;y<TT-0.9;y+=0.23) if(!(y>3.95&&y<4.7) && !(y>6.7&&y<7.75)) c(tw, TR+0.035,TR+0.075,0.21,N, wallY, 0,y,0);
  for(const [y,h,k,m] of [[F+0.06,0.18,0.16,cream],[4.12,0.1,0.18,cream],[4.32,0.3,0.1,teal],[4.52,0.1,0.18,cream],[6.8,0.12,0.18,cream],[7.68,0.14,0.2,cream],[TT-0.75,0.12,0.18,cream],[TT-0.42,0.56,0.12,T],[TT-0.08,0.16,0.34,cream],[TT+0.06,0.14,0.55,cream]]) ring(y,h,TR+k,m);
  ring(7.24,0.8,TR+0.04,tealD);
  const sg = turned(0,0,0,0,tw); for(let r=0;r<3;r++) for(let k=0;k<24;k++){ const a = (k+(r%2)*0.5)/24*2*PI, h = turned(Math.cos(a)*(TR+0.07),7.02+r*0.24,Math.sin(a)*(TR+0.07), -a, sg); add(scaleGeo, r===1?plum:tealL, 0,0,0, h).rotation.z = 0.12; }
  for(let k=0;k<24;k++){ const a = k/24*2*PI, h = turned(Math.cos(a)*(TR+0.3),TT-0.26,Math.sin(a)*(TR+0.3), -a, tw); b(h, 0.32,0.2,0.12, cream, 0,0,0); b(h, 0.16,0.26,0.12, plum, -0.08,-0.2,0); }
  // turret windows face every way that is clear of the house
  for(const [y,h,as] of [[2.5,1.9,[-15,30,75,120]],[5.75,1.75,[-60,-15,30,75,120]],[8.7,1.4,[-105,-60,-15,30,75,120,165,210]]]) for(const d of as){ const a = d*PI/180; win(turned(Math.cos(a)*TR*0.985,0,Math.sin(a)*TR*0.985, -a, tw), y, 0, 0.82, h, {plain:true}); }
  // tall cone: shingle rings over a solid core, flared foot, team bands, finial
  const CH = 5.7, C0 = TT+0.12, CR = TR+0.75, rAt = y => { const t = (y-C0)/CH; return CR*(1-t)+Math.max(0,0.18-t)*0.9; };
  c(tw, 0.02,CR-0.1,CH,24, roofD, 0,C0+CH/2,0); c(tw, CR-0.05,CR+0.14,0.16,24, cream, 0,C0,0);
  for(let i=0;i<19;i++){ const y = C0+0.05+i*0.29, r = rAt(y), n = Math.max(6,Math.round(r*2*PI/0.62)), blue = i===4||i===5||i===11, wd = 2*PI*r/n; 
    for(let k=0;k<n;k++){ const a = (k+(i%2)*0.5)/n*2*PI, h = turned(Math.cos(a)*(r-0.09),y+0.17,Math.sin(a)*(r-0.09), -a, tw); b(h, 0.06,0.36,Math.max(0.12,wd*0.98), blue?T:pickOf(roofs), 0,0,0).rotation.z = Math.atan(CR/CH)+(i<3?0.12:0.05); } }
  c(tw, 0.12,0.24,0.35,10, cream, 0,C0+CH-0.12,0); add(new THREE.SphereGeometry(0.22,10,8), T, 0,C0+CH+0.16,0, tw); c(tw, 0.03,0.07,0.75,8, brass, 0,C0+CH+0.4,0);

  // ---- wraparound porch: straight front, round corner, side run ----
  const PX=5.75, PZ=8.75, PR=3.95, pF=F, pT=3.75;               // porch edges, corner radius (round the turret), floor, beam height
  const outline = k => { const p = [[X1,BZ+BW-0.02],[PX+k,BZ+BW-0.02]]; for(let d=-39;d<=127;d+=8.3){ const a = d*PI/180, r = PR+k; p.push([TX+Math.cos(a)*r,TZ+Math.sin(a)*r]); } p.push([-5.6-k,PZ+k],[-5.6-k,Z1-0.1],[X1,Z1-0.1]); return p; };
  plate(outline(-0.1), 0.1, pF-0.08, stone, undefined, 0); plate(outline(0.08), pF-0.1, pF+0.04, deck, undefined, 0);
  plate(outline(0.02), pT, pT+0.12, cream, undefined, 0); plate(outline(0.02), pT+0.12, pT+0.46, T, undefined, 0); plate(outline(0.14), pT+0.44, pT+0.56, cream, undefined, 0);
  // perimeter walk: posts, spindle rails, frieze spindles, brackets, lattice skirt
  const per = outline(-0.12).slice(1,-1); per[per.length-1] = [-5.48,Z1+0.05];
  const segs = []; let run = 0; for(let i=0;i<per.length-1;i++){ const L = Math.hypot(per[i+1][0]-per[i][0],per[i+1][1]-per[i][1]); segs.push([run,L,per[i],per[i+1]]); run += L; }
  const at = d => { for(const [s0,L,p,q] of segs) if(d<=s0+L+1e-6){ const t = (d-s0)/L; return [p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t, -Math.atan2(q[1]-p[1],q[0]-p[0])]; } const q = per[per.length-1]; return [q[0],q[1],0]; };
  const stepZ = 0.0, inStep = p => p[0]>PX-0.3 && Math.abs(p[1]-stepZ) < 1.15;
  for(let d=0.1;d<run;d+=0.25){ const p = at(d); const f = turned(p[0],0,p[1],p[2]);
    if(!inStep(p)) b(f, 0.07,0.72,0.07, cream, 0,pF+0.5,0);
    b(f, 0.05,0.34,0.05, Math.round(d/0.25)%3?cream:plum, 0,pT-0.27,0); }
  segs.forEach(([s0,L,p,q]) => { const n = Math.max(1,Math.round(L/1.0)); for(let i=0;i<n;i++){ const m = at(s0+L*(i+0.5)/n), f = turned(m[0],0,m[1],m[2]), l = L/n+0.03;
      if(!inStep(m)){ b(f, l,0.09,0.15, cream, 0,pF+0.9,0); b(f, l,0.07,0.1, cream, 0,pF+0.17,0); }
      b(f, l,0.08,0.1, cream, 0,pT-0.46,0); b(f, l*0.72,0.42,0.05, tealD, 0,0.42,0); } });
  const nP = 15, posts = []; for(let i=0;i<=nP;i++) posts.push(at(run*i/nP)); posts.push([PX-0.12,stepZ-1.15,0],[PX-0.12,stepZ+1.15,0]);
  posts.forEach((p,i) => { if(i<=nP && p[0]>PX-0.3 && Math.abs(p[1]-stepZ)<1.6) return; const f = turned(p[0],0,p[1],p[2]||PI/2);
    b(f, 0.26,1.0,0.26, cream, 0,pF+0.52,0); c(f, 0.09,0.12,1.5,10, cream, 0,pF+1.7,0); c(f, 0.15,0.15,0.1,10, plum, 0,pF+1.15,0); c(f, 0.15,0.15,0.1,10, plum, 0,pF+2.2,0); b(f, 0.24,0.6,0.24, cream, 0,pT-0.28,0);
    for(const s of [-1,1]) if(!(i===0&&s<0) && !(i===nP&&s>0)) b(f, 0.5,0.09,0.09, cream, s*0.25,pT-0.62,0).rotation.z = s*0.75; });
  // porch roof: two pitched runs and a round skirt that wraps the turret
  const pr = {under:roofD, tiles:roofs, trim:cream, row:0.4, tile:1.0, blue:[1]}, e0 = pT+0.56, rh = 0.62;
  { const w = PX+0.3-X1, s = group(X1,e0+rh+0.06,0); slope(s, 0, w, rh, BZ+BW, TZ-2.6, pr); extrude([[X1,e0-0.02],[PX+0.1,e0-0.02],[X1,e0+rh-0.12]], TZ-2.6-BZ-BW, cream, (TZ-2.6+BZ+BW)/2, undefined, 0);
    const w2 = PZ+0.3-Z1, q = group(0,e0+rh+0.06,Z1); slope(q, -PI/2, w2, rh, -5.75, 0.6, pr); extrude([[0,e0-0.02],[w2-0.2,e0-0.02],[0,e0+rh-0.12]], 6.2, cream, 2.6, turned(0,0,Z1,-PI/2), 0); }
  const RR = PR+0.28, nr = 6; for(let i=0;i<nr;i++){ const t = (i+0.5)/nr, r = TR+0.05+(RR-TR)*t, y = e0+0.98-t*0.9, n = Math.round(2*PI*r/0.85); 
    for(let k=0;k<n;k++){ const a = (k+(i%2)*0.5)/n*2*PI, px = TX+Math.cos(a)*r, pz = TZ+Math.sin(a)*r; if(px<X1-0.1 && pz<Z1+0.1) continue; if(a>2.35 && a<4.4) continue;
      b(turned(px,y,pz,-a), (RR-TR)/nr+0.06,0.07,2*PI*r/n+0.03, i===nr-2?T:pickOf(roofs), 0,0,0).rotation.z = -Math.atan(0.9/(RR-TR))+0.05; } }
  { const g = new THREE.CylinderGeometry(TR,RR-0.05,0.88,36); add(g, roofD, TX,e0+0.47,TZ); c(undefined, RR+0.02,RR+0.02,0.14,36, cream, TX,e0+0.02,TZ); }
  // entry pediment and steps
  { const g = turned(PX+0.1, e0+1.35, stepZ, PI/2); gable(g, 1.6, 1.25, -1.7, 0.42, -1.6, 0.2, cream, Object.assign({}, ro, {over:0.25, row:0.36, noBack:true}));
    const f = face(PX+0.3,e0+0.12,stepZ,0); extrude([[-1.0,0.08],[1.0,0.08],[0,0.84]], 0.12, T, 0, turned(0.05,0.02,0,PI/2,f), 0); for(let a=0.4;a<2.8;a+=0.39) b(f, 0.05,0.05,0.55, cream, 0.13,0.12+Math.sin(a)*0.27,Math.cos(a)*0.27*1.3).rotation.x = -a; b(f, 0.16,0.12,2.7, cream, 0.06,0,0);
    b(undefined, 0.5,0.36,2.7, cream, PX+0.12,pT+0.3,stepZ);
    for(let i=0;i<4;i++){ const h = F-(i+1)*0.165; b(undefined, 0.26*(i+1),h,2.04+i*0.04, i%2?plum:deck, PX+0.02+0.13*(i+1),h/2+0.05,stepZ); }
    for(const s of [-1,1]){ b(undefined, 0.16,1.15,0.16, cream, PX+0.98,0.72,stepZ+s*1.12); b(undefined, 0.22,0.1,0.22, plum, PX+0.96,1.33,stepZ+s*1.12); b(undefined, 1.15,0.09,0.12, cream, PX+0.45,1.45,stepZ+s*1.12).rotation.z = -0.42; for(let k=0;k<4;k++) b(undefined, 0.06,0.85,0.06, cream, PX+0.2+k*0.2,1.12-k*0.1,stepZ+s*1.12); } }
  // front door behind the steps, back door, side door
  function door(g, z, m){ const f = group(0,F,z,g); b(f, 0.12,2.2,1.05, m, 0.1,1.1,0); b(f, 0.05,0.9,0.6, glass, 0.17,1.5,0); for(const s of [-1,1]){ b(f, 0.07,0.5,0.34, m, 0.17,0.45,s*0.24); b(f, 0.2,2.4,0.16, cream, 0.09,1.2,s*0.6); }
    b(f, 0.05,0.4,1.04, glass, 0.12,2.48,0); b(f, 0.22,0.1,1.36, cream, 0.1,2.25,0); b(f, 0.26,0.16,1.5, cream, 0.12,2.75,0); c(f, 0.05,0.05,0.1,8, brass, 0.2,1.0,0.4).rotation.z = PI/2; }
  door(G[0], stepZ-CZ, T); door(G[2], -2.0, T); { const g = G[2]; b(g, 0.42,F-0.1,1.8, stone, 0.2,F/2+0.02,-2.0); }
  b(G[2], 0.44,0.12,1.9, plum, 0.2,3.95,-2.0); for(const s of [-1,1]) b(G[2], 0.3,0.4,0.12, cream, 0.16,3.72,-2.0+s*0.85);
  // corbelled chimney on the rear slope
  { const x = CX-1.75, z = 2.4, g = group(x,0,z), top = 15.3; b(g, 1.0,top-9,1.5, brickD, 0,(top+9)/2,0); for(let y=10.6;y<top;y+=0.26) b(g, 1.08,0.21,1.58, brick, 0,y,0);
    for(const s of [-1,1]) b(g, 1.14,top-11.2,0.3, brick, 0,(top+11.2)/2-0.4,s*0.42); b(g, 1.22,0.5,1.72, T, 0,top-0.75,0); for(const [y,w,m] of [[-0.42,1.3,cream],[-1.06,1.3,cream],[0,1.26,brick],[0.17,1.42,brick],[0.33,1.56,cream]]) b(g, w,0.16,w+0.5, m, 0,top+y,0);
    for(const s of [-0.5,0,0.5]){ c(g, 0.17,0.22,0.55,10, clay, 0,top+0.66,s); c(g, 0.12,0.12,0.03,8, iron, 0,top+0.95,s); } }
  // downpipes, meter, porch lamps
  for(const [g,z] of [[G[2],HZ-0.5],[G[2],-HZ+0.5],[G[3],-HX+0.5]]){ b(g, 0.11,6.4,0.13, cream, 0.16,4.0,z); for(const y of [1.6,3.4,5.6]) b(g, 0.16,0.08,0.2, plum, 0.15,y,z); }
  for(const s of [-1,1]){ b(G[0], 0.2,0.36,0.2, lamp, 0.22,2.9,stepZ-CZ+s*0.95); b(G[0], 0.26,0.08,0.26, iron, 0.2,3.12,stepZ-CZ+s*0.95); }
}});
