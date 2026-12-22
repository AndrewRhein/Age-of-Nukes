// Admiral Gorshkov — Project 22350 multi-role frigate. Built from scratch for the RTS roster.
// Axes: +X bow, +Y up, +Z starboard. Metres. Keel at y=0, design waterline y=4.5.
registerVehicle({ id:'admiral-gorshkov', nation:'Russia', name:'Admiral Gorshkov', role:'Multi-role frigate (Project 22350)', naval:true, draft:4.5, build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI, V3 = THREE.Vector3, Y = new V3(0,1,0);
  const DS = THREE.DoubleSide;

  // ---------------- materials ----------------
  const hullM  = paint(0x838a8f, {side:DS});
  const supM   = paint(0x8c9398);
  const supDk  = paint(0x7a8186);
  const deckM  = paint(0x535a57, {side:DS});
  const flightM= paint(0x4c524f, {side:DS});
  const afM    = paint(0x7e3127, {side:DS});
  const bootM  = M(0x1c1d1e, {side:DS});
  const dgM    = paint(0x5d6367);
  const lgM    = paint(0x9ba2a6);
  const whM    = M(0xe4e4de);
  const yeM    = M(0xd6b13a);
  const railM  = M(0x8f969b, {roughness:0.7});
  const gridM  = M(0x34383a);
  const radM   = M(0x6f777c, {roughness:0.6});
  const helM   = paint(0x77848e);
  const boatM  = paint(0xd9761f);
  const steel = mats.steel, dark = mats.dark, glass = mats.glass, team = mats.team, rubber = mats.rubber;

  // ---------------- small helpers ----------------
  const tab = (T, y) => { if(y <= T[0][0]) return T[0][1]; for(let i=1;i<T.length;i++) if(y <= T[i][0]){ const a=T[i-1], b=T[i]; return a[1] + (b[1]-a[1])*(y-a[0])/(b[0]-a[0]); } return T[T.length-1][1]; };
  function rod(a, b, r, mat, seg=5){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m;
  }
  const orient = (m, n) => { m.quaternion.setFromUnitVectors(Y, new V3(...n).normalize()); return m; };

  // ---------------- hull form ----------------
  const WMAX = [[0,2.2],[0.5,4.6],[1.5,6.2],[3,7.0],[4.5,7.35],[6.5,7.65],[8.5,7.85],[10,7.95],[13,8.0]];
  const XF   = [[0,50],[0.5,54.5],[1.5,57.5],[3,59.8],[4.5,61.7],[6.5,63.6],[8.5,65.3],[10.5,66.6],[12.5,67.5]];
  const XA   = [[0,-34],[0.5,-41],[1.5,-48],[3,-55],[4.3,-62],[5,-65],[6.5,-67.2],[8,-67.5],[13,-67.5]];
  const PF   = [[0,1.5],[4.5,1.7],[8,2.0],[13,2.3]];
  const TA   = [[0,0.05],[1.5,0.1],[3,0.3],[4.3,0.5],[5,0.62],[6.5,0.74],[9,0.8],[13,0.82]];
  const sheer = x => { if(x < -40) return 9.7; const t = (x+40)/107.5; return 9.7 + 0.8*t + 1.9*t*t*t; };
  function hw(x, y){
    const W = tab(WMAX,y), xf = tab(XF,y), xa = tab(XA,y);
    let f = 1;
    if(x > 2){ const r = Math.min(1, (x-2)/(xf-2)); f = Math.max(0, 1 - Math.pow(r, tab(PF,y))); }
    else if(x < -12){ const r = Math.min(1, (x+12)/(xa+12)); f = 1 - (1-tab(TA,y))*r*r; }
    return W*f;
  }
  const deckHW = x => hw(x, sheer(x));
  const NS = 84;
  const umap = u => 0.55*u + 0.45*(1-(1-u)*(1-u));
  function levelRow(lv){
    const row = [];
    for(let i=0;i<=NS;i++){
      const u = umap(i/NS);
      if(lv === 'deck'){ const xa = -67.5, xf = 67.45, x = xa + (xf-xa)*u, y = sheer(x); row.push([x, y, hw(x,y)]); }
      else { const xa = tab(XA,lv), xf = tab(XF,lv), x = xa + (xf-xa)*u; row.push([x, lv, hw(x,lv)]); }
    }
    return row;
  }
  function hullPart(levels, mat, closeBottom){
    const pos = [], uv = [], rows = levels.map(levelRow);
    const v = (p, s) => [p[0], p[1], s*p[2]];
    const tri = (a,b,c) => { pos.push(...a,...b,...c); [a,b,c].forEach(p => uv.push(p[0]*0.25 + p[2]*0.05, p[1]*0.25)); };
    const quad = (a,b,c,d) => { tri(a,b,c); tri(a,c,d); };
    for(let j=0;j<rows.length-1;j++){
      const A = rows[j], B = rows[j+1];
      for(let i=0;i<NS;i++) for(const s of [1,-1]) quad(v(A[i],s), v(A[i+1],s), v(B[i+1],s), v(B[i],s));
      quad(v(A[0],1), v(A[0],-1), v(B[0],-1), v(B[0],1));   // transom / run underside
    }
    if(closeBottom){ const A = rows[0]; for(let i=0;i<NS;i++) quad(v(A[i],1), v(A[i+1],1), v(A[i+1],-1), v(A[i],-1)); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = add(g, mat); return m;
  }
  hullPart([0, 0.5, 1.5, 3, 4.25], afM, true).name = 'hull-lower';
  hullPart([4.25, 5.0], bootM).name = 'boot-top';
  hullPart([5.0, 6.5, 8.5, 9.4, 'deck'], hullM).name = 'hull-upper';

  // main deck surface (follows sheer)
  {
    const pos = [], uv = []; const row = levelRow('deck');
    for(let i=0;i<NS;i++){
      const a = row[i], b = row[i+1], y0 = a[1]+0.01, y1 = b[1]+0.01;
      const P = [[a[0],y0,a[2]],[b[0],y1,b[2]],[b[0],y1,-b[2]],[a[0],y0,-a[2]]];
      [[0,1,2],[0,2,3]].forEach(t => t.forEach(k => { pos.push(...P[k]); uv.push(P[k][0]*0.25, P[k][2]*0.25); }));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    add(g, deckM).name = 'main-deck';
  }

  // things mounted flush on the hull side: geo is thin along its local Y
  function onHull(geo, mat, x, y, side, off=0){
    const e = 0.05;
    const gx = (hw(x+e,y) - hw(x-e,y))/(2*e), gy = (hw(x,y+e) - hw(x,y-e))/(2*e);
    const n = new V3(-gx, -gy, side).normalize();
    const t = new V3(1, 0, side*gx); t.sub(n.clone().multiplyScalar(n.dot(t))).normalize();
    const zA = new V3().crossVectors(t, n);
    const z = side*hw(x,y);
    const m = add(geo, mat, x + n.x*off, y + n.y*off, z + n.z*off);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, n, zA)); return m;
  }
  // generic two-edge ribbon (double sided)
  function ribbon(A, B, mat){
    const pos = [], uv = [];
    for(let i=0;i<A.length-1;i++){ const P = [A[i], A[i+1], B[i+1], B[i]]; [[0,1,2],[0,2,3]].forEach(t => t.forEach(k => { pos.push(...P[k]); uv.push(P[k][0]*0.25, P[k][1]*0.25 + P[k][2]*0.1); })); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); return add(g, mat);
  }

  // ---------- hull side details: team band, seams, scuttles, pennant number ----------
  for(const s of [1,-1]){
    // segmented team-colour band just below the sheer line
    for(let x=-62; x<56;){
      const L = x > 28 ? 2.6 : 4.6, xm = x + (L-0.7)/2, y = sheer(xm) - 0.75;
      onHull(box(L-0.7, 0.12, 0.62, 0.02), team, xm, y, s, 0.03); x += L;
    }
    // horizontal strake seams and vertical butt seams
    for(let x=-60; x<58;){ const L = x > 30 ? 2.4 : 5.5; onHull(box(L-0.25, 0.06, 0.07, 0.01), supDk, x+L/2, 7.0, s, 0.02); x += L; }
    for(let x=-58; x<56; x+=7.2){ const y0 = 5.4, y1 = sheer(x) - 1.5; onHull(box(0.07, 0.06, y1-y0, 0.01), supDk, x, (y0+y1)/2, s, 0.02); }
    // rubbing / fender strake at the deck edge
    for(let x=-64; x<62;){ const L = x > 30 ? 2.2 : 6.2, xm = x+L/2; onHull(box(L-0.15, 0.1, 0.16, 0.02), dgM, xm, sheer(xm)-0.18, s, 0.04); x += L; }
    // scuttles (portholes) forward
    for(let k=0;k<12;k++){ const x = 18 + k*2.4; const y = sheer(x) - 2.1; const sc = onHull(cyl(0.2,0.2,0.08,8), dark, x, y, s, 0.02); }
    for(let k=0;k<8;k++){ const x = -38 + k*2.6; const y = sheer(x) - 2.0; onHull(cyl(0.2,0.2,0.08,8), dark, x, y, s, 0.02); }
    // draught marks at bow and stern
    for(let k=0;k<5;k++){ onHull(box(0.5,0.05,0.12,0.01), whM, 60 - k*0.5 + 0.5, 3.6 + k*0.55, s, 0.02); onHull(box(0.5,0.05,0.12,0.01), whM, -58, 5.0 + k*0.55, s, 0.02); }
  }
  // pennant number (white, both bow sides)
  {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 200;
    const g = cv.getContext('2d'); g.clearRect(0,0,512,200);
    g.fillStyle = '#f2f2ec'; g.font = 'bold 180px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('417', 256, 106);
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
    const nm = new THREE.MeshStandardMaterial({map:tex, transparent:true, alphaTest:0.4, roughness:0.8});
    for(const s of [1,-1]){
      const g2 = new THREE.PlaneGeometry(6.2, 2.4); g2.rotateX(-PI/2); if(s < 0) g2.rotateY(PI);
      onHull(g2, nm, 47, 8.6, s, 0.06).name = 'pennant';
    }
  }

  // ---------- underwater: sonar dome, skeg, bilge keels, fins, shafts, props, rudders ----------
  {
    const dome = add(new THREE.SphereGeometry(1, 12, 7), afM, 55.2, 2.0, 0);
    dome.scale.set(6.8, 2.0, 1.9); dome.name = 'sonar-dome';
    extrude([[-30,0],[-34.5,0],[-49,1.6],[-49,3.6],[-30,3.6]], 0.45, afM, 0, undefined, 0.05).name = 'skeg';
    for(const s of [1,-1]){
      // bilge keel
      for(let k=0;k<4;k++){ const x = -22 + k*9; onHull(box(8.6, 0.6, 0.12, 0.02), afM, x+4.3, 1.1, s, 0.25); }
      // active stabiliser fin
      const fx = 6, fy = 1.6, fz = s*hw(fx, fy);
      const fin = add(box(2.2, 0.18, 2.0, 0.04), afM, fx, fy-0.25, fz + s*0.85); fin.rotation.x = s*0.35;
      // shaft, A-bracket, propeller, rudder
      const zP = s*3.9, pX = -47, pY = 1.7;
      rod([-27, 3.1, s*3.3], [pX+0.4, pY, zP], 0.22, steel, 8);
      add(cyl(0.45, 0.45, 2.4, 8), afM, -27.8, 3.0, s*3.3).rotation.z = PI/2;    // shaft bossing exit
      const bx = -44.2, by = pY + (3.1-pY)*((bx-pX)/(-27-pX)) , bz = s*(3.3 + (3.9-3.3)*((bx+27)/(pX+27)));
      add(cyl(0.34,0.34,1.0,8), steel, bx, by, bz).rotation.z = PI/2;            // bracket barrel
      rod([bx, by, bz], [bx+0.6, 3.9, s*2.3], 0.13, afM, 6);
      rod([bx, by, bz], [bx+0.6, 3.9, s*5.0], 0.13, afM, 6);
      const hub = add(cyl(0.38, 0.2, 1.1, 8), brass(), pX, pY, zP); hub.rotation.z = PI/2;
      for(let k=0;k<5;k++){
        const a = k/5*PI*2 + (s>0?0:0.3);
        const bg = group(pX, pY, zP); bg.rotation.x = -a;
        const bl = add(box(1.0, 1.35, 0.1, 0.03), brass(), 0, 0.85, 0, bg); bl.rotation.y = 0.65; bl.name = 'prop-blade';
      }
      const rx = -53.5;
      extrude([[rx+1.6, 1.3],[rx-1.2, 1.1],[rx-1.3, 4.6],[rx+1.5, 4.6]], 0.4, afM, zP, undefined, 0.06).name = 'rudder';
    }
  }
  function brass(){ return brass.m || (brass.m = M(0x9a8452, {roughness:0.55, metalness:0.3})); }

  // ---------- railings ----------
  function railLine(pts, H=1.05, n=2){
    pts.forEach(p => add(cyl(0.035,0.035,H+0.06,5), railM, p[0], p[1] + H/2 - 0.03, p[2]));
    for(let i=0;i<pts.length-1;i++){ const a = pts[i], b = pts[i+1];
      for(let k=1;k<=n;k++){ const h = H*k/n; rod([a[0],a[1]+h,a[2]], [b[0],b[1]+h,b[2]], 0.025, railM, 4); } }
  }
  function railPoly(poly, y, step=1.5, H=1.05, closed=true){
    const pts = []; const P = closed ? [...poly, poly[0]] : poly;
    for(let i=0;i<P.length-1;i++){ const a = P[i], b = P[i+1], L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.max(1, Math.round(L/step));
      for(let k=0;k<n;k++) pts.push([a[0]+(b[0]-a[0])*k/n, y, a[1]+(b[1]-a[1])*k/n]); }
    if(!closed) pts.push([P[P.length-1][0], y, P[P.length-1][1]]); else pts.push(pts[0]);
    railLine(pts, H);
  }
  // main deck edge railing (amidships part), bulwark at the bow
  for(const s of [1,-1]){
    const pts = [];
    for(let x=-44.5; x<=46; x+=1.45){ pts.push([x, sheer(x), s*(deckHW(x)-0.18)]); }
    railLine(pts, 1.05, 3);
    // bow bulwark: continuous plate following the deck edge, with a capping rail
    {
      const xs = []; for(let x=45.5; x<=67.3; x+=0.6) xs.push(Math.min(x, 67.3));
      const H = 1.15;
      const ob = xs.map(x => [x, sheer(x)-0.06, s*(deckHW(x)-0.02)]), ot = xs.map(x => [x, sheer(x)+H, s*(deckHW(x)+0.07)]);
      const ib = xs.map(x => [x, sheer(x)-0.06, s*Math.max(0, deckHW(x)-0.16)]), it = xs.map(x => [x, sheer(x)+H, s*Math.max(0, deckHW(x)-0.07)]);
      ribbon(ob, ot, hullM).name = 'bulwark'; ribbon(ib, it, hullM); ribbon(ot, it, dgM);
      // bulwark stays (brackets) on the inside
      for(let x=47; x<64; x+=2.2){ const z = s*(deckHW(x)-0.16); rod([x, sheer(x)+0.05, z - s*0.6], [x, sheer(x)+H-0.35, z], 0.05, hullM, 4); }
      // freeing ports (dark slots) at the deck line
      for(let x=48; x<62; x+=3.5){ onHull(box(0.8, 0.06, 0.25, 0.01), dark, x, sheer(x)+0.1, s, 0.06); }
    }
    // flight-deck safety nets (angled outward) on outrigger arms
    for(let x=-66.5; x<-45; x+=2.6){
      const z = deckHW(x+1.3);
      const net = add(box(2.4, 0.05, 1.2, 0.01), gridM, x+1.3, 9.62, s*(z+0.5)); net.rotation.x = s*0.12;
      rod([x+0.1, 9.55, s*(z-0.1)], [x+0.1, 9.75, s*(z+1.1)], 0.04, steel, 4);
    }
  }
  // transom railing (short, both sides of the stern gate)
  railPoly([[-67.2, -6.2],[-67.2, -2.6]], 9.7, 1.2, 1.0, false);
  railPoly([[-67.2, 2.6],[-67.2, 6.2]], 9.7, 1.2, 1.0, false);

  // ---------- superstructure ----------
  const oct = (x0, x1, w, cf, cb) => [[x1,-w+cf],[x1,w-cf],[x1-cf,w],[x0+cb,w],[x0,w-cb],[x0,-w+cb],[x0+cb,-w],[x1-cf,-w]];
  function block(x0, x1, y0, y1, w0, w1, cf, cb, sf, sb, mat=supM){
    const m = frustum(oct(x0, x1, w0, cf, cb), oct(x0+sb, x1-sf, w1, cf*0.8, cb*0.8), y0, y1, mat);
    return {m, x0, x1, y0, y1, w0, w1, sf, sb, zAt: y => w0 + (w1-w0)*(y-y0)/(y1-y0), tilt: Math.atan((w0-w1)/(y1-y0)),
      fx: y => x1 - sf*(y-y0)/(y1-y0), bx: y => x0 + sb*(y-y0)/(y1-y0), ft: Math.atan(sf/(y1-y0)), bt: Math.atan(sb/(y1-y0))};
  }
  // put a thin panel (local Y = thickness) on a block's side / front / back face
  function onSide(B, geo, mat, x, y, s, off=0.02){ const n = [0, Math.sin(B.tilt), s*Math.cos(B.tilt)]; const m = add(geo, mat, x, y, s*(B.zAt(y)) + s*off); return orient(m, n); }
  function onFront(B, geo, mat, y, z, off=0.02){ const n = [Math.cos(B.ft), Math.sin(B.ft), 0]; return orient(add(geo, mat, B.fx(y)+off, y, z), n); }
  function onBack(B, geo, mat, y, z, off=0.02){ const n = [-Math.cos(B.bt), Math.sin(B.bt), 0]; return orient(add(geo, mat, B.bx(y)-off, y, z), n); }

  const R1 = 13.2;                                                     // 01-level roof
  const S1a = block(-4, 19.5, 9.6, R1, 6.5, 6.2, 2.2, 0.3, 1.0, 0);    // forward deckhouse
  const S1b = block(-16.5, -3.6, 9.6, R1-0.3, 4.6, 4.5, 0.2, 0.2, 0, 0, supDk); // boat-recess core
  const S1c = block(-20.5, -16.2, 9.6, R1, 6.5, 6.2, 0.3, 0.3, 0, 0);  // aft of boat recess
  plate(oct(-16.6, -3.5, 6.35, 0.15, 0.15), R1-0.32, R1, supM, undefined, 0.05).name = 'recess-roof';
  const HG = block(-45.2, -20.2, 9.6, 16.2, 6.6, 6.25, 0.4, 0.5, 0, 0.0); // hangar
  const S2 = block(4.5, 17.2, R1-0.05, 16.4, 5.6, 5.3, 1.6, 0.2, 1.1, 0); // bridge deck
  // pyramid integrated mast
  const MP = {y0:R1-0.05, y1:27.5, xb0:-6.5, xf0:8.5, w0:5.0, xb1:-1.6, xf1:3.0, w1:1.75};
  frustum(oct(MP.xb0, MP.xf0, MP.w0, 1.5, 1.5), oct(MP.xb1, MP.xf1, MP.w1, 0.5, 0.5), MP.y0, MP.y1, supM).name = 'pyramid-mast';
  const mpH = MP.y1 - MP.y0;
  const mpF = y => MP.xf0 + (MP.xf1-MP.xf0)*(y-MP.y0)/mpH, mpB = y => MP.xb0 + (MP.xb1-MP.xb0)*(y-MP.y0)/mpH, mpW = y => MP.w0 + (MP.w1-MP.w0)*(y-MP.y0)/mpH;
  const tF = Math.atan((MP.xf0-MP.xf1)/mpH), tB = Math.atan((MP.xb1-MP.xb0)/mpH), tS = Math.atan((MP.w0-MP.w1)/mpH);
  // funnel housing
  const FN = block(-19.2, -5.5, R1-0.05, 18.4, 4.3, 3.4, 0.8, 0.6, 0.9, 0.6);

  // ---- Poliment AESA faces + smaller arrays on the pyramid ----
  {
    const yA = 21.8;
    const cvA = document.createElement('canvas'); cvA.width = cvA.height = 128; const ga = cvA.getContext('2d');
    ga.fillStyle = '#6c757a'; ga.fillRect(0,0,128,128); ga.strokeStyle = '#3c4245'; ga.lineWidth = 2;
    for(let k=0;k<=128;k+=16){ ga.beginPath(); ga.moveTo(k,0); ga.lineTo(k,128); ga.stroke(); ga.beginPath(); ga.moveTo(0,k); ga.lineTo(128,k); ga.stroke(); }
    const tA = new THREE.CanvasTexture(cvA); tA.encoding = THREE.sRGBEncoding;
    const aesaM = M(0xffffff, {map:tA, roughness:0.6});
    const panel = (x, y, z, n, r) => {
      const g1 = cyl(r+0.18, r+0.18, 0.12, 8); g1.rotateY(PI/8);
      const g2 = cyl(r, r, 0.2, 8); g2.rotateY(PI/8);
      const N = new V3(...n).normalize();
      orient(add(g1, dgM, x + N.x*0.05, y + N.y*0.05, z + N.z*0.05), n);
      orient(add(g2, aesaM, x + N.x*0.15, y + N.y*0.15, z + N.z*0.15), n);
      const g3 = cyl(0.28, 0.28, 0.3, 8); orient(add(g3, dgM, x + N.x*0.2, y + N.y*0.2, z + N.z*0.2), n);   // centre boss
    };
    panel(mpF(yA), yA, 0, [Math.cos(tF), Math.sin(tF), 0], 1.55);
    panel(mpB(yA), yA, 0, [-Math.cos(tB), Math.sin(tB), 0], 1.55);
    for(const s of [1,-1]) panel((mpF(yA)+mpB(yA))/2, yA, s*mpW(yA), [0, Math.sin(tS), s*Math.cos(tS)], 1.55);
    // Puma / communications square arrays lower down
    const yB = 17.6;
    const sq = (x, y, z, n, w, h) => { const N = new V3(...n).normalize(); orient(add(box(w, 0.16, h, 0.03), radM, x+N.x*0.06, y+N.y*0.06, z+N.z*0.06), n); orient(add(box(w+0.25, 0.08, h+0.25, 0.02), dgM, x+N.x*0.02, y+N.y*0.02, z+N.z*0.02), n); };
    for(const s of [1,-1]){
      sq((mpF(yB)+mpB(yB))/2 + 2.4, yB, s*mpW(yB), [0, Math.sin(tS), s*Math.cos(tS)], 1.4, 1.1);
      sq((mpF(yB)+mpB(yB))/2 - 2.4, yB, s*mpW(yB), [0, Math.sin(tS), s*Math.cos(tS)], 1.4, 1.1);
      sq(mpB(yB), yB, s*2.2, [-Math.cos(tB), Math.sin(tB), 0], 1.2, 1.0);
    }
    // team-colour bands on both pyramid sides (follow the slope)
    for(const s of [1,-1]){
      const y = 15.6, L = (mpF(y) - mpB(y)) - 3.0;
      const b = add(box(L, 0.1, 0.85, 0.02), team, (mpF(y)+mpB(y))/2, y, s*(mpW(y)+0.04)); orient(b, [0, Math.sin(tS), s*Math.cos(tS)]);
      const y2 = 24.6, L2 = (mpF(y2) - mpB(y2)) - 1.3;
      const b2 = add(box(L2, 0.1, 0.55, 0.02), team, (mpF(y2)+mpB(y2))/2, y2, s*(mpW(y2)+0.04)); orient(b2, [0, Math.sin(tS), s*Math.cos(tS)]);
    }
    // mast-top platform, Fourke radar on pedestal, pole mast with yards
    const yT = MP.y1;
    plate(oct(MP.xb1-0.6, MP.xf1+0.6, MP.w1+0.6, 0.5, 0.5), yT-0.1, yT+0.15, dgM, undefined, 0.04).name = 'mast-platform';
    railPoly(oct(MP.xb1-0.5, MP.xf1+0.5, MP.w1+0.5, 0.45, 0.45), yT+0.15, 1.1, 0.9);
    const cx = (MP.xb1 + MP.xf1)/2;
    add(cyl(0.9, 1.1, 1.6, 10), supM, cx, yT + 0.9, 0).name = 'fourke-pedestal';
    add(cyl(0.6, 0.6, 0.4, 10), dgM, cx, yT + 1.9, 0);
    const FK = group(cx, yT + 2.1, 0); FK.rotation.y = 0.5;
    add(box(0.9, 0.6, 1.0, 0.05), dgM, 0, 0.3, 0, FK);
    for(const d of [1,-1]){
      const a = add(box(0.18, 2.0, 4.4, 0.04), radM, d*0.6, 1.2, 0, FK); a.rotation.z = d*0.22;
      for(let k=-2;k<=2;k++) add(box(0.06, 1.9, 0.05, 0.01), gridM, d*0.7 + d*0.02, 1.2, k*0.85, FK).rotation.z = d*0.22;
      add(box(0.5, 0.18, 0.5, 0.03), steel, d*0.4, 0.62, 0, FK);
    }
    // pole mast aft of the radar
    const px = MP.xb1 - 0.1;
    add(box(0.6, 0.6, 0.6, 0.05), dgM, px, yT + 0.45, 0);
    add(cyl(0.16, 0.24, 7.5, 8), steel, px, yT + 4.4, 0).name = 'pole-mast';
    for(const [yy, w] of [[yT+3.0, 3.6], [yT+5.4, 2.4]]){
      add(box(0.18, 0.14, w, 0.02), steel, px, yy, 0);
      for(const s of [1,-1]){ add(cyl(0.025,0.025,1.4,4), steel, px, yy+0.7, s*(w/2-0.1)); add(cyl(0.09,0.09,0.12,6), dark, px, yy+0.07, s*(w/2-0.1)); }
    }
    add(cyl(0.25, 0.25, 0.5, 8), whM, px, yT + 8.4, 0);   // top light / ESM dome
    add(cyl(0.03, 0.03, 2.2, 4), steel, px, yT + 9.7, 0);
    // EW / ESM domes on the shoulders
    for(const s of [1,-1]){ const yy = 26.2; add(cyl(0.12,0.12,0.9,6), steel, mpF(yy)-0.3, yy+0.3, s*(mpW(yy)-0.2)); add(new THREE.SphereGeometry(0.45, 8, 5), whM, mpF(yy)-0.3, yy+0.95, s*(mpW(yy)-0.2)); }
  }

  // =====================================================================
  // ---------- forecastle: A-192 130 mm gun ----------
  {
    const gx = 40, gy = sheer(gx);
    add(cyl(2.25, 2.4, 0.55, 12), dgM, gx, gy + 0.12, 0).name = 'gun-ring';
    const T = group(gx, gy + 0.38, 0);
    frustum(oct(-2.7, 3.2, 1.95, 1.5, 0.45), oct(-2.5, 1.5, 1.55, 0.9, 0.35), 0, 2.35, supM, T).name = 'a192-shield';
    frustum(oct(-2.7, 3.2, 1.95, 1.5, 0.45), oct(-2.75, 3.25, 2.0, 1.52, 0.47), -0.05, 0.12, dgM, T);
    // mantlet + barrel (elevated)
    const B = group(2.55, 1.15, 0, T); B.rotation.z = 0.07;
    add(box(1.0, 0.95, 1.0, 0.1), dgM, 0.1, 0, 0, B).name = 'mantlet';
    const bar = add(cyl(0.12, 0.17, 8.2, 10), steel, 4.6, 0, 0, B); bar.rotation.z = -PI/2;
    const sl = add(cyl(0.2, 0.2, 2.2, 10), dgM, 1.6, 0, 0, B); sl.rotation.z = -PI/2;       // thermal sleeve
    const mz = add(cyl(0.16, 0.16, 0.45, 10), steel, 8.55, 0, 0, B); mz.rotation.z = -PI/2;
    // roof fittings: hatch, vents, sighting head
    add(box(0.8, 0.12, 0.8, 0.04), dgM, -1.4, 2.4, 0.6, T);
    add(cyl(0.12,0.12,0.12,8), steel, -1.4, 2.5, 0.6, T);
    add(box(0.5, 0.35, 0.5, 0.05), dgM, -0.6, 2.5, -0.8, T);
    add(box(0.35, 0.18, 0.9, 0.03), gridM, -2.0, 2.4, -0.5, T);
    for(const s of [1,-1]){ add(box(1.2, 0.5, 0.08, 0.02), dgM, -1.0, 1.0, s*1.83, T).rotation.x = s*0.17; }
  }

  // ---------- UKSK 3S14 VLS (16 cells) ----------
  {
    const x0 = 29.2, x1 = 35.8, yb = sheer(x1) + 0.18;
    plate([[x0,-3.4],[x1,-3.4],[x1,3.4],[x0,3.4]], sheer(x0) - 0.25, yb, dgM, undefined, 0.06).name = 'uksk-base';
    for(let i=0;i<4;i++) for(let j=0;j<4;j++){
      const cx = x0 + 0.85 + i*1.62, cz = -2.43 + j*1.62;
      add(box(1.42, 0.1, 1.42, 0.04), supM, cx, yb + 0.05, cz).name = 'uksk-hatch';
      add(box(0.18, 0.12, 1.2, 0.03), steel, cx - 0.66, yb + 0.1, cz);          // hinge
      add(cyl(0.18, 0.18, 0.06, 8), dgM, cx + 0.2, yb + 0.12, cz);
    }
    for(let i=0;i<=4;i++) add(box(0.06, 0.04, 6.7, 0.01), gridM, x0 + 0.04 + i*1.62, yb + 0.02, 0);
    for(const s of [1,-1]) add(box(6.6, 0.25, 0.25, 0.04), steel, (x0+x1)/2, yb - 0.08, s*3.42);
  }

  // ---------- Redut / Poliment VLS (32 cells, 4 modules x 8) ----------
  {
    const x0 = 20.4, x1 = 27.8, yb = sheer(x1) + 0.14;
    plate([[x0,-3.9],[x1,-3.9],[x1,3.9],[x0,3.9]], sheer(x0) - 0.25, yb, dgM, undefined, 0.06).name = 'redut-base';
    for(let i=0;i<4;i++) for(let j=0;j<8;j++){
      const cx = x0 + 0.95 + i*1.83, cz = -3.32 + j*0.95;
      add(box(0.86, 0.08, 0.86, 0.03), supM, cx, yb + 0.04, cz);
      add(cyl(0.32, 0.32, 0.08, 8), lgM, cx, yb + 0.11, cz).name = 'redut-lid';
    }
    for(let i=0;i<4;i++) add(box(0.12, 0.1, 7.6, 0.02), steel, x0 + 0.42 + i*1.83, yb + 0.05, 0);
  }

  // ---------- anchors, hawse pipes, chain, windlasses, jack staff ----------
  for(const s of [1,-1]){
    const ax = 59.0, ay = sheer(ax) - 1.7;
    onHull(box(2.0, 0.08, 2.2, 0.05), dark, ax, ay, s, 0.02).name = 'anchor-pocket';
    onHull(box(0.3, 0.42, 1.6, 0.05), steel, ax, ay + 0.15, s, 0.2).name = 'anchor-shank';
    onHull(box(1.5, 0.4, 0.35, 0.05), steel, ax, ay - 0.65, s, 0.22);
    for(const d of [1,-1]) { const f = onHull(box(0.5, 0.38, 0.6, 0.05), steel, ax + d*0.65, ay - 0.45, s, 0.25); }
    onHull(cyl(0.45, 0.45, 0.25, 10), dgM, ax, ay + 1.05, s, 0.05);           // hawse lip
    // deck pipe, chain, windlass, chain pipe
    const dx = 58.2, dz = s*2.6, wx = 53.6, wz = s*1.55, dyy = sheer(dx);
    add(cyl(0.45, 0.5, 0.25, 10), dgM, dx, dyy + 0.08, dz).name = 'hawse-deck';
    const n = 14;
    for(let k=0;k<n;k++){
      const t = (k+0.5)/n, x = dx + (wx-dx)*t, z = dz + (wz-dz)*t;
      const l = add(box(0.42, 0.12, 0.24, 0.03), steel, x, sheer(x) + 0.08 + (k%2)*0.04, z);
      l.rotation.y = Math.atan2(-(wz-dz), wx-dx) * 1; if(k%2) l.rotation.x = PI/2;
    }
    const wy = sheer(wx);
    add(box(1.6, 0.5, 1.2, 0.06), dgM, wx, wy + 0.22, wz).name = 'windlass-base';
    const gw = add(cyl(0.55, 0.55, 0.4, 10), steel, wx, wy + 0.85, wz); gw.rotation.x = PI/2;
    const dr = add(cyl(0.35, 0.35, 0.9, 10), dgM, wx, wy + 0.85, wz - s*0.6); dr.rotation.x = PI/2;
    add(box(0.9, 0.7, 0.8, 0.06), dgM, wx - 1.2, wy + 0.4, wz).name = 'windlass-motor';
    add(box(0.7, 0.3, 0.35, 0.04), steel, (dx+wx)/2 + 1.2, sheer(56) + 0.18, (dz+wz)/2 + s*0.3).name = 'chain-stopper';
    add(cyl(0.3, 0.35, 0.2, 8), dgM, wx - 2.4, sheer(wx-2.4) + 0.06, wz);
    for(let k=0;k<3;k++){ const x = wx - 0.7 - k*0.45; add(box(0.4, 0.1, 0.22, 0.03), steel, x, sheer(x) + 0.08, wz - s*0.0).rotation.x = (k%2)*PI/2; }
  }
  {
    const jx = 66.4, jy = sheer(jx);
    add(cyl(0.18, 0.22, 0.3, 8), dgM, jx, jy + 0.12, 0);
    add(cyl(0.05, 0.07, 4.2, 6), steel, jx, jy + 2.3, 0).name = 'jack-staff';
    const fx = -66.6; add(cyl(0.18, 0.22, 0.3, 8), dgM, fx, 9.82, 0); add(cyl(0.05, 0.07, 4.6, 6), steel, fx, 12.1, 0).name = 'ensign-staff';
  }

  // ---------- bollards, fairleads, deck fittings ----------
  for(const s of [1,-1]){
    for(const x of [62, 50, 44, 31, 16, 0, -22, -36, -48, -60, -65.4]){
      const z = s*(deckHW(x) - (x > 45 ? 0.95 : 0.75)), y = sheer(x);
      add(box(1.4, 0.12, 0.6, 0.03), dgM, x, y + 0.04, z);
      for(const d of [-0.38, 0.38]){ add(cyl(0.17, 0.17, 0.6, 8), steel, x + d, y + 0.38, z); add(cyl(0.22, 0.22, 0.07, 8), steel, x + d, y + 0.7, z); }
      // fairlead / panama chock at the edge
      if(x < 45){ const fx = x + 1.5, fz = s*(deckHW(fx) - 0.32); add(box(0.7, 0.4, 0.3, 0.05), dgM, fx, sheer(fx) + 0.2, fz); add(cyl(0.09,0.09,0.42,6), steel, fx-0.22, sheer(fx)+0.42, fz); add(cyl(0.09,0.09,0.42,6), steel, fx+0.22, sheer(fx)+0.42, fz); }
    }
    // mushroom vents and a deck hatch on the forecastle
    for(const x of [33, 37.5, 45]){ const z = s*4.6, y = sheer(x); add(cyl(0.12, 0.12, 0.7, 6), dgM, x, y + 0.33, z); add(cyl(0.32, 0.25, 0.22, 8), dgM, x, y + 0.72, z); }
    add(box(1.2, 0.18, 1.0, 0.04), dgM, 48.5, sheer(48.5) + 0.07, s*1.6).name = 'fwd-hatch';
    add(box(0.15, 0.1, 0.8, 0.02), steel, 48.0, sheer(48) + 0.18, s*1.6);
  }

  // ---------- bridge: windows, wings, roof kit ----------
  {
    // forward windows on the raked bridge front
    for(let k=0;k<7;k++){ const z = -3.45 + k*1.15; onFront(S2, box(0.95, 0.08, 0.85, 0.02), glass, 15.25, z, 0.02); }
    // windows on the bridge chamfers and sides
    for(const s of [1,-1]){
      for(let k=0;k<4;k++){ const x = 14.6 - k*1.25; onSide(S2, box(0.95, 0.08, 0.8, 0.02), glass, x, 15.25, s, 0.02); }
      // enclosed bridge wings
      const wz = s*5.95;
      add(box(2.4, 2.2, 1.1, 0.08), supM, 14.4, R1 + 1.1, wz).name = 'bridge-wing';
      add(box(2.0, 0.7, 0.06, 0.02), glass, 14.4, R1 + 1.55, wz + s*0.56);
      add(box(0.06, 0.7, 0.8, 0.02), glass, 15.62, R1 + 1.55, wz);
      add(cyl(0.1, 0.1, 0.12, 6), s > 0 ? M(0x2fb84a) : M(0xc8321f), 14.4, R1 + 2.26, wz + s*0.3);   // nav light
      add(cyl(0.14, 0.14, 0.4, 6), dgM, 14.2, R1 + 2.4, wz); add(cyl(0.22, 0.18, 0.35, 8), lgM, 14.2, R1 + 2.75, wz);   // searchlight
      // MTPU 14.5 mm pedestal guns on the 01 level
      const mx = -1.6, mz = s*5.55;
      add(cyl(0.22, 0.28, 0.9, 8), dgM, mx, R1 + 0.45, mz);
      add(box(0.9, 0.35, 0.45, 0.05), steel, mx + 0.1, R1 + 1.05, mz);
      const mb = add(cyl(0.04, 0.05, 1.3, 6), steel, mx + 1.1, R1 + 1.1, mz); mb.rotation.z = -PI/2;
      add(box(0.06, 0.5, 0.6, 0.02), dgM, mx - 0.1, R1 + 1.25, mz);
    }
    // bridge roof: Puma FCS radome, nav radar, optronic director
    const ry = 16.4;
    add(cyl(0.55, 0.7, 0.8, 10), dgM, 13.2, ry + 0.38, 0).name = 'puma-pedestal';
    add(new THREE.SphereGeometry(1.05, 10, 6, 0, PI*2, 0, PI/2), whM, 13.2, ry + 0.78, 0).name = 'puma-radome';
    add(cyl(0.2, 0.25, 0.9, 8), steel, 10.0, ry + 0.45, 2.8); add(box(0.4, 0.3, 0.4, 0.04), dgM, 10.0, ry + 1.0, 2.8);
    const nr = add(box(0.18, 0.22, 3.2, 0.03), dgM, 10.0, ry + 1.25, 2.8); nr.rotation.y = 0.7;
    add(cyl(0.3, 0.35, 0.7, 8), dgM, 10.0, ry + 0.35, -2.8); add(box(0.7, 0.6, 0.6, 0.06), lgM, 10.0, ry + 1.0, -2.8); add(box(0.08, 0.3, 0.3, 0.02), glass, 10.38, ry + 1.05, -2.8);
    for(const s of [1,-1]){ add(cyl(0.08,0.08,0.2,6), dgM, 15.6, ry + 0.1, s*3.6); add(cyl(0.025,0.025,4.2,4), steel, 15.6, ry + 2.2, s*3.6); }
    railLine([[7.6,ry,-5.05],[9.1,ry,-5.05],[10.6,ry,-5.05],[12.1,ry,-5.05],[13.6,ry,-5.05],[15.0,ry,-5.05],[15.9,ry,-4.0],[15.9,ry,-2.0],[15.9,ry,0],[15.9,ry,2.0],[15.9,ry,4.0],[15.0,ry,5.05],[13.6,ry,5.05],[12.1,ry,5.05],[10.6,ry,5.05],[9.1,ry,5.05],[7.6,ry,5.05]], 1.0);
  }

  // ---------- 01-level roof railing, watertight doors, life-raft racks, torpedo hatches ----------
  for(const s of [1,-1]){
    const pts = []; for(let x=-20.1; x<=16.6; x+=1.45) pts.push([x, R1, s*6.02]);
    pts.push([16.6, R1, s*6.02], [17.5, R1, s*5.2], [18.3, R1, s*4.4], [18.3, R1, s*3.0], [18.3, R1, s*1.5], [18.3, R1, 0]);
    railLine(pts, 1.0, 3);
  }
  function door(B, x, s, y0){
    const h = 1.95, y = y0 + h/2 + 0.12;
    onSide(B, box(1.05, 0.07, h+0.12, 0.02), dgM, x, y, s, 0.02);
    onSide(B, box(0.85, 0.12, h-0.08, 0.03), supDk, x, y, s, 0.05).name = 'wt-door';
    for(const dy of [-0.6, 0.6]) onSide(B, box(0.12, 0.16, 0.18, 0.02), steel, x - 0.45, y + dy, s, 0.07);
    onSide(B, box(0.22, 0.2, 0.06, 0.01), steel, x + 0.28, y, s, 0.1);
  }
  for(const s of [1,-1]){
    door(S1a, 12.5, s, sheer(12.5)); door(S1a, 1.0, s, sheer(1)); door(S1c, -18.4, s, sheer(-18.4));
    door(HG, -23.0, s, sheer(-23)); door(HG, -43.0, s, 9.7);
    door(S2, 8.0, s, R1);
    // portholes along the deckhouse
    for(let k=0;k<6;k++){ const x = 16 - k*2.0; if(Math.abs(x-12.5) > 0.9) onSide(S1a, cyl(0.18,0.18,0.08,8), dark, x, 11.9, s, 0.02); }
    // life-raft racks: deck walkway beside the hangar and the forward deckhouse
    for(const [x, B] of [[-27, HG], [-32.5, HG], [-38, HG], [4.2, S1a], [7.6, S1a]]){
      const base = sheer(x), zw = s*B.zAt(base + 0.6);
      const zo = zw + s*0.42;
      for(const d of [-0.7, 0.7]){ add(box(0.08, 1.6, 0.72, 0.02), steel, x + d, base + 0.8, zo); }
      for(const yy of [0.35, 1.05]){
        add(box(1.55, 0.06, 0.7, 0.01), steel, x, base + yy, zo);
        for(const d of [-0.36, 0.36]){ const c = add(cyl(0.3, 0.3, 0.62, 8), whM, x + d, base + yy + 0.33, zo); c.rotation.x = PI/2; c.name = 'liferaft'; add(box(0.06, 0.62, 0.62, 0.01), M(0xd8662a), x + d, base + yy + 0.33, zo); }
      }
    }
    // Paket-NK torpedo tube shutters in the hull side
    for(const x of [-26.5, -30.5]){
      const y = sheer(x) - 1.65;
      onHull(box(2.6, 0.06, 1.9, 0.02), dgM, x, y, s, 0.02).name = 'paket-frame';
      for(const d of [-0.62, 0.62]){ onHull(box(1.15, 0.1, 1.7, 0.03), supDk, x + d, y, s, 0.05); }
      for(const d of [-1.2, 1.2]) for(const dy of [-0.5, 0.5]) onHull(box(0.12, 0.14, 0.2, 0.02), steel, x + d, y + dy, s, 0.08);
    }
  }

  // ---------- funnel / exhaust housing ----------
  {
    const fy = FN.y1;
    for(const s of [1,-1]){
      const ex = add(box(4.6, 1.2, 1.7, 0.1), supDk, -12.3, fy + 0.5, s*1.25); ex.rotation.z = 0.06; ex.name = 'exhaust';
      add(box(4.2, 0.08, 1.4, 0.02), gridM, -12.3, fy + 1.14, s*1.25).rotation.z = 0.06;
      for(let k=0;k<5;k++) add(box(0.08, 0.1, 1.4, 0.01), dark, -14.0 + k*0.85, fy + 1.2 + k*0.05, s*1.25);
      // intake louvres on the sides
      for(let k=0;k<3;k++){ const x = -16.2 + k*3.2; onSide(FN, box(2.4, 0.08, 1.8, 0.02), gridM, x, 16.0, s, 0.02); for(let j=0;j<4;j++) onSide(FN, box(2.3, 0.12, 0.06, 0.01), dgM, x, 15.35 + j*0.42, s, 0.05); }
      add(cyl(0.08,0.08,0.2,6), dgM, -17.5, fy + 0.1, s*2.6); add(cyl(0.025,0.025,5.0,4), steel, -17.5, fy + 2.6, s*2.6);
    }
    add(box(1.2, 1.0, 1.2, 0.08), supM, -7.6, fy + 0.45, 0);
    add(cyl(0.1, 0.12, 2.6, 6), steel, -7.6, fy + 2.2, 0); add(box(0.12, 0.12, 1.8, 0.02), steel, -7.6, fy + 3.0, 0);
  }

  // ---------- ship's boats in the side recesses with davits ----------
  for(const s of [1,-1]){
    const bx = -10, bz = s*5.9, by = sheer(bx);
    for(const d of [-2.2, 2.2]){ add(box(0.5, 0.5, 1.8, 0.05), dgM, bx + d, by + 0.25, bz); }
    const B = group(bx, by + 0.5, bz);
    frustum([[-3.5,-0.55],[2.4,-0.5],[3.2,0],[2.4,0.5],[-3.5,0.55]], [[-3.7,-1.05],[2.6,-1.05],[3.8,0],[2.6,1.05],[-3.7,1.05]], 0.0, 1.0, boatM, B).name = 'boat-hull';
    frustum([[-3.75,-1.12],[2.6,-1.12],[3.9,0],[2.6,1.12],[-3.75,1.12]], [[-3.75,-1.2],[2.6,-1.2],[3.95,0],[2.6,1.2],[-3.75,1.2]], 0.9, 1.22, M(0x2a2a2a), B);  // fender collar
    add(box(0.3, 0.35, 0.3, 0.03), dark, -3.8, 0.7, 0, B);                                           // outboard bracket
    add(box(2.2, 0.9, 1.7, 0.12), M(0xd9d9d2), 0.3, 1.6, 0, B).name = 'boat-cabin';
    add(box(0.08, 0.5, 1.4, 0.02), glass, 1.42, 1.75, 0, B);
    add(box(0.6, 0.4, 0.6, 0.05), dgM, -2.9, 1.3, 0, B);
    // davits: posts on the recess wall, arms out over the boat, falls down to the boat
    for(const d of [-2.9, 2.9]){
      const wz = s*4.62;
      add(box(0.35, 2.6, 0.35, 0.04), steel, bx + d, by + 1.4, wz + s*0.15);
      const armL = Math.abs(bz - wz) + 0.4;
      add(box(0.3, 0.3, armL, 0.04), steel, bx + d, by + 2.75, (wz + bz)/2 + s*0.2);
      rod([bx + d, by + 2.6, bz + s*0.0], [bx + d, by + 1.65, bz], 0.03, dark, 4);
      add(cyl(0.12,0.12,0.25,6), steel, bx + d, by + 2.55, bz).rotation.x = PI/2;
    }
  }

  // ---------- hangar: door, flight-control cab, roof kit, Palash CIWS ----------
  {
    const hx = HG.x0;
    add(box(0.14, 5.6, 8.6, 0.03), dgM, hx - 0.04, 9.7 + 2.85, 0).name = 'hangar-door-frame';
    add(box(0.12, 5.3, 8.2, 0.03), lgM, hx - 0.1, 9.7 + 2.7, 0).name = 'hangar-shutter';
    for(let k=0;k<11;k++) add(box(0.08, 0.06, 8.1, 0.01), supDk, hx - 0.18, 10.1 + k*0.46, 0);
    // flight control post (glazed) at the aft port corner
    add(box(1.6, 1.4, 2.0, 0.08), supM, hx - 0.6, 14.6, -4.6).name = 'flyco';
    add(box(0.06, 0.6, 1.7, 0.02), glass, hx - 1.42, 14.85, -4.6);
    add(box(0.9, 0.5, 0.06, 0.02), glass, hx - 0.7, 14.85, -5.62);
    // hangar-side floodlights
    for(const s of [1,-1]){ add(box(0.3,0.3,0.4,0.03), dgM, hx - 0.2, 15.4, s*3.0); add(box(0.06,0.24,0.34,0.01), M(0xf4f1e8), hx - 0.37, 15.4, s*3.0); }
    // roof railing + vents
    railPoly(oct(-44.9, -20.5, 6.0, 0.3, 0.3), HG.y1, 1.5, 1.0);
    for(const [x, z] of [[-31, 0], [-35, 2.2], [-35, -2.2], [-40, 0]]){ add(box(1.4, 0.8, 1.0, 0.06), dgM, x, HG.y1 + 0.4, z); add(box(1.2, 0.06, 0.08, 0.01), gridM, x - 0.71, HG.y1 + 0.45, z).rotation.y = PI/2; }
    // aft mast on hangar roof with antennas
    add(box(1.2, 1.4, 1.2, 0.08), supM, -41.5, HG.y1 + 0.7, 0);
    add(cyl(0.12, 0.18, 4.6, 8), steel, -41.5, HG.y1 + 3.6, 0).name = 'aft-mast';
    add(box(0.14, 0.12, 2.6, 0.02), steel, -41.5, HG.y1 + 4.4, 0);
    for(const s of [1,-1]){ add(cyl(0.18, 0.18, 0.35, 8), whM, -41.5, HG.y1 + 4.62, s*1.15); }
    add(cyl(0.22, 0.22, 0.4, 8), whM, -41.5, HG.y1 + 6.1, 0);
    for(const [x, z] of [[-44.3, 5.4], [-44.3, -5.4], [-21.2, 5.4], [-21.2, -5.4]]){ add(cyl(0.09,0.09,0.25,6), dgM, x, HG.y1 + 0.12, z); add(cyl(0.025,0.025,5.5,4), steel, x, HG.y1 + 3.0, z); }
    // Palash CIWS x2
    for(const s of [1,-1]){
      const cx = -25.0, cz = s*3.4, cy = HG.y1;
      add(cyl(1.15, 1.3, 0.7, 12), dgM, cx, cy + 0.33, cz).name = 'palash-base';
      const P = group(cx, cy + 0.68, cz); P.rotation.y = -s*0.5;
      frustum(oct(-1.1, 1.0, 0.95, 0.4, 0.3), oct(-1.0, 0.6, 0.75, 0.3, 0.25), 0, 1.5, supM, P).name = 'palash-turret';
      for(const d of [1,-1]){
        add(box(1.6, 0.7, 0.55, 0.06), supDk, 0.4, 0.75, d*1.2, P);               // gun pod
        add(box(0.4, 0.4, 0.35, 0.04), dgM, -0.2, 0.75, d*0.98, P);                 // trunnion
        const bc = add(cyl(0.18, 0.18, 1.3, 8), steel, 1.8, 0.75, d*1.2, P); bc.rotation.z = -PI/2;
        for(let k=0;k<6;k++){ const a = k/6*PI*2; const br = add(cyl(0.035,0.035,0.6,4), dark, 2.65, 0.75 + Math.cos(a)*0.11, d*1.2 + Math.sin(a)*0.11, P); br.rotation.z = -PI/2; }
      }
      add(cyl(0.15, 0.2, 0.5, 8), dgM, -0.3, 1.7, 0, P);
      add(box(0.6, 0.55, 0.9, 0.06), lgM, -0.2, 2.2, 0, P).name = 'palash-eo';
      add(box(0.06, 0.32, 0.5, 0.02), glass, 0.12, 2.22, 0, P);
      const rd = add(box(0.2, 0.9, 1.3, 0.04), radM, -0.65, 2.25, 0, P); rd.rotation.z = 0.25;
    }
    // ladders from the 01 roof up the hangar front
    for(const s of [1,-1]){
      const lx = HG.x1 + 0.32, lz = s*5.2;
      for(const d of [-0.28, 0.28]) add(box(0.06, 3.1, 0.06, 0.01), steel, lx, R1 + 1.5, lz + d);
      for(let k=0;k<7;k++) add(cyl(0.025,0.025,0.56,4), steel, lx, R1 + 0.35 + k*0.4, lz).rotation.x = PI/2;
      for(const dy of [0.6, 2.6]) add(box(0.34, 0.06, 0.06, 0.01), steel, lx - 0.15, R1 + dy, lz);
    }
  }

  // ---------- ladder up the back of the pyramid ----------
  {
    const y0 = 18.6, y1 = 27.4, off = 0.28;
    const P0 = y => [mpB(y) - off*Math.cos(tB), y + off*Math.sin(tB)];
    for(const d of [-0.3, 0.3]){ const a = P0(y0), b = P0(y1); rod([a[0], a[1], d], [b[0], b[1], d], 0.04, steel, 4); }
    for(let y = y0 + 0.2; y < y1; y += 0.42){ const p = P0(y); add(cyl(0.022,0.022,0.6,4), steel, p[0], p[1], 0).rotation.x = PI/2; }
    for(const y of [19.5, 23, 26.5]){ const p = P0(y); add(box(0.32, 0.05, 0.05, 0.01), steel, p[0] + 0.14, p[1], 0.3); add(box(0.32, 0.05, 0.05, 0.01), steel, p[0] + 0.14, p[1], -0.3); }
  }

  // ---------- flight deck: markings, tie-downs, harpoon grid, lights, stern details ----------
  {
    const fy = 9.71 + 0.01;
    const ring = new THREE.RingGeometry(4.0, 4.3, 32); ring.rotateX(-PI/2);
    add(ring, yeM, -56.5, fy, 0).name = 'landing-circle';
    for(let x=-66.2; x<-46; x+=1.9){ const g = new THREE.PlaneGeometry(1.2, 0.22); g.rotateX(-PI/2); add(g, whM, x + 0.6, fy, 0); }
    for(const s of [1,-1]){ const g = new THREE.PlaneGeometry(20.5, 0.22); g.rotateX(-PI/2); add(g, whM, -56.0, fy, s*5.9); }
    { const g = new THREE.PlaneGeometry(0.3, 9.0); g.rotateX(-PI/2); add(g, yeM, -50.0, fy, 0); }
    add(cyl(1.25, 1.25, 0.05, 12), gridM, -56.5, fy, 0).name = 'harpoon-grid';
    for(let k=-2;k<=2;k++){ add(box(2.3 - Math.abs(k)*0.35, 0.06, 0.05, 0.01), steel, -56.5, fy + 0.02, k*0.42); add(box(0.05, 0.06, 2.3 - Math.abs(k)*0.35, 0.01), steel, -56.5 + k*0.42, fy + 0.02, 0); }
    for(let i=0;i<5;i++) for(let j=0;j<5;j++){ const x = -64 + i*4.2, z = -4.6 + j*2.3; if(Math.hypot(x+56.5, z) < 1.6) continue; add(cyl(0.13, 0.13, 0.04, 6), dark, x, fy + 0.01, z); }
    for(const s of [1,-1]) for(let x=-66; x<-46; x+=2.5){ add(cyl(0.1, 0.1, 0.12, 6), M(0x4fd06a), x, fy + 0.05, s*(deckHW(x) - 0.25)); }
    // transom: towed-array door, stern lights, fairleads
    add(box(0.12, 2.0, 3.8, 0.04), dgM, -67.53, 8.4, 0).name = 'towed-array-door';
    for(const d of [-1.95, 1.95]) add(box(0.16, 2.1, 0.14, 0.02), steel, -67.55, 8.4, d);
    for(const s of [1,-1]){ add(box(0.18, 0.5, 0.9, 0.04), dgM, -67.55, 9.0, s*4.6); add(box(0.1, 0.18, 0.18, 0.02), M(0xf4f1e8), -67.56, 9.2, s*3.2); }
  }


  // ---------- extra deck furniture: mooring reels, lifebuoys, lockers, mast ledges ----------
  for(const s of [1,-1]){
    for(const x of [41.5, 18.5, -40.5]){
      const z = s*(deckHW(x) - 2.0), y = sheer(x);
      for(const d of [-0.55, 0.55]) add(box(0.12, 0.9, 0.7, 0.02), dgM, x, y + 0.45, z + d);
      const rl = add(cyl(0.38, 0.38, 1.0, 10), M(0x3b3a34), x, y + 0.6, z); rl.rotation.x = PI/2; rl.name = 'mooring-reel';
      add(cyl(0.12, 0.12, 1.3, 6), steel, x, y + 0.6, z).rotation.x = PI/2;
    }
    // lifebuoys hung on the deck railing
    for(const x of [36, 10, -14, -34]){
      const z = s*(deckHW(x) - 0.22), y = sheer(x);
      const lb = add(new THREE.TorusGeometry(0.33, 0.08, 5, 10), M(0xe2582a), x, y + 0.62, z); lb.rotation.y = 0; lb.name = 'lifebuoy';
    }
    // lockers / fire-hose boxes along the deckhouse sides
    for(const x of [15.0, 5.9, -1.0]){ onSide(S1a, box(0.9, 0.4, 1.1, 0.04), dgM, x, sheer(x) + 1.0, s, 0.2); }
    for(const x of [-29.8, -35.2, -40.8]){ onSide(HG, box(0.8, 0.35, 1.0, 0.04), x === -35.2 ? M(0xa8322a) : dgM, x, 10.9, s, 0.18); }
    // horizontal ledges on the pyramid side
    for(const y of [19.2, 25.6]){ const L = (mpF(y) - mpB(y)) - 2.2*(1 - (y-MP.y0)/mpH) - 0.6; const b = add(box(L, 0.25, 0.12, 0.02), dgM, (mpF(y)+mpB(y))/2, y, s*(mpW(y) + 0.06)); b.rotation.x = -s*tS; }
    // whip antennas along the 01 roof edge
    for(const x of [-2.5, 3.0]){ add(cyl(0.09,0.09,0.25,6), dgM, x, R1 + 0.12, s*5.75); add(cyl(0.025,0.025,4.5,4), steel, x, R1 + 2.4, s*5.75); }
  }
  // front/back ledges on the pyramid
  for(const [f, t, d] of [[mpF, tF, 1], [mpB, tB, -1]]) for(const y of [19.2, 25.6]){
    const w = 2*(mpW(y) - (1.5 - 1.0*(y-MP.y0)/mpH)) - 0.4;
    const b = add(box(0.12, 0.25, w, 0.02), dgM, f(y) + d*0.06, y, 0); b.rotation.z = d*t;
  }

  // ---------- Ka-27PL helicopter on the flight deck (rotors folded) ----------
  {
    const H = group(-56.3, 9.72, 0.4);
    const hy = 0.95;                                                         // belly height above deck
    frustum([[-2.6,-1.15],[2.4,-1.15],[2.4,1.15],[-2.6,1.15]], [[-2.4,-1.0],[2.2,-1.0],[2.2,1.0],[-2.4,1.0]], hy, hy + 1.9, helM, H).name = 'ka27-cabin';
    frustum([[2.4,-1.15],[4.4,-0.8],[4.4,0.8],[2.4,1.15]], [[2.2,-1.0],[3.4,-0.7],[3.4,0.7],[2.2,1.0]], hy + 0.2, hy + 1.55, helM, H).name = 'ka27-nose';
    for(const s of [1,-1]){ const w = add(box(1.0, 0.06, 0.75, 0.02), glass, 3.0, hy + 1.35, s*0.86, H); w.rotation.x = -s*0.5; }
    add(box(0.06, 0.55, 1.3, 0.02), glass, 3.82, hy + 1.28, 0, H).rotation.z = 0.6;
    add(box(3.6, 0.8, 1.6, 0.12), helM, -0.6, hy + 2.3, 0, H).name = 'ka27-engines';
    for(const s of [1,-1]) add(box(0.9, 0.35, 0.08, 0.02), gridM, -0.2, hy + 2.3, s*0.8, H);
    add(box(1.6, 0.35, 0.8, 0.06), dgM, 0.3, hy + 0.0, 0, H).name = 'ka27-radome';
    // side sponsons / flotation boxes with main gear
    for(const s of [1,-1]){
      add(box(2.4, 0.5, 0.6, 0.08), helM, -0.9, hy + 0.35, s*1.35, H);
      add(box(0.5, 0.5, 0.05, 0.02), glass, 1.2, hy + 1.2, s*1.16, H);
      add(box(1.0, 0.9, 0.06, 0.02), dgM, -0.6, hy + 1.0, s*1.16, H);               // sliding door
      // main wheels (on deck) + oleo struts
      const wz = s*1.55, wx = -1.2;
      const wh = add(cyl(0.38, 0.38, 0.26, 10), rubber, wx, 0.38, wz, H); wh.rotation.x = PI/2;
      add(cyl(0.14, 0.14, 0.3, 8), steel, wx, 0.38, wz, H).rotation.x = PI/2;
      add(box(0.18, 0.75, 0.18, 0.03), steel, wx, 0.75, s*1.4, H);
      // nose wheels
      const nw = add(cyl(0.28, 0.28, 0.2, 10), rubber, 2.5, 0.28, s*0.6, H); nw.rotation.x = PI/2;
      add(box(0.14, 0.85, 0.14, 0.02), steel, 2.5, 0.65, s*0.55, H);
    }
    // tail boom with twin fins
    frustum([[-2.6,-0.55],[-2.4,-0.55],[-2.4,0.55],[-2.6,0.55]], [[-6.8,-0.25],[-6.6,-0.25],[-6.6,0.25],[-6.8,0.25]], hy + 1.0, hy + 1.6, helM, H);
    const boom = add(box(4.4, 0.6, 0.6, 0.06), helM, -4.6, hy + 1.45, 0, H); boom.rotation.z = -0.06; boom.name = 'ka27-boom';
    add(box(1.1, 0.12, 3.2, 0.04), helM, -6.8, hy + 1.6, 0, H).name = 'ka27-tailplane';
    for(const s of [1,-1]){ const f = add(box(1.1, 1.5, 0.1, 0.04), helM, -6.9, hy + 1.9, s*1.6, H); f.rotation.x = -s*0.05; add(box(0.6, 0.18, 0.12, 0.02), team, -6.9, hy + 2.4, s*1.6, H); }
    // coaxial rotor: mast, two hubs, three folded blades each (folded back along the boom)
    add(cyl(0.18, 0.22, 1.5, 8), steel, -0.2, hy + 3.4, 0, H).name = 'ka27-mast';
    for(const [yy, sp] of [[hy + 2.95, 0.06], [hy + 3.95, 0.09]]){
      add(cyl(0.42, 0.42, 0.25, 8), dgM, -0.2, yy, 0, H);
      for(let k=0;k<3;k++){
        const a = (k-1)*sp, zo = (k-1)*0.12;                                     // folded back, slight splay
        const bl = add(box(7.4, 0.07, 0.42, 0.02), helM, -0.2 - 3.75*Math.cos(a), yy + 0.04 + k*0.06, zo - 3.75*Math.sin(a), H);
        bl.rotation.y = a; bl.name = 'ka27-blade';
        add(box(0.7, 0.12, 0.2, 0.02), steel, -0.5*Math.cos(a), yy + 0.04 + k*0.06, zo - 0.5*Math.sin(a), H).rotation.y = a;
      }
    }
    // blade crutch support on the tail
    add(box(0.15, 0.75, 0.15, 0.02), steel, -5.2, hy + 2.05, 0, H);
    add(box(0.3, 0.12, 1.0, 0.02), steel, -5.2, hy + 2.45, 0, H);
    add(box(0.25, 1.95, 0.25, 0.03), steel, -5.2, hy + 3.4, 0, H);     // crutch post up to the folded blades
    // chocks + tie-down chains to the deck
    for(const s of [1,-1]){ add(box(0.3, 0.2, 0.5, 0.03), dark, -1.2 + 0.5, 0.1, s*1.55, H); add(box(0.3, 0.2, 0.5, 0.03), dark, -1.2 - 0.5, 0.1, s*1.55, H); rod([-1.2 + 0.25, 0.42, s*1.55], [-0.2, 0.02, s*2.6], 0.025, dark, 4); }
  }
}});
