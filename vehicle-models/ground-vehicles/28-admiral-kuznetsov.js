registerVehicle({ id:'admiral-kuznetsov', nation:'Russia', name:'Admiral Kuznetsov', role:'Aircraft carrier (aviation cruiser)', naval:true, draft:10.0, build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const DS = THREE.DoubleSide;
  // ---------- materials ----------
  const hullM  = paint(0x80878c, {side:DS});
  const supM   = paint(0x8a9095);
  const supL   = paint(0x949a9e);
  const bootM  = M(0x1c1e1f, {side:DS});
  const redM   = paint(0x7d3127, {side:DS});
  const deckM  = paint(0x50575a, {side:DS});
  const deckDk = M(0x3c4245);
  const lineW  = M(0xd9d9d0);
  const lineY  = M(0xd2b23c);
  const lineR  = M(0xa8382a);
  const glass  = mats.glass, dark = mats.dark, steel = mats.steel, team = mats.team;
  const portM  = M(0x1b1f23);
  const panelM = paint(0x56605f);
  const radome = paint(0xd6d6cf);
  const white  = paint(0xd8d8d2);
  const su1 = paint(0x8d9ba8), su2 = paint(0x62737f), suR = paint(0xc9cbc4);
  const mg1 = paint(0x55626f), mg2 = paint(0x9aa4ac);
  const heloM = paint(0x6c7b88), heloD = paint(0x4f5b66);
  const tracM = paint(0xc9a227);
  const DY = 26.0, YD = 25.2;

  // ---------- hull form ----------
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
  const lerpT = (t, v) => { if(v <= t[0][0]) return t[0][1]; for(let i=1;i<t.length;i++){ if(v <= t[i][0]){ const [a,A]=t[i-1],[b,B]=t[i]; return A+(B-A)*(v-a)/(b-a); } } return t[t.length-1][1]; };
  const midTab  = [[0,12],[1,15],[2.5,16.8],[5,17.4],[10,17.5],[16,18.2],[21,19.6],[25.2,20.8]];
  const stemTab = [[0,118],[3,127],[6,131],[10,134],[16,141],[22,150],[25.2,155]];
  const keel = x => x > -75 ? 0 : Math.min(8.5, 9*Math.pow((-75-x)/55, 1.3));
  function hw(x, y){
    let w = lerpT(midTab, y);
    const sx = lerpT(stemTab, y);
    if(x > 20){ const f = clamp((x-20)/(sx-20), 0, 1); const p = 1.8 + 1.7*clamp(y/25.2,0,1); w *= Math.pow(Math.max(0, 1-Math.pow(f,p)), 0.8); }
    if(x < -50){ const g = clamp((-50-x)/100, 0, 1); w *= y >= 12 ? (1-0.12*g*g) : (1-0.12*g*g - 0.5*(1-y/12)*Math.pow(g,1.5)); }
    return Math.max(0, w);
  }
  // generic loft of closed rings [{x, pts:[[y,z],...]}]
  function loft(rings, mat, capS, capE, parent){
    const pos = [];
    const P = (x,p) => [x,p[0],p[1]];
    for(let i=0;i<rings.length-1;i++){ const A=rings[i], B=rings[i+1], n=A.pts.length;
      for(let j=0;j<n;j++){ const k=(j+1)%n; const a=P(A.x,A.pts[j]), b=P(B.x,B.pts[j]), c=P(B.x,B.pts[k]), d=P(A.x,A.pts[k]); pos.push(...a,...b,...c,...a,...c,...d); } }
    const cap = R => { const n=R.pts.length; let cy=0,cz=0; R.pts.forEach(p=>{cy+=p[0];cz+=p[1];}); const c=[R.x,cy/n,cz/n]; for(let j=0;j<n;j++){ const k=(j+1)%n; pos.push(...c,...P(R.x,R.pts[j]),...P(R.x,R.pts[k])); } };
    if(capS) cap(rings[0]); if(capE) cap(rings[rings.length-1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.3+pos[i+2]*0.3, pos[i+1]*0.3);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals();
    return add(g, mat, 0,0,0, parent);
  }
  const xsHull = []; for(let x=-150; x<156; x += (x < -120 || x > 96) ? 2 : 4) xsHull.push(x); xsHull.push(156);
  function hullRing(x, levels){
    const k = keel(x), yB = levels[levels.length-1];
    const st = levels.map(y => { const yy = Math.max(y,k); return [yy, k >= yB ? 0 : hw(x,yy)]; });
    const ring = [];
    for(let j=st.length-1;j>=0;j--) ring.push([st[j][0], st[j][1]]);
    for(let j=0;j<st.length;j++) ring.push([st[j][0], -st[j][1]]);
    return {x, pts:ring};
  }
  const hullName = (m,n) => { m.name = n; return m; };
  hullName(loft(xsHull.map(x => hullRing(x, [0,0.5,1.2,2.5,4,6,8,9.4])), redM, true, false), 'hull-bottom');
  hullName(loft(xsHull.map(x => hullRing(x, [9.4,10.6])), bootM, true, false), 'boot');
  hullName(loft(xsHull.map(x => hullRing(x, [10.6,13,16,19,22,25.2])), hullM, true, false), 'hull');
  // bulbous bow
  { const b = add(new THREE.SphereGeometry(1, 10, 6), redM, 125.5, 4.3, 0); b.scale.set(10, 3.3, 3.1); }
  // bilge keels
  for(const s of [-1,1]){ const k = add(box(100,0.3,1.4,0.05), dark, -10, 1.15, s*15.55); k.rotation.x = s*0.75; }

  // ---------- flight deck ----------
  const sTab = [[-150,19.5],[-135,21.8],[-100,22.6],[50,22.6],[75,21.5],[95,0]];
  const pTab = [[-150,24],[-132,30],[-95,34.5],[-45,37],[5,37],[35,34.5],[55,29],[75,23.5],[95,0]];
  const zR = x => Math.max(hw(x,YD)+0.6, lerpT(sTab,x));
  const zL = x => -Math.max(hw(x,YD)+0.6, lerpT(pTab,x));
  const edge = (x,s) => s > 0 ? zR(x) : -zL(x);
  const R0 = 211.6;
  const yTop = x => x <= 112 ? DY : DY + R0 - Math.sqrt(R0*R0 - (x-112)*(x-112));
  const dydx = x => x <= 112 ? 0 : (x-112)/Math.sqrt(R0*R0-(x-112)*(x-112));
  const xsDeck = []; for(let x=-150; x<156; x+=2) xsDeck.push(x); xsDeck.push(156);
  const ribbonRing = (x, yb, yt) => ({x, pts:[[yt, zR(x)],[yb, zR(x)],[yb, zL(x)],[yt, zL(x)]]});
  hullName(loft(xsDeck.map(x => ribbonRing(x, 25.0, yTop(x)-0.3)), hullM, true, true), 'deck-body');
  hullName(loft(xsDeck.map(x => ribbonRing(x, yTop(x)-0.3, yTop(x))), deckM, true, true), 'flight-deck');
  // overhang skirts + sponson wedges on both sides (deck edge supported down onto the hull)
  for(const s of [-1,1]){
    const rings = xsDeck.map(x => { const e = edge(x,s), h0 = hw(x,19.5), h1 = hw(x,YD);
      return {x, pts:[[25.05, s*e],[22.5, s*e],[19.5, s*Math.max(0,h0-0.3)],[25.05, s*Math.max(0,h1-1)]]}; });
    hullName(loft(rings, hullM, true, false), 'sponson');
  }

  // ---------- small helpers ----------
  function seg(x0,z0,x1,z1,y,h,w,mat){ // horizontal box between two plan points
    const dx=x1-x0, dz=z1-z0, L=Math.hypot(dx,dz);
    const m = add(new THREE.BoxGeometry(L,h,w), mat, (x0+x1)/2, y, (z0+z1)/2);
    m.rotation.y = -Math.atan2(dz,dx); return m;
  }
  function strip(x0,z0,x1,z1,w,mat,h=0.04){ // deck paint following the ski-jump
    const dx=x1-x0, dz=z1-z0, L=Math.hypot(dx,dz), xm=(x0+x1)/2, zm=(z0+z1)/2;
    const m = add(new THREE.BoxGeometry(L,h,w), mat, xm, yTop(xm)+h/2-0.01, zm);
    m.rotation.order = 'ZYX'; m.rotation.set(0, -Math.atan2(dz,dx), Math.atan(dydx(xm))); return m;
  }
  const _t = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4();
  function hullFrame(x,y,s){
    const e=0.5, hx=(hw(x+e,y)-hw(x-e,y))/(2*e), hy=(hw(x,y+e)-hw(x,y-e))/(2*e);
    _n.set(-hx,-hy,s).normalize(); _t.set(s,0,hx).normalize(); _t.addScaledVector(_n, -_n.dot(_t)).normalize();
    _b.crossVectors(_n,_t); _m.makeBasis(_t,_b,_n);
    return {p:new THREE.Vector3(x,y,s*hw(x,y)), q:new THREE.Quaternion().setFromRotationMatrix(_m), n:_n.clone()};
  }
  function hullGroup(x,y,s,out=0){ const f=hullFrame(x,y,s), g=group(); g.position.copy(f.p).addScaledVector(f.n,out); g.quaternion.copy(f.q); return g; }
  function onHull(geo,mat,x,y,s,out=0){ const f=hullFrame(x,y,s); const m=add(geo,mat); m.position.copy(f.p).addScaledVector(f.n,out); m.quaternion.copy(f.q); return m; }
  const inR = (x, list) => list.some(([a,b]) => x > a && x < b);

  // ---------- underwater: shafts, A-brackets, propellers, rudders ----------
  for(const z of [-13,-6,6,13]){
    const xp = -121, yp = 4.2;
    const sh = add(cyl(0.42,0.42,18,8), steel, -112.5, yp, z); sh.rotation.z = Math.PI/2;
    const hub = add(cyl(0.75,0.5,1.6,8), mats.brass, xp-0.4, yp, z); hub.rotation.z = Math.PI/2;
    const cone = add(cyl(0.05,0.5,1.0,8), mats.brass, xp-1.6, yp, z); cone.rotation.z = Math.PI/2;
    const pg = group(xp-0.4, yp, z);
    for(let k=0;k<5;k++){ const bg = group(0,0,0,pg); bg.rotation.x = k*Math.PI*2/5 + (z>0?0.3:0);
      const bl = add(box(0.9,2.0,0.28,0.06), mats.brass, 0, 1.45, 0, bg); bl.rotation.y = 0.5; }
    for(const d of [-1,1]){ const st = add(box(1.0,2.9,0.35,0.06), steel, -116.5, 5.5, z + d*0.7); st.rotation.x = -d*0.38; }
    const st2 = add(box(1.0,4.2,0.35,0.06), steel, -106, 5.0, z); // intermediate shaft bracket
  }
  for(const z of [-9.5,9.5]){
    add(box(6.0,6.6,0.9,0.15), redM, -131.5, 5.5, z).name='rudder';
    add(cyl(0.35,0.35,1.2,8), steel, -130.5, 8.9, z);
  }

  // ---------- island ----------
  const isl = []; // ranges blocked for catwalks etc
  // outboard base sponson for the island
  { const rings = []; for(let x=-24; x<=28; x+=4) rings.push({x, pts:[[DY, 31.8],[23.0,31.8],[19.5, hw(x,19.5)-0.3],[DY, hw(x,YD)-1]]});
    loft(rings, hullM, true, true).name = 'island-base'; }
  frustum([[-22,20.5],[26,20.5],[26,31.6],[-22,31.6]], [[-21.6,20.8],[25.6,20.8],[25.6,31.3],[-21.6,31.3]], DY, 33, supM).name='T1';
  frustum([[-20,21.2],[22,21.2],[22,31.0],[-20,31.0]], [[-19.6,21.4],[21.6,21.4],[21.6,30.8],[-19.6,30.8]], 33, 39, supM).name='T2';
  frustum([[-9,21.6],[19.5,21.6],[19.5,30.6],[-9,30.6]], [[-9.5,21.3],[20.5,21.3],[20.5,30.9],[-9.5,30.9]], 39, 43.2, supL).name='T3';
  add(box(31,0.4,10.2,0.08), supM, 5.5, 43.4, 26.1);
  frustum([[-7,22.0],[16,22.0],[16,30.2],[-7,30.2]], [[-5.2,23.2],[14.2,23.2],[14.2,29.0],[-5.2,29.0]], 43.6, 52.5, supM).name='T4';
  add(box(20,0.45,6.3,0.08), supM, 4.5, 52.7, 26.1);
  // funnel
  frustum([[-19.5,22.2],[-8.6,22.2],[-8.6,30.0],[-19.5,30.0]], [[-21.5,22.8],[-10.6,22.8],[-10.6,29.4],[-21.5,29.4]], 39, 51, supM).name='funnel';
  add(box(11.4,0.5,7.0,0.1), dark, -16.0, 51.2, 26.1);
  for(let i=0;i<3;i++) for(const z of [24.4,27.8]) add(cyl(0.7,0.8,1.4,8), dark, -19.5+i*3.2, 51.9, z);
  // windows: bridge
  for(let i=0;i<8;i++){ const w = add(box(0.12,1.7,0.95), glass, 20.15, 41.5, 22.2+i*1.1); w.rotation.z = -0.233; }
  for(let i=0;i<22;i++){ const x = -8+i*1.25;
    const a = add(box(1.0,1.7,0.12), glass, x, 41.5, 21.39); a.rotation.x = -0.071;
    const b = add(box(1.0,1.7,0.12), glass, x, 41.5, 30.81); b.rotation.x = 0.071; }
  // T2 / T1 window rows and doors
  for(let i=0;i<19;i++){ const x = -17+i*2.0;
    add(box(0.9,0.9,0.12), glass, x, 36.2, 21.28); add(box(0.9,0.9,0.12), glass, x, 36.2, 30.92); }
  for(let i=0;i<5;i++) add(box(0.12,0.9,0.9), glass, 21.85, 36.2, 22.6+i*1.9);
  for(let i=0;i<4;i++) add(box(0.12,1.0,1.2), glass, -19.85, 37.0, 23.0+i*2.2);
  for(let i=0;i<15;i++){ const x = -20+i*3.1; add(box(0.8,0.8,0.12), glass, x, 31.0, 20.84); add(box(0.8,0.8,0.12), glass, x, 31.0, 31.36); }
  for(const x of [-15,-3,9,21]) add(box(1.1,2.1,0.16), dark, x, DY+1.05, 20.5);
  for(const x of [-10,14]) add(box(1.1,2.1,0.16), dark, x, DY+1.05, 31.6);
  // team bands on island sides (segmented)
  for(let i=0;i<4;i++){ const x = -15+i*9.6; add(box(8.6,1.5,0.2), team, x, 36.9, 21.3); add(box(8.6,1.5,0.2), team, x, 36.9, 30.9); }
  { const a = add(box(9.5,1.3,0.14), team, -15.5, 47, 22.55); a.rotation.x = 0.05; const b = add(box(9.5,1.3,0.14), team, -15.5, 47, 29.65); b.rotation.x = -0.05; }
  // Mars-Passat flat phased-array faces
  function panel(x,y,z,rx,rz,r){
    const f = add(cyl(r+0.35,r+0.35,0.25,8), supL, x,y,z); f.rotation.set(rx,0,rz);
    const p = add(cyl(r,r,0.45,8), panelM, x,y,z); p.rotation.set(rx,0,rz);
  }
  { const th = Math.atan(1.8/9.3), ph = Math.atan(1.2/9.3);
    panel(15.2, 47.8, 26.1, 0, Math.PI/2+th, 3.4);
    panel(-6.2, 47.8, 26.1, 0, Math.PI/2-th, 3.4);
    for(const xc of [0.3, 8.6]){ panel(xc, 47.8, 22.5, -(Math.PI/2-ph), 0, 3.2); panel(xc, 47.8, 29.7, (Math.PI/2-ph), 0, 3.2); }
    // smaller panels below
    for(const xc of [-2,4.5,11]){ const a = add(box(2.2,1.4,0.3), panelM, xc, 44.6, 22.1); a.rotation.x=-ph; const b = add(box(2.2,1.4,0.3), panelM, xc, 44.6, 30.1); b.rotation.x=ph; }
  }
  // tower mast
  frustum([[0,23.6],[9,23.6],[9,28.6],[0,28.6]], [[2.8,24.6],[6.2,24.6],[6.2,27.6],[2.8,27.6]], 52.9, 66, supM).name='tower';
  add(box(11,0.3,8.4,0.05), steel, 4.5, 58.2, 26.1);
  add(box(5.4,0.3,4.2,0.05), steel, 4.5, 66.15, 26.1);
  // Fregat-MA radar
  add(cyl(0.8,1.0,1.4,8), steel, 5.4, 67.0, 26.1);
  add(box(1.0,0.5,7.6,0.05), dark, 5.4, 67.9, 26.1);
  for(const d of [-1,1]){ const a = add(box(0.35,3.4,7.4,0.06), panelM, 5.4+d*0.55, 69.7, 26.1); a.rotation.z = d*0.3; }
  // pole, yards, radome
  add(cyl(0.22,0.35,8.5,6), steel, 2.9, 70.5, 26.1);
  add(box(0.3,0.3,12,0.05), steel, 2.9, 72.4, 26.1);
  add(box(0.3,0.3,15,0.05), steel, 4.5, 62.4, 26.1);
  for(const z of [20.4, 31.8]){ add(box(0.8,1.2,0.5), dark, 4.5, 61.65, z); add(cyl(0.05,0.05,3,5), steel, 4.5, 63.9, z); }
  for(const z of [21.0, 31.2]){ add(box(0.6,0.9,0.4), dark, 2.9, 71.85, z); }
  { const r = add(new THREE.IcosahedronGeometry(0.95,0), radome, 2.9, 75.6, 26.1); }
  add(cyl(0.04,0.06,5,5), steel, 2.9, 78.4, 26.1);
  // platform railings on the tower platform
  for(let i=0;i<=10;i++) for(const z of [21.95, 30.25]) add(box(0.08,1.0,0.08), steel, -0.9+i*1.08, 58.85, z);
  for(const z of [21.95, 30.25]) add(box(10.9,0.08,0.08), steel, 4.5, 59.35, z);
  // nav radars, satcom domes, antennas
  for(const z of [22.4, 29.8]){ add(cyl(0.3,0.4,1.2,8), steel, 18.6, 44.2, z); const bar = add(box(0.4,0.3,3.6,0.05), dark, 18.6, 44.95, z); bar.rotation.y = z<26?0.4:-0.6; }
  for(const z of [24.0, 28.2]){ add(cyl(0.35,0.45,1.0,8), steel, -3.8, 53.4, z); add(new THREE.SphereGeometry(1.0,8,5), radome, -3.8, 54.6, z); }
  for(const [x,z] of [[-9,21.6],[-9,30.6],[20,21.6],[20,30.6],[-19,21.6],[-19,30.6]]){ add(cyl(0.18,0.25,0.6,6), steel, x, z>26 && x<-10 ? 39.3 : (x<-10?39.3:43.9), z); }
  for(const [x,z] of [[-9,21.6],[-9,30.6],[20,21.6],[20,30.6]]) add(cyl(0.04,0.06,7,5), steel, x, 47.3, z);
  for(const [x,z] of [[-19,21.6],[-19,30.6]]) add(cyl(0.04,0.06,6,5), steel, x, 42.6, z);
  // searchlights
  for(const z of [21.0, 31.2]){ add(cyl(0.35,0.35,0.7,8), lineW, 19.0, 39.5, z).rotation.z = Math.PI/2; }
  // railings around tier roofs
  function railRect(x0,x1,z0,z1,y){
    for(const [ax,az,bx,bz] of [[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]]){
      const L = Math.hypot(bx-ax,bz-az), n = Math.max(1, Math.round(L/1.7));
      for(let i=0;i<n;i++){ const t=i/n; add(box(0.09,1.1,0.09), steel, ax+(bx-ax)*t, y+0.55, az+(bz-az)*t); }
      seg(ax,az,bx,bz, y+1.08, 0.08, 0.08, steel);
    }
  }
  railRect(-21.3, 25.3, 21.0, 31.1, 33);
  railRect(-19.3, 21.3, 21.6, 30.6, 39);
  railRect(-9.2, 20.2, 21.5, 30.7, 43.6);
  // ladders on the island rear
  for(const z of [23.5, 28.5]){ add(box(0.1,7,0.1), steel, -22.1, DY+3.5, z-0.4); add(box(0.1,7,0.1), steel, -22.1, DY+3.5, z+0.4);
    for(let i=0;i<10;i++) add(box(0.08,0.06,0.8), steel, -22.15, DY+0.4+i*0.7, z); }

  // ---------- lifts (starboard deck edge) ----------
  const liftR = [[31,49],[-55,-37]];
  for(const [x0,x1] of liftR){
    const xm=(x0+x1)/2, z0 = zR(xm)-2.5, z1 = z0+15;
    add(box(x1-x0, 0.7, z1-z0, 0.08), deckM, xm, DY-0.33, (z0+z1)/2).name='lift';
    for(const [a,b,c,d] of [[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]]) seg(a,b,c,d, DY+0.03, 0.06, 0.3, deckDk);
    for(const xs of [x0+3, x1-3]){ const st = add(box(1.2,6.6,1.2,0.1), hullM, xs, 22.6, zR(xm)+3.4); st.rotation.x = -0.75; }
    // well opening under the lift
    add(box(x1-x0-2, 2.2, 0.3), dark, xm, 23.8, zR(xm)+0.1);
    for(let i=0;i<=8;i++) add(box(0.08,1.0,0.08), steel, x0+0.5+i*(x1-x0-1)/8, DY+0.5, z1-0.3);
    add(box(x1-x0-1,0.08,0.08), steel, xm, DY+0.98, z1-0.3);
  }

  // ---------- weapon sponsons ----------
  const sponR = {1:[], '-1':[]};
  function sponson(x, s, L){
    const e = edge(x,s);
    add(box(L, 1.0, 7.2, 0.1), hullM, x, 24.5, s*(e+3.1));
    frustum([[x-L/2+1, s*(e-0.3)],[x+L/2-1, s*(e-0.3)],[x+L/2-1, s*(e+0.6)],[x-L/2+1, s*(e+0.6)]],
            [[x-L/2, s*(e-0.3)],[x+L/2, s*(e-0.3)],[x+L/2, s*(e+6.5)],[x-L/2, s*(e+6.5)]], 20.5, 24.0, hullM);
    for(let i=0;i<=5;i++) add(box(0.08,1.0,0.08), steel, x-L/2+0.3+i*(L-0.6)/5, 25.5, s*(e+6.5));
    add(box(L-0.6,0.08,0.08), steel, x, 25.98, s*(e+6.5));
    sponR[s].push([x-L/2-1, x+L/2+1]);
    return {x, z:s*(e+3.3)};
  }
  function kashtan(x,s){
    const p = sponson(x,s,9), g = group(p.x, 25.0, p.z); g.rotation.y = s>0 ? -Math.PI/2+0.3 : Math.PI/2-0.3;
    add(cyl(1.5,1.7,0.7,8), supM, 0,0.35,0, g);
    add(box(2.4,1.5,2.0,0.15), supM, 0,1.45,0, g);
    add(box(1.1,1.0,1.1,0.1), supL, -0.2,2.7,0, g);
    const d = add(cyl(0.45,0.45,0.25,8), panelM, 0.45,2.75,0, g); d.rotation.z = Math.PI/2;
    for(const sd of [-1,1]){
      add(box(2.3,0.65,0.55,0.08), steel, 0.4,1.2,sd*1.3, g);
      for(const dz of [-0.13,0.13]){ const b = add(cyl(0.1,0.1,1.8,6), dark, 2.3,1.2,sd*1.3+dz, g); b.rotation.z = Math.PI/2; }
      add(box(1.8,0.9,0.75,0.08), supL, 0.1,2.05,sd*1.35, g);
      for(const dy of [-0.2,0.2]) for(const dz of [-0.18,0.18]){ const t = add(cyl(0.13,0.13,0.1,6), dark, 1.03,2.05+dy,sd*1.35+dz, g); t.rotation.z = Math.PI/2; }
    }
  }
  function ak630(x,s){
    const p = sponson(x,s,7), g = group(p.x, 25.0, p.z); g.rotation.y = s>0 ? -Math.PI/2 : Math.PI/2;
    add(cyl(0.95,1.05,0.5,8), supM, 0,0.25,0, g);
    add(cyl(0.75,1.0,1.1,8), supL, 0,1.05,0, g);
    add(new THREE.SphereGeometry(0.75,8,4,0,Math.PI*2,0,Math.PI/2), supL, 0,1.6,0, g);
    const b = add(cyl(0.22,0.28,2.0,8), steel, 1.6,1.15,0, g); b.rotation.z = Math.PI/2;
    const t = add(cyl(0.16,0.16,0.6,8), dark, 2.85,1.15,0, g); t.rotation.z = Math.PI/2;
  }
  for(const [x,s] of [[108,1],[108,-1],[93,1],[93,-1],[-128,1],[-128,-1],[-142,1],[-142,-1]]) kashtan(x,s);
  for(const [x,s] of [[-29.5,1],[-100,1],[68,1],[-10,-1],[15,-1],[-105,-1]]) ak630(x,s);

  // ---------- catwalks with railings ----------
  const blockS = [[-26,30],[29,51],[-57,-35], ...sponR[1]];
  const blockP = [...sponR[-1]];
  for(const s of [-1,1]){
    const bl = s>0 ? blockS : blockP;
    for(let x=-147; x<104; x+=3){
      const x2 = x+3; if(inR(x,bl) || inR(x2,bl) || inR(x+1.5,bl)) continue;
      const e1 = edge(x,s), e2 = edge(x2,s);
      seg(x, s*(e1+0.55), x2, s*(e2+0.55), 24.9, 0.2, 1.5, steel);
      add(box(0.1,1.2,0.1), steel, x, 25.6, s*(e1+1.22));
      add(box(0.1,1.2,0.1), steel, x+1.5, 25.6, s*((e1+e2)/2+1.22));
      seg(x, s*(e1+1.22), x2, s*(e2+1.22), 26.15, 0.08, 0.08, steel);
      seg(x, s*(e1+1.22), x2, s*(e2+1.22), 25.6, 0.06, 0.06, steel);
      seg(x, s*(e1+1.22), x2, s*(e2+1.22), 25.12, 0.18, 0.05, steel);
    }
  }
  { const zl = zL(-150), zr = zR(-150);
    for(let z=zl+1; z<zr-2; z+=3){
      add(box(1.5,0.2,3,0.02), steel, -150.55, 24.9, z+1.5);
      add(box(0.1,1.2,0.1), steel, -151.22, 25.6, z);
      add(box(0.08,0.08,3), steel, -151.22, 26.15, z+1.5);
      add(box(0.06,0.06,3), steel, -151.22, 25.6, z+1.5);
    } }

  // ---------- team colour band along the sheer line (skirt face) ----------
  for(const s of [-1,1]){
    const bl = s>0 ? sponR[1] : sponR[-1];
    for(let x=-146; x<150; x+=8.2){
      const x2 = x+7; if(inR(x,bl)||inR(x2,bl)) continue;
      if(s>0 && x2 > -24 && x < 28){ if(x>-24 && x2<28) add(box(7,1.0,0.14), team, (x+x2)/2, 24.1, 31.85); continue; }
      seg(x, s*(edge(x,s)+0.07), x2, s*(edge(x2,s)+0.07), 24.1, 1.0, 0.14, team);
    }
  }

  // ---------- pennant number (white 7-seg digits on the bow) ----------
  const SEG = {0:'abcdef',6:'afgedc',3:'abgcd'};
  function digit(d, x, s){
    const g = hullGroup(x, 17.4, s, 0.02), w=2.2, h=3.8, t=0.45;
    const P = {a:[0,h/2,1],b:[w/2,h/4,0],c:[w/2,-h/4,0],d:[0,-h/2,1],e:[-w/2,-h/4,0],f:[-w/2,h/4,0],g:[0,0,1]};
    for(const c of SEG[d]){ const [u,v,hor] = P[c]; add(hor ? box(w,t,0.14,0.02) : box(t,h/2,0.14,0.02), white, u, v, 0, g); }
  }
  for(const s of [-1,1]) [0,6,3].forEach((d,k) => digit(d, 110 + s*(k-1)*3.3, s));

  // ---------- portholes, life-raft racks, boat bays ----------
  const boatX = {1:[-76,-92,-108], '-1':[-64,-80,-96]};
  for(const s of [-1,1]){
    const skip = [[105,116],[124,134], ...boatX[s].map(b=>[b-6,b+6])];
    for(const y of [12.6,14.6,16.4]) for(let x=-140; x<123; x+=3){
      if(inR(x,skip)) continue; if(hw(x,y) < 3) continue;
      onHull(box(0.55,0.55,0.2,0.02), portM, x, y, s, 0.02);
    }
    for(let x=-128; x<96; x+=8){
      if(inR(x,[...skip,[-60,-50]])) continue;
      const g = hullGroup(x, 18.3, s, 0);
      add(box(4.4,0.2,0.9,0.03), steel, 0,-0.55,0.4, g);
      for(let i=0;i<3;i++){ const c = add(cyl(0.38,0.38,1.3,8), white, -1.4+i*1.4, -0.07, 0.48, g); c.rotation.z = Math.PI/2; }
      add(box(4.4,0.12,0.12), steel, 0,0.36,0.48, g);
    }
    for(const bx of boatX[s]){
      const g = hullGroup(bx, 16.8, s, 0);
      add(box(10.5,3.8,1.6,0.05), dark, 0,0,-0.6, g).name='boat-bay';
      plate([[-3.8,-0.8],[2.6,-0.8],[4.2,0.3],[2.6,1.4],[-3.8,1.4]], -1.4, -0.1, white, g, 0.08);
      add(box(3.0,1.0,1.5,0.1), white, -0.6,0.4,0.3, g);
      add(box(2.6,0.35,1.55), glass, -0.6,0.55,0.3, g);
      add(box(8.4,0.15,2.4), mats.red, 0,-0.95,0.3, g);
      for(const ax of [-3,3]){ add(box(0.3,0.3,2.0,0.04), steel, ax,1.75,0.9, g); add(box(0.06,1.6,0.06), steel, ax,0.95,0.8, g); add(box(0.3,0.5,1.5,0.04), steel, ax,-1.55,0.2, g); }
    }
  }

  // ---------- anchors and hawse pipes ----------
  for(const s of [-1,1]){
    const g = hullGroup(128, 18.6, s, 0);
    const h = add(cyl(0.95,1.1,0.7,10), dark, 0,0.5,0.0, g); h.rotation.x = Math.PI/2;
    add(box(0.5,3.4,0.5,0.05), steel, 0,-1.1,0.45, g);
    add(box(2.6,0.6,0.6,0.08), steel, 0,-2.8,0.5, g);
    for(const d of [-1,1]){ const f = add(box(0.6,1.5,0.55,0.06), steel, d*1.1,-2.2,0.55, g); f.rotation.z = -d*0.45; }
    add(box(1.2,0.3,0.5,0.05), steel, 0,0.3,0.5, g);
  }

  // ---------- stern ----------
  for(const z of [-10,0,10]) add(box(0.8,3.2,6.5,0.05), dark, -150.1, 20.8, z);
  add(box(0.4,0.5,0.6), mats.lamp, -150.2, 23.5, 0);
  for(const z of [-14,14]) add(box(0.6,0.8,1.2), steel, -150.1, 23.6, z);

  // ---------- deck: Granit silo hatches ----------
  for(let i=0;i<4;i++) for(let j=-1;j<=1;j++){
    const x = 60+i*7.5, z = j*4.0;
    add(box(3.5,0.05,3.5,0.01), deckDk, x, DY+0.02, z);
    add(box(3.0,0.08,3.0,0.02), supM, x, DY+0.04, z);
    add(box(0.3,0.12,2.6,0.02), steel, x-1.4, DY+0.06, z);
  }
  // Kinzhal VLS (rotary launcher lids)
  function kinzhal(x0,z0,nx,nz){ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x=x0+i*3, z=z0+j*3;
    add(cyl(1.2,1.2,0.05,10), deckDk, x, DY+0.02, z); add(cyl(0.95,0.95,0.09,10), supM, x, DY+0.04, z); add(box(0.6,0.12,0.25,0.02), steel, x, DY+0.07, z+0.9); } }
  kinzhal(87,-16,3,2); kinzhal(87,12,3,2); kinzhal(-142,-23,2,3); kinzhal(-147,9,2,3);

  // ---------- deck markings ----------
  const t7 = Math.tan(7*Math.PI/180);
  const axZ = x => -4 - (x+150)*t7;
  const inside = (x,z,m=1.2) => z < zR(x)-m && z > zL(x)+m;
  for(let x=-148; x<34; x+=12){ const x2=x+6; if(inside(x,axZ(x))&&inside(x2,axZ(x2))) strip(x,axZ(x),x2,axZ(x2),0.5,lineW); }
  for(const off of [-12,12]) for(let x=-148; x<40; x+=6){ const x2=x+6, z1=axZ(x)+off, z2=axZ(x2)+off; if(inside(x,z1)&&inside(x2,z2)) strip(x,z1,x2,z2,0.35,lineW); }
  for(let x=-145; x<30; x+=6){ for(const off of [-12.6,12.6]){ const z=axZ(x)+off; if(inside(x,z,0.8)) add(box(0.3,0.12,0.3), mats.lamp, x, DY+0.06, z); } }
  for(const dz of [-6,6]) strip(-96, axZ(-96)+dz-0.0, -84, axZ(-84)+dz, 1.2, lineW);
  for(let x=52; x<154; x+=8){ const x2 = Math.min(x+4.5,155); for(const s of [-1,1]){ const z1 = s*(7.5-5.5*(x-52)/102), z2 = s*(7.5-5.5*(x2-52)/102); strip(x,z1,x2,z2,0.4,lineY); } }
  for(let x=90; x<154; x+=6) strip(x,0,Math.min(x+3,155),0,0.35,lineW);
  for(const [x,z] of [[50,-7.5],[50,7.5],[-39,-20]]) strip(x+4,z-3,x+4,z+3,0.4,lineY);
  for(let i=0;i<10;i++){ const z = zL(-149)+2+i*((zR(-149)-zL(-149)-4)/10); add(box(1.2,0.06,(zR(-149)-zL(-149)-4)/10-0.1), i%2?lineW:lineR, -149.1, DY+0.03, z+((zR(-149)-zL(-149)-4)/20)); }
  // helicopter spots
  function hspot(x,z){ const r = add(new THREE.TorusGeometry(5,0.22,3,20), lineW, x, DY+0.03, z); r.rotation.x = Math.PI/2; r.scale.z = 0.3; }
  // arrestor wires
  for(const xw of [-112,-100,-88,-76]){
    const zc = axZ(xw);
    const w = add(box(0.18,0.12,24.5,0.01), steel, xw, DY+0.17, zc); w.rotation.y = 7*Math.PI/180;
    for(const d of [-12.6,-6,0,6,12.6]){ const sx = xw + d*Math.sin(7*Math.PI/180), sz = zc + d*Math.cos(7*Math.PI/180);
      const sp = add(box(0.5,0.14,0.5,0.02), Math.abs(d)>12?dark:steel, sx, DY+0.07, sz); }
  }
  // tie-down points
  for(let x=-142; x<108; x+=4.5) for(let z=-34; z<22; z+=5){
    if(!inside(x,z,2.5)) continue; if(x>56 && x<86 && Math.abs(z)<7) continue;
    add(box(0.5,0.05,0.5,0.01), deckDk, x, DY+0.02, z);
  }
  // edge lights along the deck edges
  for(const s of [-1,1]) for(let x=-140; x<108; x+=5){ add(box(0.3,0.15,0.3), mats.lamp, x, DY+0.07, s*(edge(x,s)-0.6)); }

  // ---------- jet blast deflectors ----------
  function jbd(xh, z, w){
    add(box(5,0.04,w+0.4,0.01), deckDk, xh-2.4, DY+0.02, z);
    const p = add(box(0.35,4.6,w,0.06), supM, xh - Math.sin(0.62)*2.3, DY + Math.cos(0.62)*2.3, z); p.rotation.z = 0.62;
    for(let i=0;i<4;i++) add(box(0.1,4.3,0.15), steel, xh - Math.sin(0.62)*2.3 - 0.2, DY + Math.cos(0.62)*2.3, z - w/2 + 1 + i*(w-2)/3).rotation.z = 0.62;
    for(const dz of [-w/3, 0, w/3]){ const r = add(cyl(0.18,0.18,3.2,6), steel, xh-3.6, DY+1.1, z+dz); r.rotation.z = -0.75; }
  }
  jbd(39.6, -7.5, 12); jbd(39.6, 7.5, 12); jbd(-49.6, -20, 12);

  // ---------- Luna optical landing system (port deck edge) ----------
  { const x=-60, z = zL(-60)+2.5;
    add(box(2.4,1.2,4,0.1), supM, x, DY+0.6, z);
    add(box(1.6,2.2,3.6,0.1), supL, x, DY+2.3, z);
    for(let i=0;i<4;i++) add(box(0.2,0.3,3.0), mats.lamp, x-0.85, DY+1.5+i*0.5, z); }

  // ---------- aircraft ----------
  function fighter(px, pz, hd, o){
    const g = group(px, yTop(px), pz); g.rotation.y = hd; g.scale.setScalar(o.s);
    const B = o.c1, D = o.c2;
    const A = (geo,mat,x,y,z) => add(geo,mat,x,y,z,g);
    const n = A(cyl(0.12,0.72,4.6,8), o.rad, 9.3,2.55,0); n.rotation.z = -Math.PI/2;
    A(box(4.4,1.45,1.5,0.3), B, 5.0,2.55,0);
    const cp = A(new THREE.SphereGeometry(1,8,4,0,Math.PI*2,0,Math.PI/2), glass, 5.4,3.2,0); cp.scale.set(1.9,0.7,0.62);
    A(new THREE.SphereGeometry(0.25,6,4), glass, 7.3,3.3,0);
    plate([[3.2,0.75],[1.2,2.0],[-1.0,2.5],[-6.8,2.5],[-8.6,1.6],[-8.6,-1.6],[-6.8,-2.5],[-1.0,-2.5],[1.2,-2.0],[3.2,-0.75]], 2.05, 2.85, B, g, 0.1);
    A(box(8.5,0.55,1.3,0.2), D, -1.2,3.05,0);
    for(const sz of [-1,1]){
      A(box(8.8,1.05,1.25,0.12), B, -3.4,1.6,1.3*sz);
      A(box(1.0,1.05,1.3,0.1), D, 1.4,1.6,1.3*sz);
      A(box(0.1,0.8,1.05), dark, 1.92,1.6,1.3*sz);
      const nz = A(cyl(0.5,0.58,1.2,8), steel, -8.3,1.75,1.25*sz); nz.rotation.z = Math.PI/2;
      const Z = v => v*sz;
      const ws = sz>0 ? (p=>p) : (p=>p.slice().reverse());
      plate(ws([[1.0,Z(2.4)],[-1.31,Z(4.6)],[-6.11,Z(4.6)],[-6.2,Z(2.4)]]), 2.3, 2.5, B, g, 0.03);
      if(o.fold){
        const pv = group(0, 2.4, Z(4.6), g); pv.rotation.x = -sz*1.85;
        plate(ws([[-1.31,0],[-4.2,Z(2.75)],[-6.0,Z(2.75)],[-6.11,0]]), -0.1, 0.1, B, pv, 0.03);
      } else {
        plate(ws([[-1.31,Z(4.6)],[-4.2,Z(7.35)],[-6.0,Z(7.35)],[-6.11,Z(4.6)]]), 2.3, 2.5, B, g, 0.03);
        A(box(2.8,0.15,0.15), steel, -5.0,2.4,Z(7.4));
        A(box(1.4,0.25,0.12), steel, -2.5,2.2,Z(3.6));
        const ms = A(cyl(0.13,0.13,3.0,6), lineW, -2.4,1.98,Z(3.6)); ms.rotation.z = Math.PI/2;
      }
      if(o.canards) plate(ws([[4.0,Z(0.75)],[3.0,Z(2.9)],[2.4,Z(2.9)],[2.6,Z(0.75)]]), 2.75, 2.85, D, g, 0.02);
      plate(ws([[-6.6,Z(2.3)],[-8.3,Z(4.6)],[-9.6,Z(4.6)],[-9.4,Z(2.3)]]), 2.2, 2.33, B, g, 0.02);
      const fg = group(0, 2.8, Z(1.6), g); fg.rotation.x = sz*(o.canards?0.26:0.18);
      extrude([[-5.4,0],[-8.0,3.1],[-9.4,3.1],[-9.6,0]], 0.2, D, 0, fg, 0.03);
      // main gear
      A(box(0.2,1.25,0.2), steel, -1.2,1.25,Z(2.0));
      const wh = A(cyl(0.55,0.55,0.32,10), mats.rubber, -1.2,0.55,Z(2.25)); wh.rotation.x = Math.PI/2;
      const nw = A(cyl(0.34,0.34,0.22,10), mats.rubber, 7.6,0.34,Z(0.18)); nw.rotation.x = Math.PI/2;
    }
    A(box(2.4,0.45,0.7,0.1), D, -9.2,2.45,0);
    const pt = A(cyl(0.03,0.05,1.2,5), steel, 12.1,2.55,0); pt.rotation.z = -Math.PI/2;
    A(box(1.6,0.12,1.0,0.03), D, -0.8,3.35,0);
    A(box(0.5,0.4,0.08), steel, 3.0,3.45,0);
    A(box(0.15,1.7,0.15), steel, 7.6,1.18,0);
    const hk = A(box(2.0,0.12,0.15), steel, -9.7,1.85,0); hk.rotation.z = 0.46;
    return g;
  }
  const SU = f => ({s:1, c1:su1, c2:su2, rad:suR, canards:true, fold:f});
  const MIG = f => ({s:0.82, c1:mg1, c2:mg2, rad:mg2, canards:false, fold:f});
  fighter(50, -7.5, 0, SU(false));
  fighter(50, 7.5, 0, SU(false));
  for(const x of [-72,-88,-104,-120,-136]) fighter(x, 12.5, 0.95, SU(true));
  fighter(4, 13.5, 0, SU(true));
  fighter(-38.5, -20, 0, MIG(false));
  { const xm = 40, zc = zR(xm)-2.5+7.5; const g = fighter(xm, zc, Math.PI/2, MIG(true)); g.position.y = DY+0.02; }

  function ka27(px, pz, hd, y0){
    const g = group(px, y0, pz); g.rotation.y = hd;
    const A = (geo,mat,x,y,z) => add(geo,mat,x,y,z,g);
    A(box(7.0,2.7,3.0,0.25), heloM, 0,2.35,0);
    A(box(2.4,2.3,2.8,0.4), heloM, 4.6,2.15,0);
    const gl = A(box(0.12,1.0,2.4), glass, 5.75,2.75,0); gl.rotation.z = -0.35;
    for(const sz of [-1,1]){ A(box(1.4,0.8,0.1), glass, 4.6,2.8,sz*1.42); for(let i=0;i<3;i++) A(box(0.7,0.6,0.1), glass, -2+i*1.6,2.7,sz*1.52); }
    A(box(5.2,1.0,2.4,0.2), heloD, -0.3,4.2,0);
    for(const sz of [-1,1]) A(box(0.2,0.6,0.7), dark, 2.35,4.25,sz*0.7);
    A(cyl(0.28,0.32,1.9,8), steel, 0.2,5.6,0);
    for(const hy of [5.25,6.35]){ A(cyl(0.6,0.6,0.35,8), steel, 0.2,hy,0); for(const dz of [-0.55,0,0.55]){ const bl = A(box(7.0,0.1,0.45), heloD, -3.3,hy,dz*1.2); bl.rotation.y = dz*0.15; } }
    A(box(4.6,0.9,0.95,0.12), heloM, -5.8,3.1,0);
    A(box(1.0,0.12,4.4), heloM, -7.7,3.35,0);
    for(const sz of [-1,1]) A(box(1.5,2.1,0.15), heloD, -7.7,3.9,sz*2.2);
    A(box(1.4,0.5,1.4,0.1), dark, 2.4,0.85,0);
    for(const sz of [-1,1]){
      A(box(0.12,0.9,0.12), steel, 2.6,0.75,sz*1.0);
      const w1 = A(cyl(0.32,0.32,0.22,10), mats.rubber, 2.6,0.32,sz*1.0); w1.rotation.x = Math.PI/2;
      A(box(0.3,0.25,0.9), steel, -1.6,1.35,sz*1.85);
      A(box(0.15,0.95,0.15), steel, -1.6,0.9,sz*2.1);
      const w2 = A(cyl(0.38,0.38,0.24,10), mats.rubber, -1.6,0.38,sz*2.1); w2.rotation.x = Math.PI/2;
    }
  }
  ka27(64, 13, Math.PI, DY); hspot(64,13);
  ka27(101, -12.5, Math.PI*0.9, DY); hspot(101,-12.5);
  { const xm = -46, zc = zR(xm)-2.5+7.5; ka27(xm, zc, -Math.PI/2, DY+0.02); }

  function tractor(px,pz,hd){
    const g = group(px, DY, pz); g.rotation.y = hd;
    const A = (geo,mat,x,y,z) => add(geo,mat,x,y,z,g);
    A(box(3.6,0.9,2.0,0.1), tracM, 0,0.95,0);
    A(box(1.0,1.1,1.0,0.1), tracM, -1.0,1.95,0.4);
    A(box(0.9,0.5,1.02), glass, -1.0,2.05,0.4);
    A(box(1.2,0.12,0.12), steel, 2.3,0.7,0);
    A(box(0.2,0.3,1.6), dark, 1.85,0.9,0);
    for(const x of [-1.2,1.2]) for(const z of [-1,1]){ const w = A(cyl(0.42,0.42,0.3,10), mats.rubber, x,0.42,z); w.rotation.x = Math.PI/2; }
  }

  // ================= extra detail pass =================
  // 4th porthole row and hull plating seams
  for(const s of [-1,1]){
    const skip = [[105,116],[124,134], ...boatX[s].map(b=>[b-6,b+6])];
    for(let x=-138; x<120; x+=3){ if(inR(x,skip) || hw(x,11.5) < 3) continue; onHull(box(0.5,0.5,0.2,0.02), portM, x, 11.5, s, 0.02); }
    for(const y of [13.6, 18.9]) for(let x=-144; x<128; x+=4.2){ if(hw(x,y) < 3 || inR(x+2, boatX[s].map(b=>[b-6,b+6]))) continue; onHull(box(3.9,0.08,0.12,0.01), supM, x+2, y, s, 0.03); }
    for(let x=-140; x<124; x+=5){ if(hw(x,15.5) < 3 || inR(x, [[105,116],[124,134], ...boatX[s].map(b=>[b-7,b+7])])) continue; onHull(box(0.08,6.0,0.12,0.01), supM, x, 15.4, s, 0.03); }
  }
  // stiffener ribs under the deck overhangs
  for(const s of [-1,1]) for(let x=-146; x<100; x+=6){
    const e = edge(x,s), h0 = hw(x,19.5); if(e - h0 < 3) continue;
    const zc = (e + h0)/2, yc = 21.4, L = Math.hypot(e-h0, 3.0);
    const r = add(box(0.3, 0.9, L, 0.04), hullM, x, yc, s*zc); r.rotation.x = s*Math.atan2(3.0, e-h0) * -1;
  }
  // bulwark stanchions + rail along the ski-jump edges
  for(const s of [-1,1]){
    let prev = null;
    for(let x=104; x<=152; x+=2){ const z = s*(edge(x,s)-0.15), y = yTop(x);
      add(box(0.1,1.1,0.1), steel, x, y+0.55, z);
      if(prev) { const m = strip(prev[0], prev[1], x, z, 0.08, steel, 0.08); m.position.y = (yTop(prev[0])+y)/2 + 1.08; }
      prev = [x, z]; }
  }
  // refuelling / service stations in the deck edges
  for(const s of [-1,1]) for(let x=-132; x<100; x+=18){
    if(inR(x, s>0 ? [[-28,32],[27,53],[-59,-33]] : [[-64,-56]])) continue;
    const e = edge(x,s);
    add(box(2.2,0.06,1.6,0.01), deckDk, x, DY+0.02, s*(e-1.4));
    add(box(0.8,0.5,0.6,0.05), lineY, x-0.5, DY+0.25, s*(e-1.1));
    const r = add(cyl(0.35,0.35,0.5,8), dark, x+0.5, DY+0.35, s*(e-1.1)); r.rotation.x = Math.PI/2;
  }
  // folding whip antennas on deck-edge bases
  for(const s of [-1,1]) for(const x of [-118,-80,-20,60]){
    if(s>0 && (x==-20)) continue;
    const z = s*(edge(x,s)+1.0);
    add(box(0.5,0.4,0.5), steel, x, 24.6, z);
    const a = add(cyl(0.04,0.07,9,5), steel, x, 24.8+4.3*Math.cos(0.6), z + s*4.3*Math.sin(0.6)); a.rotation.x = s*0.6;
  }
  // chocks and FOD covers for parked aircraft
  function chocks(px,pz,hd){ const c=Math.cos(hd), sn=Math.sin(hd);
    for(const [lx,lz] of [[-1.2+0.75,2.25],[-1.2+0.75,-2.25],[-1.2-0.75,2.25],[-1.2-0.75,-2.25],[7.6+0.5,0]]){
      const x = px + lx*c + lz*sn, z = pz - lx*sn + lz*c; const m = add(box(0.35,0.3,0.5,0.04), lineY, x, DY+0.15, z); m.rotation.y = hd; } }
  for(const x of [-72,-88,-104,-120,-136]) chocks(x, 12.5, 0.95);
  chocks(4, 13.5, 0);
  // quarterdeck bollards inside the stern openings
  for(const z of [-10,0,10]) for(const dz of [-1.5,1.5]){ add(cyl(0.3,0.3,0.9,8), steel, -149.9, 19.65, z+dz); add(box(0.9,0.12,0.9,0.02), steel, -149.9, 19.2, z+dz); }
  // funnel louvres, pipes and ladder rungs on the tower
  for(let i=0;i<6;i++){ const x = -18.6+i*1.6;
    const a = add(box(1.0,3.0,0.12), dark, x-0.1*(i/6), 43.5, 22.42); a.rotation.x = 0.05;
    const b = add(box(1.0,3.0,0.12), dark, x-0.1*(i/6), 43.5, 29.78); b.rotation.x = -0.05; }
  for(const z of [23.6, 28.6]) add(cyl(0.25,0.25,12,6), steel, -8.4, 45.0, z);
  for(let i=0;i<12;i++) add(box(0.06,0.06,0.9), steel, 9.05 - i*0.2, 53.4+i*1.0, 26.1);
  add(box(0.08,12,0.08), steel, 9.0-1.1, 59.0, 25.6); add(box(0.08,12,0.08), steel, 9.0-1.1, 59.0, 26.6);
  // Kinzhal fire-control directors on the island corners
  for(const [x,z] of [[23.5,21.6],[23.5,30.8],[-21,21.6],[-21,30.8]]){
    add(cyl(0.7,0.8,0.8,8), steel, x, 33.4, z);
    add(box(1.4,1.2,1.4,0.1), supL, x, 34.4, z);
    const d = add(cyl(0.55,0.55,0.25,8), panelM, x+(x>0?0.8:-0.8), 34.5, z); d.rotation.z = Math.PI/2;
    add(new THREE.SphereGeometry(0.5,6,4,0,Math.PI*2,0,Math.PI/2), radome, x, 35.0, z);
  }
  // more window/door detail on T1 outboard face and T4 portholes
  for(let i=0;i<8;i++){ add(box(0.6,0.6,0.12), glass, -4+i*2.4, 50.5, 23.3); add(box(0.6,0.6,0.12), glass, -4+i*2.4, 50.5, 28.9); }
  for(let i=0;i<14;i++){ const x=-20+i*3.3; add(box(0.25,0.8,0.25), steel, x, DY+5.8, 20.6); add(box(0.25,0.8,0.25), steel, x, DY+5.8, 31.5); }

  // centreline lights on the angled deck, drop-line lights on the stern
  for(let x=-147; x<30; x+=3){ const z = axZ(x); if(inside(x,z)) add(box(0.3,0.1,0.3), mats.lamp, x, DY+0.05, z); }
  for(let i=0;i<8;i++) add(box(0.4,0.4,0.4), mats.lamp, -150.25, 24.4-i*0.9, axZ(-150));
  // transom portholes
  for(const y of [14.5, 16.5]) for(let i=0;i<12;i++){ const z = -15+i*2.7; add(box(0.2,0.55,0.55,0.02), portM, -150.05, y, z); }
  // draft marks (white ticks) at bow and stern
  for(const s of [-1,1]) for(const x of [-144,124]) for(let i=0;i<7;i++){ const y = 2+i*1.5; if(hw(x,y) < 2 || y < keel(x)+0.6) continue; onHull(box(0.9,0.25,0.12,0.01), white, x, y, s, 0.03); }
  // accommodation ladders folded against the hull
  for(const s of [-1,1]) for(const x of [-30, 20]){
    const g = hullGroup(x, 14.5, s, 0);
    add(box(9,0.25,0.3,0.03), steel, 0,1.0,0.15, g); add(box(9,0.25,0.3,0.03), steel, 0,-1.0,0.15, g);
    for(let i=0;i<9;i++) add(box(0.15,2.0,0.2,0.02), steel, -4+i*1.0,0,0.15, g);
    add(box(1.6,2.6,0.3,0.03), dark, 5.4,0.4,0.05, g);
  }
  // whip antennas on T2 roof aft, mushroom vents on T1 roof
  for(let i=0;i<4;i++) for(const z of [21.9,30.3]){ add(cyl(0.15,0.2,0.4,6), steel, -19+i*2.2, 39.2, z); add(cyl(0.03,0.05,5,5), steel, -19+i*2.2, 41.9, z); }
  for(let i=0;i<9;i++){ add(cyl(0.2,0.2,0.6,6), steel, 23+(i%3)*0.9, 33.3, 22.5+Math.floor(i/3)*3.2); add(cyl(0.4,0.4,0.25,6), steel, 23+(i%3)*0.9, 33.7, 22.5+Math.floor(i/3)*3.2); }
  // Kashtan magazine hatches on their sponsons
  for(const [x,s] of [[108,1],[108,-1],[93,1],[93,-1],[-128,1],[-128,-1],[-142,1],[-142,-1]]){ const e = edge(x,s);
    add(box(1.2,0.1,1.2,0.02), deckDk, x-3.2, 25.02, s*(e+1.8)); add(box(1.2,0.1,1.2,0.02), deckDk, x+3.2, 25.02, s*(e+1.8)); }

  // railing along the outboard edge of the island sponson
  for(let x=-23.5; x<=27.5; x+=1.7) add(box(0.09,1.1,0.09), steel, x, DY+0.55, 31.65);
  add(box(51,0.08,0.08), steel, 2, DY+1.08, 31.65); add(box(51,0.06,0.06), steel, 2, DY+0.6, 31.65);
  // red foul line along the landing area, yellow taxi lines
  for(let x=-140; x<20; x+=6){ const z1 = axZ(x)+14.5, z2 = axZ(x+5)+14.5; if(inside(x,z1)&&inside(x+5,z2)) strip(x,z1,x+5,z2,0.3,lineR); }
  for(let x=-140; x<-40; x+=6) strip(x, 6.0, x+4, 6.0, 0.3, lineY);
  for(let x=-30; x<44; x+=6) strip(x, 17.0, x+4, 17.0, 0.3, lineY);

  // deck crane and fire tender, starter carts
  { const g = group(-14, DY, 15.2);
    add(box(6,1.2,2.6,0.12), tracM, 0,1.1,0, g); add(box(1.6,1.4,2.4,0.12), tracM, 2.4,2.3,0, g); add(box(1.4,0.7,2.45), glass, 2.5,2.5,0, g);
    for(const x of [-2,0,2]) for(const z of [-1.3,1.3]){ const w = add(cyl(0.5,0.5,0.35,10), mats.rubber, x,0.5,z, g); w.rotation.x = Math.PI/2; }
    add(cyl(0.6,0.7,0.6,8), steel, -1.2,2.0,0, g);
    const jib = add(box(7.5,0.5,0.5,0.06), tracM, 1.6,3.9,0, g); jib.rotation.z = 0.45;
    add(cyl(0.03,0.03,3.2,5), steel, 5.0,4.2,0, g); add(box(0.4,0.4,0.4), dark, 5.0,2.5,0, g); }
  { const g = group(-29, DY, 8); g.rotation.y = 0.3;
    add(box(5,1.6,2.3,0.12), lineR, 0,1.4,0, g); add(box(1.4,1.0,2.25), glass, 1.9,1.9,0, g);
    add(cyl(0.12,0.12,1.6,6), steel, -0.5,2.4,0, g).rotation.z = Math.PI/2;
    for(const x of [-1.6,1.6]) for(const z of [-1.15,1.15]){ const w = add(cyl(0.45,0.45,0.3,10), mats.rubber, x,0.45,z, g); w.rotation.x = Math.PI/2; } }
  for(const [x,z] of [[-66,18],[-98,19.5],[30,4],[-115,-1]]){ add(box(1.6,0.8,1.0,0.08), tracM, x, DY+0.7, z); for(const dx of [-0.55,0.55]){ const w = add(cyl(0.3,0.3,1.1,8), mats.rubber, x+dx, DY+0.3, z); w.rotation.x = Math.PI/2; } }
  // life rings on the island railings
  for(const x of [-15,-5,5,15]) for(const z of [20.85,31.25]){ const r = add(new THREE.TorusGeometry(0.4,0.1,4,8), lineR, x, 34.0, z); }
  tractor(-60, 3, 0.4); tractor(-96, 2, -0.3); tractor(22, 12, 0); tractor(76, 15, 1.2);
}});
