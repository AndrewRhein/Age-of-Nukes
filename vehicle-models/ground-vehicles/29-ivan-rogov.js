registerVehicle({ id:'ivan-rogov', nation:'Russia', name:'Ivan Rogov', role:'Amphibious assault ship (Project 23900)', naval:true, draft:7.5, build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const PI = Math.PI;

  // ---------------- materials ----------------
  const DS = {side: THREE.DoubleSide};
  const hullG  = paint(0x838a8f, DS);
  const supG   = paint(0x8b9296);
  const greyM  = paint(0x838a8f);
  const deckM  = paint(0x4f5654);
  const liftM  = paint(0x5b6260);
  const antif  = paint(0x7d3127, DS);
  const antifS = paint(0x7d3127);
  const boot   = M(0x1c1d1e, DS);
  const white  = M(0xe0e0d8);
  const yellow = M(0xd4ab2e);
  const recess = M(0x25292b);
  const seam   = M(0x6c7377);
  const darkG  = M(0x3b4144);
  const ka52M  = paint(0x5f676b);
  const ka27M  = paint(0x7a8892);
  const bladeM = M(0x2a2c2d);
  const tracM  = paint(0xc9a43a);
  const raftM  = M(0xd9d6cc);
  const bronze = M(0x9a7a45, {metalness:0.3, roughness:0.6});
  const glass  = mats.glass, steel = mats.steel, dark = mats.dark, rubber = mats.rubber, lamp = mats.lamp, red = mats.red;

  // ---------------- hull form ----------------
  const WL = 7.5, D = 25, DECK = 26;
  const stemX = y => 92 + 16*Math.pow(Math.max(0, Math.min(D, y))/D, 0.7);
  function keel(x){
    if(x > 92) return D*Math.pow(Math.min(1, (x-92)/16), 1/0.7);
    if(x < -55){ const u = Math.min(1, (-55-x)/53); return 7.0*Math.pow(u, 1.4); }
    return 0;
  }
  function hw(x, y){
    let b;
    if(y <= WL){ const t = Math.max(0, y)/WL; b = 16*(1 - 0.6*Math.pow(1-t, 3)); }
    else b = 16 + 1.5*Math.pow(Math.min(1, (y-WL)/(D-WL)), 1.3);
    if(x > 18){
      const sx = stemX(y); if(x >= sx) return 0;
      const p = 1.6 + 3.5*Math.pow(Math.min(1, y/D), 2);
      const f = 1 - Math.pow((x-18)/(sx-18), p);
      b *= Math.pow(Math.max(0, f), 0.75);
    }
    if(x < -55){ const u = Math.min(1, (-55-x)/53); b *= (1 - u*u*0.45*(1 - Math.min(1, y/D)))*(1 - 0.03*u*u); }
    return b;
  }
  const dhdx = (x,y) => (hw(x+0.4,y) - hw(x-0.4,y))/0.8;
  const dhdy = (x,y) => (hw(x,y+0.4) - hw(x,y-0.4))/0.8;

  function loft(y0, y1, mat){
    const xs = []; for(let x=-108; x<90; x+=2) xs.push(x); for(let x=90; x<=108.01; x+=0.75) xs.push(x);
    const ny = 16, rings = [];
    for(const x of xs){
      const lo = Math.max(y0, keel(x)), hi = y1, ring = [];
      if(lo >= hi - 1e-3){ for(let k=0;k<2*(ny+1);k++) ring.push([x, hi, 0]); }
      else {
        const st = []; for(let j=0;j<=ny;j++){ const y = lo + (hi-lo)*j/ny; st.push([x, y, hw(x,y)]); }
        st.forEach(p => ring.push(p)); for(let j=ny;j>=0;j--) ring.push([x, st[j][1], -st[j][2]]);
      }
      rings.push(ring);
    }
    const pos = [], n = rings[0].length;
    for(let i=0;i<rings.length-1;i++) for(let k=0;k<n;k++){
      const a = rings[i][k], b = rings[i][(k+1)%n], c = rings[i+1][(k+1)%n], d = rings[i+1][k];
      pos.push(...a,...b,...c, ...a,...c,...d);
    }
    const r0 = rings[0]; let cy = 0, cz = 0; r0.forEach(p => { cy += p[1]; cz += p[2]; }); cy /= n; cz /= n;
    for(let k=0;k<n;k++){ const a = r0[k], b = r0[(k+1)%n]; pos.push(a[0],cy,cz, ...b, ...a); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.3, pos[i+1]*0.3 + pos[i+2]*0.3);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = add(g, mat); m.name = 'hull';
    return m;
  }
  loft(0, 6.9, antif);
  loft(6.9, 8.1, boot);
  loft(8.1, D, hullG);

  // bulbous bow
  { const b = add(new THREE.SphereGeometry(1, 10, 7), antifS, 97.5, 3.0, 0); b.scale.set(7.2, 2.6, 2.3); }
  // forefoot sonar fairing under the bulb
  add(box(10, 1.2, 1.4, 0.3), antifS, 92, 0.6, 0);

  // helper: put a mesh flat against the hull side
  function onSide(geo, mat, x, y, s, out=0, parent){
    const z = hw(x,y);
    const m = add(geo, mat, x, y, s*(z+out), parent);
    m.rotation.order = 'YXZ';
    m.rotation.y = -s*Math.atan(dhdx(x,y));
    m.rotation.x = s*Math.atan(dhdy(x,y));
    return m;
  }
  function sideGroup(x, y, s, out=0){
    const z = hw(x,y);
    const g = group(x, y, s*(z+out));
    g.rotation.order = 'YXZ';
    g.rotation.y = (s>0 ? 0 : PI) - s*Math.atan(dhdx(x,y));
    g.rotation.x = Math.atan(dhdy(x,y));
    return g;
  }
  // seven-segment digits (in a group's local x/y plane, thickness along local z)
  const SEGS = {0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
  function digit(n, g, ox, H, W, T, mat){
    const s = H*0.15;
    const P = {a:[0,H/2-s/2,W,s], d:[0,-H/2+s/2,W,s], g:[0,0,W,s],
      f:[-W/2+s/2,H/4,s,H/2], b:[W/2-s/2,H/4,s,H/2], e:[-W/2+s/2,-H/4,s,H/2], c:[W/2-s/2,-H/4,s,H/2]};
    for(const k of SEGS[n]){ const [cx,cy,w,h] = P[k]; add(box(w,h,T,0.01), mat, ox+cx, cy, 0, g); }
  }

  // ---------------- flare under the flight deck + flight deck ----------------
  const deckOut = [[-108,-19],[-108,19],[92,19],[104,15],[109,8],[109,-8],[104,-15],[92,-19]];
  const fas = plate(deckOut, 24.0, 25.8, greyM, undefined, 0.15); fas.name = 'deck-fascia';
  plate([[-107.8,-18.75],[-107.8,18.75],[91.9,18.75],[103.7,14.8],[108.75,7.9],[108.75,-7.9],[103.7,-14.8],[91.9,-18.75]], 25.6, DECK, deckM, undefined, 0.05);
  // flared knuckle between hull and deck edge (three convex pieces)
  const KB = 21;
  frustum([[-108,-hw(-108,KB)],[-70,-hw(-70,KB)],[-70,hw(-70,KB)],[-108,hw(-108,KB)]],
          [[-108,-19],[-70,-19],[-70,19],[-108,19]], KB, 24.05, greyM);
  frustum([[-70.5,-hw(-70.5,KB)],[70.5,-hw(70.5,KB)],[70.5,hw(70.5,KB)],[-70.5,hw(-70.5,KB)]],
          [[-70.5,-19],[70.5,-19],[70.5,19],[-70.5,19]], KB, 24.05, greyM);
  { const sx = stemX(KB) - 0.6, xs = [70, 84, 94, 100, sx];
    const bot = [], top = [[70,-19],[92,-19],[104,-15],[109,-8],[109,8],[104,15],[92,19],[70,19]];
    xs.forEach(x => bot.push([x, -Math.max(0.5, hw(x,KB))]));
    const b2 = [bot[0], bot[1], bot[2], bot[3], [sx, 0.5], [bot[3][0], -bot[3][1]], [bot[2][0], -bot[2][1]], [bot[1][0], -bot[1][1]]];
    b2.splice(4, 0); // keep 8 points
    const b8 = [bot[0], bot[1], bot[2], [sx,-0.5], [sx,0.5], [bot[2][0],-bot[2][1]], [bot[1][0],-bot[1][1]], [bot[0][0],-bot[0][1]]];
    frustum(b8, top, KB, 24.05, greyM);
  }
  // knuckle seam line (darker strip where flare meets hull)
  [-1,1].forEach(s => { for(let x=-104; x<88; x+=12){ onSide(box(11.6,0.18,0.12,0.02), seam, x+5.8, KB-0.1, s, 0.02); } });

  // ---------------- flight deck markings ----------------
  const spots = [-76, -48, -20, 8, 36, 64], SZ = -5;
  const onDeck = (w, d, mat, x, z, ry=0) => { const m = add(box(w, 0.06, d, 0.01), mat, x, DECK+0.0, z); m.rotation.y = ry; return m; };
  spots.forEach((sx, i) => {
    const R = 4.6, N = 20;
    for(let k=0;k<N;k++){ const a = k/N*2*PI; onDeck(2*R*Math.sin(PI/N)*1.05, 0.32, white, sx + R*Math.cos(a), SZ + R*Math.sin(a), -a + PI/2); }
    onDeck(0.3, 18.4 - (-SZ) - R - 0.2, white, sx, -18.3 + (18.4 - (-SZ) - R - 0.2)/2);   // lineup line from port deck edge
    onDeck(1.4, 0.3, white, sx + R + 1.4, SZ);  // nose tick
    const g = group(sx - 0.2, DECK, SZ); g.rotation.set(-PI/2, 0, -PI/2);
    digit(i+1, g, 0, 2.8, 1.6, 0.06, white);
  });
  // dashed run line through the spots
  for(let x=-104; x<104; x+=7){ if(spots.some(s => Math.abs(s-x) < 6)) continue; onDeck(3.5, 0.3, white, x, SZ); }
  // deck edge lines
  [-1,1].forEach(s => { for(let x=-103; x<86; x+=11) onDeck(9, 0.3, white, x, s*18.0); });
  // yellow foul line inboard of the island
  for(let x=-34; x<32; x+=5) onDeck(3.2, 0.35, yellow, x, 10.3);
  // bow & stern deck-end bars
  onDeck(0.4, 14, white, 107.2, 0);
  onDeck(0.4, 30, white, -106.6, 0);
  // aircraft lifts: aft centreline and starboard forward
  function lift(x0, x1, z0, z1){
    const cx = (x0+x1)/2, cz = (z0+z1)/2, w = x1-x0, d = z1-z0;
    add(box(w, 0.06, d, 0.01), liftM, cx, DECK, cz);
    add(box(w, 0.08, 0.25, 0.01), darkG, cx, DECK, z0); add(box(w, 0.08, 0.25, 0.01), darkG, cx, DECK, z1);
    add(box(0.25, 0.08, d, 0.01), darkG, x0, DECK, cz); add(box(0.25, 0.08, d, 0.01), darkG, x1, DECK, cz);
    for(let k=0;k<Math.floor(w/1.6);k++){ const m = add(box(0.9, 0.09, 0.3, 0.01), yellow, x0 + 0.8 + k*1.6, DECK, z0 + 0.45); m.rotation.y = 0.6; const m2 = add(box(0.9, 0.09, 0.3, 0.01), yellow, x0 + 0.8 + k*1.6, DECK, z1 - 0.45); m2.rotation.y = 0.6; }
  }
  lift(-104, -90, -7, 7);
  lift(33, 48, 2.5, 10.5);
  // tie-down points (grid of small recessed fittings)
  for(let x=-100; x<=96; x+=6) for(let z=-15; z<=15; z+=6){
    if(x > -36 && x < 32 && z > 9) continue;
    if(x > -106 && x < -88 && Math.abs(z) < 8) continue;
    if(x > 31 && x < 50 && z > 1 && z < 12) continue;
    add(box(0.45, 0.05, 0.45, 0.01), darkG, x, DECK, z);
  }

  // ---------------- catwalks with railings along both deck edges ----------------
  const cwSkip = { '-1': [[-101,-89],[79,91]], '1': [] };
  [-1,1].forEach(s => {
    const skip = cwSkip[String(s)];
    for(let x=-106; x<90; x+=10){
      const xm = x + 5;
      if(skip.some(([a,b]) => xm > a-5 && xm < b+5)) continue;
      add(box(10, 0.2, 1.4, 0.03), greyM, xm, 23.9, s*19.7);
      add(box(10, 0.08, 0.08, 0.01), steel, xm, 25.1, s*20.35);
      add(box(10, 0.06, 0.06, 0.01), steel, xm, 24.6, s*20.35);
      for(let k=0;k<7;k++) add(box(0.09, 1.1, 0.09, 0.01), steel, x + 0.7 + k*1.43, 24.55, s*20.35);
      for(const bx of [x+2.5, x+7.5]){
        const z0 = 20.3, y0 = 23.8, y1 = 23.0, z1 = 19 + (hw(bx,KB)-19)*(24.05-y1)/(24.05-KB);
        const L = Math.hypot(z0-z1, y0-y1);
        const br = add(box(0.18, L+0.2, 0.18, 0.02), greyM, bx, (y0+y1)/2, s*(z0+z1)/2);
        br.rotation.x = s*Math.atan2(z0-z1, y0-y1)*-1;
      }
    }
  });
  // whip antennas hinged on the catwalks
  [-1,1].forEach(s => [-84, -40, 15, 58, 84].forEach(x => {
    if(s<0 && x > 78) x = 74;
    add(box(0.6, 0.5, 0.6, 0.05), darkG, x, 24.25, s*20.7);
    const L = 9, a = 0.22;
    const w = add(cyl(0.04, 0.09, L, 6), dark, x, 24.5 + Math.cos(a)*L/2, s*(20.7 + Math.sin(a)*L/2));
    w.rotation.x = s*a;
  }));
  // life-raft canister racks on the catwalks
  [-1,1].forEach(s => [-78, -52, -24, 4, 30, 68].forEach(x => {
    add(box(6.2, 0.25, 0.95, 0.03), steel, x, 24.12, s*19.8);
    for(let r=0;r<2;r++) for(let k=0;k<4;k++){
      const c = add(cyl(0.34, 0.34, 1.35, 8), raftM, x - 2.25 + k*1.5, 24.6 + r*0.68, s*19.8);
      c.rotation.z = PI/2;
    }
  }));
  // fire-hose stations on the catwalks
  [-1,1].forEach(s => { for(let x=-96; x<88; x+=16){ if(s<0 && ((x>-102&&x<-88)||(x>78&&x<92))) continue; add(box(0.8, 0.9, 0.5, 0.05), red, x, 24.45, s*19.3); } });

  // ---------------- hull side details ----------------
  const recesses = [-15, 22];
  const doorsX = [-86, -72, -36, 4, 44, 64];
  const avoid = (x, y) => {
    if(recesses.some(r => Math.abs(x-r) < 6) && y > 13.3) return true;
    if(Math.abs(x+55) < 8 && y < 16) return true;                 // vehicle side door
    if(doorsX.some(d => Math.abs(x-d) < 1.4) && y > 14.5) return true;
    if(x > 74 && x < 88 && y > 14.5) return true;                  // pennant number
    return false;
  };
  [-1,1].forEach(s => {
    // portholes, four rows
    [[11.2, -98, 88], [12.9, -98, 90], [16.6, -100, 92], [18.2, -100, 92]].forEach(([y, xa, xb]) => {
      for(let x=xa; x<=xb; x+=2.6){ if(avoid(x, y)) continue; if(hw(x,y) < 3) continue; onSide(box(0.55, 0.5, 0.16, 0.02), recess, x, y, s, 0.0); }
    });
    // watertight doors with frames
    doorsX.forEach(x => { onSide(box(1.5, 2.6, 0.14, 0.03), seam, x, 16.2, s, 0.02); onSide(box(1.05, 2.2, 0.2, 0.03), darkG, x, 16.1, s, 0.04); });
    // vertical plating seams
    for(let x=-94; x<=86; x+=6.15){ if(recesses.some(r => Math.abs(x-r) < 6)) continue; for(const [y, h] of [[10.2, 3.6],[14.4, 4.6],[18.6, 3.6]]) onSide(box(0.12, h, 0.08, 0.01), seam, x, y, s, 0.01); }
    // horizontal strake seams
    for(const y of [9.6, 14.8]) for(let x=-100; x<92; x+=8){ if(avoid(x+4, y) || avoid(x, y)) continue; if(hw(x+4,y) < 4) continue; onSide(box(7.6, 0.1, 0.08, 0.01), seam, x+4, y, s, 0.01); }
    // ventilation louvres
    [-92, -66, -28, 12, 52, 72].forEach(x => {
      onSide(box(2.4, 1.6, 0.14, 0.02), seam, x, 20.2 - 2.0, s, 0.02);
      for(let k=0;k<4;k++) onSide(box(2.2, 0.12, 0.22, 0.01), darkG, x, 17.7 + k*0.33, s, 0.04);
    });
    // team-colour band along the sheer line, under the deck edge flare
    for(let x=-104; x<98; x+=7.5){ const L = x > 70 ? 4.5 : 6.2; const xm = x + L/2; if(hw(xm,20) < 3) continue; onSide(box(L, 1.2, 0.14, 0.02), team, xm, 20.0, s, 0.03); }
    // draft marks at bow and stern
    for(let y=1; y<=9; y++) onSide(box(0.7, 0.22, 0.1, 0.01), white, 86, y, s, 0.02);
    for(let y=5; y<=9; y++) onSide(box(0.7, 0.22, 0.1, 0.01), white, -101, y, s, 0.02);
    // bilge keel
    const bk = add(box(56, 0.3, 1.1, 0.05), antifS, -12, 1.5, s*(hw(-12,1.5)+0.25)); bk.rotation.x = s*0.75;
    // vehicle side door (hinged ramp, closed)
    onSide(box(13, 6.4, 0.2, 0.05), seam, -55, 11.8, s, 0.03);
    onSide(box(12.2, 5.8, 0.25, 0.05), greyM, -55, 11.8, s, 0.07);
    for(let k=0;k<5;k++) onSide(box(0.25, 5.4, 0.35, 0.02), darkG, -60 + k*2.5, 11.8, s, 0.12);
    for(let k=0;k<3;k++){ const h = onSide(cyl(0.3, 0.3, 2.2, 8), steel, -59.5 + k*4.5, 8.9, s, 0.2); h.rotation.z = PI/2; }
    // boats in hull recesses with davits
    recesses.forEach(rx => {
      onSide(box(10, 4.8, 0.3, 0.02), recess, rx, 16.0, s, 0.0);
      onSide(box(10.6, 0.35, 0.6, 0.03), greyM, rx, 18.6, s, 0.1);
      onSide(box(10.6, 0.35, 0.6, 0.03), greyM, rx, 13.4, s, 0.1);
      onSide(box(0.35, 5.5, 0.6, 0.03), greyM, rx - 5.2, 16.0, s, 0.1);
      onSide(box(0.35, 5.5, 0.6, 0.03), greyM, rx + 5.2, 16.0, s, 0.1);
      const bz = s*(hw(rx,16) + 0.55);
      const bg = group(rx, 14.6, bz);
      bg.rotation.y = -s*Math.atan(dhdx(rx,16));
      extrude([[-4,0.9],[3.2,0.9],[4.1,1.6],[4.1,1.75],[-4,1.75]], 2.4, white, 0, bg, 0.12);
      extrude([[-4,0.0],[3.0,0.0],[4.1,1.0],[-4,1.0]], 2.2, M(0xc8642a), 0, bg, 0.12);
      add(box(2.8, 1.1, 1.8, 0.1), white, -0.6, 2.25, 0, bg);
      add(box(2.4, 0.4, 1.86, 0.02), glass, -0.4, 2.45, 0, bg);
      add(box(0.6, 0.5, 0.6, 0.05), darkG, -3.3, 2.0, 0, bg);
      [-2.6, 2.6].forEach(dx => {
        add(box(0.3, 0.3, 1.6, 0.02), steel, dx, 4.0, s*-0.15, bg);   // davit arm out of the recess top
        add(box(0.08, 1.9, 0.08, 0.01), dark, dx, 2.75, 0, bg);       // fall wire
      });
    });
    // fairlead chocks near the bow and stern
    [-96, -88, 72, 80].forEach(x => onSide(box(1.2, 0.6, 0.4, 0.08), steel, x, 22.1, s, 0.1));
  });
  // pennant numbers on both bows
  [-1,1].forEach(s => {
    const g = sideGroup(80, 16.8, s, 0.0);
    [4, 0, 1].forEach((d, i) => digit(d, g, -2.4 + i*2.4, 3.6, 1.8, 0.16, white));
  });
  // anchors in hawse pipes
  [-1,1].forEach(s => {
    const x = 95, y = 17.5;
    const hp = onSide(cyl(0.9, 1.15, 0.7, 10), darkG, x, y, s, 0.1); hp.rotation.x += PI/2;
    onSide(box(0.45, 2.6, 0.45, 0.05), steel, x, y - 1.3, s, 0.35);
    onSide(box(2.2, 0.55, 0.55, 0.08), steel, x, y - 2.55, s, 0.4);
    onSide(box(0.7, 0.7, 0.6, 0.08), steel, x, y - 2.3, s, 0.42);
  });
  // stern anchor
  add(cyl(0.8, 0.9, 0.6, 10), darkG, -108.2, 10.0, 11.5).rotation.z = PI/2;

  // ---------------- stern: well-deck gate ----------------
  add(box(0.5, 11.6, 16, 0.08), seam, -108.15, 14.2, 0);
  add(box(0.5, 10.8, 15, 0.1), greyM, -108.4, 14.2, 0);
  for(let k=0;k<5;k++) add(box(0.35, 0.35, 14.6, 0.03), darkG, -108.7, 9.6 + k*2.3, 0);
  for(let k=0;k<4;k++) add(box(0.4, 10.6, 0.35, 0.03), darkG, -108.75, 14.2, -5.4 + k*3.6);
  for(let k=0;k<4;k++) add(cyl(0.35, 0.35, 2.6, 8), steel, -108.6, 8.9, -5.4 + k*3.6).rotation.x = PI/2;
  [-1,1].forEach(s => {
    add(box(0.6, 12.4, 0.5, 0.05), darkG, -108.3, 14.2, s*8.1);
    // stern doors, windows, lights, mooring fairleads
    add(box(0.25, 2.2, 1.1, 0.03), darkG, -108.15, 22.0, s*11.5);
    for(let k=0;k<3;k++) add(box(0.2, 0.6, 0.9, 0.02), recess, -108.1, 22.4, s*(2 + k*2.2));
    add(box(0.3, 0.45, 0.45, 0.03), lamp, -108.2, 23.4, s*14.5);
    add(box(1.4, 0.7, 0.5, 0.08), steel, -108.2, 21.0, s*13.6);
  });

  // ---------------- underwater: shafts, brackets, propellers, rudders ----------------
  [-1,1].forEach(s => {
    const z = s*7.2, py = 2.2, px = -93;
    const sh = add(cyl(0.32, 0.32, 24, 8), steel, px + 12.5, py, z); sh.rotation.z = PI/2;
    add(cyl(0.7, 0.55, 5, 8), antifS, -72, py + 0.2, z).rotation.z = PI/2;           // shaft boss
    // A-bracket
    [[0, 1], [s*-1.6, 1]].forEach(([dz]) => {
      const yk = keel(-86) + 0.6, L = Math.hypot(yk - py, dz);
      const st = add(box(0.5, L + 0.4, 0.3, 0.05), antifS, -86, (py+yk)/2, z + dz/2); st.rotation.x = -Math.atan2(dz, yk - py);
    });
    add(cyl(0.55, 0.55, 1.6, 8), antifS, -86, py, z).rotation.z = PI/2;
    // propeller
    const hub = add(cyl(0.55, 0.7, 1.4, 10), bronze, px, py, z); hub.rotation.z = PI/2;
    add(new THREE.ConeGeometry(0.55, 1.0, 10), bronze, px - 1.2, py, z).rotation.z = PI/2;
    for(let k=0;k<5;k++){
      const pg = group(px, py, z); pg.rotation.x = k*2*PI/5 + s*0.3;
      const bl = add(box(0.9, 1.9, 0.12, 0.04), bronze, 0, 1.2, 0, pg); bl.rotation.y = 0.5*s;
    }
    // rudder with stock
    add(box(4.2, 4.4, 0.6, 0.15), antifS, -99.5, 3.6, z);
    add(cyl(0.3, 0.3, 2.2, 8), steel, -99.2, 6.3, z);
  });
  // skeg / docking keel strip
  add(box(110, 0.4, 1.0, 0.05), antifS, -5, 0.2, 0);

  // ---------------- sponsons: 100 mm gun (port bow) and Pantsir-M (port quarter) ----------------
  function sponson(x0, x1){
    const cx = (x0+x1)/2;
    plate([[x0,-18.9],[x1,-18.9],[x1-1.5,-23.6],[x0+1.5,-23.6]], 22.6, 23.4, greyM, undefined, 0.08);
    // braces to hull
    for(const bx of [x0+2, cx, x1-2]){
      const z1 = hw(bx, 20.2), L = Math.hypot(23.0 - z1, 22.6 - 18.4);
      const b = add(box(0.4, L + 0.3, 0.4, 0.04), greyM, bx, (22.6+18.4)/2, -(23.0 + z1)/2);
      b.rotation.x = Math.atan2(23.0 - z1, 22.6 - 18.4);
    }
    // railing
    for(let x=x0+1.6; x<=x1-1.6; x+=1.8) add(box(0.09, 1.1, 0.09, 0.01), steel, x, 23.95, -23.45);
    add(box(x1-x0-3, 0.08, 0.08, 0.01), steel, cx, 24.5, -23.45);
    [x0+0.85, x1-0.85].forEach((xx, i) => {
      for(let k=0;k<3;k++) add(box(0.09, 1.1, 0.09, 0.01), steel, xx + (i? -1:1)*k*0.25, 23.95, -19.5 - k*1.5);
      const r = add(box(0.08, 0.08, 4.8, 0.01), steel, xx + (i?-0.3:0.3), 24.5, -21.2); r.rotation.y = (i?-1:1)*0.31;
    });
  }
  sponson(79, 91);
  sponson(-101, -89);

  // A-190 100 mm gun
  { const g = group(85, 23.4, -21.3);
    add(cyl(2.0, 2.2, 0.6, 10), greyM, 0, 0.3, 0, g);
    frustum([[-2.4,-1.7],[1.4,-1.7],[2.6,-0.8],[2.6,0.8],[1.4,1.7],[-2.4,1.7]],
            [[-2.0,-1.1],[0.8,-1.1],[1.8,-0.5],[1.8,0.5],[0.8,1.1],[-2.0,1.1]], 0.6, 2.6, supG, g);
    const br = add(cyl(0.12, 0.17, 6.2, 8), steel, 2.0 + 3.0, 1.45, 0, g); br.rotation.z = PI/2;
    add(cyl(0.2, 0.2, 0.6, 8), steel, 8.1, 1.45, 0, g).rotation.z = PI/2;
    add(box(0.6, 0.8, 0.9, 0.06), darkG, 2.3, 1.45, 0, g);
    add(box(0.7, 0.4, 0.5, 0.06), darkG, -0.6, 2.75, 0.5, g);
    add(cyl(0.05, 0.05, 1.2, 6), dark, -1.4, 3.2, -0.6, g);
  }

  function pantsir(x, y, z, rot=0){
    const g = group(x, y, z); g.rotation.y = rot;
    add(cyl(1.7, 1.9, 0.8, 10), greyM, 0, 0.4, 0, g);
    add(box(3.2, 1.6, 2.4, 0.15), supG, 0, 1.6, 0, g);
    add(box(1.3, 1.2, 1.5, 0.12), supG, 0.2, 3.0, 0, g);
    add(box(0.15, 1.0, 1.2, 0.02), darkG, 0.9, 3.0, 0, g);
    add(box(0.25, 1.5, 1.9, 0.05), supG, -0.8, 3.15, 0, g);
    add(box(0.05, 1.2, 1.6, 0.01), darkG, -0.95, 3.15, 0, g);
    [-1,1].forEach(sd => {
      add(box(1.8, 0.9, 0.7, 0.08), greyM, 0.3, 1.9, sd*1.5, g);
      for(let k=0;k<3;k++){ const b = add(cyl(0.08, 0.08, 2.4, 6), steel, 2.1, 1.75 + (k%2)*0.22, sd*(1.38 + k*0.14), g); b.rotation.z = PI/2; }
      add(box(2.4, 0.9, 0.7, 0.06), greyM, -0.2, 2.35, sd*2.15, g);
      for(let k=0;k<4;k++) add(cyl(0.16, 0.16, 0.1, 8), darkG, 1.02, 2.12 + (k>>1)*0.42, sd*(2.0 + (k&1)*0.32), g).rotation.z = PI/2;
    });
  }
  pantsir(-95, 23.4, -21.3, PI);

  // ---------------- island superstructure ----------------
  plate([[-34,11.2],[24,11.2],[30,12.8],[30,18.7],[-34,18.7]], DECK-0.1, 33, supG, undefined, 0.12).name = 'island';
  frustum([[-24,11.8],[19,11.8],[22.5,13.0],[22.5,18.2],[-24,18.2]],
          [[-23.6,12.2],[18.6,12.2],[22.0,13.3],[22.0,17.8],[-23.6,17.8]], 32.95, 38, supG);
  // bridge, windows raked forward
  frustum([[-8,12.2],[19,12.2],[21.5,13.4],[21.5,17.6],[-8,17.6]],
          [[-8,11.8],[20.5,11.8],[23.5,13.0],[23.5,18.0],[-8,18.0]], 37.95, 41.5, supG);
  add(box(32, 0.4, 6.6, 0.08), greyM, 7.6, 41.6, 14.9);  // bridge roof
  { const th = -Math.atan(2/3.5);
    for(let k=0;k<5;k++){ const w = add(box(0.15, 1.3, 0.78, 0.02), glass, 22.55, 39.8, 13.7 + k*0.88); w.rotation.z = th; }
    [-1,1].forEach(s => { // chamfer windows
      const c = add(box(0.15, 1.3, 1.6, 0.02), glass, 21.05, 39.8, 14.9 + s*-2.4 + (s>0?4.8:0) - (s>0?2.4:0)); c.rotation.set(0, s*0.45, th);
    });
    for(let k=0;k<6;k++){ add(box(1.3, 1.1, 0.15, 0.02), glass, 18 - k*1.9, 39.8, 17.92); add(box(1.3, 1.1, 0.15, 0.02), glass, 18 - k*1.9, 39.8, 11.88); }
  }
  // integrated mast with four flat phased arrays
  frustum([[-2,12.4],[12,12.4],[12,17.4],[-2,17.4]], [[1.2,13.6],[8.8,13.6],[8.8,16.2],[1.2,16.2]], 41.5, 56, supG).name = 'mast';
  { const yP = 49.5, f = (yP-41.5)/14.5;
    const tf = Math.atan(3.2/14.5), ts = Math.atan(1.2/14.5);
    const pf = add(box(0.3, 4.4, 3.0, 0.05), darkG, 12 - 3.2*f + 0.08, yP, 14.9); pf.rotation.z = tf;
    const pr = add(box(0.3, 4.4, 3.0, 0.05), darkG, -2 + 3.2*f - 0.08, yP, 14.9); pr.rotation.z = -tf;
    const ps = add(box(4.2, 4.4, 0.3, 0.05), darkG, 5, yP, 17.4 - 1.2*f + 0.08); ps.rotation.x = -ts;
    const pp = add(box(4.2, 4.4, 0.3, 0.05), darkG, 5, yP, 12.4 + 1.2*f - 0.08); pp.rotation.x = ts;
    // smaller panels (fire control / IFF) above
    const yQ = 53.6, q = (yQ-41.5)/14.5;
    const qf = add(box(0.25, 1.6, 1.6, 0.04), darkG, 12 - 3.2*q + 0.06, yQ, 14.9); qf.rotation.z = tf;
    const qr = add(box(0.25, 1.6, 1.6, 0.04), darkG, -2 + 3.2*q - 0.06, yQ, 14.9); qr.rotation.z = -tf;
    const qs = add(box(1.6, 1.6, 0.25, 0.04), darkG, 5, yQ, 17.4 - 1.2*q + 0.06); qs.rotation.x = -ts;
    const qp = add(box(1.6, 1.6, 0.25, 0.04), darkG, 5, yQ, 12.4 + 1.2*q - 0.06); qp.rotation.x = ts;
    // louvred vents low on the mast sides
    for(let k=0;k<4;k++){
      const yv = 43 + k*0.5, fv = (yv-41.5)/14.5;
      const a = add(box(6, 0.14, 0.2, 0.01), darkG, 5, yv, 17.4 - 1.2*fv + 0.05); a.rotation.x = -ts;
      const b = add(box(6, 0.14, 0.2, 0.01), darkG, 5, yv, 12.4 + 1.2*fv - 0.05); b.rotation.x = ts;
    }
  }
  // mast top: platform, pole, yards, radars
  add(box(9, 0.5, 4.0, 0.08), greyM, 5, 56.2, 14.9);
  add(cyl(0.35, 0.55, 10.5, 8), greyM, 5, 61.6, 14.9);
  add(box(0.35, 0.35, 8, 0.03), greyM, 5, 62.2, 14.9);
  add(box(0.3, 0.3, 5.5, 0.03), greyM, 5, 64.6, 14.9);
  [-1,1].forEach(s => {
    add(cyl(0.04, 0.06, 2.6, 6), dark, 5, 63.5, 14.9 + s*3.8);
    add(cyl(0.04, 0.06, 1.8, 6), dark, 5, 65.5, 14.9 + s*2.6);
    add(box(0.5, 0.5, 0.5, 0.04), darkG, 5, 61.85, 14.9 + s*3.3);
  });
  add(cyl(0.45, 0.45, 1.0, 8), darkG, 5, 67.3, 14.9);
  add(box(0.7, 2.0, 5.6, 0.06), darkG, 5, 68.6, 14.9);
  add(cyl(0.05, 0.05, 2.5, 6), dark, 5, 70.4, 14.9);
  // nav radars on the mast platform
  [1.5, 8.5].forEach(x => { add(cyl(0.3, 0.35, 0.8, 8), darkG, x, 56.85, 14.9); add(box(0.4, 0.3, 3.4, 0.04), dark, x, 57.4, 14.9); });
  // radomes on bridge roof
  [[-5.4,13.4],[-5.4,16.5],[17,15]].forEach(([x,z]) => { add(cyl(0.5, 0.6, 1.4, 8), greyM, x, 42.4, z); add(new THREE.SphereGeometry(1.05, 10, 7), white, x, 43.9, z); });
  // searchlights & signal lamps on bridge roof
  [[20.5,12.6],[20.5,17.2]].forEach(([x,z]) => { add(cyl(0.15, 0.15, 0.6, 6), steel, x, 42.1, z); add(cyl(0.35, 0.35, 0.5, 8), lamp, x, 42.6, z).rotation.z = PI/2; });
  // optronic director on bridge roof
  add(cyl(0.4, 0.5, 1.0, 8), greyM, 14, 42.3, 13); add(box(0.9, 0.8, 0.9, 0.08), darkG, 14, 43.2, 13);
  // funnel with exhaust caps
  frustum([[-24,12.6],[-11,12.6],[-11,17.6],[-24,17.6]], [[-23,13.4],[-12.5,13.4],[-12.5,16.8],[-23,16.8]], 37.95, 45, supG).name = 'funnel';
  [-20.5, -15.2].forEach(x => {
    add(box(3.6, 0.6, 2.6, 0.08), darkG, x, 45.2, 15.1);
    for(let k=0;k<4;k++) add(box(3.4, 0.15, 0.12, 0.01), steel, x, 45.55, 14.1 + k*0.66);
  });
  [-1,1].forEach(s => { for(let k=0;k<5;k++){ const ts = Math.atan(0.8/7); const v = add(box(8, 0.16, 0.2, 0.01), darkG, -17.5, 39.2 + k*0.5, 15.1 + s*(2.5 - 0.8*(1.2+k*0.5)/7) + s*0.05); v.rotation.x = -s*ts; } });
  // ESM / comms equipment on roof between funnel and bridge
  add(box(2.2, 1.4, 2.2, 0.1), greyM, -9.5, 38.7, 14.9);
  add(cyl(0.12, 0.12, 3.5, 6), dark, -9.5, 41.1, 14.9);
  [[-10.3,13],[-10.3,16.8]].forEach(([x,z]) => { add(cyl(0.18, 0.18, 1.0, 6), steel, x, 38.5, z); add(cyl(0.45, 0.45, 0.9, 8), white, x, 39.4, z); });
  // windows in rows on A and B levels
  [-1,1].forEach(s => {
    const zA = s>0 ? 18.88 : 11.02, zB = s>0 ? 18.0 : 12.0;
    for(let x=-31; x<=22; x+=3){ if(s<0 && [-26,-8,9].some(d => Math.abs(x-d) < 1.6)) continue; add(box(1.4, 0.9, 0.12, 0.02), glass, x, 29.2, zA); }
    for(let x=-21; x<=17; x+=3.2) add(box(1.3, 0.8, 0.12, 0.02), glass, x, 35.5, zB);
    // team-colour band on both sides of the island
    for(let x=-33; x<28; x+=6.6) add(box(6.0, 1.2, 0.14, 0.02), team, x + 3, 31.6, zA);
    for(let x=-23; x<18; x+=6.8){ const b = add(box(6.2, 0.8, 0.14, 0.02), team, x + 3.1, 37.0, s*(zB - 14.9 - 0.33) + 14.9 + s*0.02); b.rotation.x = -s*Math.atan(0.4/5); }
  });
  // island doors on the deck side
  [-26, -8, 9].forEach(x => { add(box(1.6, 2.6, 0.12, 0.03), seam, x, DECK + 1.25, 11.02); add(box(1.1, 2.2, 0.18, 0.03), darkG, x, DECK + 1.1, 10.98); });
  // railings around the roof of level A
  [11.35, 18.55].forEach(z => {
    for(let x=-33.5; x<=24; x+=2) add(box(0.09, 1.1, 0.09, 0.01), steel, x, 33.55, z);
    add(box(57.5, 0.08, 0.08, 0.01), steel, -4.75, 34.1, z);
    add(box(57.5, 0.06, 0.06, 0.01), steel, -4.75, 33.6, z);
  });
  for(let z=12; z<=18; z+=1.5) add(box(0.09, 1.1, 0.09, 0.01), steel, -33.6, 33.55, z);
  add(box(0.08, 0.08, 7.2, 0.01), steel, -33.6, 34.1, 14.95);
  // railings on B roof around funnel / bridge gap
  [12.35, 17.65].forEach(z => { for(let x=-11; x<=-8; x+=1) add(box(0.09, 1.0, 0.09, 0.01), steel, x, 38.5, z); add(box(3.2, 0.08, 0.08, 0.01), steel, -9.5, 39.0, z); });
  // external ladder on aft face of island
  [13, 14].forEach(z => add(box(0.12, 7, 0.12, 0.01), steel, -34.2, DECK + 3.5, z));
  for(let k=0;k<12;k++) add(box(0.1, 0.08, 1.1, 0.01), steel, -34.2, DECK + 0.5 + k*0.55, 13.5);
  // inclined ladder A roof -> B roof aft
  { const l = add(box(0.9, 5.4, 0.12, 0.02), steel, -25.5, 35.5, 12.0); l.rotation.z = 0.35; }
  // flag yards / halyards on the funnel
  add(cyl(0.12, 0.15, 6, 6), greyM, -23.2, 47.5, 15.1);
  add(box(0.2, 0.2, 4, 0.02), greyM, -23.2, 49.5, 15.1);
  // Pantsir-M on the island, fore and aft
  pantsir(27, 33, 15.4, 0);
  pantsir(-29.5, 33, 15.0, PI);
  // small deck-level boxes against the island (fuel/fire stations)
  [-31, -18, 2, 18].forEach(x => { add(box(1.8, 1.4, 0.9, 0.08), greyM, x, DECK + 0.7, 10.75); add(box(0.5, 0.5, 0.1, 0.02), red, x, DECK + 0.9, 10.27); });

  // ---------------- helicopters ----------------
  function rotor(g, hx, y, R, folded, off){
    for(let k=0;k<3;k++){
      const a = folded ? PI + (k-1)*0.1 + off*0.4 : k*2*PI/3 + off;
      const pg = group(hx, y, 0, g); pg.rotation.y = a;
      add(box(R - 0.3, 0.07, 0.5, 0.02), bladeM, 0.3 + (R-0.3)/2, 0, 0, pg);
    }
  }
  function gearLeg(g, x, z, r, yTop, zTop){
    add(cyl(r, r, 0.22, 10), rubber, x, r, z, g).rotation.x = PI/2;
    const dy = yTop - r, dz = zTop - z, L = Math.hypot(dy, dz);
    const l = add(box(0.15, L + 0.1, 0.15, 0.02), steel, x, (r + yTop)/2, (z + zTop)/2, g);
    l.rotation.x = Math.atan2(dz, dy) * -1;
  }
  function ka52(x, z, folded, yaw=0){
    const g = group(x, DECK + 0.03, z); g.rotation.y = yaw;
    extrude([[6.6,1.45],[6.3,2.0],[5.0,2.55],[2.2,2.65],[1.0,3.55],[-1.6,3.6],[-3.6,3.15],[-4.4,2.55],[-4.4,1.75],[-2.2,1.15],[3.6,1.05],[5.9,1.15]], 1.7, ka52M, 0, g, 0.12);
    extrude([[5.0,2.45],[3.6,3.35],[1.2,3.5],[1.2,2.5]], 1.5, glass, 0, g, 0.08);
    extrude([[-4.2,2.45],[-4.2,3.25],[-10.6,3.2],[-10.6,2.8]], 0.7, ka52M, 0, g, 0.06);
    add(box(1.2, 0.12, 3.4, 0.03), ka52M, -10.0, 3.0, 0, g);
    [-1,1].forEach(s => {
      add(box(1.4, 1.7, 0.12, 0.03), ka52M, -10.1, 3.0, s*1.7, g);
      add(cyl(0.48, 0.48, 3.4, 8), ka52M, -1.1, 3.2, s*1.0, g).rotation.z = PI/2;
      const ex = add(box(0.7, 0.5, 0.5, 0.05), darkG, -3.05, 3.25, s*1.15, g); ex.rotation.y = -s*0.4;
      if(!folded){
        [1.3, 2.0].forEach((wz, i) => {
          add(box(0.5, 0.3, 0.12, 0.02), darkG, 0.4, 2.15, s*wz, g);
          if(i) add(cyl(0.25, 0.25, 1.9, 8), darkG, 0.4, 1.85, s*wz, g).rotation.z = PI/2;
          else add(box(1.8, 0.35, 0.35, 0.03), ka52M, 0.4, 1.85, s*wz, g);
        });
      } else {
        add(box(0.5, 0.3, 0.12, 0.02), darkG, 0.4, 2.15, s*1.2, g);
        add(box(1.8, 0.35, 0.35, 0.03), ka52M, 0.4, 1.85, s*1.2, g);
        add(box(1.3, 1.9, 0.14, 0.03), ka52M, 0.4, 2.35 + 0.95, s*1.2, g);   // folded wingtip
      }
      gearLeg(g, -1.6, s*1.25, 0.38, 1.2, s*0.6);
      add(cyl(0.28, 0.28, 0.2, 10), rubber, 4.8, 0.28, s*0.22, g).rotation.x = PI/2;
    });
    add(box(1.3, 0.14, folded ? 2.4 : 4.6, 0.03), ka52M, 0.4, 2.35, 0, g);
    add(box(0.16, 0.85, 0.16, 0.02), steel, 4.8, 0.7, 0, g);
    add(cyl(0.06, 0.06, 2.2, 6), dark, 2.2, 1.45, 0.95, g).rotation.z = PI/2;
    add(box(0.9, 0.35, 0.3, 0.04), darkG, 1.4, 1.45, 0.85, g);
    add(new THREE.SphereGeometry(0.33, 8, 6), darkG, 6.0, 2.2, 0, g);
    add(cyl(0.18, 0.22, 1.9, 8), steel, 0.2, 4.45, 0, g);
    add(cyl(0.45, 0.5, 0.35, 8), darkG, 0.2, 4.45, 0, g);
    add(cyl(0.42, 0.45, 0.35, 8), darkG, 0.2, 5.15, 0, g);
    add(cyl(0.12, 0.12, 0.5, 6), darkG, 0.2, 5.55, 0, g);
    rotor(g, 0.2, 4.45, 7.25, folded, 0);
    rotor(g, 0.2, 5.15, 7.25, folded, PI/3);
    add(box(0.3, 0.1, 0.2, 0.02), red, -10.55, 3.22, 0, g);
  }
  function ka27(x, z, folded, yaw=0){
    const g = group(x, DECK + 0.03, z); g.rotation.y = yaw;
    extrude([[6.2,1.25],[6.0,2.4],[4.9,3.0],[3.5,3.2],[2.7,3.7],[-2.2,3.7],[-3.6,3.2],[-3.6,1.6],[-2.6,1.05],[4.5,0.95],[5.7,1.0]], 2.0, ka27M, 0, g, 0.14);
    extrude([[6.05,1.9],[5.9,2.45],[4.85,3.0],[4.3,3.05],[4.3,1.9]], 2.06, glass, 0, g, 0.06);
    add(box(4.4, 0.75, 1.9, 0.12), ka27M, 0.2, 3.95, 0, g);
    extrude([[-3.4,2.6],[-3.4,3.5],[-8.8,3.35],[-8.8,2.9]], 0.75, ka27M, 0, g, 0.06);
    add(box(1.2, 0.12, 3.6, 0.03), ka27M, -8.3, 3.15, 0, g);
    [-1,1].forEach(s => {
      const f = add(box(1.5, 2.1, 0.14, 0.03), ka27M, -8.4, 3.3, s*1.8, g); f.rotation.x = s*0.12;
      add(box(1.0, 0.5, 0.5, 0.05), darkG, 2.6, 4.0, s*0.9, g);                 // intake
      add(box(0.6, 0.45, 0.45, 0.04), darkG, -2.1, 3.95, s*0.95, g);             // exhaust
      add(box(1.6, 0.35, 1.2, 0.05), ka27M, -1.0, 1.45, s*1.35, g);              // gear stub
      add(cyl(0.4, 0.4, 0.26, 10), rubber, -1.0, 0.4, s*1.95, g).rotation.x = PI/2;
      add(box(0.2, 1.1, 0.2, 0.02), steel, -1.0, 0.95, s*1.8, g);
      add(cyl(0.28, 0.28, 0.2, 10), rubber, 4.6, 0.28, s*0.6, g).rotation.x = PI/2;
      add(box(0.14, 0.75, 0.14, 0.02), steel, 4.6, 0.65, s*0.6, g);
      add(box(0.9, 0.7, 0.12, 0.02), glass, 1.8, 2.75, s*1.0, g);
      add(box(1.1, 1.6, 0.1, 0.02), darkG, 0.0, 2.05, s*1.02, g);
    });
    add(box(1.4, 0.4, 1.1, 0.06), white, 3.6, 0.95, 0, g);  // chin radome
    add(cyl(0.2, 0.24, 1.8, 8), steel, 0.4, 5.1, 0, g);
    add(cyl(0.5, 0.55, 0.35, 8), darkG, 0.4, 4.9, 0, g);
    add(cyl(0.45, 0.5, 0.35, 8), darkG, 0.4, 5.7, 0, g);
    add(cyl(0.12, 0.12, 0.5, 6), darkG, 0.4, 6.1, 0, g);
    rotor(g, 0.4, 4.9, 7.95, folded, 0);
    rotor(g, 0.4, 5.7, 7.95, folded, PI/3);
    add(cyl(0.04, 0.06, 1.2, 6), dark, -2.8, 3.95, 0, g);
  }
  ka27(-76, SZ, false, 0.15);
  ka52(-48, SZ, false, 0.0);
  ka52(8, SZ, false, 0.3);
  ka52(36, SZ, false, 0.1);
  ka27(64, SZ, false, 0.4);
  ka52(-45, 11.5, true);
  ka52(-62, 11.5, true);
  ka52(66, 12.0, true);
  ka27(43, 6.5, true);

  // ---------------- deck tractors ----------------
  function tractor(x, z, yaw){
    const g = group(x, DECK + 0.03, z); g.rotation.y = yaw;
    add(box(3.2, 0.9, 1.8, 0.1), tracM, 0, 0.85, 0, g);
    add(box(1.0, 0.8, 1.3, 0.08), tracM, -0.9, 1.7, 0, g);
    add(box(0.1, 0.5, 1.1, 0.02), glass, -0.38, 1.8, 0, g);
    [-1,1].forEach(s => [-1.0, 1.0].forEach(dx => add(cyl(0.42, 0.42, 0.3, 10), rubber, dx, 0.42, s*0.95, g).rotation.x = PI/2));
    add(box(2.6, 0.12, 0.12, 0.02), steel, 2.7, 0.6, 0, g);
    add(box(0.25, 0.2, 0.3, 0.02), lamp, 1.62, 1.0, 0.6, g);
    add(box(0.12, 0.6, 0.12, 0.02), dark, -1.3, 2.4, 0.5, g);
  }

  // ================= extra detail pass =================
  // deck-edge scuppers in the fascia and deck-edge lights
  [-1,1].forEach(s => {
    for(let x=-105; x<91; x+=2.8){ add(box(0.9, 0.35, 0.12, 0.02), recess, x, 25.1, s*19.17); }
    for(let x=-104; x<91; x+=4){ add(box(0.4, 0.14, 0.4, 0.02), (Math.round(x/4)%2) ? lamp : M(0x6fae5a), x, DECK + 0.02, s*18.55); }
  });
  // landing-spot lights
  spots.forEach(sx => [[0,1],[0,-1],[1,0],[-1,0]].forEach(([a,b]) => add(box(0.35, 0.12, 0.35, 0.02), lamp, sx + a*5.3, DECK + 0.02, SZ + b*5.3)));
  // flight deck plate seams
  for(let x=-96; x<100; x+=12) add(box(0.08, 0.04, x > 92 ? 24 : 36.8, 0.01), darkG, x, DECK + 0.005, 0);
  [-9, 9].forEach(z => add(box(196, 0.04, 0.08, 0.01), darkG, -6, DECK + 0.005, z));
  // mooring ports with bollards under the flare
  [-1,1].forEach(s => [-84, -74, 56, 66].forEach(x => {
    onSide(box(3.2, 1.5, 0.2, 0.02), recess, x, 22.0, s, 0.0);
    [-0.8, 0.8].forEach(dx => onSide(cyl(0.22, 0.22, 0.9, 8), steel, x + dx, 21.7, s, -0.15));
  }));
  // bow thruster tunnels, stabiliser fins
  [-1,1].forEach(s => {
    [72, 78].forEach(x => { const t = onSide(cyl(1.0, 1.0, 0.25, 10), recess, x, 3.6, s, 0.0); t.rotation.x += PI/2; });
    const f = add(box(4, 0.3, 3.2, 0.1), antifS, 10, 2.6, s*(hw(10,2.6) + 1.3)); f.rotation.x = s*0.5;
  });
  // second row of island windows (lower deck)
  [-1,1].forEach(s => { const zA = s>0 ? 18.88 : 11.02; for(let x=-30; x<=22; x+=4){ if(s<0 && [-26,-8,9].some(d => Math.abs(x-d) < 1.8)) continue; add(box(1.2, 0.8, 0.12, 0.02), glass, x, 27.6, zA); } });
  // ventilation boxes and lockers on the island roof (level A walkway)
  for(let x=-22; x<=18; x+=8){ add(box(1.6, 0.8, 0.35, 0.04), greyM, x, 33.4, 18.3 - 0.3); add(box(1.6, 0.8, 0.35, 0.04), greyM, x + 4, 33.4, 12.0 - 0.1); }
  // ladder rungs up the aft face of the mast
  for(let k=0;k<14;k++){ const y = 42 + k*1.0, xr = -2 + 3.2*((y-41.5)/14.5) - 0.12; add(box(0.12, 0.08, 1.0, 0.01), steel, xr, y, 14.9); }
  // whips at the corners of the mast platform
  [[1,13.1],[9,13.1],[1,16.7],[9,16.7]].forEach(([x,z]) => add(cyl(0.03, 0.05, 3.2, 6), dark, x, 58.05, z));
  // cable/pipe runs on the island outboard face
  [-20, -4, 12].forEach(x => add(box(0.25, 6.6, 0.25, 0.02), seam, x, 29.6, 18.92));

  // rubbing strake just above the boot-top, third catwalk rail, B-roof railings, funnel bands, mast lights
  [-1,1].forEach(s => {
    for(let x=-100; x<94; x+=7.8){ const xm = x + 3.7; if(hw(xm,8.6) < 4) continue; onSide(box(7.4, 0.3, 0.3, 0.04), darkG, xm, 8.6, s, 0.05); }
    for(let x=-106; x<90; x+=10){ const xm = x + 5; if(cwSkip[String(s)].some(([a,b]) => xm > a-5 && xm < b+5)) continue; add(box(10, 0.05, 0.05, 0.01), steel, xm, 24.3, s*20.35); }
    const zB = 14.9 + s*2.55;
    for(let x=-7; x<=18; x+=2) if(x < -2.5 || x > 12.5) add(box(0.09, 1.0, 0.09, 0.01), steel, x, 42.3, zB + s*0.3);
    add(box(4.4, 0.08, 0.08, 0.01), steel, -4.8, 42.8, zB + s*0.3);
    add(box(5.6, 0.08, 0.08, 0.01), steel, 15.8, 42.8, zB + s*0.3);
    for(let k=0;k<2;k++){ const b = add(box(4.6, 0.9, 0.14, 0.02), team, -20.8 + k*5.2, 42.6, 15.1 + s*(2.5 - 0.8*(4.65/7)) + s*0.05); b.rotation.x = -s*Math.atan(0.8/7); }
    add(box(0.3, 0.3, 0.3, 0.03), s>0 ? M(0x3fae4a) : red, 5, 62.2, 14.9 + s*4.1);
  });
  // extra deck vehicles: two tractors and a crash crane
  tractor(-60, 2.5, 1.6);
  tractor(80, 9, -0.6);
  { const g = group(-8, DECK + 0.03, 7.5);
    add(box(6, 1.4, 2.6, 0.12), yellow, 0, 1.25, 0, g);
    add(box(1.6, 1.3, 2.4, 0.1), yellow, 2.4, 2.6, 0, g);
    add(box(0.12, 0.8, 2.0, 0.02), glass, 3.22, 2.7, 0, g);
    [-2, 0, 2].forEach(dx => [-1,1].forEach(sd => add(cyl(0.55, 0.55, 0.4, 10), rubber, dx, 0.55, sd*1.25, g).rotation.x = PI/2));
    add(cyl(0.6, 0.7, 0.6, 8), darkG, -1.5, 2.25, 0, g);
    const jib = add(box(7, 0.6, 0.6, 0.05), yellow, 1.2, 3.6, 0, g); jib.rotation.z = 0.35;
    add(box(0.08, 2.4, 0.08, 0.01), dark, 4.4, 3.8, 0, g);
    add(box(0.5, 0.4, 0.5, 0.04), darkG, 4.4, 2.6, 0, g);
  }
  tractor(-20, -13.5, 0.4);
  tractor(-86, 11, -0.2);
  tractor(26, 6.5, 1.2);
}});
