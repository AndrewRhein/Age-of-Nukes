registerVehicle({ id:'tugboat', nation:'United States', name:'Harbor Tug', role:'Pushes and tows big ships in port', naval:true, draft:3, build(K){
  const { THREE, root, add, box, cyl, extrude, plate, frustum, group, M, paint, mats } = K;
  const lerp = (a,b,t) => a+(b-a)*t, cl = (v,a=0,b=1) => Math.max(a, Math.min(b, v)), V = (x,y,z) => new THREE.Vector3(x,y,z);
  // ---- helpers ----
  function geoFrom(pos){
    const g = new THREE.BufferGeometry(), n = pos.length/3, uv = new Float32Array(n*2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    for(let i=0;i<n;i++){ uv[i*2] = pos[i*3]+pos[i*3+2]*0.7; uv[i*2+1] = pos[i*3+1]+pos[i*3+2]*0.7; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  // several placed geometries joined into one: list of [geo, x, y, z]
  function join(list){
    const pos = [];
    list.forEach(([g,x=0,y=0,z=0]) => { const p = (g.index ? g.toNonIndexed() : g).attributes.position; for(let i=0;i<p.count;i++) pos.push(p.getX(i)+x, p.getY(i)+y, p.getZ(i)+z); });
    return geoFrom(pos);
  }
  function rod(a, b, r, mat, parent=root, seg=6){
    const A = V(...a), B = V(...b), d = B.clone().sub(A), m = add(cyl(r, r, d.length(), seg), mat, 0, 0, 0, parent);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize()); return m;
  }
  const rot = (m, x=0, y=0, z=0) => { m.rotation.set(x,y,z); return m; };
  const quad = (o,a,b,c,d) => o.push(...a,...b,...c, ...a,...c,...d);
  // ---- hull surface: H.xs/xb = stern/bow x at level y, H.W(t,y) = half width, H.sheer(x,y) = rise ----
  const hw = (x,y) => Math.max(0, H.W(cl((x-H.xs(y))/(H.xb(y)-H.xs(y))), y));
  function hp(s, y, side, o, x0, x1){
    const x = lerp(x0 === undefined ? H.xs(y) : x0, x1 === undefined ? H.xb(y) : x1, s);
    return [x, y + H.sheer(x,y), side*Math.max(0, hw(x,y)+o)];
  }
  // strip of hull side between two levels; th > 0 makes it a free-standing bulwark with an inside face
  function band(y0, y1, mat, {x0, x1, off=0, th=0, n=30, parent=root}={}){
    const o = [], S = []; for(let i=0;i<=n;i++) S.push(0.5-0.5*Math.cos(Math.PI*i/n));
    const P = (s,y,d,e=0) => hp(s, y, d, off-e, x0, x1);
    for(let i=0;i<n;i++) for(const d of [1,-1]){
      const [a,b] = d > 0 ? [S[i],S[i+1]] : [S[i+1],S[i]];
      quad(o, P(a,y0,d), P(b,y0,d), P(b,y1,d), P(a,y1,d));
      if(th || off > 0) quad(o, P(a,y1,d), P(b,y1,d), P(b,y1,d,th||off+0.05), P(a,y1,d,th||off+0.05));
      if(!th && off > 0) quad(o, P(a,y0,d,off+0.05), P(b,y0,d,off+0.05), P(b,y0,d), P(a,y0,d));
      if(th) quad(o, P(b,y0,d,th), P(a,y0,d,th), P(a,y1,d,th), P(b,y1,d,th));
    }
    for(const [s,f] of [[0,-1],[1,1]]){
      const full = !th || P(s,y1,1)[2] < 1;
      if(full){ const a = P(s,y0,f), b = P(s,y0,-f), c = P(s,y1,-f), e = P(s,y1,f); quad(o, a, b, c, e); }
      else for(const d of [1,-1]){ const e1 = P(s,y0,d), e2 = P(s,y0,d,th), e3 = P(s,y1,d,th), e4 = P(s,y1,d); d*f > 0 ? quad(o,e1,e2,e3,e4) : quad(o,e2,e1,e4,e3); }
    }
    return add(geoFrom(o), mat, 0, 0, 0, parent);
  }
  function deck(y, mat, {x0, x1, off=0, down=false, n=30}={}){
    const o = [];
    for(let i=0;i<n;i++){ const a = 0.5-0.5*Math.cos(Math.PI*i/n), b = 0.5-0.5*Math.cos(Math.PI*(i+1)/n), P = (s,d) => hp(s,y,d,off,x0,x1);
      down ? quad(o, P(a,-1), P(b,-1), P(b,1), P(a,1)) : quad(o, P(a,1), P(b,1), P(b,-1), P(a,-1)); }
    return add(geoFrom(o), mat);
  }
  // hand rail through points [x,y,z]: posts plus two bars
  function rail(pts, h, mat, {step=2, r=0.06, bars=[1,0.52], parent=root}={}){
    for(let i=0;i<pts.length-1;i++){
      const a = pts[i], b = pts[i+1], L = Math.hypot(b[0]-a[0], b[2]-a[2]), n = Math.max(1, Math.round(L/step));
      for(const k of bars) rod([a[0],a[1]+h*k,a[2]], [b[0],b[1]+h*k,b[2]], r, mat, parent, 5);
      for(let j=i?1:0;j<=n;j++){ const x = lerp(a[0],b[0],j/n), y = lerp(a[1],b[1],j/n), z = lerp(a[2],b[2],j/n); rod([x,y-0.05,z],[x,y+h,z], r, mat, parent, 5); }
    }
  }
  function prop(x, y, z, r, mat, hubMat){
    const g = group(x,y,z); g.name = 'propeller'; rot(add(cyl(r*0.16,r*0.2,r*0.6,10), hubMat, 0,0,0, g), 0,0,Math.PI/2);
    for(let i=0;i<4;i++){ const b = group(0,0,0,g); b.rotation.x = i*Math.PI/2; const m = add(box(r*0.1,r*0.9,r*0.6,0.03), mat, 0,r*0.53,0, b); m.rotation.y = 0.6; }
    return g;
  }
  const ramp = (y,ks) => { for(let i=1;i<ks.length;i++) if(y <= ks[i][0]) return lerp(ks[i-1][1], ks[i][1], cl((y-ks[i-1][0])/(ks[i][0]-ks[i-1][0]))); return ks[ks.length-1][1]; };
  const WL = 3, DK = 4.2;
  const H = {
    xs: y => ramp(y, [[0,-8.4],[1.6,-9],[2.8,-11.6],[4.2,-11.9],[9,-11.9]]),
    xb: y => ramp(y, [[0,8.6],[3,10.6],[4.2,11.2],[5.4,11.7]]),
    sheer: (x,y) => cl((y-WL)/(DK-WL))*(1.5*Math.pow(cl((x+1)/12),1.7) + .25*Math.pow(cl((-x-5)/7),2)),
    W(t,y){
      const base = 4.45*ramp(y, [[0,.3],[.5,.55],[1.4,.86],[2.8,.98],[4.2,1],[6,1.02]]);
      const e = ramp(y, [[0,.2],[1.6,.25],[2.8,.72],[4.2,.8]]), a = cl((.24-t)/.24), u = cl((t-ramp(y,[[0,.45],[3,.56],[4.2,.62]]))/(1-ramp(y,[[0,.45],[3,.56],[4.2,.62]])));
      return base*(1-(1-e)*Math.pow(a,2.6))*Math.pow(1-Math.pow(u,2.3),.72);
    } };
  const T = mats.team, white = paint(0xf2efe6), buff = paint(0xd7a548), hull = paint(0x24292e), red = paint(0x9e3527), deckM = paint(0x4d6f5d), wood = paint(0x9a6a3e), orange = paint(0xef6a1f), yellow = paint(0xe9b730),
    rust = paint(0x8a4a26), grey = paint(0x9aa19f), glass = mats.glass, dark = mats.dark, steel = mats.steel, rubber = mats.rubber, bronze = M(0xb8893a,{roughness:.5}), rope = M(0xcdb98a), lampM = M(0xfff3c4);
  const dy = x => DK+H.sheer(x,DK);           // deck height at x
  // ---- hull ----
  [[0,.5],[.5,1.4],[1.4,2.2],[2.2,2.8],[2.8,3.1]].forEach(([a,b]) => band(a,b,red)); band(3.1,3.3,white,{off:.05}); band(3.1,3.7,hull); band(3.7,DK,hull);
  deck(0,red,{down:true}); deck(DK,deckM);
  band(DK-.02,DK+.9,T,{th:.16}); band(DK+.88,DK+1.04,white,{off:.06,th:.3});
  { const y = dy(-11.9), w = 2*hw(-11.9,DK); add(box(.18,.95,w-.02,.02),T,-11.84,y+.44,0); add(box(.4,.17,w+.1,.03),white,-11.8,y+.97,0); add(box(.2,.34,w+.2,.03),rubber,-11.98,y-.17,0); }
  band(DK-.32,DK,rubber,{off:.2}); band(3.42,3.6,rubber,{off:.12});      // rubbing strakes
  extrude([[-8.5,0],[7,0],[7,.3],[-8.5,.35]],.5,red);
  // twin screws in nozzles, rudders
  for(const s of [1,-1]){
    prop(-9.7,1.2,s*1.45,.92,bronze,bronze); const n = add(new THREE.TorusGeometry(1.05,.16,6,18),red,-9.7,1.2,s*1.45); n.rotation.y = Math.PI/2; n.scale.z = 2.2;
    rot(add(cyl(.16,.16,2.4,8),steel,-8.6,1.2,s*1.45),0,0,Math.PI/2); add(box(.5,.9,.25),red,-9.7,2.45,s*1.45);
    add(box(.95,2.2,.2),red,-10.9,1.45,s*1.45); rod([-10.8,2,s*1.45],[-10.8,3.2,s*1.45],.12,steel);
  }
  // ---- fenders: tyres hung round the hull on chains, big ones at bow and stern ----
  function tyre(x,y,z,yaw,r=.56,tb=.21,hang=true){
    const g = group(x,y,z); g.name = 'tyre'; g.rotation.y = yaw;    // local +Z looks away from the hull
    add(new THREE.TorusGeometry(r,tb,8,16),rubber,0,0,0,g); add(new THREE.TorusGeometry(r,tb*.5,5,16),mats.track,0,0,tb*.72,g);
    for(let i=0;i<8;i++){ const a = i*Math.PI/4; rot(add(box(.1,tb*1.5,.1,0),mats.pad,Math.cos(a)*r,Math.sin(a)*r,tb*.93,g),0,0,a+Math.PI/2); }
    if(hang) for(const s of [1,-1]) rod([s*.2,r*.8,0],[s*.3,r+.62,-.36],.045,steel,g,5);
  }
  for(const s of [1,-1]) [-9.6,-7.7,-5.8,-3.9,-2,-.1,1.8,3.7,5.5,7.1,8.4].forEach(x => {
    const h = .15, dz = (hw(x+h,DK)-hw(x-h,DK))/(2*h), yaw = Math.atan2(-dz,1), nx = Math.sin(yaw), nz = Math.cos(yaw), y = dy(x)-.35, o = .42;
    tyre(x+nx*o, y, s*(hw(x,DK)+nz*o), s>0 ? yaw : Math.PI-yaw);
  });
  for(const z of [-2.6,-1.3,0,1.3,2.6]) tyre(-12.27,dy(-11.9)-.45,z,-Math.PI/2,.5,.2);
  // bow pudding: fat stacked rubber roll wrapped round the stem
  for(const [k,r] of [[-.15,.42],[.6,.36]]){ const pts = []; for(let i=-6;i<=6;i++){ const q = Math.abs(i)/6, x = lerp(11.25,9.2,Math.pow(q,1.7)); pts.push(V(x+.36-.16*q,dy(10)+k,Math.sign(i)*(hw(x,DK+.4)+.26*q))); }
    for(const e of [pts[0],pts[12]]) add(new THREE.SphereGeometry(r*1.02,8,6),rubber,e.x,e.y,e.z);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),26,r,8),rubber); }
  tyre(12.15,dy(10.8)-.1,0,Math.PI/2,.62,.24,false);
  for(const s of [1,-1]) tyre(11.2,dy(10.3)-.05,s*1.75,Math.PI/2-s*.75,.6,.23,false);

  // ---- deckhouse ----
  const h0 = DK-.05, h1 = 7.0, cut = (x0,x1,z,c) => [[x0,-z],[x1-c,-z],[x1,-z+c],[x1,z-c],[x1-c,z],[x0,z]];
  plate(cut(-3.4,5.8,2.75,1.3),h0,h1,white); plate(cut(-3.8,6.3,3.1,1.4),h1,h1+.18,buff); plate(cut(-3.5,5.9,2.85,1.34),h1-.62,h1-.32,T,root,0);
  for(const s of [1,-1]){
    for(const x of [-.6,.8,2.2,3.6]){ rot(add(cyl(.42,.42,.12,14),steel,x,5.75,s*2.77),Math.PI/2); rot(add(cyl(.31,.31,.16,14),glass,x,5.75,s*2.78),Math.PI/2); }
    add(box(.95,1.75,.14,.03),T,-2.2,5.2,s*2.77); add(box(.5,.45,.18,.02),glass,-2.2,5.6,s*2.78); add(cyl(.05,.05,.25,6),dark,-1.88,5.15,s*2.88);
    const r = add(new THREE.TorusGeometry(.36,.12,6,14),orange,5.25,6.0,s*2.35); r.rotation.y = s*.785; 
    for(const x of [-.6,2.2]) add(box(.14,.75,.05,0),rust,x+.05,5.0,s*2.76);
    // white hand rails on deckhouse roof and davit raft canister
    rail([[-3.6,h1+.15,s*2.95],[4.75,h1+.15,s*2.95],[6.1,h1+.15,s*1.6]],.95,white,{r:.045,step:1.25});
    rot(add(cyl(.38,.38,1.35,12),white,-.6+.2,h1+.75,s*2.35),0,0,Math.PI/2); for(const x of [-.8,0]){ add(box(.12,.6,.7,.02),steel,x,h1+.4,s*2.35); rot(add(cyl(.41,.41,.09,12),T,x,h1+.75,s*2.35),0,0,Math.PI/2); }
  }
  rail([[6.1,h1+.15,-1.6],[6.1,h1+.15,1.6]],.95,white,{r:.045,step:1.1});
  for(const z of [-.75,.75]) add(box(.14,.75,.85,.02),glass,5.82,6.0,z);
  // ---- tall wheelhouse ----
  const pB = cut(.6,5.0,2.05,1.0), pM = cut(.6,5.0,2.05,1.0), w0 = h1+.15, w1 = w0+2.5;
  const wh = group(0,0,0); wh.name = 'wheelhouse';
  plate(pB,w0,w1,white,wh); plate(cut(.5,5.1,2.15,1.04),w0+1.75,w0+2.2,T,wh,0);
  add(box(.9,1.75,.12,.03),T,1.4,w0+.95,2.06,wh); add(box(.9,1.75,.12,.03),T,1.4,w0+.95,-2.06,wh);
  for(const s of [1,-1]){ add(box(.7,.6,.12,.02),glass,3.0,w0+1.1,s*2.06,wh); }  for(const z of [-.55,.55]) add(box(.12,.6,.75,.02),glass,5.02,w0+1.1,z,wh);
  plate(cut(.1,5.5,2.55,1.25),w1,w1+.16,buff,wh);
  const g0 = w1+.16, g1 = g0+.6, g2 = g1+1.25, A = cut(.75,4.75,1.95,1.05), B = cut(.55,5.15,2.2,1.15);
  frustum(A,A,g0,g1,white,wh); const inn = q => q.map(([x,z]) => [2.7+(x-2.7)*.985,z*.985]); frustum(inn(A),inn(B),g1,g2,glass,wh);
  for(let i=0;i<6;i++){ const a = A[i], b = B[i], c = A[(i+1)%6], d = B[(i+1)%6], len = Math.hypot(c[0]-a[0],c[1]-a[1]), n = len>3?3:len>1.7?2:1;
    for(let k=0;k<n;k++) rod([lerp(a[0],c[0],k/n),g1-.05,lerp(a[1],c[1],k/n)],[lerp(b[0],d[0],k/n),g2+.05,lerp(b[1],d[1],k/n)],.08,white,wh); }
  plate(cut(.2,5.75,2.6,1.35),g2,g2+.32,white,wh); plate(cut(.4,5.5,2.35,1.25),g2+.3,g2+.44,T,wh);
  // outside steps up to the wheelhouse walkway, rail
  for(const s of [1,-1]){ rail([[.2,w1+.14,s*2.45],[4.2,w1+.14,s*2.45],[5.4,w1+.14,s*1.3]],.8,white,{r:.04,step:1.1}); }
  rail([[5.4,w1+.14,-1.3],[5.4,w1+.14,1.3]],.8,white,{r:.04,step:.9});
  for(const x of [-1.0,-.55]) rod([x-.5,h1+.15,-1.7],[x+1.0,w1+.1,-1.7+0],.05,steel); 
  for(let i=1;i<9;i++) add(box(.45,.06,.5,0),steel,-1.28+i*.165,h1+.15+i*.29,-1.7);
  // wheelhouse roof: radar, searchlights, horn, mast
  const rf = g2+.42;
  for(const s of [1,-1]){ add(cyl(.09,.12,.45,8),steel,4.4,rf+.2,s*1.25); const l = group(4.4,rf+.6,s*1.25); l.name = 'searchlight'; rot(add(cyl(.34,.24,.5,12),dark,0,0,0,l),0,0,-Math.PI/2); rot(add(cyl(.29,.29,.06,12),lampM,.26,0,0,l),0,0,-Math.PI/2);
    add(box(.4,.42,.26,.03),s>0?M(0x25a050):mats.red,3.4,g2+.16,s*2.66); }
  add(cyl(.12,.16,.6,8),grey,3.1,rf+.25,.9); add(box(.26,.22,1.9,.04),white,3.1,rf+.62,.9); add(cyl(.22,.26,.3,10),grey,2.9,rf+.1,-1.0); add(new THREE.SphereGeometry(.42,12,8),white,2.9,rf+.55,-1.0);
  const mast = group(1.5,rf,0); mast.name = 'mast'; add(cyl(.1,.2,4.4,10),buff,0,2.15,0,mast); for(const s of [1,-1]) rod([-.75,-.1,s*.8],[0,2.6,0],.07,buff,mast);
  add(box(.12,.12,2.2,.02),buff,0,3.1,0,mast); add(box(.5,.1,.9),grey,.3,2.0,0,mast); add(box(.2,.18,1.4,.03),white,.4,2.3,0,mast); add(cyl(.08,.08,.25,6),grey,.4,2.13,0,mast);
  for(const y of [1.4,2.7,3.5]) add(cyl(.13,.13,.26,8),lampM,.22,y,0,mast); for(const y of [1.4,2.7,3.5]) add(box(.2,.06,.2,0),dark,.14,y-.14,0,mast); add(cyl(.12,.12,.24,8),mats.red,0,4.45,0,mast);
  for(const s of [1,-1]){ rod([0,3.1,s*1.05],[0,4.7+s*.3,s*1.05],.03,dark,mast); }
  // ---- big funnel ----
  const oval = (cx,a,b,n=14) => Array.from({length:n},(_,i) => [cx+Math.cos(i/n*2*Math.PI)*a, Math.sin(i/n*2*Math.PI)*b]);
  const fg = group(0,0,0); fg.name = 'funnel'; const F = (y0,y1,g,m) => { const f = y => cl((y-7)/6), q = y => oval(-2.0-f(y)*.35,1.5-f(y)*.16+g,1.32-f(y)*.14+g); return frustum(q(y0),q(y1),y0,y1,m,fg); };
  F(h1+.1,h1+.45,.14,buff); F(h1+.4,11.7,0,T); F(9.7,10.6,.03,white); F(11.6,12.7,.05,dark); F(12.6,12.82,.14,steel);
  for(const z of [.45,-.45]){ add(cyl(.27,.27,1.1,10),steel,-2.4,13.1,z,fg); add(cyl(.33,.33,.14,10),dark,-2.4,13.6,z,fg); }
  add(cyl(.09,.09,1.5,8),mats.brass,-.95,12,0,fg); add(cyl(.18,.1,.35,8),mats.brass,-.95,12.8,0,fg); add(box(.35,.12,.2,0),steel,-1.05,11.4,0,fg);
  for(const s of [1,-1]) for(let i=0;i<4;i++) add(box(.9,.09,.16,0),dark,-2.05,8.1+i*.24,s*1.27,fg);
  // cowl vents
  for(const s of [1,-1]){ const x = -3.0, z = s*2.1; add(cyl(.2,.24,1.1,10),white,x,h1+.65,z); const c = add(new THREE.SphereGeometry(.4,10,8),white,x,h1+1.35,z); const m = add(cyl(.36,.3,.22,12),mats.red,x+.36,h1+1.4,z); m.rotation.z = -Math.PI/2; }
  // ---- towing winch on the aft deck ----
  const wx = -5.4, wyy = dy(wx);
  add(box(2.5,.22,3.6,.05),steel,wx,wyy+.08,0);
  const win = group(wx,wyy+1.2,0); win.name = 'winch_drum';
  rot(add(cyl(.72,.72,2.1,16),rope,0,0,0,win),Math.PI/2); for(let i=0;i<7;i++) add(new THREE.TorusGeometry(.72,.085,5,18),i%2?rope:M(0xb39c6c),0,0,-.84+i*.28,win);
  for(const s of [1,-1]){ rot(add(cyl(1.08,1.08,.14,18),yellow,0,0,s*1.1,win),Math.PI/2); rot(add(cyl(.3,.3,.2,10),dark,0,0,s*1.2,win),Math.PI/2);
    extrude([[wx-1.0,wyy+.1],[wx+1.0,wyy+.1],[wx+.35,wyy+1.5],[wx-.35,wyy+1.5]],.2,T,s*1.36); }
  add(box(1.1,1.1,.75,.08),grey,wx+.2,wyy+.7,-1.75+.0); rot(add(cyl(.34,.34,.5,12),T,wx,wyy+1.2,1.65),Math.PI/2);
  rod([wx-.5,wyy+1.65,0],[-8.55,dy(-8.5)+1.28,0],.065,rope);          // tow line to the bitt
  // H-bitt with hook, tow bow over the after deck
  const bx = -8.6, byy = dy(bx); for(const s of [1,-1]){ add(cyl(.24,.24,1.6,10),yellow,bx,byy+.75,s*.65); add(cyl(.32,.32,.14,10),dark,bx,byy+1.55,s*.65); } rot(add(cyl(.2,.2,2.2,10),yellow,bx,byy+1.1,0),Math.PI/2);
  rot(add(new THREE.TorusGeometry(.26,.09,6,12,4.6),steel,bx-.42,byy+1.1,0),Math.PI/2,0,.8);
  const arc = []; for(let i=0;i<=10;i++){ const a = i/10*Math.PI, zz = hw(-7.2,DK)-.25; arc.push(V(-7.2,dy(-7.2)+.7+Math.sin(a)*1.75,Math.cos(a)*zz)); }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc),22,.13,7),yellow); for(const s of [1,-1]) rod([-7.2,dy(-7.2),s*(hw(-7.2,DK)-.25)],[-7.2,dy(-7.2)+.75,s*(hw(-7.2,DK)-.25)],.14,yellow);
  // wooden work deck planks, hatch, bitts, rope coils
  for(let i=0;i<9;i++) add(box(3.0,.08,.42,.01),wood,-9.6+.0,dy(-9.6)+.05,-1.96+i*.49);
  const bitt = (x,z) => { const y = dy(x); add(box(1.1,.14,.45,.02),dark,x,y+.07,z); for(const k of [.3,-.3]){ add(cyl(.15,.15,.75,8),dark,x+k,y+.42,z); add(cyl(.21,.21,.1,8),dark,x+k,y+.8,z); } };
  for(const s of [1,-1]){ bitt(-10.6,s*2.75); bitt(-.2,s*3.75); bitt(8.0,s*2.3); 
    for(let i=0;i<3;i++){ const c = add(new THREE.TorusGeometry(.42-i*.06,.09,5,14),rope,-7.6+.0,dy(-7.6)+.1+i*.14,s*2.7); c.rotation.x = Math.PI/2; }
    for(const x of [-9,-5.5,-1.5,2.5]) add(box(.5,.18,.1,0),dark,x,dy(x)+.12,s*(hw(x,DK)+.02)); }
  // foredeck: anchor windlass and rope drum
  const fx = 8.1, fy = dy(fx); add(box(1.2,.2,2.0),steel,fx,fy+.12,0); rot(add(cyl(.42,.42,1.2,12),rope,fx,fy+.65,0),Math.PI/2); for(const s of [1,-1]) rot(add(cyl(.62,.62,.12,14),T,fx,fy+.65,s*.62),Math.PI/2); add(box(.6,.7,.35),grey,fx,fy+.5,.95);
  // fire monitors on the wheelhouse walkway
  for(const s of [1,-1]){ const m = group(5.1,w1+.15,s*1.75+0); m.name = 'monitor'; add(cyl(.12,.16,.5,8),mats.red,-.1,.2,0,m); rod([-.2,.5,0],[.85,.85,0],.1,mats.red,m,8); add(cyl(.13,.13,.1,8),dark,-.1,.48,0,m); }
}});
