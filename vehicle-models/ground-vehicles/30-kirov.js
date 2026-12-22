// Pyotr Velikiy — Kirov-class (Project 1144) nuclear-powered battlecruiser
registerVehicle({ id:'kirov', nation:'Russia', name:'Pyotr Velikiy (Kirov class)', role:'Nuclear-powered battlecruiser (Project 1144)', naval:true, draft:9.1, build(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const PI = Math.PI;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));

  // ---------- materials ----------
  const hullM  = paint(0x82888d);
  const supM   = paint(0x8b9196);
  const bootM  = paint(0x1d1e1f);
  const antiM  = paint(0x80352a);
  const deckM  = paint(0x535a57);
  const hatchM = paint(0x646b68);
  const darkM  = paint(0x3c4143);
  const railM  = M(0xa3a9ad, {roughness:0.6});
  const whiteM = M(0xe9e9e4);
  const yellowM= M(0xd9b532);
  const winM   = mats.glass;
  const steel  = mats.steel;
  const black  = M(0x161718);
  const bronze = M(0x9a7a45, {roughness:0.45, metalness:0.4});
  const raftM  = M(0xdcdcd4);
  const boatM  = paint(0xb7bcbf);
  const orange = M(0xd7652a);

  // ---------- hull form ----------
  const DECK_MID = 16.5, QD = 14.0, STEP_X = -97;
  const D = x => x < STEP_X ? QD : DECK_MID + (x > 15 ? 5.2*Math.pow((x-15)/111, 1.8) : 0);
  const DK = x => D(x) + 0.08;                 // walking surface
  const BT = y => 112 + 14*Math.pow(Math.max(0,y)/21.7, 1.5);
  const ST = y => y >= 7 ? -126 : -126 + (7-y)*2.6;
  const XC = (x,y) => Math.min(x, BT(y));
  function HW(x, y){
    const bt = BT(y);
    if(x >= bt) return 0.02;
    const st = y >= 7 ? -126 : -126 + (7-y)*2.6;
    if(x <= st) return 0.02;
    const t = Math.min(1, (bt-x)/105), fb = 1 - Math.pow(1-t, 2.2);
    const a = clamp((y-1)/7), s = Math.min(1, (x-st)/55), fs = 0.78*a + (1-0.78*a)*s*(2-s);
    const sec = 0.45 + 0.55*Math.sin(Math.min(1, y/4.5)*PI/2);
    return Math.max(0.02, 14.25*fb*fs*sec);
  }
  const dHW = (x,y) => (HW(x+0.5,y) - HW(x-0.5,y));
  const dD = x => (D(x+0.5) - D(x-0.5));

  // lofted solid: rings at fixed x; levels(x) -> array of y; w(x,y) -> half width
  function loft(xs, levels, w, mat){
    const rings = xs.map(x => {
      const ys = levels(x), r = [];
      ys.forEach(y => r.push([XC(x,y), y, w(x,y)]));
      for(let j=ys.length-1;j>=0;j--) r.push([XC(x,ys[j]), ys[j], -w(x,ys[j])]);
      const ym = ys.reduce((a,b)=>a+b,0)/ys.length;
      return {r, ref:[x, ym, 0]};
    });
    const pos = [];
    const tri = (a,b,c,ref) => {
      const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
      const n=[u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
      const m=[(a[0]+b[0]+c[0])/3-ref[0], (a[1]+b[1]+c[1])/3-ref[1], (a[2]+b[2]+c[2])/3-ref[2]];
      if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2] < 0) pos.push(...a,...c,...b); else pos.push(...a,...b,...c);
    };
    for(let i=0;i<rings.length-1;i++){
      const A = rings[i].r, B = rings[i+1].r, n = A.length;
      const ref = [(rings[i].ref[0]+rings[i+1].ref[0])/2, (rings[i].ref[1]+rings[i+1].ref[1])/2, 0];
      for(let k=0;k<n;k++){ const k2=(k+1)%n; tri(A[k],A[k2],B[k2],ref); tri(A[k],B[k2],B[k],ref); }
    }
    [[rings[0], -1], [rings[rings.length-1], 1]].forEach(([R, s]) => {
      const n = R.r.length, c = [0,0,0]; R.r.forEach(p => { c[0]+=p[0]/n; c[1]+=p[1]/n; c[2]+=p[2]/n; });
      const ref = [c[0]-s, c[1], c[2]];
      for(let k=0;k<n;k++) tri(c, R.r[k], R.r[(k+1)%n], ref);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const p = g.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i)*0.2 + p.getZ(i)*0.1; uv[i*2+1] = p.getY(i)*0.2 + p.getZ(i)*0.1; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return add(g, mat);
  }
  const xs = [];
  for(let x=-126; x<=-110; x+=1) xs.push(x);
  for(let x=-108; x<STEP_X-1; x+=2) xs.push(x);
  xs.push(STEP_X-0.02, STEP_X+0.02);
  for(let x=-95; x<100; x+=3) xs.push(x);
  for(let x=100; x<=126; x+=1) xs.push(x);
  const lerpLv = (a,b,n) => Array.from({length:n}, (_,i) => a + (b-a)*i/(n-1));
  const RF = [0, 0.06, 0.14, 0.25, 0.4, 0.57, 0.78, 1];
  const hullRed  = loft(xs, x => { const ym = x < -107.7 ? 7 - (x+126)/2.6 + 0.05 : 0; return RF.map(f => ym + (8.7-ym)*f); }, HW, antiM); hullRed.name = 'hull-antifouling';
  const hullBoot = loft(xs, () => [8.7, 9.2, 9.7], HW, bootM); hullBoot.name = 'boot-top';
  const hullTop  = loft(xs, x => lerpLv(9.7, D(x), 7), HW, hullM); hullTop.name = 'hull';
  const deck     = loft(xs, x => [D(x)-0.3, DK(x)], (x,y) => Math.max(0.02, HW(x, D(x))*0.992 - 0.06), deckM); deck.name = 'deck';

  // place a part flush on the hull side
  function onHull(geo, mat, x, y, side, out=0, followSheer=false){
    const m = add(geo, mat, x, y, side*(HW(x,y)+out));
    m.rotation.order = 'YXZ';
    m.rotation.y = -side*Math.atan(dHW(x,y));
    if(followSheer) m.rotation.z = Math.atan(dD(x)) * 1;
    return m;
  }
  function disc(r, t, seg=8){ const g = cyl(r, r, t, seg); g.rotateX(PI/2); return g; } // axis along z
  function seg(a, b, t, mat, round=false){
    const d = b.clone().sub(a), L = d.length();
    const g = round ? (()=>{ const c = cyl(t/2, t/2, L, 5); c.rotateZ(PI/2); return c; })() : new THREE.BoxGeometry(L, t, t);
    const m = add(g, mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V(1,0,0), d.normalize());
    return m;
  }

  // ---------- underwater gear ----------
  // bulbous sonar dome
  { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(10, 3.0, 2.6);
    add(g, antiM, 107, 3.4, 0).name = 'sonar-dome'; }
  // bilge keels
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){ const x = -40 + i*12; const m = onHull(box(12.2, 0.25, 0.9, 0.02), antiM, x, 2.0, s, -0.1); m.rotation.x = s*0.9; }
  }
  // shafts, brackets, propellers, rudders
  for(const s of [-1,1]){
    const z = s*6.2, yS = 3.6;
    seg(V(-62, 4.6, s*6.6), V(-104, yS, z), 0.75, steel, true);
    // shaft bossing fairing where shaft leaves hull
    { const g = cyl(0.9, 0.5, 14, 8); g.rotateZ(PI/2); const m = add(g, antiM, -66, 4.45, s*6.55); m.rotation.y = 0; }
    // A-brackets
    for(const bx of [-84, -99]){
      const sy = yS + (bx+104)/42*1.0;
      seg(V(bx, sy, z), V(bx+1, 8.0, s*3.0), 0.35, steel);
      seg(V(bx, sy, z), V(bx+1, 8.0, s*9.5), 0.35, steel);
      const hub = add(cyl(0.6,0.6,1.4,8), steel, bx, sy, z); hub.rotation.z = PI/2;
    }
    // propeller
    const P = group(-104.6, yS, z);
    const hub = add(cyl(0.75, 0.55, 1.4, 10), bronze, 0, 0, 0, P); hub.rotation.z = PI/2;
    add(new THREE.ConeGeometry(0.55, 0.9, 10).rotateZ(PI/2), bronze, -1.1, 0, 0, P);
    for(let b=0;b<5;b++){
      const a = b/5*PI*2 + (s>0?0:0.3);
      const bl = add(box(0.18, 2.7, 1.05, 0.03), bronze, 0, Math.cos(a)*1.55, Math.sin(a)*1.55, P);
      bl.rotation.x = -a; bl.rotation.y = 0.45*s;
    }
    // rudder
    const ry = 4.9;
    add(cyl(0.3,0.3,3.5,6), steel, -110.5, 7.0, s*5.0).name = 'rudder-stock';
    const r = add(box(5.2, 5.6, 0.7, 0.15), antiM, -111.2, ry, s*5.0); r.name = 'rudder';
  }

  // ---------- hull-side features ----------
  // team colour band under the sheer
  const bandSegs = [];
  for(let x=-94; x<114; x+=7.6) bandSegs.push([x, Math.min(x+6.6, 116)]);
  for(const s of [-1,1]){
    for(const [a,b] of bandSegs){
      const xm = (a+b)/2, y = D(xm) - 1.0;
      const m = onHull(box(b-a, 0.95, 0.14, 0.02), team, xm, y, s, 0.02, true);
    }
    for(let x=-124; x<-99; x+=7.6){ const xm = x+3.3; onHull(box(6.6, 0.95, 0.14, 0.02), team, xm, QD-1.0, s, 0.02); }
  }
  // portholes (two rows) and plating seams
  for(const s of [-1,1]){
    for(let x=-92; x<104; x+=2.6){
      if(x > 84 && x < 100) continue;              // pennant number area
      const yd = D(x);
      for(const dy of [2.4, 4.4]){
        const y = yd - dy; if(y < 10.6) continue;
        onHull(disc(0.24, 0.14, 8), darkM, x, y, s, 0.0);
      }
    }
    for(let x=-120; x<-100; x+=3.1) onHull(disc(0.24,0.14,8), darkM, x, QD-2.6, s, 0);
    // horizontal plating strakes
    for(let x=-118; x<112; x+=9){ onHull(box(8.8, 0.08, 0.08, 0), hullM, x+4.4, 11.6, s, 0.0); }
    for(let x=-94; x<100; x+=9){ onHull(box(8.8, 0.08, 0.08, 0), hullM, x+4.4, D(x+4.4)-3.4, s, 0.0, true); }
    // vertical weld seams
    for(let x=-114; x<108; x+=12){ const top = (x<STEP_X?QD:D(x)) - 1.6; const h = top - 9.8; onHull(box(0.07, h, 0.07, 0), hullM, x, 9.8 + h/2, s, 0); }
  }
  // torpedo tube doors (aft, both sides)
  for(const s of [-1,1]) for(const x of [-58, -63.5]){
    onHull(box(3.6, 1.9, 0.12, 0.03), hatchM, x, 12.8, s, 0.02);
    onHull(box(3.9, 0.12, 0.16, 0), darkM, x, 13.8, s, 0.02);
    onHull(box(3.9, 0.12, 0.16, 0), darkM, x, 11.8, s, 0.02);
    onHull(box(0.12, 1.9, 0.18, 0), darkM, x, 12.8, s, 0.03);
  }
  // pennant number "099" (seven-segment) on both bows
  const SEG = {'0':'abcdef', '9':'abcdfg'};
  function digit(ch, u0, side, x0, yc){
    const w = 2.0, h = 3.6, t = 0.42;
    const segs = { a:[w/2, h, w, t], d:[w/2, 0, w, t], g:[w/2, h/2, w, t],
                   f:[0, h*3/4, t, h/2], e:[0, h/4, t, h/2], b:[w, h*3/4, t, h/2], c:[w, h/4, t, h/2] };
    for(const k of SEG[ch]){
      const [cu, cv, sw, sh] = segs[k];
      const x = x0 + side*(u0 + cu);
      onHull(box(sw + (sw>t?t:0), sh, 0.12, 0), whiteM, x, yc - h/2 + cv, side, 0.03);
    }
  }
  for(const s of [-1,1]){
    const x0 = s > 0 ? 86 : 97.5;
    ['0','9','9'].forEach((ch, i) => digit(ch, i*2.9, s, x0, 15.0));
  }
  // hawse pipes + anchors
  for(const s of [-1,1]){
    const x = 109, y = D(109) - 2.6;
    const hp = onHull(disc(0.75, 0.5, 10), darkM, x, y, s, 0.05);
    const A = group(x - 0.2, y - 0.4, s*(HW(x,y-0.4)+0.25)); A.rotation.y = -s*Math.atan(dHW(x,y));
    add(box(0.4, 2.6, 0.35, 0.05), black, 0, -1.0, 0, A);                    // shank
    const fl = add(box(2.4, 0.45, 0.4, 0.05), black, 0, -2.3, 0, A);          // crown
    const f1 = add(box(0.45, 1.1, 0.42, 0.05), black, -1.05, -1.85, 0, A); f1.rotation.z = -0.35;
    const f2 = add(box(0.45, 1.1, 0.42, 0.05), black, 1.05, -1.85, 0, A); f2.rotation.z = 0.35;
    // hull-side bolster plate behind anchor
    onHull(box(3.0, 3.2, 0.12, 0.04), hullM, x, y - 1.5, s, 0.0);
  }
  // stern: transom details (VDS door, stern anchor, lights)
  add(box(0.2, 2.6, 6.0, 0.05), hatchM, -126.02, 11.8, 0).name = 'vds-door';
  add(box(0.25, 0.15, 6.4, 0), darkM, -126.05, 13.2, 0);
  for(const z of [-8, 8]){ add(box(0.3, 0.5, 0.5, 0.05), mats.lamp, -126.05, 13.2, z); }
  for(const s of [-1,1]) for(let i=0;i<5;i++) add(disc(0.24,0.14,8).rotateY(PI/2), darkM, -126.03, 12.0, s*(2.5 + i*1.7) + (s>0?1.6:-1.6));

  // ---------- railings ----------
  function railPath(pts, h=1.05){   // pts: array of V (deck points), posts at each point
    pts.forEach(p => add(new THREE.BoxGeometry(0.07, h, 0.07), railM, p.x, p.y + h/2, p.z));
    for(let i=0;i<pts.length-1;i++){
      const a = pts[i], b = pts[i+1];
      for(const hh of [h*0.5, h]) seg(V(a.x, a.y+hh, a.z), V(b.x, b.y+hh, b.z), 0.05, railM);
    }
  }
  for(const s of [-1,1]){
    const pts = [];
    for(let x=-96.4; x<=123.5; x+=2.2) pts.push(V(x, DK(x), s*(HW(x, D(x))*0.992 - 0.35)));
    railPath(pts);
    const q = [];
    for(let x=-125.4; x<=-97.6; x+=2.0) q.push(V(x, DK(x), s*(HW(x, QD)*0.992 - 0.35)));
    railPath(q);
  }
  { const pts = []; const z0 = HW(-125.4, QD)*0.992 - 0.35; for(let z=-z0; z<=z0+0.01; z+=z0/5) pts.push(V(-125.4, DK(-126), z)); railPath(pts); }
  // rectangular roof railing
  function railRect(x0, x1, hz, y, gap=null){
    const sp = 2.2;
    for(const s of [-1,1]){ const p=[]; const n=Math.max(1,Math.round((x1-x0)/sp)); for(let i=0;i<=n;i++) p.push(V(x0+(x1-x0)*i/n, y, s*hz)); railPath(p, 1.0); }
    for(const x of [x0, x1]){ const p=[]; const n=Math.max(1,Math.round(2*hz/sp)); for(let i=0;i<=n;i++){ const z=-hz+2*hz*i/n; if(gap && Math.abs(z)<gap) continue; p.push(V(x, y, z)); } if(p.length>1){ if(gap){ const l=p.filter(v=>v.z<0), r=p.filter(v=>v.z>0); if(l.length>1) railPath(l,1.0); if(r.length>1) railPath(r,1.0);} else railPath(p,1.0);} }
  }

  // ---------- superstructure helpers ----------
  // tier: frustum box from (x0..x1, ±hz) at y0 to inset top at y1
  function tier(x0, x1, hz, y0, y1, ix, iz, mat=supM, ixF=null){
    const ixf = ixF===null ? ix : ixF;
    const m = frustum([[x0,-hz],[x1,-hz],[x1,hz],[x0,hz]], [[x0+ix,-hz+iz],[x1-ixf,-hz+iz],[x1-ixf,hz-iz],[x0+ix,hz-iz]], y0, y1, mat);
    return {m, x0, x1, hz, y0, y1, ix, iz, ixf, slopeZ:Math.atan(iz/(y1-y0)), slopeXf:Math.atan(ixf/(y1-y0)), slopeXa:Math.atan(ix/(y1-y0))};
  }
  // things on tier side faces (side = ±1 starboard/port); on front/aft faces
  function onSide(T, geo, mat, x, y, side, out=0.02){
    const f = (y - T.y0)/(T.y1 - T.y0);
    const m = add(geo, mat, x, y, side*(T.hz - T.iz*f + out));
    m.rotation.x = -side*T.slopeZ; return m;
  }
  function onFront(T, geo, mat, z, y, end=1, out=0.02){   // end 1 = front (x1), -1 = aft (x0)
    const f = (y - T.y0)/(T.y1 - T.y0);
    const x = end > 0 ? T.x1 - T.ixf*f + out : T.x0 + T.ix*f - out;
    const m = add(geo, mat, x, y, z); m.rotation.z = end > 0 ? T.slopeXf : -T.slopeXa; return m;
  }
  function windowsSide(T, x0, x1, y, n, w=0.9, h=0.6, mat=winM){
    for(const s of [-1,1]) for(let i=0;i<n;i++){ const x = x0 + (x1-x0)*(n===1?0.5:i/(n-1)); onSide(T, box(w, h, 0.1, 0), mat, x, y, s); }
  }
  function windowsFront(T, hzW, y, n, end=1, w=0.6, h=0.6, mat=winM){
    for(let i=0;i<n;i++){ const z = -hzW + 2*hzW*(n===1?0.5:i/(n-1)); onFront(T, box(0.1, h, w, 0), mat, z, y, end); }
  }
  function door(T, x, side){ onSide(T, box(1.0, 1.9, 0.12, 0.03), hatchM, x, T.y0 + 1.05, side, 0.03); }

  // ---------- forward superstructure (pyramid) ----------
  const y0 = DK(0);
  const F1 = tier(-4, 38, 11, y0, 21, 0.4, 0.7, supM, 0.8);
  const F2 = tier(0, 36, 9.6, 21, 25, 0.5, 0.8, supM, 0.9);
  const F3 = tier(6, 33, 8.2, 25, 29.2, 0.6, 0.7, supM, 1.6);
  const F4 = tier(10, 29.5, 6.6, 29.2, 33, 0.6, 0.6, supM, 0.9);
  const F5 = tier(13, 26, 4.8, 33, 41, 1.6, 1.8, supM, 1.8);
  // bridge wings
  for(const s of [-1,1]){
    add(box(4.5, 0.4, 2.8, 0.08), supM, 30.8, 26.8, s*8.6);
    add(box(4.5, 1.2, 0.15, 0.03), supM, 30.8, 27.6, s*9.95);
    add(box(0.15, 1.2, 2.8, 0.03), supM, 33.0, 27.6, s*8.6);
    for(let k=0;k<3;k++) seg(V(29+k*1.4, 26.6, s*7.6), V(29+k*1.4, 25.0, s*7.85), 0.15, supM);
  }
  // windows
  windowsFront(F3, 6.4, 27.6, 11, 1, 0.95, 1.1);
  windowsSide(F3, 9, 30, 27.6, 9, 1.0, 0.9);
  windowsFront(F4, 5.0, 31.4, 7, 1, 0.8, 0.7);
  windowsSide(F4, 12, 27, 31.4, 6, 0.8, 0.6);
  windowsFront(F2, 8.0, 23.4, 10, 1, 0.6, 0.6);
  windowsSide(F2, 3, 33, 23.4, 12, 0.5, 0.5, darkM);
  windowsSide(F1, 0, 34, 19.4, 14, 0.5, 0.5, darkM);
  windowsFront(F1, 9.0, 19.4, 9, 1, 0.5, 0.5, darkM);
  windowsSide(F5, 15, 24, 37.5, 4, 0.6, 0.6, darkM);
  for(const s of [-1,1]){ door(F1, 4, s); door(F1, 26, s); door(F2, 8, s); door(F2, 28, s); }
  // team bands on the forward superstructure sides (sloped faces)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++) onSide(F2, box(9.0, 0.9, 0.12, 0.02), team, 6 + i*10, 22.0, s, 0.05);
    onSide(F5, box(9.5, 0.9, 0.12, 0.02), team, 19.5, 35.0, s, 0.05);
  }
  // forward mast: pyramid lattice on top of the tower + Top Pair (Fregat) back-to-back arrays
  {
    const top = 41, mt = 49.2;
    const c = [[16,-2.9],[23,-2.9],[23,2.9],[16,2.9]];
    const ct = [[18.6,-0.9],[20.4,-0.9],[20.4,0.9],[18.6,0.9]];
    for(let i=0;i<4;i++) seg(V(c[i][0], top, c[i][1]), V(ct[i][0], mt, ct[i][1]), 0.45, supM);
    for(let lv=1; lv<4; lv++){
      const f = lv/4, y = top + (mt-top)*f;
      const P = c.map((p,i)=>[p[0]+(ct[i][0]-p[0])*f, p[1]+(ct[i][1]-p[1])*f]);
      for(let i=0;i<4;i++){ const a=P[i], b=P[(i+1)%4]; seg(V(a[0],y,a[1]), V(b[0],y,b[1]), 0.25, supM); }
      for(let i=0;i<4;i++){ const a=P[i], b=c.map((p,k)=>[p[0]+(ct[k][0]-p[0])*(lv-1)/4, p[1]+(ct[k][1]-p[1])*(lv-1)/4])[(i+1)%4]; seg(V(a[0],y,a[1]), V(b[0],y-(mt-top)/4,b[1]), 0.18, supM); }
    }
    add(box(4.0, 0.4, 4.0, 0.08), supM, 19.5, mt, 0);                         // platform
    railRect(17.7, 21.3, 1.8, mt+0.2);
    add(cyl(1.0, 1.2, 1.6, 10), darkM, 19.5, mt + 1.0, 0);                     // turntable
    // Top Pair arrays
    const TP = group(19.5, mt + 1.8, 0);
    add(box(1.6, 0.6, 2.0, 0.06), darkM, 0, 0.1, 0, TP);
    for(const s of [-1,1]){
      const xx = s*0.95, w = 8.4, h = 4.6, yc = 2.6;
      add(box(0.25, 0.3, w, 0), steel, xx, yc - h/2, 0, TP);
      add(box(0.25, 0.3, w, 0), steel, xx, yc + h/2, 0, TP);
      add(box(0.25, h, 0.3, 0), steel, xx, yc, -w/2, TP);
      add(box(0.25, h, 0.3, 0), steel, xx, yc, w/2, TP);
      for(let i=1;i<8;i++) add(box(0.12, h, 0.12, 0), steel, xx, yc, -w/2 + w*i/8, TP);
      for(let i=1;i<4;i++) add(box(0.12, 0.12, w, 0), steel, xx, yc - h/2 + h*i/4, 0, TP);
      add(box(0.06, h-0.2, w-0.2, 0), M(0x5d6468), xx + s*0.08, yc, 0, TP);  // mesh reflector
    }
    // braces from turntable to arrays (in world coords)
    for(const s of [-1,1]) for(const z of [-1.8, 1.8]) seg(V(19.5 + s*0.3, mt+1.9, z*0.3), V(19.5 + s*0.95, mt + 1.8 + 0.3, z), 0.2, steel);
    // yards on the pyramid
    const yy = 45.5;
    seg(V(19.5, yy, -7.5), V(19.5, yy, 7.5), 0.3, supM);
    for(const z of [-6.6, -4.4, 4.4, 6.6]){ add(cyl(0.05,0.05,1.4,5), steel, 19.5, yy - 0.7, z); add(box(0.25,0.25,0.25,0), mats.lamp, 19.5, yy-1.45, z); }
    seg(V(19.5, yy, -1.8), V(19.5, yy - 2.0, -1.4), 0.2, supM);
    seg(V(19.5, yy, 1.8), V(19.5, yy - 2.0, 1.4), 0.2, supM);
    // Palm Frond navigation radars on brackets
    for(const s of [-1,1]){
      const bx = 23.6, by = 41.2, bz = s*2.6;
      add(box(1.6, 0.3, 1.6, 0.05), supM, bx, by, bz);
      add(cyl(0.3, 0.35, 0.8, 8), darkM, bx, by + 0.55, bz);
      add(box(0.4, 0.35, 3.6, 0.05), M(0x5d6468), bx, by + 1.1, bz);
    }
  }
  // Top Dome on its own housing at the back of the forward superstructure
  {
    add(cyl(2.4, 2.6, 4.2, 12), supM, 3.2, 27.1, 0);
    add(cyl(2.7, 2.7, 0.4, 12), darkM, 3.2, 29.3, 0);
    const g = new THREE.SphereGeometry(2.6, 12, 6, 0, PI*2, 0, PI/2);
    add(g, whiteM, 3.2, 29.4, 0).name = 'top-dome';
    add(new THREE.SphereGeometry(0.8, 8, 4, 0, PI*2, 0, PI/2), whiteM, 3.2 + 1.6, 31.0, 0);
    railRect(-0.2, 6.0, 3.3, 25.0);
  }
  // radars and directors on forward superstructure
  {
    // Cross Sword (Kinzhal fire control) at front corners of F2 roof
    for(const s of [-1,1]){
      add(cyl(0.9, 1.1, 1.4, 10), supM, 33.0, 25.7, s*6.2);
      const d = add(box(1.8, 1.8, 2.2, 0.1), darkM, 33.0, 27.3, s*6.2);
      add(cyl(0.85,0.85,0.3,10).rotateZ(PI/2), M(0x5d6468), 34.05, 27.3, s*6.2);
    }
    // Bass Tilt / optical directors on F4 roof corners
    for(const s of [-1,1]){
      add(cyl(0.5, 0.6, 1.0, 8), supM, 27.5, 33.5, s*4.6);
      add(box(1.2, 0.9, 1.0, 0.08), darkM, 27.5, 34.4, s*4.6);
      add(cyl(0.18,0.18,0.5,6).rotateZ(PI/2), black, 28.3, 34.5, s*4.6);
    }
    // satcom domes on F2 roof sides
    for(const s of [-1,1]) for(const x of [2.0, 10.5]){
      add(cyl(0.35, 0.45, 1.4, 8), supM, x, 25.7, s*7.6);
      add(new THREE.SphereGeometry(0.9, 8, 5), whiteM, x, 26.9, s*7.6);
    }
    // whip antennas on bases
    for(const [x,z,y,h] of [[24,5.5,33,6],[24,-5.5,33,6],[12,6.2,33,5],[12,-6.2,33,5],[36,9,21,5],[36,-9,21,5],[-2,10.3,21,7],[-2,-10.3,21,7]]){
      add(cyl(0.25, 0.3, 0.5, 6), darkM, x, y + 0.25, z);
      add(cyl(0.04, 0.07, h, 4), steel, x, y + 0.5 + h/2, z);
    }
    // F1 roof railing pieces along sides and front
    for(const s of [-1,1]){ const p=[]; for(let x=-3.4;x<=37.2;x+=2.25) p.push(V(x, 21.0, s*10.2)); railPath(p,1.0); }
    { const p=[]; for(let z=-10.2;z<=10.21;z+=2.04) p.push(V(37.2, 21.0, z)); railPath(p,1.0); }
    for(const s of [-1,1]){ const p=[]; for(let x=0.6;x<=35.0;x+=2.15) p.push(V(x, 25.0, s*8.75)); railPath(p,1.0); }
    railRect(10.6, 28.8, 5.95, 33.0);
  }
  // life rafts in racks on F1 roof
  function raftRack(x, y, z, n, along='x'){
    const len = n*1.2 + 0.3;
    const R = add(along==='x' ? box(len, 0.25, 1.4, 0.03) : box(1.4, 0.25, len, 0.03), darkM, x, y + 0.12, z);
    for(let i=0;i<n;i++){
      const off = -len/2 + 0.75 + i*1.2;
      const g = cyl(0.5, 0.5, 1.25, 8);
      if(along==='x') g.rotateX(PI/2); else g.rotateZ(PI/2);
      add(g, raftM, along==='x' ? x+off : x, y + 0.75, along==='x' ? z : z+off);
      if(i===0||i===n-1){ const b = along==='x' ? box(0.08, 1.1, 1.45, 0) : box(1.45, 1.1, 0.08, 0); add(b, darkM, along==='x'?x+off:x, y+0.7, along==='x'?z:z+off); }
    }
  }
  for(const s of [-1,1]){ raftRack(4, 21, s*9.4, 6); raftRack(16, 21, s*9.4, 6); raftRack(28, 21, s*9.4, 5); }

  // ---------- midships deckhouse + aft mast/stack ----------
  const M1 = tier(-62, -4, 8.6, DK(-30), 20.8, 0.3, 0.4);
  windowsSide(M1, -60, -6, 19.2, 18, 0.5, 0.5, darkM);
  for(const s of [-1,1]){ door(M1, -8, s); door(M1, -38, s); door(M1, -57, s); }
  const S1 = tier(-50, -25, 7.2, 20.8, 30, 1.2, 1.3);
  const S2 = tier(-48.5, -27.5, 5.8, 30, 37.2, 1.0, 1.1);
  windowsSide(S1, -46, -29, 25, 6, 0.6, 0.6, darkM);
  windowsFront(S1, 5, 25, 5, 1, 0.6, 0.6, darkM);
  // team bands on aft mast/stack sides
  for(const s of [-1,1]){
    onSide(S1, box(20, 1.0, 0.12, 0.02), team, -37.5, 28.4, s, 0.05);
    onSide(S2, box(16, 1.0, 0.12, 0.02), team, -38, 35.6, s, 0.05);
  }
  // uptakes on top
  for(const x of [-44.5, -36.5]){
    add(box(5.2, 1.6, 7.2, 0.12), darkM, x, 37.9, 0);
    add(box(4.6, 0.3, 6.6, 0.05), black, x, 38.8, 0);
    for(let k=0;k<4;k++) add(box(0.15, 0.25, 6.4, 0), steel, x - 1.8 + k*1.2, 39.0, 0);
  }
  // aft lattice mast with Top Steer / Top Plate
  {
    const base = 37.2, mt = 46.5, cx = -30.4;
    const c = [[-32.5,-2.6],[-28.4,-2.6],[-28.4,2.6],[-32.5,2.6]];
    for(const p of c) seg(V(p[0], base, p[1]), V(cx + (p[0]-cx)*0.25, mt, p[1]*0.25), 0.35, supM);
    for(let lv=1; lv<3; lv++){
      const f = lv/3, y = base + (mt-base)*f;
      const P = c.map(p => [cx + (p[0]-cx)*(1-0.75*f), p[1]*(1-0.75*f)]);
      for(let i=0;i<4;i++){ const a=P[i], b=P[(i+1)%4]; seg(V(a[0],y,a[1]), V(b[0],y,b[1]), 0.2, supM); }
    }
    add(box(3.0, 0.35, 3.0, 0.06), supM, cx, mt, 0);
    add(cyl(0.7, 0.8, 1.1, 10), darkM, cx, mt + 0.7, 0);
    const TS = group(cx, mt + 1.25, 0);
    add(box(1.2, 0.5, 1.4, 0.05), darkM, 0, 0, 0, TS);
    for(const s of [-1,1]){
      const xx = s*0.75;
      add(box(0.2, 2.8, 5.4, 0.04), M(0x5d6468), xx, 1.6, 0, TS);
      for(let i=0;i<5;i++) add(box(0.26, 2.8, 0.1, 0), steel, xx, 1.6, -2.4 + i*1.2, TS);
      add(box(0.3, 0.3, 0.9, 0), steel, xx*0.6, 0.2, 0, TS);
    }
    // yard
    seg(V(cx, 43.5, -6), V(cx, 43.5, 6), 0.25, supM);
    for(const z of [-5.4, -3.6, 3.6, 5.4]){ add(cyl(0.04,0.04,1.2,5), steel, cx, 42.9, z); add(box(0.22,0.22,0.22,0), mats.lamp, cx, 42.25, z); }
    // Palm Frond on aft side bracket
    add(box(1.4, 0.3, 1.4, 0.05), supM, -48.0, 37.35, 0);
    add(cyl(0.3, 0.35, 0.7, 8), darkM, -48.0, 37.85, 0);
    add(box(0.4, 0.3, 3.4, 0.05), M(0x5d6468), -48.0, 38.35, 0);
    // vents/whips on stack
    for(const s of [-1,1]){ add(cyl(0.25,0.3,0.5,6), darkM, -27.8, 30.25, s*5.6); add(cyl(0.04,0.07,6,4), steel, -27.8, 33.5, s*5.6); }
  }
  // M1 roof: rafts, vents, railing
  for(const s of [-1,1]){ raftRack(-58, 20.8, s*7.8, 5); raftRack(-18, 20.8, s*7.8, 5); }
  for(const s of [-1,1]){ const p=[]; for(let x=-61.4;x<=-4.6;x+=2.2) p.push(V(x, 20.8, s*8.0)); railPath(p, 1.0); }
  for(let i=0;i<6;i++){ const x = -22 + i*3; for(const s of [-1,1]){ add(box(1.2, 0.8, 1.2, 0.08), supM, x, 21.2, s*3.0); add(box(1.4, 0.15, 1.4, 0.03), darkM, x, 21.65, s*3.0); } }
  // ship's boats in davits (midships, both sides, on main deck)
  function boat(x, s){
    const y = DK(x), z = s*11.6;
    // chocks
    for(const dx of [-2.6, 2.6]) add(box(0.6, 1.1, 2.4, 0.05), darkM, x+dx, y + 0.55, z);
    const B = group(x, y + 1.1, z);
    const hull = frustum([[-4.2,-0.9],[3.0,-0.9],[4.6,0],[3.0,0.9],[-4.2,0.9]], [[-4.5,-1.45],[3.3,-1.45],[5.0,0],[3.3,1.45],[-4.5,1.45]], 0, 1.4, boatM, B);
    add(box(8.6, 0.12, 2.6, 0.03), orange, -0.1, 1.42, 0, B);
    add(box(2.6, 1.0, 1.8, 0.12), boatM, -0.5, 1.95, 0, B);
    add(box(0.1, 0.5, 1.5, 0), winM, 0.82, 2.05, 0, B);
    add(box(1.0, 0.2, 2.9, 0.03), whiteM, -4.0, 1.45, 0, B);
    // davits: arms from deckhouse side to over the boat
    for(const dx of [-3.0, 3.0]){
      const zb = s*8.7;
      seg(V(x+dx, 20.4, zb), V(x+dx, 21.6, s*11.6), 0.35, steel);
      seg(V(x+dx, y + 0.2, s*9.2), V(x+dx, 20.4, zb + s*0.1), 0.35, steel);
      add(cyl(0.03,0.03, 21.6 - (y+3.2), 4), M(0x222222), x+dx, (21.6 + y + 3.2)/2, s*11.6);
      add(box(0.4, 0.4, 0.4, 0), steel, x+dx, 21.6, s*11.6);
    }
  }
  for(const s of [-1,1]){ boat(-16, s); boat(-29, s); boat(-44, s); }

  // ---------- aft superstructure ----------
  const A1 = tier(-86, -58, 9.0, DK(-70), 21, 0.5, 0.6);
  const A2 = tier(-82.5, -62, 6.4, 21, 24.6, 0.4, 0.5);
  windowsSide(A1, -84, -60, 19.3, 10, 0.5, 0.5, darkM);
  windowsSide(A2, -80, -64, 23.0, 7, 0.6, 0.6, winM);
  windowsFront(A2, 4.6, 23.0, 6, -1, 0.6, 0.6, winM);
  for(const s of [-1,1]){ door(A1, -72, s); door(A1, -62, s); door(A2, -66, s); }
  for(const s of [-1,1]) onSide(A2, box(14, 0.8, 0.12, 0.02), team, -72, 22.1, s, 0.05);
  // Kite Screech (AK-130 fire control) on A2 roof
  add(cyl(1.0, 1.2, 1.8, 10), supM, -72, 25.5, 0);
  add(box(2.2, 1.6, 2.6, 0.12), darkM, -72, 27.2, 0);
  add(cyl(1.0, 1.0, 0.3, 10).rotateZ(PI/2), M(0x5d6468), -73.25, 27.2, 0);
  add(cyl(0.9, 1.0, 1.4, 10), supM, -65, 25.3, 0);
  add(box(1.6, 1.4, 2.0, 0.1), darkM, -65, 26.7, 0);                         // Cross Sword aft
  add(cyl(0.8,0.8,0.25,10).rotateZ(PI/2), M(0x5d6468), -64.1, 26.7, 0);
  railRect(-82, -62.5, 5.8, 24.6);
  for(const s of [-1,1]){ const p=[]; for(let x=-85.4;x<=-58.6;x+=2.2) p.push(V(x, 21.0, s*8.3)); railPath(p, 1.0); }
  for(const s of [-1,1]) raftRack(-61, 21, s*7.6, 3);

  // ---------- Kashtan CIWS ----------
  function kashtan(x, y, z, yaw){
    const G = group(x, y, z); G.rotation.y = yaw;
    add(cyl(1.4, 1.6, 0.9, 10), supM, 0, 0.45, 0, G);
    add(cyl(1.1, 1.2, 0.6, 10), darkM, 0, 1.2, 0, G);
    add(box(1.8, 1.6, 1.5, 0.12), supM, 0, 2.2, 0, G);
    add(box(1.0, 0.9, 1.1, 0.1), darkM, 0.0, 3.4, 0, G);
    add(cyl(0.45,0.45,0.2,8).rotateZ(PI/2), M(0x5d6468), 0.55, 3.4, 0, G);
    for(const s of [-1,1]){
      add(box(0.4, 0.5, 0.4, 0.04), darkM, 0, 2.2, s*0.95, G);
      add(box(2.0, 0.8, 0.7, 0.08), supM, 0.3, 2.2, s*1.45, G);
      for(let b=0;b<6;b++){ const a=b/6*PI*2; const g = cyl(0.05,0.05,1.6,5); g.rotateZ(PI/2); add(g, black, 2.0, 2.2 + Math.cos(a)*0.22, s*1.45 + Math.sin(a)*0.22, G); }
      for(let r=0;r<2;r++) for(let c=0;c<2;c++) add(box(2.2, 0.32, 0.32, 0.03), M(0x6e7568), -0.2, 2.8 + r*0.36, s*(1.25 + c*0.38), G);
    }
  }
  for(const s of [-1,1]){
    kashtan(-66.5, 21.0, s*7.6, s>0?-0.35:0.35);
    kashtan(-78.5, 21.0, s*7.6, s>0?-PI+0.4:PI-0.4);
    kashtan(-8.5, 20.8, s*6.4, s>0?-0.6:0.6);
  }

  // ---------- AK-130 twin gun turret (aft, facing astern) ----------
  {
    const x = -91.4, y = DK(-91.4);
    add(cyl(3.2, 3.4, 0.8, 12), supM, x, y + 0.4, 0);
    const T = group(x, y + 0.8, 0); T.rotation.y = PI;    // faces aft
    frustum([[-3.8,-3.1],[3.0,-3.1],[4.4,-2.2],[4.4,2.2],[3.0,3.1],[-3.8,3.1]], [[-3.4,-2.6],[2.4,-2.6],[3.6,-1.8],[3.6,1.8],[2.4,2.6],[-3.4,2.6]], 0, 3.2, supM, T);
    add(box(6.4, 0.2, 5.2, 0.05), darkM, -0.4, 3.3, 0, T);
    for(const s of [-1,1]){
      add(box(1.2, 1.4, 1.1, 0.1), darkM, 4.4, 1.6, s*0.9, T);                       // mantlet / bloom
      const g = cyl(0.17, 0.22, 7.0, 8); g.rotateZ(PI/2); add(g, supM, 8.3, 1.75, s*0.9, T);
      const mz = cyl(0.26, 0.26, 0.7, 8); mz.rotateZ(PI/2); add(mz, darkM, 11.6, 1.75, s*0.9, T);
      add(box(0.9, 0.7, 0.9, 0.08), darkM, -0.6, 3.6, s*1.6, T);                     // sights
    }
    add(box(1.4, 0.8, 0.12, 0.03), hatchM, -1.5, 1.6, 3.0, T);
    add(box(1.4, 0.8, 0.12, 0.03), hatchM, -1.5, 1.6, -3.0, T);
    for(let k=0;k<6;k++) add(box(0.12, 0.12, 0.6, 0), steel, -3.62, 0.6 + k*0.42, 1.8, T);   // ladder
  }

  // ---------- helicopter deck, hangar elevator, Ka-27 ----------
  {
    const y = DK(-110);
    add(new THREE.TorusGeometry(5.2, 0.18, 4, 24).rotateX(PI/2), whiteM, -114, y + 0.03, 0);
    add(box(24, 0.06, 0.35, 0), whiteM, -110, y + 0.03, 0);
    for(const s of [-1,1]) add(box(27, 0.06, 0.25, 0), whiteM, -111, y + 0.03, s*9.0);
    add(box(5.6, 0.06, 0.4, 0), yellowM, -98.6, y + 0.03, 0);
    // elevator platform (hangar below)
    const ex = -104;
    add(box(7.2, 0.1, 10.4, 0.02), hatchM, ex, y + 0.03, 0).name = 'elevator';
    for(const s of [-1,1]){ add(box(7.4, 0.12, 0.2, 0), black, ex, y + 0.05, s*5.3); }
    for(const dx of [-3.7, 3.7]) add(box(0.2, 0.12, 10.8, 0), black, ex + dx, y + 0.05, 0);
    // tie-down points
    for(let i=0;i<5;i++) for(let j=0;j<4;j++) add(cyl(0.14,0.14,0.1,6), black, -122 + i*3.6, y + 0.05, -5.4 + j*3.6);
    // step face (hangar bulkhead facing aft) with doors
    add(box(0.2, 2.0, 6.0, 0.04), hatchM, STEP_X - 0.12, QD + 1.25, 0);
    for(const s of [-1,1]) add(box(0.2, 1.9, 1.0, 0.03), hatchM, STEP_X - 0.12, QD + 1.1, s*8.0);
    for(let k=0;k<6;k++) add(box(0.5, 0.1, 1.2, 0), steel, STEP_X - 0.4 - 0.0, QD + 0.25 + k*0.42, 10.2);    // ladder steps
    // RBU-1000 aft launchers
    for(const s of [-1,1]){
      const rx = -100, rz = s*9.8;
      add(cyl(0.9, 1.1, 0.8, 8), supM, rx, y + 0.4, rz);
      const R = group(rx, y + 1.3, rz); R.rotation.z = 0.5;
      add(box(1.4, 0.6, 1.4, 0.06), darkM, 0, 0, 0, R);
      for(let a=0;a<6;a++){ const g = cyl(0.17,0.17,1.9,6); g.rotateZ(PI/2); add(g, darkM, 0.4, 0.15 + Math.floor(a/3)*0.35, -0.4 + (a%3)*0.4, R); }
    }
  }
  // Ka-27 Helix (rotors folded, wheels on the deck)
  {
    const H = group(-115.5, DK(-115.5), 0);
    // wheels
    for(const [wx, wz] of [[2.6,-1.4],[2.6,1.4],[-1.2,-1.8],[-1.2,1.8]]){
      add(disc(0.35, 0.25, 8), black, wx, 0.35, wz, H);
      add(box(0.15, 0.7, 0.15, 0), steel, wx, 0.85, wz*0.9, H);
    }
    add(box(0.2, 0.2, 3.6, 0), steel, -1.2, 1.1, 0, H);
    add(box(0.2, 0.2, 2.8, 0), steel, 2.6, 1.1, 0, H);
    const camoH = paint(0x6e766f);
    frustum([[-2.6,-1.2],[2.6,-1.2],[4.2,-0.7],[4.2,0.7],[2.6,1.2],[-2.6,1.2]], [[-2.6,-1.05],[2.4,-1.05],[3.6,-0.6],[3.6,0.6],[2.4,1.05],[-2.6,1.05]], 1.1, 3.4, camoH, H);
    add(box(1.0, 0.9, 1.7, 0.15), winM, 3.6, 2.6, 0, H);
    add(box(4.4, 0.9, 1.9, 0.15), camoH, -0.2, 3.8, 0, H);                         // engine deck
    add(box(1.3, 0.5, 0.5, 0.05), darkM, 1.2, 4.3, 0.55, H);
    add(box(1.3, 0.5, 0.5, 0.05), darkM, 1.2, 4.3, -0.55, H);
    frustum([[-6.4,-0.35],[-2.4,-0.6],[-2.4,0.6],[-6.4,0.35]], [[-6.4,-0.25],[-2.4,-0.45],[-2.4,0.45],[-6.4,0.25]], 2.4, 3.3, camoH, H);   // tail boom
    add(box(0.4, 0.12, 3.4, 0.03), camoH, -6.2, 3.0, 0, H);
    for(const s of [-1,1]){ const f = add(box(1.1, 1.7, 0.12, 0.03), camoH, -6.2, 3.5, s*1.7, H); f.rotation.x = s*0.1; }
    // coaxial rotor mast and hubs
    add(cyl(0.18, 0.2, 1.6, 8), steel, 0.2, 4.9, 0, H);
    for(const hy of [4.9, 5.6]){
      add(cyl(0.45, 0.45, 0.25, 8), darkM, 0.2, hy, 0, H);
      // three blades folded back along the fuselage
      for(const bz of [-0.45, 0, 0.45]){
        const bl = add(box(7.2, 0.08, 0.4, 0.02), darkM, -3.3, hy + 0.05, bz*(hy>5?1.2:1), H);
        bl.rotation.y = bz*0.05;
      }
    }
    for(const s of [-1,1]){ add(box(1.2, 0.5, 0.15, 0.03), camoH, 2.4, 2.2, s*1.18, H); }   // side doors/sponsons
    add(box(0.5, 0.6, 0.6, 0.05), M(0xd6d6d0), 4.25, 1.8, 0, H);                 // nose radome
    add(box(0.15, 2.45, 0.15, 0), steel, -6.0, 1.22, 0, H);                      // tail bumper strut
    add(disc(0.18, 0.15, 6), black, -6.0, 0.18, 0, H);
  }

  // ---------- forecastle weapons ----------
  // S-300F Fort revolver launcher hatches (12, 3 x 4 grid)
  for(let r=0;r<4;r++) for(let c=0;c<3;c++){
    const x = 70 + r*5.4, z = (c-1)*4.3, y = DK(x);
    add(cyl(1.75, 1.85, 0.16, 12), darkM, x, y + 0.08, z);
    add(cyl(1.5, 1.55, 0.2, 12), hatchM, x, y + 0.2, z);
    add(cyl(0.55, 0.55, 0.14, 10), darkM, x + 0.75*Math.cos(r+c), y + 0.34, z + 0.75*Math.sin(r+c));
    add(box(0.25, 0.12, 0.5, 0), steel, x - 0.75*Math.cos(r+c), y + 0.34, z - 0.75*Math.sin(r+c));
    for(let b=0;b<6;b++){ const a = b/6*PI*2 + 0.3; add(cyl(0.08,0.08,0.1,5), steel, x + Math.cos(a)*1.65, y + 0.2, z + Math.sin(a)*1.65); }
  }
  // Granit anti-ship missile hatches (20, 5 rows x 4, angled)
  {
    const yb = (x) => DK(x);
    for(let r=0;r<5;r++){
      const x = 44 + r*4.6;
      add(box(4.2, 0.08, 15.2, 0.02), darkM, x, yb(x) + 0.03, 0);
      for(let c=0;c<4;c++){
        const z = -5.7 + c*3.8;
        const h = add(box(3.4, 0.16, 2.0, 0.04), hatchM, x, yb(x) + 0.1, z);
        h.rotation.y = 0.32;
        const sm = add(box(3.0, 0.06, 0.08, 0), black, x, yb(x) + 0.19, z); sm.rotation.y = 0.32;
        const hg = add(cyl(0.12, 0.12, 1.8, 6).rotateX(PI/2), steel, x - 1.6*Math.cos(0.32), yb(x) + 0.19, z + 1.6*Math.sin(0.32)); hg.rotation.y = 0.32;
      }
    }
  }
  // Kinzhal SAM hatches: forward group + aft group (small round revolver hatches)
  function kinzhal(x, z){ const y = DK(x); add(cyl(1.05, 1.1, 0.12, 10), darkM, x, y + 0.06, z); add(cyl(0.9, 0.9, 0.16, 10), hatchM, x, y + 0.16, z); add(cyl(0.3,0.3,0.1,8), darkM, x + 0.45, y + 0.28, z); }
  for(const x of [96.5, 99.2]) for(const z of [-2.0, 2.0]) kinzhal(x, z);
  for(const x of [-94.4]) for(const z of [-6.2, -4.0, 4.0, 6.2]) kinzhal(x, z);
  for(const x of [40.2]) for(const z of [-8.4, -6.2, 6.2, 8.4]) kinzhal(x, z);
  // RBU-12000 anti-submarine rocket launcher on the bow
  {
    const x = 104.5, y = DK(x);
    add(cyl(1.4, 1.6, 1.0, 10), supM, x, y + 0.5, 0);
    add(cyl(1.2, 1.2, 0.5, 10), darkM, x, y + 1.25, 0);
    for(const s of [-1,1]) add(box(1.2, 1.6, 0.3, 0.05), supM, x, y + 2.1, s*1.2);
    const R = group(x, y + 2.4, 0); R.rotation.z = 0.55;
    add(box(2.6, 0.3, 2.0, 0.05), darkM, 0, -0.6, 0, R);
    for(let a=0;a<10;a++){ const g = cyl(0.2,0.2,2.6,8); g.rotateZ(PI/2); add(g, darkM, 0.2, -0.25 + Math.floor(a/5)*0.42, -0.84 + (a%5)*0.42, R); }
  }
  // breakwater ahead of the Fort hatches
  for(const s of [-1,1]){ const w = add(box(9.5, 1.2, 0.25, 0.05), hullM, 92.0, DK(92) + 0.6, s*3.4); w.rotation.y = s*0.55; }
  // anchor chains + windlasses + chain pipes
  for(const s of [-1,1]){
    const zp = s*2.7, xw = 100.5, yw = DK(xw);
    add(box(2.4, 0.8, 1.8, 0.08), darkM, xw, yw + 0.4, zp);
    add(cyl(0.7, 0.7, 1.2, 10).rotateX(PI/2), steel, xw, yw + 1.3, zp);
    add(cyl(0.9, 0.9, 0.2, 10).rotateX(PI/2), steel, xw, yw + 1.3, zp + s*0.7);
    add(cyl(0.5, 0.6, 1.0, 8), steel, xw - 1.8, yw + 0.5, zp);                  // chain locker pipe
    const xh = 108.0, yh = DK(xh), zh = s*(HW(xh, D(xh))*0.99 - 1.1);
    add(cyl(0.55, 0.7, 0.35, 8), darkM, xh, yh + 0.18, zh);                      // deck hawse
    const a = V(xh - 0.2, yh + 0.25, zh), b = V(xw + 0.6, yw + 1.0, zp);
    const n = 14;
    for(let i=0;i<=n;i++){
      const p = a.clone().lerp(b, i/n);
      const l = add(new THREE.TorusGeometry(0.22, 0.07, 4, 6), black, p.x, p.y, p.z);
      l.rotation.y = Math.atan2(-(b.z-a.z), b.x-a.x); if(i%2) l.rotation.x = PI/2; else l.rotation.x = 0;
      l.rotation.order = 'YXZ'; l.scale.set(1.4, 1, 1);
    }
    // stopper
    add(box(0.8, 0.4, 0.6, 0.04), steel, (xh + xw)/2 + 1.6, yh + 0.2, (zh + zp)/2 + s*0.2);
  }
  // jackstaff at bow
  add(cyl(0.06, 0.09, 5, 5), steel, 123.4, DK(123.4) + 2.5, 0);
  add(cyl(0.3, 0.35, 0.3, 6), darkM, 123.4, DK(123.4) + 0.15, 0);
  // ensign staff at stern
  add(cyl(0.06, 0.09, 4.5, 5), steel, -125, QD + 2.4, 0);
  add(cyl(0.3, 0.35, 0.3, 6), darkM, -125, QD + 0.15, 0);

  // ---------- deck fittings ----------
  // bollard pairs + fairleads along both deck edges
  function bollard(x, s){
    const y = DK(x), z = s*(HW(x, D(x))*0.992 - 1.4);
    add(box(2.2, 0.15, 0.9, 0.03), darkM, x, y + 0.07, z);
    for(const dx of [-0.6, 0.6]){ add(cyl(0.28, 0.3, 0.8, 8), steel, x + dx, y + 0.5, z); add(cyl(0.38, 0.38, 0.1, 8), steel, x + dx, y + 0.95, z); }
    const fz = s*(HW(x+3, D(x+3))*0.992 - 0.55);
    add(box(1.2, 0.5, 0.4, 0.05), steel, x + 3, DK(x+3) + 0.25, fz);
  }
  for(const s of [-1,1]){
    for(const x of [114, 103, 86, 62, 41, 18, -8, -36, -54, -72, -90]) bollard(x, s);
    for(const x of [-104, -122]) bollard(x, s);
  }
  // mushroom vents and small deck hatches
  for(const [x,z] of [[110,0],[66,6.5],[66,-6.5],[38.5,4],[38.5,-4],[-2,11.8],[-2,-11.8],[-52,11.8],[-52,-11.8],[-88,10],[-88,-10],[-60,12],[-60,-12]]){
    const y = DK(x); add(cyl(0.22, 0.25, 0.9, 6), steel, x, y + 0.45, z); add(cyl(0.5, 0.45, 0.3, 8), steel, x, y + 1.0, z);
  }
  for(const [x,z] of [[68,9],[68,-9],[39,10],[39,-10],[-6,12.4],[-6,-12.4],[-56,12.5],[-56,-12.5],[-94,11.5],[-94,-11.5],[112,1.4]]){
    const y = DK(x); add(box(1.6, 0.25, 1.2, 0.04), hatchM, x, y + 0.12, z); add(box(0.2, 0.15, 0.8, 0), steel, x - 0.5, y + 0.3, z);
  }
  // capstans at the stern quarterdeck
  for(const s of [-1,1]){ add(cyl(0.6, 0.7, 0.9, 10), steel, -123.6, DK(-124) + 0.45, s*6.5); add(cyl(0.75, 0.75, 0.15, 10), steel, -123.6, DK(-124) + 0.95, s*6.5); }
  // deck lockers along superstructure bases
  for(const s of [-1,1]){
    for(const x of [-34, -2 /*F1 front of*/]) {}
    for(const x of [-82, -76]) add(box(2.4, 1.2, 1.0, 0.08), supM, x, DK(x) + 0.6, s*9.7);
    for(const x of [34, 26, 14]) add(box(2.4, 1.2, 1.0, 0.08), supM, x, DK(x) + 0.6, s*11.6);
  }
  // fire hose reels / boxes on superstructure sides
  for(const s of [-1,1]) for(const x of [-50, -24, 10, 22, -80]){
    const T = x < -55 ? A1 : (x < -4 ? M1 : F1);
    onSide(T, box(1.0, 1.0, 0.5, 0.06), M(0x8a2b22), x, T.y0 + 1.4, s, 0.25);
  }

  // ---------- extra fittings ----------
  // vertical ladders on superstructure faces
  function ladder(x, y0l, y1l, z, alongZ=false){
    const h = y1l - y0l;
    for(const o of [-0.25, 0.25]) add(box(0.06, h, 0.06, 0), steel, alongZ ? x : x + o, y0l + h/2, alongZ ? z + o : z);
    for(let k=0.3; k<h; k+=0.35) add(alongZ ? box(0.05, 0.05, 0.5, 0) : box(0.5, 0.05, 0.05, 0), steel, x, y0l + k, z);
  }
  for(const s of [-1,1]){
    ladder(-4.25, 16.6, 21.0, s*7.5, true);
    ladder(-62.25, 16.6, 20.8, s*6.0, true);
    ladder(-86.4, 16.6, 21.0, s*5.0, true);
  }
  // inclined ladders up the aft face of the stack
  for(const s of [-1,1]){
    const a = V(-50.35, 20.8, s*4.0), b = V(-49.05, 29.9, s*4.0);
    for(const o of [-0.28, 0.28]) seg(V(a.x, a.y, a.z + o), V(b.x, b.y, b.z + o), 0.07, steel);
    for(let k=1;k<24;k++){ const p = a.clone().lerp(b, k/24); add(box(0.05, 0.05, 0.56, 0), steel, p.x, p.y, p.z); }
  }
  // louvred uptake grilles on the stack sides
  for(const s of [-1,1]) for(let i=0;i<8;i++) onSide(S2, box(0.25, 2.6, 0.12, 0), darkM, -45 + i*1.0, 32.0, s, 0.06);
  for(const s of [-1,1]) onSide(S2, box(8.4, 3.0, 0.06, 0), black, -41.5, 32.0, s, 0.02);
  // searchlights on bridge wings and F4 roof
  for(const s of [-1,1]) for(const [x,y,z] of [[31.8, 27.0, s*9.4],[22, 33.0, s*5.6],[-80, 24.6, s*5.4]]){
    add(cyl(0.15, 0.2, 0.7, 6), steel, x, y + 0.35, z);
    add(cyl(0.45, 0.45, 0.7, 8).rotateZ(PI/2), darkM, x + 0.1, y + 1.0, z);
    add(cyl(0.38, 0.38, 0.05, 8).rotateZ(PI/2), mats.lamp, x + 0.48, y + 1.0, z);
  }
  // extra life-raft racks on the main deck
  for(const s of [-1,1]){
    for(const x of [-70, -52]) raftRack(x, DK(x), s*(HW(x, D(x)) - 2.2), 4);
    raftRack(42, DK(42), s*(HW(42, D(42)) - 2.4), 4);
  }
  // cleats along the deck edges
  for(const s of [-1,1]) for(let x=-90; x<110; x+=9.5){
    if([114,103,86,62,41,18,-8,-36,-54,-72,-90].some(b => Math.abs(b-x) < 4 || Math.abs(b+3-x) < 2)) continue;
    const y = DK(x), z = s*(HW(x, D(x))*0.992 - 0.9);
    add(box(0.9, 0.12, 0.3, 0.02), steel, x, y + 0.06, z);
    add(box(0.25, 0.35, 0.25, 0.02), steel, x, y + 0.25, z);
    add(box(0.9, 0.12, 0.22, 0.02), steel, x, y + 0.45, z);
  }
  // walkway railings around the bridge level roof
  for(const s of [-1,1]){ const p=[]; for(let x=7.0;x<=31.0;x+=2.2) p.push(V(x, 29.2, s*7.25)); railPath(p, 1.0); }
  { const p=[]; for(let z=-7.25;z<=7.26;z+=1.45) p.push(V(31.2, 29.2, z)); railPath(p, 1.0); }
  // second row of scuttles on deckhouses
  windowsSide(M1, -60, -6, 17.8, 18, 0.4, 0.4, darkM);
  windowsSide(A1, -84, -60, 17.9, 10, 0.4, 0.4, darkM);
  windowsSide(F1, 0, 34, 17.9, 14, 0.4, 0.4, darkM);
  // whip antennas on the stack and aft superstructure
  for(const [x,z,y,h] of [[-29.0,4.2,37.2,5],[-29.0,-4.2,37.2,5],[-62.5,5.6,24.6,6],[-62.5,-5.6,24.6,6],[-84,8.0,21,6],[-84,-8.0,21,6],[-60,8.0,20.8,5],[-60,-8.0,20.8,5]]){
    add(cyl(0.25, 0.3, 0.5, 6), darkM, x, y + 0.25, z);
    add(cyl(0.04, 0.07, h, 4), steel, x, y + 0.5 + h/2, z);
  }
}});
