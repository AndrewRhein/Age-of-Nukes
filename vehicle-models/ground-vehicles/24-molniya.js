// Project 1241 Molniya (Tarantul) — fast attack missile corvette, Moskit-armed variant
registerVehicle({ id:'molniya', nation:'Russia', name:'Project 1241 Molniya', role:'Fast attack missile boat', naval:true, draft:2.65, build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const DS = {side:THREE.DoubleSide};
  // ---------------- palette ----------------
  const hullG  = paint(0x7f878b, DS);
  const supG   = paint(0x8a9195);
  const supD   = paint(0x6f777b);
  const deckM  = paint(0x535b58, DS);
  const deckD  = paint(0x464d4a);
  const redM   = paint(0x7d3027, DS);
  const bootM  = M(0x1c1e1f, Object.assign({roughness:0.8}, DS));
  const steel  = mats.steel, dark = mats.dark, glass = mats.glass;
  const white  = M(0xe9e9e4, {roughness:0.7});
  const bronze = M(0x8c6a3a, {roughness:0.45, metalness:0.4});
  const rail   = M(0x9aa0a3, {roughness:0.7});
  const rubberB= M(0x2b2e2c);
  const raftM  = paint(0xd9d6cc);
  const orange = M(0xd2622a);
  const tubeM  = paint(0x7a8286);

  // ---------------- hull form ----------------
  const XT = -28, B0 = 5.1;
  const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
  const xb   = y => 23.6 + 4.45*Math.pow(clamp(y/6.6), 0.9);                 // raked stem
  const yd   = x => x <= 0 ? 5.0 : 5.0 + 1.6*Math.pow(x/28, 1.6);             // deck sheer
  const ybot = x => x < -12 ? 1.6*Math.pow(clamp((-12-x)/16, 0, 1.2), 1.3) : 0; // stern run-up
  function wPlan(f){
    if(f < 0.38) return 0.87 + 0.13*Math.sin(f/0.38*Math.PI/2);
    const t = (f-0.38)/0.62; return Math.pow(Math.max(0, 1 - Math.pow(t, 1.8)), 0.75);
  }
  function hbF(f, yl, H){
    const t = f < 0.38 ? 0 : (f-0.38)/0.62;
    const yc = 1.3*(1 + 1.2*t);
    let v;
    const v0 = 0.12 + 0.5*clamp(1 - f/0.3);
    if(yl < yc) v = (v0 + (0.84-v0)*Math.pow(clamp(yl/yc), 0.75)) * (1 - 0.45*t);
    else { const s = clamp((yl-yc)/Math.max(0.1, H-yc)); v = 0.84*(1-0.45*t) + (0.16 + 0.45*0.84*t)*Math.pow(s, 0.8); }
    return B0 * wPlan(f) * v;
  }
  // half-beam of the hull at station x, height y
  function hb(x, y){
    const f = clamp((x - XT)/(xb(y) - XT));
    const b = ybot(x), H = yd(x) - b;
    if(y < b) return 0;
    return hbF(f, y - b, H);
  }
  const deckHB = x => hb(x, yd(x));
  // point on the hull grid
  function P(f, mode, val){
    let x = XT, y = 0;
    for(let k=0;k<4;k++){
      if(mode === 'abs') y = val; else y = 2.9 + val*(yd(x) - 2.9);
      x = XT + f*(xb(y) - XT);
    }
    const b = ybot(x); const ye = Math.max(y, b);
    return [x, ye, hbF(f, ye - b, yd(x) - b)];
  }
  const NF = 64;
  const fs = []; for(let i=0;i<=NF;i++){ const u = i/NF; fs.push(u < 0.6 ? u*0.9/0.6*0.6/0.9 : u); }
  function loft(rows, mat, closeBottom, closeTop){
    const pos = [];
    const V = rows.map(r => fs.map(f => P(f, r[0], r[1])));
    const q = (a,b,c,d) => pos.push(...a,...b,...c, ...a,...c,...d);
    for(const sd of [1,-1]){
      const pt = p => [p[0], p[1], sd*p[2]];
      for(let j=0;j<rows.length-1;j++) for(let i=0;i<NF;i++)
        q(pt(V[j][i]), pt(V[j][i+1]), pt(V[j+1][i+1]), pt(V[j+1][i]));
    }
    // transom closure
    for(let j=0;j<rows.length-1;j++){
      const a = V[j][0], b = V[j+1][0];
      q([a[0],a[1],a[2]], [b[0],b[1],b[2]], [b[0],b[1],-b[2]], [a[0],a[1],-a[2]]);
    }
    if(closeBottom){ const r = V[0]; for(let i=0;i<NF;i++) q([r[i][0],r[i][1],r[i][2]],[r[i+1][0],r[i+1][1],r[i+1][2]],[r[i+1][0],r[i+1][1],-r[i+1][2]],[r[i][0],r[i][1],-r[i][2]]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.4, pos[i+1]*0.4 + pos[i+2]*0.3);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = add(g, mat); m.name = 'hull'; return m;
  }
  const absRows = (a,b,n) => { const r=[]; for(let i=0;i<=n;i++) r.push(['abs', a+(b-a)*i/n]); return r; };
  const relRows = n => { const r=[]; for(let i=0;i<=n;i++) r.push(['rel', i/n]); return r; };
  loft(absRows(0, 2.45, 7), redM, true);
  loft(absRows(2.45, 2.9, 2), bootM, false);
  const upper = loft(relRows(7), hullG, false);
  // deck surface
  {
    const pos = [], top = fs.map(f => P(f, 'rel', 1));
    for(let i=0;i<NF;i++){
      const a = top[i], b = top[i+1];
      pos.push(a[0],a[1],a[2], b[0],b[1],b[2], b[0],b[1],-b[2],  a[0],a[1],a[2], b[0],b[1],-b[2], a[0],a[1],-a[2]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.4, pos[i+2]*0.4);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    add(g, deckM).name = 'deck';
  }

  // ---------------- generic helpers ----------------
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), X1 = new THREE.Vector3(1,0,0);
  function beam(a, b, t, mat, parent){
    const d = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const m = add(new THREE.BoxGeometry(L, t, t), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    m.quaternion.setFromUnitVectors(X1, d.normalize()); return m;
  }
  function rod(a, b, r, mat, parent, seg=6){
    const d = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize()); return m;
  }
  // railing along a polyline of deck points [x,y,z]
  function railing(pts, mat=rail, h=1.0, closeFirst=true){
    pts.forEach(p => add(cyl(0.03,0.035,h,5), mat, p[0], p[1]+h/2, p[2]));
    for(let i=0;i<pts.length-1;i++){
      const a = pts[i], b = pts[i+1];
      beam([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]], 0.05, mat);
      beam([a[0],a[1]+h*0.5,a[2]],[b[0],b[1]+h*0.5,b[2]], 0.035, mat);
    }
  }

  // expose for later sections
  K._m = {hb, yd, ybot, deckHB, beam, rod, railing};

  // =========================================================
  // ---------------- underwater gear ----------------
  // keel bar
  beam([-14, 0.06, 0], [22.5, 0.06, 0], 0.16, redM);
  // bilge keels
  for(const sd of [1,-1]){
    const pts = [];
    for(let x=-14; x<=6; x+=4){ const y = 1.15; pts.push([x, y, sd*(hb(x,y)+0.12)]); }
    for(let i=0;i<pts.length-1;i++) { const b = beam(pts[i], pts[i+1], 0.08, redM); b.scale.set(1, 3.2, 1); b.rotation.x += sd*0.7; }
  }
  // shafts, brackets, propellers, rudders
  function prop(x, y, z, r, blades, hand){
    const g = group(x, y, z);
    const hub = add(cyl(0.22, 0.26, 0.55, 8), bronze, 0, 0, 0, g); hub.rotation.z = Math.PI/2;
    const cap = add(new THREE.ConeGeometry(0.22, 0.35, 8), bronze, -0.44, 0, 0, g); cap.rotation.z = Math.PI/2;
    for(let i=0;i<blades;i++){
      const a = i/blades*Math.PI*2;
      const bl = add(box(0.07, r*0.95, 0.42, 0.02), bronze, 0, Math.cos(a)*r*0.52, Math.sin(a)*r*0.52, g);
      bl.rotation.x = -a; bl.rotation.y = hand*0.55;
    }
    return g;
  }
  [[0, -25.2, 0.72, 0.62, -5], [2.3, -23.2, 0.86, 0.78, -15.5], [-2.3, -23.2, 0.86, 0.78, -15.5]].forEach(([z, px, py, r, x0]) => {
    // hull exit point
    let y0 = 0; for(let yy=0; yy<3; yy+=0.02){ if(hb(x0, yy) >= Math.abs(z)+0.1){ y0 = yy; break; } }
    const yExit = y0 + 0.05;
    rod([x0, yExit+0.15, z], [px+0.3, py, z], 0.11, steel, undefined, 8);
    // stern tube fairing at hull
    const ft = rod([x0, yExit+0.2, z], [x0-1.6, yExit+0.05, z], 0.24, redM, undefined, 8);
    prop(px, py, z, r, 5, z >= 0 ? 1 : -1);
    // shaft brackets (A-frames) up into the hull
    const bx = px + 1.2, by = py + (yExit - py)*((bx-px)/(x0-px));
    add(cyl(0.16,0.16,0.35,8), steel, bx, by, z).rotation.z = Math.PI/2;
    for(const s of [1,-1]){
      const tz = z + s*0.75;
      let ty = 0; for(let yy=by; yy<4; yy+=0.03){ if(hb(bx, yy) >= Math.abs(tz)){ ty = yy+0.1; break; } }
      if(ty === 0) ty = ybot(bx) + 0.1;
      const st = beam([bx, by, z], [bx, ty, tz], 0.1, redM); st.scale.set(1, 4, 1);
    }
  });
  // two rudders behind the wing propellers
  for(const z of [2.3, -2.3]){
    const rx = -25.0;
    let top = 0; for(let yy=0.5; yy<4; yy+=0.03){ if(hb(rx, yy) >= Math.abs(z)){ top = yy+0.05; break; } }
    const r = add(box(1.5, top - 0.15, 0.16, 0.04), redM, rx-0.2, (top+0.15)/2 + 0.02, z);
    add(cyl(0.09, 0.09, 0.5, 6), steel, rx+0.1, top-0.05, z);
  }
  // transom stern flap
  add(box(0.4, 0.12, 2*hb(XT+0.05, ybot(XT)+0.1)*0.95), redM, XT-0.12, ybot(XT)+0.1, 0);

  // =========================================================
  // ---------------- surface-frame helpers ----------------
  const _m4 = new THREE.Matrix4();
  function basisFrom(xa, ya, za){ _m4.makeBasis(xa, ya, za); return new THREE.Quaternion().setFromRotationMatrix(_m4); }
  // frame on the hull side at (x,y), side sd: local x reads left→right for a viewer on that side
  function hullFrame(x, y, sd){
    const e = 0.15;
    const p = new THREE.Vector3(x, y, sd*hb(x, y));
    const tx = new THREE.Vector3(2*e, 0, sd*(hb(x+e,y) - hb(x-e,y))).normalize().multiplyScalar(sd);
    const ty = new THREE.Vector3(0, 2*e, sd*(hb(x,y+e) - hb(x,y-e))).normalize();
    const n = new THREE.Vector3().crossVectors(tx, ty).normalize();
    const yy = new THREE.Vector3().crossVectors(n, tx).normalize();
    return {p, x:tx, y:yy, n, q:basisFrom(tx, yy, n)};
  }
  function onHull(geo, mat, x, y, sd, out=0){
    const F = hullFrame(x, y, sd);
    const m = add(geo, mat, 0, 0, 0);
    m.quaternion.copy(F.q); m.position.copy(F.p).addScaledVector(F.n, out); return m;
  }
  // frame on a frustum face (bot/top outlines, face index i)
  function faceQuad(bot, top, y0, y1, i){
    const j = (i+1) % bot.length;
    return [[bot[i][0],y0,bot[i][1]], [bot[j][0],y0,bot[j][1]], [top[j][0],y1,top[j][1]], [top[i][0],y1,top[i][1]]];
  }
  function onFace(Q, centre, u, v, geo, mat, out=0, parent){
    const V = a => new THREE.Vector3(a[0],a[1],a[2]);
    const A=V(Q[0]),B=V(Q[1]),C=V(Q[2]),D=V(Q[3]);
    const bot = A.clone().lerp(B,u), top = D.clone().lerp(C,u), p = bot.clone().lerp(top, v);
    let xa = B.clone().sub(A).normalize(); const ya0 = top.clone().sub(bot).normalize();
    let za = new THREE.Vector3().crossVectors(xa, ya0).normalize();
    const mid = A.clone().add(B).add(C).add(D).multiplyScalar(0.25);
    if(za.dot(mid.clone().sub(V(centre))) < 0){ za.negate(); xa.negate(); }
    const ya = new THREE.Vector3().crossVectors(za, xa).normalize();
    const m = add(geo, mat, 0,0,0, parent);
    m.quaternion.copy(basisFrom(xa, ya, za)); m.position.copy(p).addScaledVector(za, out); return m;
  }
  const discZ = (r, t, seg=8) => { const g = cyl(r, r, t, seg); g.rotateX(Math.PI/2); return g; };

  // =========================================================
  // ---------------- hull-side details ----------------
  // segmented team-colour band just below the sheer line
  for(const sd of [1,-1]){
    for(let x0=-26.6; x0 < 17.5; x0 += 2.75){
      const xm = x0 + 1.2, y = yd(xm) - 0.5;
      onHull(box(2.4, 0.38, 0.06, 0.015), team, xm, y, sd, 0.03).name = 'teamband';
    }
  }
  // rubbing strake along the hull
  for(const sd of [1,-1]){
    for(let x0=-27.2; x0 < 20; x0 += 2.4){
      const xm = x0 + 1.2;
      onHull(box(2.42, 0.12, 0.12, 0.03), hullG, xm, 3.55, sd, 0.03);
    }
  }
  // vertical plating seams on the topsides
  for(const sd of [1,-1]){
    for(let x=-24; x < 22; x += 4){
      const yt = yd(x) - 0.8;
      onHull(box(0.05, yt - 3.0, 0.03, 0.01), supD, x, (yt + 3.0)/2 + 0.02, sd, 0.01);
    }
  }
  // white pennant number (7-segment digits) both sides of the bow
  const SEG = {0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
  function digitSegs(d){
    const W = 0.55, H = 1.0, T = 0.13, out = [];
    const s = SEG[d];
    if(s.includes('a')) out.push([0, H/2, W, T]);
    if(s.includes('g')) out.push([0, 0, W, T]);
    if(s.includes('d')) out.push([0, -H/2, W, T]);
    if(s.includes('f')) out.push([-W/2, H/4, T, H/2]);
    if(s.includes('b')) out.push([W/2, H/4, T, H/2]);
    if(s.includes('e')) out.push([-W/2, -H/4, T, H/2]);
    if(s.includes('c')) out.push([W/2, -H/4, T, H/2]);
    return out;
  }
  for(const sd of [1,-1]){
    '952'.split('').forEach((ch, k) => {
      const xc = 19.4 + sd*(k-1)*0.95;
      digitSegs(+ch).forEach(([dx, dy, w, h]) => onHull(box(w+0.03, h+0.03, 0.05, 0.01), white, xc + sd*dx, 4.55 + dy, sd, 0.03));
    });
  }
  // portholes along the forward hull
  for(const sd of [1,-1]){
    [-1.5, 0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5, 13.5, 15].forEach(x => {
      onHull(discZ(0.17, 0.08, 8), steel, x, 4.1, sd, 0.02);
      onHull(discZ(0.12, 0.1, 8), glass, x, 4.1, sd, 0.04);
    });
  }
  // anchors in hawse pockets
  for(const sd of [1,-1]){
    const ax = 23.4, ay = yd(ax) - 1.1;
    onHull(box(1.0, 0.95, 0.06, 0.02), dark, ax, ay, sd, 0.0);                       // pocket
    onHull(box(0.16, 0.9, 0.16, 0.03), steel, ax, ay+0.05, sd, 0.1);                   // shank
    onHull(box(0.85, 0.2, 0.2, 0.04), steel, ax, ay-0.38, sd, 0.12);                   // crown
    [-1,1].forEach(s => { const f = onHull(box(0.18, 0.42, 0.14, 0.03), steel, ax + s*0.38, ay-0.22, sd, 0.12); f.rotateZ(s*0.35); });
    onHull(new THREE.TorusGeometry(0.1, 0.035, 4, 8), steel, ax, ay+0.5, sd, 0.12);
  }
  // spray strakes at the bow
  for(const sd of [1,-1]) for(let x=17.5; x<25; x+=1.5){ onHull(box(1.52, 0.1, 0.12, 0.03), hullG, x+0.75, 3.15 + (x-17.5)*0.06, sd, 0.03); }

  // ---------------- transom ----------------
  const yT0 = ybot(XT), yT1 = yd(XT);
  [-2.3, 0, 2.3].forEach(z => {
    add(box(0.12, 0.7, 1.3, 0.02), dark, XT-0.02, 3.75, z);
    add(box(0.2, 0.1, 1.5), steel, XT-0.06, 4.15, z);
    add(box(0.2, 0.1, 1.5), steel, XT-0.06, 3.35, z);
    [-0.7, 0.7].forEach(dz => add(box(0.2, 0.9, 0.1), steel, XT-0.06, 3.75, z+dz));
    for(let k=-1;k<=1;k++) add(box(0.06, 0.62, 0.04), steel, XT-0.08, 3.75, z + k*0.4);
  });
  add(box(0.15, 0.3, 0.3), mats.lamp, XT-0.05, 4.65, 0);            // stern light
  [-3.4, 3.4].forEach(z => add(box(0.1, 0.5, 0.7), steel, XT-0.04, 4.6, z)); // tow fairleads
  // transom plating seams
  [-3.2, -1.15, 1.15, 3.2].forEach(z => add(box(0.04, (yT1 - 2.9)*0.95, 0.05, 0.01), supD, XT-0.01, (yT1+2.9)/2, z));

  // =========================================================
  // ---------------- deck fittings ----------------
  // deck-edge railings
  for(const sd of [1,-1]){
    const pts = [];
    for(let x=-27.55; x <= 26.6; x += 1.15) pts.push([x, yd(x), sd*Math.max(0.15, deckHB(x) - 0.12)]);
    railing(pts);
  }
  // stern rail across the transom and bow rail join
  { const pts = []; const z0 = deckHB(-27.55)-0.12; for(let k=1;k<6;k++){ const z = -z0 + 2*z0*k/6; pts.push([-27.55, yd(-27.55), z]); }
    pts.unshift([-27.55, yd(-27.55), -z0]); pts.push([-27.55, yd(-27.55), z0]);
    const h = 1.0; for(let i=0;i<pts.length-1;i++){ const a=pts[i], b=pts[i+1]; beam([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],0.05,rail); beam([a[0],a[1]+h/2,a[2]],[b[0],b[1]+h/2,b[2]],0.035,rail); }
    pts.slice(1,-1).forEach(p => add(cyl(0.03,0.035,h,5), rail, p[0], p[1]+h/2, p[2]));
  }
  { // bow rail joining both sides at the stem
    let xl = -27.55; while(xl + 1.15 <= 26.6) xl += 1.15;
    const z = Math.max(0.15, deckHB(xl) - 0.12), y = yd(xl);
    beam([xl, y+1.0, -z], [xl, y+1.0, z], 0.05, rail); beam([xl, y+0.5, -z], [xl, y+0.5, z], 0.035, rail);
  }
  // bollards + fairleads
  function bollard(x, z){
    const y = yd(x);
    add(box(0.9, 0.06, 0.42, 0.02), steel, x, y+0.03, z);
    [-0.25, 0.25].forEach(dx => { add(cyl(0.12, 0.13, 0.42, 8), steel, x+dx, y+0.24, z); add(cyl(0.16, 0.16, 0.05, 8), steel, x+dx, y+0.46, z); });
  }
  for(const sd of [1,-1]){
    [24.6, 12.4, -6.5, -12.5, -16.0, -26.3].forEach(x => {
      bollard(x, sd*(deckHB(x) - 0.75));
      // fairlead at the deck edge
      const fz = sd*(deckHB(x+0.9) - 0.3);
      add(box(0.55, 0.28, 0.2, 0.04), steel, x+0.9, yd(x+0.9)+0.14, fz);
    });
  }
  // jackstaff at the stem
  add(cyl(0.12, 0.16, 0.12, 6), steel, 27.1, yd(27.1)+0.06, 0);
  add(cyl(0.035, 0.05, 2.4, 6), steel, 27.1, yd(27.1)+1.2, 0);
  // flagstaff at the stern (no flag)
  add(cyl(0.12, 0.16, 0.12, 6), steel, -27.0, yd(-27)+0.06, 0);
  add(cyl(0.035, 0.05, 2.8, 6), steel, -27.0, yd(-27)+1.4, 0);

  // windlass + anchor chains
  {
    const wx = 20.6, wy = yd(wx);
    add(box(1.6, 0.35, 2.2, 0.06), deckD, wx, wy+0.15, 0);
    add(box(0.9, 0.7, 0.8, 0.06), supD, wx-0.2, wy+0.6, 0);
    [-0.75, 0.75].forEach(z => {
      const d = add(cyl(0.38, 0.38, 0.32, 10), steel, wx, wy+0.62, z); d.rotation.x = Math.PI/2;
      const c = add(cyl(0.44, 0.44, 0.06, 10), dark, wx, wy+0.62, z + Math.sign(z)*0.18); c.rotation.x = Math.PI/2;
    });
    const sh = add(cyl(0.09, 0.09, 2.2, 6), steel, wx, wy+0.62, 0); sh.rotation.x = Math.PI/2;
    for(const sd of [1,-1]){
      const hx = 23.4, hz = sd*(deckHB(23.4) - 0.45);
      add(cyl(0.28, 0.34, 0.14, 8), steel, hx, yd(hx)+0.05, hz);          // hawse pipe deck flange
      add(box(0.5, 0.22, 0.3, 0.04), dark, 22.2, yd(22.2)+0.12, sd*0.9);  // chain stopper
      const a = new THREE.Vector3(wx+0.3, wy+0.32, sd*0.75), b = new THREE.Vector3(hx, yd(hx)+0.1, hz);
      const n = 11;
      for(let i=0;i<=n;i++){
        const p = a.clone().lerp(b, i/n); const yy = Math.max(p.y, yd(p.x)+0.06);
        const l = add(new THREE.TorusGeometry(0.11, 0.035, 4, 6), dark, p.x, yy, p.z);
        l.lookAt(b.x, yy, b.z); l.rotateY(Math.PI/2);
        if(i%2) l.rotateX(Math.PI/2);
        l.scale.set(1.4, 1, 1);
      }
    }
  }
  // deck hatches and mushroom vents
  [[18.4, 1.6], [18.4, -1.6], [-25.4, 2.0], [-25.4, -2.0]].forEach(([x,z]) => {
    const y = yd(x);
    add(box(1.0, 0.12, 0.9, 0.04), deckD, x, y+0.06, z);
    add(box(0.7, 0.05, 0.05), steel, x, y+0.14, z);
  });
  [[22.8, 0.0], [13.6, 1.8], [13.6, -1.8], [-26.5, 0.9], [-26.5, -0.9]].forEach(([x,z]) => {
    const y = yd(x);
    add(cyl(0.1, 0.12, 0.5, 6), steel, x, y+0.25, z);
    add(cyl(0.26, 0.2, 0.18, 8), supD, x, y+0.55, z);
  });

  // =========================================================
  // ---------------- main deckhouse ----------------
  const DH0 = 4.95, DH1 = 7.5;
  const dhB = [[-2,-3.4],[8,-3.4],[11,-2.2],[11,2.2],[8,3.4],[-2,3.4]];
  const dhT = [[-1.85,-3.15],[7.7,-3.15],[10.5,-2.0],[10.5,2.0],[7.7,3.15],[-1.85,3.15]];
  frustum(dhB, dhT, DH0, DH1, supG).name = 'deckhouse';
  const dhC = [4.5, 6.2, 0];
  plate(dhT.map(([x,z]) => [x + (x>5?-0.05:0.05), z*0.985]), DH1-0.02, DH1+0.08, deckD, undefined, 0.02);   // roof deck
  // bridge
  const BR0 = DH1, BR1 = 9.8;
  const brB = [[3,-2.9],[8.6,-2.9],[9.8,-1.8],[9.8,1.8],[8.6,2.9],[3,2.9]];
  const brT = [[3.1,-2.75],[9.3,-2.75],[10.5,-1.7],[10.5,1.7],[9.3,2.75],[3.1,2.75]];
  frustum(brB, brT, BR0, BR1, supG).name = 'bridge';
  const brC = [6.5, 8.6, 0];
  plate(brT.map(([x,z]) => [x, z*1.01]), BR1-0.02, BR1+0.1, supD, undefined, 0.03);   // bridge roof cap
  // bridge windows: front (face 2), corners (1,3), sides (0,4)
  { const Q = faceQuad(brB, brT, BR0, BR1, 2); for(let k=0;k<5;k++) onFace(Q, brC, 0.1+0.8*k/4, 0.62, box(0.62, 0.75, 0.06, 0.01), glass, 0.02); }
  [1,3].forEach(fi => { const Q = faceQuad(brB, brT, BR0, BR1, fi); [0.3, 0.72].forEach(u => onFace(Q, brC, u, 0.62, box(0.55, 0.72, 0.06, 0.01), glass, 0.02)); });
  [0,4].forEach(fi => { const Q = faceQuad(brB, brT, BR0, BR1, fi); [0.45, 0.6, 0.75, 0.9].map(u => fi===4 ? 1-u : u).forEach(u => onFace(Q, brC, u, 0.62, box(0.6, 0.6, 0.06, 0.01), glass, 0.02)); });
  // window sun visor along the bridge front
  { const Q = faceQuad(brB, brT, BR0, BR1, 2); const v = onFace(Q, brC, 0.5, 0.97, box(3.9, 0.08, 0.34, 0.02), supD, 0.14); }
  [1,3].forEach(fi => { const Q = faceQuad(brB, brT, BR0, BR1, fi); onFace(Q, brC, 0.5, 0.97, box(1.5, 0.08, 0.34, 0.02), supD, 0.14); });
  // deckhouse side features: portholes, doors, team bands
  [0,4].forEach(fi => {
    const Q = faceQuad(dhB, dhT, DH0, DH1, fi), flip = fi===4;
    const U = u => flip ? 1-u : u;
    [0.1, 0.17, 0.5, 0.58, 0.66, 0.8, 0.88].forEach(u => { onFace(Q, dhC, U(u), 0.72, discZ(0.16, 0.06, 8), steel, 0.01); onFace(Q, dhC, U(u), 0.72, discZ(0.11, 0.08, 8), glass, 0.02); });
    // watertight doors
    [0.29, 0.73].forEach(u => {
      onFace(Q, dhC, U(u), 0.4, box(0.85, 1.7, 0.08, 0.03), supD, 0.02);
      onFace(Q, dhC, U(u), 0.4, box(0.7, 1.55, 0.1, 0.03), supG, 0.03);
      [-0.55, 0, 0.55].forEach(dv => onFace(Q, dhC, U(u)+0.025*(flip?-1:1), 0.4 + dv/2.55, box(0.12, 0.06, 0.1, 0.01), steel, 0.08));
    });
    // team band, segmented
    [0.13, 0.5, 0.86].forEach(u => onFace(Q, dhC, U(u), 0.93, box(2.9, 0.34, 0.05, 0.015), team, 0.02).name = 'teamband');
    // grab rail
    onFace(Q, dhC, 0.5, 0.97, box(10.0, 0.05, 0.08, 0.01), steel, 0.08);
  });
  // team band on the bridge sides too
  [0,4].forEach(fi => { const Q = faceQuad(brB, brT, BR0, BR1, fi); onFace(Q, brC, fi===4?0.7:0.3, 0.2, box(2.6, 0.3, 0.05, 0.015), team, 0.02).name='teamband'; });
  // front face of the deckhouse: windows of the wheelhouse-level flat, vents
  { const Q = faceQuad(dhB, dhT, DH0, DH1, 2); [0.2,0.4,0.6,0.8].forEach(u => onFace(Q, dhC, u, 0.65, box(0.5, 0.45, 0.06, 0.01), glass, 0.01)); }
  { const Q = faceQuad(dhB, dhT, DH0, DH1, 5);           // aft face: door + ladders
    onFace(Q, dhC, 0.5, 0.38, box(0.85, 1.7, 0.08, 0.03), supD, 0.02);
    onFace(Q, dhC, 0.5, 0.38, box(0.7, 1.55, 0.1, 0.03), supG, 0.03);
  }
  // vertical ladders from the side decks up to the deckhouse roof (aft corners)
  for(const sd of [1,-1]){
    const lx = -2.35, z = sd*2.6;
    [-0.25, 0.25].forEach(dz => add(box(0.06, DH1 - DH0 + 0.9, 0.06, 0.01), steel, lx, (DH0+DH1+0.9)/2, z+dz));
    for(let k=0;k<8;k++) add(box(0.05, 0.05, 0.56, 0.01), steel, lx, DH0 + 0.35 + k*0.3, z);
    add(box(0.42, 0.05, 0.05), steel, lx+0.2, DH1+0.4, z-0.25); add(box(0.42, 0.05, 0.05), steel, lx+0.2, DH1+0.4, z+0.25);
  }
  // roof railing on the deckhouse (open roof aft of the bridge + edges)
  {
    const y = DH1 + 0.1;
    for(const sd of [1,-1]){
      const pts = []; for(let x=-1.6; x<=7.6; x+=1.15) pts.push([x, y, sd*3.0]);
      railing(pts, rail, 0.9);
    }
    const pts = []; for(let z=-3.0; z<=3.01; z+=1.0) pts.push([-1.6, y, z]);
    railing(pts.filter(p => Math.abs(p[2]) < 2.2 || Math.abs(p[2]) > 2.9), rail, 0.9);
  }
  // bridge roof: railing, searchlights, sights, horn
  {
    const y = BR1 + 0.12;
    const loop = [[3.3,-2.55],[6,-2.55],[9.1,-2.55],[10.2,-1.55],[10.2,0],[10.2,1.55],[9.1,2.55],[6,2.55],[3.3,2.55]];
    railing(loop.map(([x,z]) => [x, y, z]), rail, 0.8);
    [-1, 1].forEach(sd => {
      add(cyl(0.12, 0.16, 0.5, 6), steel, 8.9, y+0.25, sd*1.7);
      const sl = add(cyl(0.28, 0.28, 0.4, 8), supD, 9.0, y+0.65, sd*1.7); sl.rotation.z = Math.PI/2;
      add(cyl(0.24, 0.24, 0.05, 8), mats.lamp, 9.22, y+0.65, sd*1.7).rotation.z = Math.PI/2;
      // optical target designation sight pedestal on the bridge wing
      add(cyl(0.18, 0.22, 0.8, 8), supD, 7.6, y+0.4, sd*2.0);
      add(box(0.6, 0.4, 0.45, 0.05), supD, 7.65, y+0.98, sd*2.0);
      add(cyl(0.08, 0.08, 0.3, 6), glass, 7.9, y+1.05, sd*2.15).rotation.z = Math.PI/2;
      add(cyl(0.08, 0.08, 0.3, 6), glass, 7.9, y+1.05, sd*1.85).rotation.z = Math.PI/2;
      // navigation lights on the bridge sides
      add(box(0.3, 0.25, 0.2, 0.03), sd>0 ? M(0x2a8a3a) : mats.red, 9.0, BR0 + 0.7, sd*2.98);
    });
    add(box(0.8, 0.4, 0.6, 0.05), supD, 6.4, y+0.2, 0);     // compass binnacle housing
    add(cyl(0.22, 0.22, 0.12, 8), glass, 6.4, y+0.46, 0);
  }

  // ---------------- lattice mast ----------------
  {
    const y0 = BR1 + 0.12, y1 = 17.4;
    const bl = [[3.6,-1.25],[5.8,-1.25],[5.8,1.25],[3.6,1.25]];
    const tl = [[4.3,-0.42],[5.1,-0.42],[5.1,0.42],[4.3,0.42]];
    const at = (k, t) => [bl[k][0]+(tl[k][0]-bl[k][0])*t, y0+(y1-y0)*t, bl[k][1]+(tl[k][1]-bl[k][1])*t];
    for(let k=0;k<4;k++){ beam(at(k,0), at(k,1), 0.16, supD); add(box(0.45, 0.1, 0.45), steel, bl[k][0], y0+0.03, bl[k][1]); }
    const lv = 6;
    for(let l=1; l<=lv; l++){
      const t = l/lv;
      for(let k=0;k<4;k++){ const n=(k+1)%4; beam(at(k,t), at(n,t), 0.09, supD); }
      const tp = (l-1)/lv;
      for(let k=0;k<4;k++){ const n=(k+1)%4; beam(at(k,tp), at(n,t), 0.06, supD); }
    }
    // mid-mast platform + navigation radar
    const yp = y0 + (y1-y0)*0.5, tp = 0.5;
    add(box(2.3, 0.1, 1.9, 0.03), supD, 5.55, yp, 0);
    add(cyl(0.12, 0.15, 0.45, 6), steel, 6.25, yp+0.25, 0);
    add(box(0.5, 0.35, 0.5, 0.04), supD, 6.25, yp+0.6, 0);
    add(box(0.18, 0.25, 2.4, 0.03), supD, 6.4, yp+0.9, 0);
    for(const sd of [1,-1]){ const pts = [[4.45, yp+0.05, sd*0.92],[5.55, yp+0.05, sd*0.92],[6.65, yp+0.05, sd*0.92]]; railing(pts, rail, 0.6); }
    // yardarm with antennas
    const yy = y0 + (y1-y0)*0.78, tY = 0.78;
    beam([4.75, yy, -2.6], [4.75, yy, 2.6], 0.12, supD);
    [-1,1].forEach(sd => {
      beam([4.75, yy, sd*2.3], [at(sd>0?2:1, tY)[0], yy-0.9, sd*0.7], 0.06, supD);
      add(cyl(0.02, 0.02, 1.2, 4), steel, 4.75, yy-0.6, sd*2.5);
      add(cyl(0.02, 0.02, 1.0, 4), steel, 4.75, yy-0.5, sd*1.6);
      add(cyl(0.13, 0.13, 0.35, 6), M(0xe0ddd2), 4.75, yy+0.2, sd*2.0);          // ESM pods
      add(box(0.3, 0.15, 0.3, 0.03), mats.lamp, 4.75, yy+0.06, sd*1.2);         // mast lamps
    });
    // top platform + radome (search / targeting radar)
    add(box(1.7, 0.16, 1.7, 0.04), supD, 4.7, y1+0.05, 0);
    for(const sd of [1,-1]) railing([[3.95, y1+0.13, sd*0.78],[4.7, y1+0.13, sd*0.78],[5.45, y1+0.13, sd*0.78]], rail, 0.5);
    add(cyl(0.55, 0.7, 0.6, 10), supD, 4.7, y1+0.43, 0);
    const prof = []; const R = 1.3, Hd = 1.9;
    for(let i=0;i<=7;i++){ const a = i/7*Math.PI/2; prof.push(new THREE.Vector2(R*Math.cos(a)+0.001, Hd*0.35 + Hd*0.65*Math.sin(a))); }
    prof.unshift(new THREE.Vector2(R, 0)); prof.unshift(new THREE.Vector2(0.7, -0.05));
    add(new THREE.LatheGeometry(prof, 12), M(0xdcdad0, {roughness:0.6}), 4.7, y1+0.72, 0).name = 'radome';
    add(cyl(0.03, 0.03, 0.8, 4), steel, 4.7, y1+0.72+Hd+0.35, 0);             // lightning rod
    add(box(0.2, 0.2, 0.2, 0.03), mats.lamp, 4.7, y1+0.72+Hd+0.05, 0);
  }
  // whip antennas on the deckhouse roof corners (each on an insulated base)
  [[-1.2, 2.6], [-1.2, -2.6], [2.4, 2.7], [2.4, -2.7]].forEach(([x,z]) => {
    add(cyl(0.12, 0.16, 0.45, 6), M(0xd8d4c8), x, DH1+0.3, z);
    add(cyl(0.025, 0.04, 5.0, 4), steel, x, DH1+0.5+2.5, z);
  });

  // ---------------- inflatable boat on the deckhouse roof ----------------
  {
    const bx = 0.8, by = DH1 + 0.12, bz = 0.2;
    [-1.0, 0.9].forEach(dx => add(box(0.3, 0.28, 1.6, 0.04), deckD, bx+dx, by+0.14, bz));
    const g = group(bx, by+0.5, bz);
    [-1,1].forEach(s => {
      const t = add(cyl(0.24, 0.24, 3.2, 8), rubberB, -0.2, 0, s*0.55, g); t.rotation.z = Math.PI/2;
      const c = add(new THREE.ConeGeometry(0.24, 0.9, 8), rubberB, 1.85, 0, s*0.4, g); c.rotation.z = -Math.PI/2; c.rotation.x = -s*0.35;
    });
    add(box(3.5, 0.08, 1.0, 0.02), M(0x3a3d3a), 0, -0.18, 0, g);
    add(box(0.3, 0.12, 1.0, 0.02), M(0x3a3d3a), -1.75, 0.05, 0, g);
    add(box(0.3, 0.6, 0.25, 0.05), dark, -2.0, 0.2, 0, g);                       // outboard motor
    add(box(0.1, 0.5, 0.12, 0.02), dark, -2.05, -0.25, 0, g);
    add(box(0.5, 0.1, 0.12, 0.02), steel, 0, -0.33, 0.6, g);                        // tie-down straps
    [-0.9, 0.7].forEach(dx => add(box(0.06, 0.62, 1.4, 0.01), orange, dx, 0, 0, g));
  }
  // life-raft canisters in racks on the roof edges
  function raft(x, y, z, rot=0){
    const g = group(x, y, z); g.rotation.y = rot;
    [-0.35, 0.35].forEach(dx => add(box(0.12, 0.3, 0.75, 0.02), steel, dx, 0.15, 0, g));
    add(box(0.95, 0.06, 0.12, 0.01), steel, 0, 0.03, 0.3, g);
    add(box(0.95, 0.06, 0.12, 0.01), steel, 0, 0.03, -0.3, g);
    const c = add(cyl(0.32, 0.32, 1.15, 8), raftM, 0, 0.55, 0, g); c.rotation.z = Math.PI/2;
    [-0.42, 0, 0.42].forEach(dx => { const b = add(cyl(0.335, 0.335, 0.06, 8), dark, dx, 0.55, 0, g); b.rotation.z = Math.PI/2; });
    return g;
  }
  [-1,1].forEach(sd => { raft(-0.9, DH1+0.1, sd*2.3); raft(0.6, DH1+0.1, sd*2.3); raft(2.1, DH1+0.1, sd*2.3); });

  // =========================================================
  // ---------------- AK-176 76 mm gun on the foredeck ----------------
  {
    const gx = 15.6, gy = yd(gx);
    add(cyl(1.45, 1.6, 0.5, 12), deckD, gx, gy+0.15, 0);                     // barbette ring
    const T = group(gx, gy+0.4, 0); T.rotation.y = 0.12;
    const tb = [[-1.5,-1.2],[0.7,-1.2],[1.55,-0.6],[1.55,0.6],[0.7,1.2],[-1.5,1.2]];
    const tt = [[-1.35,-0.95],[0.45,-0.95],[1.05,-0.45],[1.05,0.45],[0.45,0.95],[-1.35,0.95]];
    frustum(tb, tt, 0, 1.55, supG, T).name = 'ak176';
    add(box(1.7, 0.08, 1.7, 0.02), supD, -0.45, 1.58, 0, T);                    // roof plate
    add(box(0.5, 0.5, 0.9, 0.05), supD, 1.45, 0.75, 0, T);                      // mantlet
    const gb = group(1.6, 0.8, 0, T); gb.rotation.z = 0.12;
    const br = add(cyl(0.1, 0.12, 4.3, 8), steel, 2.15, 0, 0, gb); br.rotation.z = -Math.PI/2;
    const jk = add(cyl(0.17, 0.17, 1.1, 8), steel, 0.5, 0, 0, gb); jk.rotation.z = -Math.PI/2;  // recoil jacket
    const mb = add(cyl(0.14, 0.14, 0.35, 8), dark, 4.2, 0, 0, gb); mb.rotation.z = -Math.PI/2;   // muzzle
    [-1,1].forEach(s => {
      add(box(0.7, 0.35, 0.05, 0.01), supD, -0.6, 1.0, s*1.06, T);              // side access doors
      add(box(0.25, 0.25, 0.25, 0.04), supD, 0.0, 1.7, s*0.55, T);              // roof vents
    });
    add(cyl(0.12, 0.12, 0.3, 6), glass, -0.9, 1.75, 0.45, T);                    // sight cupola
    add(box(0.5, 0.2, 0.4, 0.04), supD, -1.6, 0.6, 0, T);                        // rear ejection chute
    // ready-use ammunition locker and spray deflector ahead of the bridge
    add(box(1.2, 0.8, 0.8, 0.05), supG, 12.5, yd(12.5)+0.4, 2.2);
    add(box(1.2, 0.8, 0.8, 0.05), supG, 12.5, yd(12.5)+0.4, -2.2);
  }

  // ---------------- engine casing amidships ----------------
  const CS0 = 4.95, CS1 = 6.3;
  {
    const cB = [[-16.3,-1.5],[-2,-1.5],[-2,1.5],[-16.3,1.5]];
    const cT = [[-16.1,-1.35],[-2,-1.35],[-2,1.35],[-16.1,1.35]];
    frustum(cB, cT, CS0, CS1, supG).name = 'casing';
    add(box(14.0, 0.08, 2.6, 0.02), deckD, -9.1, CS1+0.03, 0);
    const cc = [-9, 5.6, 0];
    [0, 2].forEach(fi => {
      const Q = faceQuad(cB, cT, CS0, CS1, fi);
      // air intake louvres
      for(let k=0;k<6;k++){ const u = 0.15 + k*0.12; onFace(Q, cc, fi===2?1-u:u, 0.55, box(1.0, 0.7, 0.06, 0.01), dark, 0.01);
        for(let r=0;r<4;r++) onFace(Q, cc, fi===2?1-u:u, 0.36 + r*0.12, box(1.05, 0.05, 0.1, 0.01), supD, 0.03); }
      // team band
      onFace(Q, cc, 0.5, 0.88, box(7.5, 0.18, 0.05, 0.01), team, 0.02).name='teamband';
    });
    // casing top hatches
    [-5, -9, -12.5].forEach(x => { add(box(1.2, 0.14, 1.5, 0.04), supD, x, CS1+0.1, 0); add(box(0.9, 0.05, 0.05), steel, x, CS1+0.2, 0); });
  }

  // ---------------- 4 x Moskit (P-270) launch containers ----------------
  {
    const pitch = 10*Math.PI/180, len = 10.6, R = 0.62, xr = -14.2;
    const ca = Math.cos(pitch), sa = Math.sin(pitch);
    const tubes = [];
    for(const sd of [1,-1]) for(const [zz, yr] of [[2.35, 6.4], [3.75, 6.0]]) tubes.push({z: sd*zz, yr, sd});
    const axis = (t, s) => [xr + s*ca, t.yr + s*sa, t.z];
    tubes.forEach(t => {
      const a = axis(t, 0), b = axis(t, len);
      rod(a, b, R, tubeM, undefined, 8).name = 'moskit';
      rod(axis(t, len-0.06), axis(t, len+0.12), R+0.05, supD, undefined, 8);     // frangible front cover
      rod(axis(t, len+0.08), axis(t, len+0.16), R-0.15, dark, undefined, 8);
      rod(axis(t, -0.15), axis(t, 0.05), R+0.05, supD, undefined, 8);            // rear cover
      rod(axis(t, -0.2), axis(t, -0.1), R-0.2, dark, undefined, 8);
      [1.2, 3.8, 6.8, 9.4].forEach(s => rod(axis(t, s), axis(t, s+0.22), R+0.06, supD, undefined, 8)); // hoop bands
      // top stiffening rib + cable conduit
      beam([a[0], a[1]+R+0.02, a[2]], [b[0], b[1]+R+0.02, b[2]], 0.12, supD);
      const off = t.sd*(Math.abs(t.z) > 3 ? 1 : -1)*(R+0.03);
      beam([a[0]+1, a[1]+sa, a[2]+off], [b[0]-1, b[1]-sa, b[2]+off], 0.1, steel);
      // lifting lugs
      [2.5, 8.1].forEach(s => { const p = axis(t, s); add(new THREE.TorusGeometry(0.1, 0.03, 4, 6), steel, p[0], p[1]+R+0.12, p[2]); });
    });
    // cradles: 3 stations, each tube gets a saddle on two legs; inner/outer tied together
    for(const sd of [1,-1]){
      [0.9, 5.0, 9.0].forEach(s => {
        const pair = tubes.filter(t => t.sd === sd);
        const tops = [];
        pair.forEach(t => {
          const p = axis(t, s), bot = p[1] - R;
          const sad = add(box(0.4, 0.4, 1.35, 0.04), supD, p[0], bot+0.1, p[2]);
          [-0.5, 0.5].forEach(dz => add(box(0.24, bot - 0.1 - 5.0 + 0.05, 0.24, 0.03), supD, p[0], (bot - 0.1 + 5.0)/2, p[2]+dz));
          add(box(0.7, 0.08, 1.4, 0.02), steel, p[0], 5.04, p[2]);                   // deck foot plate
          beam([p[0]-0.6, 5.05, p[2]], [p[0], bot-0.08, p[2]], 0.1, steel);       // fore-aft brace
          // clamp strap over the tube
          rod([p[0]-0.1, p[1], p[2]], [p[0]+0.1, p[1], p[2]], R+0.07, steel, undefined, 8);
          tops.push([p[0], bot - 0.05, p[2]]);
        });
        beam([tops[0][0], tops[0][1]-0.1, tops[0][2]], [tops[1][0], tops[1][1]-0.1, tops[1][2]], 0.18, supD); // tie beam
      });
    }
    // blast deflector plates on the deck behind the launchers
    for(const sd of [1,-1]){
      const d = add(box(0.15, 1.4, 2.9, 0.03), supD, -15.6, 5.55, sd*3.05); d.rotation.z = -0.5;
      add(box(0.6, 0.1, 2.9, 0.02), steel, -15.35, 5.0, sd*3.05);
    }
  }

  // ---------------- MR-123 fire-control director ----------------
  {
    const x = -14.8, y = CS1;
    add(cyl(0.55, 0.7, 1.7, 8), supG, x, y+0.85, 0);
    add(box(1.4, 0.12, 1.4, 0.03), supD, x, y+1.75, 0);
    const D = group(x, y+1.8, 0); D.rotation.y = 0.25;
    add(cyl(0.6, 0.65, 0.35, 10), steel, 0, 0.18, 0, D);
    add(box(1.4, 1.0, 1.3, 0.08), supG, 0, 0.85, 0, D);
    const dish = add(cyl(0.75, 0.6, 0.3, 12), M(0xdcdad0), 0.82, 0.95, 0, D); dish.rotation.z = Math.PI/2;
    add(box(0.5, 0.35, 0.35, 0.04), supD, 0.1, 1.5, 0.45, D);                     // TV / laser sight
    add(cyl(0.1, 0.1, 0.12, 6), glass, 0.38, 1.5, 0.45, D).rotation.z = Math.PI/2;
    add(box(0.4, 0.3, 0.3, 0.04), supD, -0.7, 0.85, 0, D);
  }

  // ---------------- aft deckhouse with 2 x AK-630 ----------------
  const AD0 = 4.95, AD1 = 6.4;
  {
    const aB = [[-24.6,-3.0],[-17,-3.0],[-16.4,-2.4],[-16.4,2.4],[-17,3.0],[-24.6,3.0]];
    const aT = [[-24.4,-2.8],[-17.2,-2.8],[-16.7,-2.25],[-16.7,2.25],[-17.2,2.8],[-24.4,2.8]];
    frustum(aB, aT, AD0, AD1, supG).name = 'aftdeckhouse';
    plate(aT.map(([x,z]) => [x + (x>-20?-0.04:0.04), z*0.985]), AD1-0.02, AD1+0.06, deckD, undefined, 0.02);
    const ac = [-20.5, 5.7, 0];
    [0, 4].forEach(fi => {
      const Q = faceQuad(aB, aT, AD0, AD1, fi), U = u => fi===4 ? 1-u : u;
      onFace(Q, ac, U(0.25), 0.45, box(0.8, 1.2, 0.08, 0.03), supD, 0.02);       // door
      [0.5, 0.62, 0.74, 0.86].forEach(u => onFace(Q, ac, U(u), 0.6, discZ(0.14, 0.08, 8), steel, 0.01));
      onFace(Q, ac, 0.5, 0.88, box(6.4, 0.2, 0.05, 0.01), team, 0.02).name='teamband';
    });
    // roof railing
    for(const sd of [1,-1]){ const pts=[]; for(let x=-24.2; x<=-17.2; x+=1.0) pts.push([x, AD1+0.07, sd*2.62]); railing(pts, rail, 0.9); }
    { const pts=[]; for(let z=-2.62; z<=2.63; z+=0.875) pts.push([-24.2, AD1+0.07, z]); railing(pts, rail, 0.9); }
    // ladder from the main deck up the aft face
    [-0.25, 0.25].forEach(dz => add(box(0.06, 2.3, 0.06, 0.01), steel, -24.75, 5.95, 1.6+dz));
    for(let k=0;k<5;k++) add(box(0.05, 0.05, 0.56, 0.01), steel, -24.75, 5.3 + k*0.3, 1.6);

    function ak630(x, z, yaw){
      add(cyl(0.75, 0.85, 0.6, 10), supG, x, AD1+0.3, z);                       // raised pedestal
      add(cyl(0.8, 0.8, 0.1, 10), steel, x, AD1+0.65, z);
      const G = group(x, AD1+0.7, z); G.rotation.y = yaw;
      const b = [[-0.75,-0.55],[0.35,-0.55],[0.75,-0.3],[0.75,0.3],[0.35,0.55],[-0.75,0.55]];
      const t = [[-0.65,-0.42],[0.15,-0.42],[0.45,-0.22],[0.45,0.22],[0.15,0.42],[-0.65,0.42]];
      frustum(b, t, 0, 0.95, supG, G).name = 'ak630';
      add(box(0.8, 0.06, 0.7, 0.02), supD, -0.2, 0.97, 0, G);
      const gun = group(0.6, 0.5, 0, G); gun.rotation.z = 0.15;
      add(box(0.45, 0.38, 0.4, 0.04), supD, 0.05, 0, 0, gun);
      const sh = add(cyl(0.17, 0.17, 0.35, 8), steel, 0.4, 0, 0, gun); sh.rotation.z = -Math.PI/2;
      for(let k=0;k<6;k++){ const a = k/6*Math.PI*2;
        const br = add(cyl(0.028, 0.028, 1.55, 5), dark, 1.3, Math.cos(a)*0.1, Math.sin(a)*0.1, gun); br.rotation.z = -Math.PI/2; }
      const cl = add(cyl(0.15, 0.15, 0.08, 8), steel, 1.5, 0, 0, gun); cl.rotation.z = -Math.PI/2;
      const mz = add(cyl(0.15, 0.15, 0.1, 8), steel, 2.0, 0, 0, gun); mz.rotation.z = -Math.PI/2;
      add(box(0.3, 0.3, 0.12, 0.03), supD, -0.3, 0.45, 0.5, G);                // ammo feed box
    }
    ak630(-19.4, 1.55, 0.35); ak630(-19.4, -1.55, -0.35);

    // MANPADS post: small railed platform with stowage locker
    const mx = -22.9;
    add(cyl(0.95, 0.95, 0.12, 10), deckD, mx, AD1+0.12, 0);
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2; const px = mx + Math.cos(a)*0.85, pz = Math.sin(a)*0.85;
      add(cyl(0.03, 0.03, 0.9, 5), rail, px, AD1+0.62, pz);
      const n = (k+1)/8*Math.PI*2; beam([px, AD1+1.05, pz], [mx+Math.cos(n)*0.85, AD1+1.05, Math.sin(n)*0.85], 0.045, rail); }
    add(box(0.5, 0.45, 0.4, 0.04), olive2(), mx-0.3, AD1+0.42, 0.2);
    add(box(0.12, 0.12, 1.4, 0.02), olive2(), mx+0.1, AD1+0.45, -0.2).rotation.y = 0.4;   // launcher in its rack
    add(box(0.15, 0.3, 0.15, 0.02), steel, mx+0.1, AD1+0.3, -0.2);
    // rafts on the aft deckhouse roof
    raft(-17.8, AD1+0.07, 2.15); raft(-17.8, AD1+0.07, -2.15);
    raft(-22.0, AD1+0.07, 2.0); raft(-22.0, AD1+0.07, -2.0);
    // whip antennas aft
    [[-24.0, 2.4], [-24.0, -2.4]].forEach(([x,z]) => { add(cyl(0.12, 0.16, 0.4, 6), M(0xd8d4c8), x, AD1+0.25, z); add(cyl(0.025, 0.04, 4.5, 4), steel, x, AD1+0.45+2.25, z); });
  }
  function olive2(){ return mats.olive; }
}});
