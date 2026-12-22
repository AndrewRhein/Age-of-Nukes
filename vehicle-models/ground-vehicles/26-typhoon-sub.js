// Project 941 Akula (NATO "Typhoon") — ballistic missile submarine, modelled surfaced.
// Built from scratch: lofted twin-hull casing, aft sail, 20 silo hatches, cruciform tail, twin shrouded 7-blade screws.
registerVehicle({ id:'typhoon-sub', nation:'Russia', name:'Project 941 Akula (Typhoon)', role:'Ballistic missile submarine', naval:true, draft:11.0, build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const WL = 11.0;            // waterline
  const DECK = 13.2;          // top of the flat missile deck casing
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);

  // ---------- materials ----------
  function tileTex(){
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d');
    let s = 4242; const r = () => (s = (s*16807)%2147483647)/2147483647;
    const T = 16, px = n/T;                       // 16 x 16 tiles per texture
    for(let i=0;i<T;i++) for(let j=0;j<T;j++){
      const v = 43 + Math.floor(r()*11);
      g.fillStyle = `rgb(${v},${v+2},${v+5})`;
      const off = (j%2) ? px/2 : 0;               // staggered rows like real anechoic tiling
      g.fillRect(i*px+off, j*px, px, px); g.fillRect(i*px+off-n, j*px, px, px);
    }
    g.strokeStyle = 'rgb(28,30,33)'; g.lineWidth = 1.2;
    for(let j=0;j<=T;j++){ g.beginPath(); g.moveTo(0, j*px); g.lineTo(n, j*px); g.stroke(); }
    for(let j=0;j<T;j++){ const off = (j%2) ? px/2 : 0; for(let i=0;i<=T;i++){ g.beginPath(); g.moveTo(i*px+off, j*px); g.lineTo(i*px+off, (j+1)*px); g.stroke(); } }
    const img = g.getImageData(0,0,n,n); for(let i=0;i<img.data.length;i+=4){ const k = 0.93 + r()*0.07; img.data[i]*=k; img.data[i+1]*=k; img.data[i+2]*=k; } g.putImageData(img,0,0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    t.repeat.set(1/10, 1/10);                     // ~0.6 m tiles (UVs are in metres)
    return t;
  }
  const TILE = M(0xffffff, {map:tileTex(), vertexColors:true}); TILE.userData.ao = true;
  const casing  = paint(0x2c2f33);                // smooth black casing parts (frames, fittings)
  const casing2 = paint(0x383c40);                // slightly lighter for hatch lids
  const anti    = paint(0x7c3026);                // red-brown antifouling
  const anti2   = paint(0x6a2820);                // darker sonar panels
  const recess  = M(0x0d0e0f);                    // openings, limber holes
  const white   = M(0xe6e4dc);
  const zinc    = M(0x9a9c98, {roughness:0.6});
  const bronze  = M(0x9c7a46, {roughness:0.45, metalness:0.35});
  const green   = M(0x2f9a45);
  const mslGrey = paint(0x7d8584);

  // ---------- hull definition: twin pressure hulls under one wide, flat-topped casing ----------
  // superellipse section: |z/w|^n + |(y-yc)/h|^n = 1, flatter on top (nt) than below (nb)
  const BOW0 = 50, BOW1 = 87.5, ST0 = -48, ST1 = -85;
  function sect(x){
    let w = 11.5, yc = 6.5, ht = 6.5, hb = 6.5, nt = 6, nb = 2.6;
    if(x > BOW0){
      const t = Math.min(1, (x-BOW0)/(BOW1-BOW0)), f = Math.sqrt(Math.max(0, 1-t*t));
      w = 11.5*Math.pow(f,0.6); ht = 6.5*Math.pow(f,0.5) - 0.9*t; hb = 6.5*Math.pow(f,0.9) + 0.9*t*f;
      yc = 6.5 + 0.9*t; nt = 6 - 3.2*t; nb = 2.6 - 0.5*t;
    } else if(x < ST0){
      const t = Math.min(1, (ST0-x)/(ST0-ST1));
      w = 11.5 - 10.4*Math.pow(t,1.25); ht = 6.5 - 5.3*Math.pow(t,1.1); hb = 6.5 - 5.3*Math.pow(t,1.35);
      yc = 6.5 - 0.5*t; nt = 6 - 3.8*t; nb = 2.6 - 0.4*t;
    }
    if(x <= ST1 - 1.4){ w = 0.05; ht = hb = 0.05; }   // blunt tail-cone end
    if(x >= BOW1){ w = 0.02; ht = hb = 0.02; }
    return {w, yc, ht, hb, nt, nb};
  }
  const sp = (v, e) => Math.sign(v)*Math.pow(Math.abs(v), e);
  function secPt(s, th){     // starboard point (z>=0) at angle th in [-pi/2, pi/2]
    const c = Math.cos(th), sn = Math.sin(th);
    const n = sn >= 0 ? s.nt : s.nb, h = sn >= 0 ? s.ht : s.hb;
    return [Math.max(0,s.w*Math.pow(Math.max(0,c), 2/n)), s.yc + sp(sn, 2/n)*h];
  }
  function thWL(s){
    if(WL >= s.yc + s.ht) return Math.PI/2;
    if(WL >= s.yc) return Math.asin(Math.pow((WL-s.yc)/s.ht, s.nt/2));
    if(WL > s.yc - s.hb) return -Math.asin(Math.pow((s.yc-WL)/s.hb, s.nb/2));
    return -Math.PI/2;
  }
  // stations along the hull
  const xs = [];
  for(let x = ST1 - 1.4; x < ST0; x += 1.5) xs.push(x);
  for(let x = ST0; x < BOW0; x += 4) xs.push(x);
  for(let i=0;i<=22;i++) xs.push(BOW0 + (BOW1-BOW0)*Math.sin(i/22*Math.PI/2));
  function loftZone(lower, mat){
    const NL = 14, NU = 10, N = lower ? NL : NU;
    const rings = xs.map(x => {
      const s = sect(x), tw = thWL(s), pts = [];
      const a0 = lower ? -Math.PI/2 : tw, a1 = lower ? tw : Math.PI/2;
      const st = []; for(let k=0;k<=N;k++){ const [z,y] = secPt(s, a0 + (a1-a0)*k/N); st.push([x,y,z]); }
      if(lower){ for(let k=N;k>=1;k--) pts.push([x, st[k][1], -st[k][2]]); for(let k=0;k<=N;k++) pts.push(st[k]); }
      else { for(let k=0;k<=N;k++) pts.push(st[k]); for(let k=N-1;k>=0;k--) pts.push([x, st[k][1], -st[k][2]]); }
      return {pts, yc:s.yc};
    });
    const pos = [], uv = [];
    const tri = (a,b,c,yc) => {
      const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
      const nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0];
      const my=(a[1]+b[1]+c[1])/3-yc, mz=(a[2]+b[2]+c[2])/3;
      const list = (ny*my + nz*mz < 0) ? [a,c,b] : [a,b,c];
      for(const p of list){ pos.push(p[0],p[1],p[2]); uv.push(p[0], p[1] + p[2]); }
    };
    for(let i=0;i<rings.length-1;i++){
      const r0 = rings[i].pts, r1 = rings[i+1].pts, yc = (rings[i].yc + rings[i+1].yc)/2;
      for(let k=0;k<r0.length-1;k++){ tri(r0[k], r0[k+1], r1[k+1], yc); tri(r0[k], r1[k+1], r1[k], yc); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = add(g, mat); m.name = lower ? 'hull-below-WL' : 'hull-casing';
    return m;
  }
  loftZone(true, anti);
  loftZone(false, TILE);

  // half-width of the hull at height y for station x (0 if outside)
  function zs(x, y){
    const s = sect(x);
    const r = y >= s.yc ? (y-s.yc)/s.ht : (s.yc-y)/s.hb, n = y >= s.yc ? s.nt : s.nb;
    if(r >= 1) return 0;
    return s.w*Math.pow(1-Math.pow(r,n), 1/n);
  }
  function topY(x, z){
    const s = sect(x), r = Math.abs(z)/s.w; if(r >= 1) return s.yc;
    return s.yc + s.ht*Math.pow(1-Math.pow(r, s.nt), 1/s.nt);
  }
  const tmpM = new THREE.Matrix4();
  function orient(mesh, p, e1, e3, off){
    e1 = e1.clone().normalize(); e3 = e3.clone().normalize();
    e1.sub(e3.clone().multiplyScalar(e1.dot(e3))).normalize();
    const e2 = new THREE.Vector3().crossVectors(e3, e1);
    tmpM.makeBasis(e1, e2, e3); mesh.quaternion.setFromRotationMatrix(tmpM);
    mesh.position.copy(p).addScaledVector(e3, off);
    return mesh;
  }
  // put a mesh flat on the hull flank at (x, y), side = +1 starboard / -1 port; local x along hull, local z outward
  function onHull(geo, mat, x, y, side, off){
    const d = 0.05, P = (xx, yy) => V3(xx, yy, side*zs(xx, yy));
    const p = P(x, y), tx = P(x+d, y).sub(P(x-d, y)), ty = P(x, y+d).sub(P(x, y-d));
    let n = new THREE.Vector3().crossVectors(tx, ty).normalize(); if(n.z*side < 0) n.negate();
    const m = add(geo, mat); return orient(m, p, side < 0 ? tx.negate() : tx, n, off);
  }

  // ---------- flat missile-deck casing ----------
  const deckPts = [[56,-4],[53,-7.6],[-46,-7.6],[-49.5,-4],[-49.5,4],[-46,7.6],[53,7.6],[56,4]];
  const dk = plate(deckPts, 12.82, DECK, TILE, undefined, 0.15); dk.name = 'deck-casing';
  // deck plating seams
  for(let x = 51; x > -47; x -= 3.2){
    if(x < -2.5 && x > -33) continue;
    add(new THREE.BoxGeometry(0.06, 0.02, 15.0), recess, x, DECK+0.005, 0);
  }
  // centre walkway (non-slip strip) between the silo rows and aft of the sail
  add(new THREE.BoxGeometry(48, 0.03, 1.5), casing2, 24, DECK+0.012, 0);
  add(new THREE.BoxGeometry(13, 0.03, 1.5), casing2, -40, DECK+0.012, 0);

  // ---------- 20 missile silo hatches, two rows of ten forward of the sail ----------
  const siloX = []; for(let i=0;i<10;i++) siloX.push(42 - i*4.0);
  const openSet = new Set(['1,3','-1,6']);
  siloX.forEach((xc, i) => [1,-1].forEach(sd => {
    const zc = sd*3.75, open = openSet.has(sd+','+i);
    add(box(3.35, 0.18, 3.55, 0.06), casing, xc, DECK+0.09, zc).name = 'silo-coaming';
    // hinge brackets on the outboard edge
    for(const hx of [-0.95, 0.95]){
      add(box(0.45, 0.32, 0.3, 0.04), casing, xc+hx, DECK+0.26, zc+sd*1.62);
    }
    const piv = group(xc, DECK+0.36, zc+sd*1.62);
    // hinge knuckles + pin
    for(const hx of [-0.95, 0.95]){ const k = add(cyl(0.13,0.13,0.62,8), mats.steel, hx, 0, 0, piv); k.rotation.z = Math.PI/2; }
    const pin = add(cyl(0.05,0.05,2.6,6), mats.steel, 0, 0, 0, piv); pin.rotation.z = Math.PI/2;
    const lid = group(0, 0, 0, piv);
    add(box(2.95, 0.3, 3.15, 0.08), casing2, 0, 0.0, -sd*1.57, lid).name = 'silo-lid';
    add(cyl(0.72,0.78,0.09,10), casing, 0, 0.19, -sd*1.57, lid);                 // central boss
    for(const rx of [-0.85, 0.85]) add(new THREE.BoxGeometry(0.14, 0.07, 2.7), casing, rx, 0.18, -sd*1.57, lid);  // ribs
    add(box(0.5, 0.12, 0.22, 0.03), mats.steel, 0, 0.0, -sd*3.18, lid);           // locking dog on inboard edge
    for(const [bx,bz] of [[-1.3,0.25],[1.3,0.25],[-1.3,2.9],[1.3,2.9]]) add(cyl(0.07,0.07,0.06,6), mats.steel, bx, 0.17, -sd*bz, lid);  // corner bolts
    if(open){
      lid.rotation.x = sd*1.85;
      add(new THREE.BoxGeometry(2.9, 0.04, 3.1), recess, xc, DECK+0.2, zc).name = 'silo-mouth';
      const nose = add(cyl(0.18, 1.05, 0.75, 10), mslGrey, xc, DECK+0.55, zc); nose.name = 'R-39 nose';
      add(cyl(0.08, 0.18, 0.2, 8), mats.dark, xc, DECK+1.0, zc);
    }
  }));

  // ---------- sail (fin), set far aft ----------
  const SY0 = DECK, SY1 = 22.6;
  const sBot = [[-3,0],[-4.2,2.4],[-6.6,3.6],[-11,3.95],[-27,3.95],[-31,3.05],[-32.6,0],[-31,-3.05],[-27,-3.95],[-11,-3.95],[-6.6,-3.6],[-4.2,-2.4]];
  const sTop = [[-7.6,0],[-8.5,2.0],[-10.1,3.15],[-13,3.45],[-27,3.45],[-30,2.7],[-31.2,0],[-30,-2.7],[-27,-3.45],[-13,-3.45],[-10.1,-3.15],[-8.5,-2.0]];
  frustum(sBot, sTop, SY0-0.05, SY1, TILE).name = 'sail';
  // fillet fairing blending the sail into the deck
  const lerpP = (A, B, f) => A.map((p,i) => [p[0]+(B[i][0]-p[0])*f, p[1]+(B[i][1]-p[1])*f]);
  const expand = (P, dx, dz) => { const cx = -17.8; return P.map(([x,z]) => [cx + (x-cx)*(14.8+dx)/14.8, z*(3.95+dz)/3.95]); };
  frustum(expand(sBot, 2.4, 1.5), expand(lerpP(sBot, sTop, 0.17), 0.06, 0.05), SY0-0.05, SY0 + 0.17*(SY1-SY0), TILE).name = 'sail-fillet';
  // sail-top coaming
  frustum(sTop, sTop.map(([x,z]) => [x*0.995 - 0.09, z*0.97]), SY1-0.02, SY1+0.12, casing);
  const ST = SY1 + 0.12;
  // face frame on the sail: face i (between point i and i+1), u along face, v up the face
  function sailFace(i, u, v){
    const n = sBot.length, j = (i+1)%n;
    const B0 = V3(sBot[i][0], SY0, sBot[i][1]), B1 = V3(sBot[j][0], SY0, sBot[j][1]);
    const T0 = V3(sTop[i][0], SY1, sTop[i][1]), T1 = V3(sTop[j][0], SY1, sTop[j][1]);
    const pb = B0.clone().lerp(B1, u), pt = T0.clone().lerp(T1, u), p = pb.clone().lerp(pt, v);
    const tan = B1.clone().sub(B0).lerp(T1.clone().sub(T0), v).normalize(), up = pt.clone().sub(pb).normalize();
    let nrm = new THREE.Vector3().crossVectors(tan, up).normalize();
    const c = V3(-17.8, p.y, 0); if(nrm.dot(p.clone().sub(c)) < 0) nrm.negate();
    let e1 = tan; if(new THREE.Vector3().crossVectors(nrm, e1).dot(up) < 0) e1 = tan.clone().negate();
    return {p, e1, n:nrm};
  }
  const onSail = (geo, mat, i, u, v, off) => { const f = sailFace(i, u, v); return orient(add(geo, mat), f.p, f.e1, f.n, off); };
  const SIDE_S = 3, SIDE_P = 8;   // long straight side faces (starboard / port)

  // team-colour band on both sail sides (segmented)
  for(const fi of [SIDE_S, SIDE_P]) for(const u of [0.14, 0.38, 0.62, 0.86]) onSail(box(3.4, 1.0, 0.14, 0.03), mats.team, fi, u, 0.7, 0.05).name = 'team-band-sail';
  // and on the sloped forward shoulders
  for(const fi of [2, 9]) onSail(box(3.6, 1.0, 0.14, 0.03), mats.team, fi, 0.5, 0.7, 0.05);
  // free-flood holes in two rows low on the sail
  for(const fi of [SIDE_S, SIDE_P]) for(const v of [0.24, 0.3]) for(let k=0;k<12;k++) onSail(new THREE.BoxGeometry(0.7, 0.22, 0.06), recess, fi, 0.06 + k*0.08 + (v>0.25?0.04:0), v, 0.0);
  // side access doors with hinges and handles
  for(const fi of [SIDE_S, SIDE_P]){
    onSail(box(1.0, 1.7, 0.1, 0.03), casing2, fi, 0.1, 0.46, 0.03);
    for(const v of [0.41, 0.51]) onSail(new THREE.BoxGeometry(0.12, 0.18, 0.16), mats.steel, fi, fi===SIDE_S?0.072:0.128, v, 0.05);
    onSail(new THREE.BoxGeometry(0.08, 0.3, 0.14), mats.steel, fi, fi===SIDE_S?0.128:0.072, 0.46, 0.06);
  }
  // climbing rungs up the after end of each side
  for(const fi of [SIDE_S, SIDE_P]) for(let k=0;k<11;k++) onSail(new THREE.BoxGeometry(0.55, 0.07, 0.24), mats.steel, fi, fi===SIDE_S?0.95:0.05, 0.2 + k*0.072, 0.06);
  // navigation lights on the sail sides (green starboard, red port)
  onSail(box(0.3,0.25,0.2,0.03), green, SIDE_S, 0.03, 0.88, 0.1);
  onSail(box(0.3,0.25,0.2,0.03), mats.red, SIDE_P, 0.97, 0.88, 0.1);
  // bridge windows around the rounded nose of the sail
  for(const fi of [10, 11, 0, 1]) for(const u of [0.28, 0.72]) onSail(new THREE.BoxGeometry(0.6, 0.45, 0.08), mats.glass, fi, u, 0.86, 0.02).name = 'bridge-window';
  for(const fi of [2, 9]) for(const u of [0.2, 0.45]) onSail(new THREE.BoxGeometry(0.7, 0.45, 0.08), mats.glass, fi, u, 0.86, 0.02);

  // open bridge on top of the sail
  add(new THREE.BoxGeometry(3.2, 0.06, 2.8), recess, -10.6, ST+0.01, 0).name = 'bridge-well';
  for(const [x,z,w,d] of [[-9.0,0,0.12,2.9],[-12.2,0,0.12,2.9],[-10.6,1.45,3.2,0.12],[-10.6,-1.45,3.2,0.12]]) add(box(w, 0.4, d, 0.03), casing, x, ST+0.2, z);
  for(const z of [-1.0, 0, 1.0]){ const g = add(new THREE.BoxGeometry(0.06, 0.45, 0.9), mats.glass, -8.95, ST+0.6, z); g.rotation.z = -0.35; }
  add(cyl(0.18,0.22,0.6,8), mats.steel, -10.0, ST+0.3, 0.6);        // compass binnacle
  add(cyl(0.22,0.18,0.12,8), mats.glass, -10.0, ST+0.66, 0.6);
  // bridge rails
  for(const [x,z] of [[-9,1.45],[-9,-1.45],[-12.2,1.45],[-12.2,-1.45],[-10.6,1.45],[-10.6,-1.45]]) add(cyl(0.03,0.03,0.9,6), mats.steel, x, ST+0.85, z);
  for(const z of [1.45,-1.45]) add(new THREE.BoxGeometry(3.3,0.04,0.04), mats.steel, -10.6, ST+1.28, z);

  // retractable masts behind the bridge
  function collar(x, z, r){ add(cyl(r, r*1.15, 0.3, 10), casing, x, ST+0.15, z); }
  // attack periscope
  collar(-13.8, 0.7, 0.45);
  add(cyl(0.2,0.22,4.8,8), mats.steel, -13.8, ST+2.4, 0.7).name = 'periscope';
  add(box(0.42,0.6,0.42,0.05), mats.steel, -13.8, ST+5.0, 0.7);
  add(new THREE.BoxGeometry(0.06,0.22,0.2), mats.glass, -13.58, ST+5.05, 0.7);
  // search periscope
  collar(-15.3, -0.8, 0.5);
  add(cyl(0.27,0.3,3.9,8), mats.steel, -15.3, ST+1.95, -0.8).name = 'periscope2';
  add(box(0.55,0.75,0.5,0.06), mats.steel, -15.3, ST+4.2, -0.8);
  add(new THREE.BoxGeometry(0.06,0.3,0.3), mats.glass, -15.03, ST+4.3, -0.8);
  add(cyl(0.05,0.05,0.6,6), mats.steel, -15.3, ST+4.85, -0.8);
  // radar mast (raised) with antenna
  collar(-17.4, 0.9, 0.5);
  add(box(0.5,3.2,0.38,0.06), mats.steel, -17.4, ST+1.6, 0.9).name = 'radar-mast';
  add(box(0.5,0.25,0.5,0.04), mats.steel, -17.4, ST+3.3, 0.9);
  const rad = add(box(0.35,0.42,2.0,0.05), mats.dark, -17.4, ST+3.62, 0.9); rad.rotation.y = 0.4;
  // snorkel induction mast (raised)
  collar(-19.6, -0.55, 0.75);
  add(box(1.0,2.4,0.7,0.08), casing, -19.6, ST+1.2, -0.55).name = 'snorkel';
  add(box(1.25,0.7,0.85,0.08), casing, -19.6, ST+2.7, -0.55);
  for(let k=0;k<4;k++) add(new THREE.BoxGeometry(0.08,0.45,0.87), recess, -19.15 - k*0.3, ST+2.7, -0.55);
  add(cyl(0.18,0.2,0.6,8), mats.dark, -19.9, ST+3.3, -0.55);
  // comms mast with whip
  collar(-21.6, 0.85, 0.35);
  add(cyl(0.16,0.19,4.4,8), mats.steel, -21.6, ST+2.2, 0.85).name = 'comms-mast';
  add(cyl(0.24,0.24,0.3,8), mats.dark, -21.6, ST+4.5, 0.85);
  add(cyl(0.025,0.04,2.4,5), mats.dark, -21.6, ST+5.85, 0.85);
  // ESM mast with radome cage
  collar(-22.8, -1.0, 0.4);
  add(cyl(0.18,0.2,3.0,8), mats.steel, -22.8, ST+1.5, -1.0).name = 'esm-mast';
  add(cyl(0.45,0.45,0.8,8), mats.dark, -22.8, ST+3.4, -1.0);
  add(cyl(0.05,0.45,0.35,8), mats.dark, -22.8, ST+3.97, -1.0);
  // retracted mast caps (flush)
  for(const [x,z] of [[-16.4,2.0],[-18.6,-2.1],[-24.4,0]]) add(box(0.9,0.1,0.7,0.03), casing2, x, ST+0.05, z);
  // escape-capsule outlines (two rescue chambers) and their hatches
  for(const sd of [1,-1]){
    const ring = add(new THREE.TorusGeometry(1.25, 0.07, 4, 18), mats.steel, -27.0, ST+0.03, sd*1.6); ring.rotation.x = Math.PI/2; ring.name = 'escape-capsule';
    add(cyl(0.55,0.6,0.12,10), casing2, -27.0, ST+0.06, sd*1.6);
    add(new THREE.BoxGeometry(0.3,0.16,0.18), mats.steel, -27.6, ST+0.08, sd*1.6);
    add(new THREE.TorusGeometry(0.3, 0.035, 4, 10), mats.steel, -27.0, ST+0.15, sd*1.6).rotation.x = Math.PI/2;
  }
  // mast light + aft whip antenna on base
  add(cyl(0.06,0.06,1.2,6), mats.steel, -29.4, ST+0.6, 0);
  add(cyl(0.1,0.1,0.18,8), mats.lamp, -29.4, ST+1.25, 0);
  add(cyl(0.18,0.22,0.3,8), casing, -25.6, ST+0.15, -2.4);
  add(cyl(0.02,0.04,3.2,5), mats.dark, -25.6, ST+1.9, -2.4);

  // ---------- deck safety rails on stanchions ----------
  const RZ = 7.25;
  function railRun(x0, x1){
    const n = Math.max(2, Math.round((x0-x1)/1.8));
    for(const sd of [1,-1]){
      for(let k=0;k<=n;k++){ const x = x0 + (x1-x0)*k/n; add(cyl(0.035,0.04,1.05,6), mats.steel, x, DECK+0.52, sd*RZ).name = 'stanchion'; add(cyl(0.09,0.09,0.04,6), mats.steel, x, DECK+0.02, sd*RZ); }
      for(const y of [1.02, 0.55]) add(new THREE.BoxGeometry(x0-x1, 0.045, 0.045), mats.steel, (x0+x1)/2, DECK+y, sd*RZ);
    }
  }
  railRun(51.5, -1.2);
  railRun(-34.2, -46.5);

  // ---------- deck hatches, capstans, bollards, fairleads ----------
  function roundHatch(x, z, r){
    add(cyl(r+0.15, r+0.2, 0.2, 12), casing, x, DECK+0.1, z);
    add(cyl(r, r, 0.14, 12), casing2, x, DECK+0.27, z);
    const hw = add(new THREE.TorusGeometry(r*0.4, 0.04, 4, 10), mats.steel, x, DECK+0.37, z); hw.rotation.x = Math.PI/2;
    add(cyl(0.05,0.05,0.1,6), mats.steel, x, DECK+0.37, z);
    const hg = add(cyl(0.1,0.1,0.5,8), mats.steel, x-r-0.05, DECK+0.27, z); hg.rotation.x = Math.PI/2;
  }
  roundHatch(48.2, 0, 0.55);       // forward escape hatch
  roundHatch(-36.5, 0, 0.55);      // aft escape hatch
  roundHatch(-41.5, 0, 0.45);      // galley / stores hatch
  // torpedo-loading hatch (long, angled) forward
  add(box(4.2, 0.2, 1.6, 0.05), casing, 50.6, DECK+0.1, -4.2);
  add(box(3.9, 0.16, 1.35, 0.05), casing2, 50.6, DECK+0.27, -4.2);
  for(const hx of [49.4, 51.8]){ const k = add(cyl(0.1,0.1,0.4,8), mats.steel, hx, DECK+0.28, -4.95); k.rotation.z = Math.PI/2; }
  // emergency marker buoy (red/white) aft of the sail
  add(cyl(0.7,0.75,0.12,12), white, -34.0, DECK+0.06, 4.6);
  add(cyl(0.45,0.5,0.1,12), mats.red, -34.0, DECK+0.15, 4.6);
  // capstans forward and aft
  function capstan(x, z, yy){
    const y = yy !== undefined ? yy : topY(x, z);
    add(cyl(0.65,0.7,0.3,10), mats.steel, x, y+0.05, z);
    add(cyl(0.45,0.38,0.55,10), mats.steel, x, y+0.45, z);
    add(cyl(0.55,0.5,0.12,10), mats.steel, x, y+0.78, z);
  }
  capstan(59.0, 2.6); capstan(59.0, -2.6);
  // forward deck plate around capstans (sits on the curved bow top)
  plate([[63,-4],[56.5,-4.4],[56.5,4.4],[63,4]], topY(63,4)-0.35, topY(58,0)-0.05, TILE, undefined, 0.08);
  function bollards(x, z, y){
    add(box(1.4, 0.12, 0.6, 0.03), mats.steel, x, y+0.06, z);
    for(const dx of [-0.42, 0.42]){ add(cyl(0.17,0.19,0.55,8), mats.steel, x+dx, y+0.38, z); add(cyl(0.24,0.24,0.06,8), mats.steel, x+dx, y+0.68, z); }
  }
  for(const sd of [1,-1]){
    bollards(54.5, sd*5.8, DECK); bollards(44.8, sd*6.4, DECK); bollards(-38.5, sd*5.8, DECK); bollards(-44.5, sd*5.8, DECK);
    // fairleads at the casing edge
    for(const x of [52.4, 46.0, -37.6, -45.4]){ add(box(0.8, 0.35, 0.35, 0.05), mats.steel, x, DECK+0.17, sd*7.65); }
    // aft capstan
    capstan(-47.6, sd*2.4, DECK);
  }
  // mooring cleats along the casing edge
  for(let x = 40; x > -2; x -= 10) for(const sd of [1,-1]) add(box(0.6,0.12,0.18,0.03), mats.steel, x, DECK+0.06, sd*6.7);

  // ---------- team-colour band along both casing sides near the deck edge ----------
  for(const sd of [1,-1]) for(let x = 50; x > -46; x -= 4.8) onHull(box(4.2, 0.6, 0.14, 0.03), mats.team, x-2.1, 11.95, sd, 0.03).name = 'team-band';
  // limber holes: two staggered rows along the casing
  for(const sd of [1,-1]){
    for(let x = 49; x > -45; x -= 1.55) onHull(new THREE.BoxGeometry(0.75, 0.22, 0.08), recess, x, 12.48, sd, 0.0).name = 'limber';
    for(let x = 48.2; x > -45; x -= 1.55) onHull(new THREE.BoxGeometry(0.75, 0.22, 0.08), recess, x, 11.4, sd, 0.0);
  }
  // white hull number on both sides of the bow (7-segment digits), any 3-digit number
  const SEG = {a:[0,0.72,0.9,0.16], b:[0.45,0.36,0.16,0.72], c:[0.45,-0.36,0.16,0.72], d:[0,-0.72,0.9,0.16], e:[-0.45,-0.36,0.16,0.72], f:[-0.45,0.36,0.16,0.72], g:[0,0,0.9,0.16]};
  const DIG = {'7':'abc', '2':'abged', '4':'fgbc', '1':'bc', '8':'abcdefg'};
  for(const sd of [1,-1]){
    '724'.split('').forEach((ch, i) => {
      for(const s of DIG[ch]){
        const [dx, dy, w, h] = SEG[s];
        onHull(new THREE.BoxGeometry(w, h, 0.06), white, 60.5 + sd*((i-1)*1.35 + dx), 12.0 + dy*0.95, sd, 0.0);
      }
    });
  }
  // draft marks (white ticks) at bow and stern on both sides
  for(const sd of [1,-1]) for(const x0 of [74, -60]) for(let k=0;k<7;k++){
    const y = 8.6 + k*0.6; onHull(new THREE.BoxGeometry(k%2 ? 0.35 : 0.7, 0.1, 0.05), white, x0, y, sd, 0.0);
  }

  // ---------- underwater hull: sonar panels, torpedo doors, anodes, bow planes ----------
  for(const sd of [1,-1]){
    for(const x of [34, 20, 6, -8]) onHull(box(11.5, 2.2, 0.12, 0.05), anti2, x, 6.8, sd, 0.03).name = 'flank-array';
    // six bow torpedo tube doors (3 per side)
    for(const [x,y] of [[80.5,7.9],[80.5,5.6],[78.0,6.8]]){
      const dr = onHull(cyl(0.62,0.62,0.12,12), recess, x, y, sd, 0.02); dr.rotateX(Math.PI/2);
    }
    // sacrificial zinc anodes on the stern quarters and amidships
    for(let x = -50; x > -68; x -= 2.5) for(const y of [4.5, 8.0]) onHull(box(0.8, 0.3, 0.16, 0.03), zinc, x, y, sd, 0.06);
    for(let x = 44; x > -44; x -= 8) onHull(box(0.8, 0.3, 0.16, 0.03), zinc, x, 2.2, sd, 0.06);
    // retractable bow planes, shown deployed
    const bx = 66.0, by = 8.1, z0 = zs(bx, by);
    onHull(new THREE.BoxGeometry(4.4, 0.9, 0.1), recess, bx, by, sd, 0.0).name = 'plane-slot';
    plate([[bx+1.9, sd*(z0-0.6)],[bx+2.1, sd*(z0+3.9)],[bx-0.4, sd*(z0+4.1)],[bx-1.9, sd*(z0-0.6)]], by-0.2, by+0.2, casing, undefined, 0.06).name = 'bow-plane';
    const hf = add(cyl(0.3,0.3,1.6,8), casing, bx+0.3, by, sd*(z0+0.3)); hf.rotation.x = Math.PI/2;
  }


  // ---------- weathering & fine detail ----------
  // replaced / missing anechoic tiles (typical of Russian boats)
  const patchA = paint(0x464a4f), patchB = M(0x17191b);
  let sd0 = 99; const rr = () => (sd0 = (sd0*16807)%2147483647)/2147483647;
  for(let k=0;k<44;k++){
    const sd = k%2 ? 1 : -1, x = -44 + rr()*94, y = 11.25 + rr()*0.5;
    onHull(new THREE.BoxGeometry(0.6 + 0.6*Math.floor(rr()*3), 0.3 + 0.3*Math.floor(rr()*2), 0.04), rr() < 0.5 ? patchA : patchB, x, y, sd, 0.0);
  }
  for(let k=0;k<26;k++){
    const x = -46 + rr()*98, z = (rr()*2-1)*7.0;
    if(x < -1 && x > -34 && Math.abs(z) < 5.5) continue;
    if(x > 3 && x < 44.5 && Math.abs(Math.abs(z)-3.75) < 1.9) continue;
    add(new THREE.BoxGeometry(0.6 + 0.6*Math.floor(rr()*3), 0.02, 0.6 + 0.6*Math.floor(rr()*2)), rr() < 0.5 ? patchA : patchB, x, DECK+0.006, z);
  }
  // flush access plates with bolts along the centre walkway
  for(let k=0;k<10;k++){
    const x = 43 - k*4.0 - 2.0;
    add(box(1.0, 0.05, 0.8, 0.02), casing2, x, DECK+0.04, 0);
    for(const [bx,bz] of [[-0.4,0.3],[0.4,0.3],[-0.4,-0.3],[0.4,-0.3]]) add(cyl(0.04,0.04,0.04,6), mats.steel, x+bx, DECK+0.08, bz);
  }
  // circumferential hull weld seams on the underwater body
  for(const sd of [1,-1]) for(let x = 46; x > -46; x -= 11.5) for(const y of [2.6, 5.0, 7.4, 9.6]) onHull(new THREE.BoxGeometry(0.08, 2.2, 0.03), anti2, x, y, sd, 0.0);
  // lowest row of free-flood slots just below the waterline
  for(const sd of [1,-1]) for(let x = 48.9; x > -45; x -= 1.55) onHull(new THREE.BoxGeometry(0.6, 0.2, 0.08), recess, x, 10.55, sd, 0.0);
  // towing eye and bow fairlead
  add(box(0.8, 0.5, 0.4, 0.06), mats.steel, 63.4, topY(63.4, 0)+0.1, 0);
  const te = add(new THREE.TorusGeometry(0.3, 0.07, 4, 10), mats.steel, 63.4, topY(63.4,0)+0.55, 0);
  // deck lights on short posts by the sail
  for(const sd of [1,-1]){ add(cyl(0.05,0.05,0.5,6), mats.steel, -1.6, DECK+0.25, sd*5.6); add(box(0.25,0.2,0.25,0.03), mats.lamp, -1.6, DECK+0.58, sd*5.6); }

  // ---------- stern: shaft bossings, shrouded 7-blade screws, cruciform tail ----------
  const PX = -78.0, PY = 6.0, PZ = 6.8;
  // horizontal stern planes (fixed stabiliser + movable planes)
  plate([[-79.4,-10.8],[-79.4,10.8],[-83.6,10.8],[-83.6,-10.8]], PY-0.22, PY+0.22, casing, undefined, 0.06).name = 'stern-planes';
  for(const sd of [1,-1]){
    plate([[-83.4, sd*0.9],[-83.4, sd*10.6],[-86.9, sd*10.0],[-86.9, sd*0.9]], PY-0.17, PY+0.17, casing, undefined, 0.05);
    add(box(4.6, 1.3, 0.35, 0.06), casing, -81.5, PY, sd*10.9);   // plane end plates / shroud tie
  }
  // vertical rudder: tall upper fin (breaks the surface) and lower fin
  extrude([[-67.5,9.4],[-79.4,17.0],[-87.4,17.0],[-86.9,6.0],[-82,6.0]], 1.0, casing, 0).name = 'upper-rudder';
  extrude([[-72,3.6],[-80,0.7],[-86.9,0.7],[-86.9,6.0],[-80,5.8]], 0.9, casing, 0).name = 'lower-rudder';
  for(const y of [11.0, 14.5]) add(new THREE.BoxGeometry(0.04, 0.05, 1.04), recess, -84.5, y, 0);  // rudder hinge lines
  // towed-array dispenser pod on top of the upper rudder
  const pod = add(cyl(0.8,0.8,8.0,10), casing, -83.4, 17.5, 0); pod.rotation.z = Math.PI/2; pod.name = 'towed-array-pod';
  const podN = add(cyl(0.12,0.8,1.6,10), casing, -78.6, 17.5, 0); podN.rotation.z = -Math.PI/2;
  add(cyl(0.45,0.45,0.2,10), recess, -87.45, 17.5, 0).rotation.z = Math.PI/2;
  // team stripe on both faces of the upper rudder
  for(const sd of [1,-1]) add(new THREE.BoxGeometry(5.5, 0.7, 0.06), mats.team, -83.8, 15.6, sd*0.52);
  for(const sd of [1,-1]){
    const z = sd*PZ;
    const boss = add(cyl(1.45, 0.62, 12.5, 10), casing, -68.8, PY, z); boss.rotation.z = -Math.PI/2; boss.name = 'shaft-bossing';
    const sh = add(cyl(0.36,0.36,3.0,8), mats.steel, -76.2, PY, z); sh.rotation.z = Math.PI/2;
    // shaft bracket (A-frame) from hull to bossing end
    // hub + cone
    const hub = add(cyl(0.62,0.62,1.2,10), bronze, PX, PY, z); hub.rotation.z = Math.PI/2;
    const cone = add(cyl(0.62,0.12,0.75,10), bronze, PX-0.95, PY, z); cone.rotation.z = Math.PI/2;
    // seven skewed blades
    const bShape = new THREE.Shape();
    bShape.moveTo(-0.55, 0.45); bShape.quadraticCurveTo(-0.85, 1.6, -0.25, 2.55); bShape.quadraticCurveTo(0.25, 2.75, 0.45, 2.3);
    bShape.quadraticCurveTo(0.65, 1.3, 0.45, 0.45); bShape.lineTo(-0.55, 0.45);
    const bGeo = new THREE.ExtrudeGeometry(bShape, {depth:0.12, bevelEnabled:false}); bGeo.translate(0,0,-0.06);
    for(let k=0;k<7;k++){
      const g = group(PX, PY, z); g.rotation.x = k/7*Math.PI*2 + (sd>0?0:0.2);
      const b = add(bGeo, bronze, 0, 0, 0, g); b.rotation.y = sd*(Math.PI/2 - 0.55); b.name = 'prop-blade';
    }
    // shroud / collar (foil-section ring)
    const prof = [[2.98,-1.6],[3.2,-1.35],[3.32,-0.3],[3.28,0.8],[3.14,1.6],[3.0,1.6],[2.95,0.4],[2.95,-1.3]].map(([r,y]) => new THREE.Vector2(r,y));
    const shr = add(new THREE.LatheGeometry(prof, 14), casing, PX-0.2, PY, z); shr.rotation.z = -Math.PI/2; shr.name = 'prop-shroud';
    // stator struts linking the shroud to the shaft bearing
    for(let k=0;k<4;k++){
      const g = group(-76.95, PY, z); g.rotation.x = k*Math.PI/2 + Math.PI/4;
      add(box(0.5, 2.7, 0.12, 0.03), casing, 0, 1.65, 0, g);
    }
    add(cyl(0.48,0.48,0.6,10), mats.steel, -76.95, PY, z).rotation.z = Math.PI/2;
  }
}});
