// Fast attack boat in the style of the 15 m IRGCN stepped-hull types. 1 unit = 1 m, true sizes throughout.
registerVehicle({ id:'ir-speedboat', nation:'Iran', name:'Armed speedboat', role:'Fast swarm attack boat with rocket launcher and heavy machine gun', naval:true, draft:.98,
build(K){
  const {THREE, root, add, box, cyl, group, M, camo, paint, mats} = K, PI = Math.PI, T = mats.team, S = {flatShading:false}, SS = [1,-1];
  const hullM = camo(['#90a4ae','#7f949f','#9babb2'],{scale:.5,seed:4,flatShading:false}), deckM = camo(['#566a75','#495c67','#607480'],{scale:.5,seed:9,flatShading:false}), skid = paint(0x3f4c54,S), bot = paint(0x2a2e30,S), trim = paint(0x54656f,S), gun = paint(0x3b4041,S), tubeM = paint(0x555d4c,S), cowl = paint(0x34393b,S);
  const black = M(0x1a1c1d,S), grey = M(0x596165,S), steel = M(0x7a8386,S), pad = M(0x2b3032,S), glass = M(0x22323a,{roughness:.25,flatShading:false}), white = M(0xa4a9a6,S), olive = M(0x515741,S), screen = M(0x27404a,{roughness:.3}), brass = mats.brass;
  const B = new THREE.BoxGeometry(1,1,1), C20 = cyl(1,1,1,20), C8 = cyl(1,1,1,8), V = (x,y,z) => new THREE.Vector3(x,y,z), up = V(0,1,0), clamp = (v,a=0,b=1) => Math.min(b,Math.max(a,v));
  const SUP = new THREE.SphereGeometry(1,24,16); { const p = SUP.attributes.position, f = v => Math.sign(v)*Math.pow(Math.abs(v),.5); for(let i=0;i<p.count;i++) p.setXYZ(i,f(p.getX(i)),f(p.getY(i)),f(p.getZ(i))); SUP.computeVertexNormals(); }
  const b = (m,x,y,z,w,h,d,p=root) => { const o = add(B,m,x,y,z,p); o.scale.set(w,h,d); return o; };
  const sup = (m,x,y,z,w,h,d,p=root) => { const o = add(SUP,m,x,y,z,p); o.scale.set(w/2,h/2,d/2); return o; };  // soft-cornered block
  const c = (m,x,y,z,r,h,p=root,g=C20) => { const o = add(g,m,x,y,z,p); o.scale.set(r,h,r); return o; };
  const cx = (...a) => { const o = c(...a); o.rotation.z = -PI/2; return o; }, cz = (...a) => { const o = c(...a); o.rotation.x = PI/2; return o; };
  const bar = (m,a,e,r,p=root) => { const A = V(...a), D = V(...e).sub(A), o = c(m,0,0,0,r,D.length(),p,C8); o.position.copy(A).addScaledVector(D,.5); o.quaternion.setFromUnitVectors(up,D.normalize()); return o; };
  const tube = (m,pts,r,p=root,n=28) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => V(...q)),false,'catmullrom',.4),n,r,8),m,0,0,0,p);
  // ---- hull lines: keel, chine, sheer
  const XA = -6.9, XF = 7.7, pw = (v,e) => Math.pow(Math.max(0,v),e);
  const KY = x => .3+1.72*pw((x-1.5)/6.2,2.5), CYy = x => .84+1.38*pw(x/7.7,2.3), CZ = x => 1.36*pw(1-pw((x+1.5)/9.2,2.5),.9);
  const SHy = x => 1.88+.52*pw((x+2)/9.7,1.7), SZ = x => x < 0 ? 1.6-.12*(x/7)**2 : 1.6*pw(1-pw(x/7.7,2.7),.72);
  const CR = x => x > 1.7 ? .1+.2*pw((7.7-x)/6,.8) : x > 0 ? .05+.25*x/1.7 : .05;
  const bottom = (x,t) => [KY(x)+(CYy(x)-KY(x))*(t-.1*Math.sin(t*PI)*clamp((x-1)/5)), CZ(x)*t], sideF = (x,t) => [CYy(x)+(SHy(x)-CYy(x))*t, CZ(x)+(SZ(x)-CZ(x))*pw(t,1+.7*clamp((x-1)/5))];
  const deckF = (x,f) => [SHy(x)+CR(x)*(1-f*f), f*SZ(x)], dY = (x,z=0) => deckF(x,clamp(z/SZ(x),-1,1))[0];
  // thin slab laid on a surface f(x,t) → [y,z]; bounds of t may depend on x
  function slab(f,x0,x1,t0,t1,off,mat,nx=2,nt=1,inn=.02,s=1){
    const g = new THREE.BoxGeometry(1,1,1,nx,1,nt), p = g.attributes.position, uv = g.attributes.uv, q = (v,x) => typeof v === 'function' ? v(x) : v, P = (x,t) => { const r = f(x,t); return V(x,r[0],r[1]*s); }, e = .004;
    const N = (x,t) => { x = Math.min(x,XF-.02); const n = P(x+e,t).sub(P(x-e,t)).cross(P(x,t+e).sub(P(x,t-e))).normalize(); return n; };
    const xm = (x0+x1)/2, tm = (q(t0,xm)+q(t1,xm))/2, nm = N(xm,tm), ref = f === deckF ? V(0,1,0) : f === bottom ? V(0,-1,.3*s) : V(0,0,s), fl = nm.dot(ref) < 0 ? -1 : 1;  // outward sign
    for(let i=0;i<p.count;i++){ const u = p.getX(i)+.5, x = x0+u*(x1-x0), w = p.getZ(i)+.5, k = fl > 0 ? 1-w : w, t = q(t0,x)+(q(t1,x)-q(t0,x))*k, o = P(x,t).addScaledVector(N(x,t),fl*(p.getY(i) > 0 ? off : -inn)); p.setXYZ(i,o.x,o.y,s*Math.max(f === deckF ? -9 : 0,o.z*s)); uv.setXY(i,x*.5,f === deckF ? o.z*.5 : o.y*.5+.3); }
    g.computeVertexNormals(); return add(g,mat); }
  const both = (f,...a) => SS.map(s => { const r = a.slice(); while(r.length < 9) r.push([2,1,.02][r.length-6]); return slab(f,...r,s); });
  const wl = y => x => clamp((y-CYy(x))/(SHy(x)-CYy(x)));
  both(bottom,XA,XF,0,1,.0,bot,70,8,.03); both(sideF,XA,XF,0,1,.0,hullM,80,8,.03); both(sideF,XA,4.6,0,wl(1.07),.012,bot,50,1);
  for(const t of [.42,.72]) both(bottom,XA,4.8,t,t+.05,.035,bot,40,1); both(sideF,XA,6.6,0,.045,.05,bot,50,1);
  both(sideF,XA,XF-.05,.92,1,.045,black,80,1);                    // rubber rub rail
  both(sideF,XA,7.1,.76,.835,.014,T,70,1);                        // team stripe
  both(sideF,XA,6.9,.52,.545,.012,trim,60,1);                     // moulded styling crease
  { const pts = [], P = x => { const l = []; for(let i=0;i<=4;i++) l.push(bottom(x,i/4)); for(let i=1;i<=6;i++) l.push(sideF(x,i/6)); return l; }, L = P(XA), sh = new THREE.Shape([...L.map(([y,z]) => new THREE.Vector2(z,y)),...L.slice(1).reverse().map(([y,z]) => new THREE.Vector2(-z,y))]);
    const g = new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}); g.rotateY(-PI/2); add(g,trim,XA+.03,0,0); }
  // side fittings: air inlets, drains, exhaust skin fittings, step vents, number
  for(let i=0;i<4;i++) both(sideF,-4.7+i*.26,-4.54+i*.26,.3,.46,.016,black);
  for(const x of [-.2,.1]) both(sideF,x,x+.16,.02,.42,.016,black);
  for(const x of [-5.7,-2.9,1.4,3.6]) both(sideF,x,x+.07,.62,.68,.03,steel);
  const DG = {2:'abged',7:'abc'}, dig = (ch,x,s,m,o,dx=0,dt=0) => { const h = .36, w = .22, t = .055, q = v => (x,)=>wl(v)(x), y0 = 1.27+dt; for(const k of DG[ch]){ const v = 'bcef'.includes(k), X = v ? ('bc'.includes(k) ? w/2 : -w/2) : 0, Y = {a:h,d:0,g:h/2,b:h*.75,f:h*.75,c:h*.25,e:h*.25}[k], ww = v ? t : w+t, hh = v ? h/2+t : t; const xc = x+s*X+dx; slab(sideF,xc-ww/2,xc+ww/2,q(y0+Y-hh/2),q(y0+Y+hh/2),o,m,1,1,.01,s); } };
  for(const s of SS) [...'27'].forEach((ch,i) => { const x = 4.1+s*(i-.5)*.36; dig(ch,x,s,black,.014,.012,-.014); dig(ch,x,s,white,.024); });
  // ---- deck mouldings
  const CI = 1.1, in1 = x => CI/SZ(x);
  slab(deckF,1.7,XF,-1,1,.005,deckM,50,16); slab(deckF,XA,-2.4,-1,1,.005,deckM,20,10); for(const s of SS) slab(deckF,-2.4,1.7,s>0?in1:x=>-1,s>0?x=>1:x=>-in1(x),.005,deckM,20,3);
  // non-skid panels split by bare seams
  for(let i=0;i<4;i++) for(const s of SS) slab(deckF,-2.3+i*1.0,-1.38+i*1.0,x=>s>0?.77:-.94,x=>s>0?.94:-.77,.018,skid,3,1);
  for(const [a,e,w] of [[-6.7,-5.75,.9],[-5.65,-2.55,.9]]) for(const s of SS) slab(deckF,a,e,s>0?.03:-w,s>0?w:-.03,.018,skid,5,4);
  for(const [a,e] of [[2.75,3.55],[3.63,4.43],[4.51,5.25]]) for(const s of SS) slab(deckF,a,e,s>0?.03:-.86,s>0?.86:-.03,.018,skid,5,6);
  slab(deckF,5.42,5.62,-.92,.92,.022,T,2,8); slab(deckF,-5.76,-5.62,-.94,.94,.03,T,2,8);
  // foredeck hatch, vents, anchor gear
  { const y = dY(6.05); const o = sup(trim,6.05,y+.01,0,.56,.1,.5); o.rotation.z = -.0; b(grey,5.78,y+.05,.13,.08,.05,.07); b(grey,5.78,y+.05,-.13,.08,.05,.07); b(steel,6.27,y+.06,0,.05,.03,.12); }
  { const y = dY(6.7); b(grey,6.72,y+.03,0,.3,.06,.16); cz(steel,6.86,y+.09,0,.04,.12); bar(steel,[6.55,y+.09,0],[7.6,dY(7.5)+.06,0],.018); for(const s of SS) bar(steel,[7.56,dY(7.5)+.06,0],[7.38,dY(7.38)+.07,s*.15],.016); b(steel,7.62,2.4,0,.16,.07,.12); }
  for(const s of SS){ const y = dY(2.45,s*.95); c(grey,2.5,y+.02,s*.95,.09,.05); sup(grey,2.5,y+.07,s*.95,.24,.12,.16); }
  // ---- cockpit well
  const FY = 1.26; b(pad,-.35,FY,0,4.1,.06,2.24); for(let i=0;i<13;i++) b(black,-2.2+i*.32,FY+.035,0,.03,.03,2.1);
  for(const s of SS){ b(trim,-.35,1.6,s*1.12,4.12,.72,.05); add(box(4.2,.15,.13,.05),trim,-.35,2.0,s*1.14); add(box(3.7,.06,.15,.02),pad,-.45,2.09,s*1.14); b(black,-.9,1.62,s*1.08,1.5,.2,.05); tube(steel,[[-1.9,2.1,s*1.14],[-1.85,2.19,s*1.14],[-.2,2.19,s*1.14],[-.15,2.1,s*1.14]],.016); }
  b(trim,-2.4,1.62,0,.06,.74,2.3); add(box(.14,.15,2.4,.05),trim,-2.4,2.0,0); b(black,-2.36,1.55,.5,.04,.4,.6); b(black,-2.36,1.55,-.5,.04,.4,.6);
  b(trim,1.72,1.68,0,.08,.86,2.26); b(black,1.67,1.5,-.45,.05,.44,.62);
  // dash, screens, wheel, throttles
  { const d = add(box(.62,.12,2.2,.04),pad,1.5,2.09,0); d.rotation.z = .16; const e = b(trim,1.24,1.95,0,.1,.3,2.16); e.rotation.z = -.3; for(const z of [.72,.4]){ const q = b(screen,1.23,2.0,z,.09,.17,.24); q.rotation.z = -.3; } for(const z of [-.3,-.75]){ const q = b(screen,1.23,2.0,z,.09,.18,.32); q.rotation.z = -.3; } for(let i=0;i<8;i++) b(i%3?grey:white,1.2,1.88,-.95+i*.11,.06,.03,.05); cx(black,1.2,2.0,.02,.05,.06); cx(black,1.2,1.9,.02,.05,.06); }
  { const w = group(1.08,1.93,.55); w.name = 'wheel_1'; w.rotation.z = -.35; const t = add(new THREE.TorusGeometry(.18,.018,8,28),black,0,0,0,w); t.rotation.y = PI/2; for(let i=0;i<3;i++){ const a = i*PI*2/3; bar(steel,[0,0,0],[0,Math.cos(a)*.18,Math.sin(a)*.18],.012,w); } bar(grey,[0,0,0],[.16,0,0],.03,w); }
  b(grey,1.12,1.98,.16,.16,.1,.18); for(const z of [.1,.16,.22]){ bar(steel,[1.12,2.02,z],[1.05,2.16,z],.01); sup(black,1.05,2.17,z,.05,.05,.045); }
  // four shock-absorbing seats
  for(const x of [.25,-1.25]) for(const z of [-.55,.55]){ b(grey,x-.02,FY+.08,z,.5,.05,.4); for(const s of SS){ bar(steel,[x-.2,FY+.06,z+s*.13],[x-.24,FY+.75,z+s*.13],.022); } bar(black,[x+.12,FY+.08,z],[x-.18,FY+.4,z],.04); sup(pad,x,FY+.5,z,.5,.16,.46); const k = sup(pad,x-.24,FY+.86,z,.15,.72,.44); k.rotation.z = .1; sup(black,x-.29,FY+1.25,z,.12,.2,.28); for(const s of SS){ const q = sup(black,x-.14,FY+.95,z+s*.21,.2,.3,.07); q.rotation.z = .1; sup(black,x+.02,FY+.67,z+s*.25,.34,.06,.06); } b(grey,x-.33,FY+.75,z,.03,.5,.3).rotation.z = .1; bar(steel,[x+.2,FY+.35,z-.18],[x+.2,FY+.35,z+.18],.014); }
  // raked wraparound screen
  { const n = 16, W = (a,h) => { const k = Math.abs(a), z = 1.17*Math.sin(a*PI/2)*(1-.1*h), x = 2.34-1.15*Math.pow(k,3)-h*(.62-.34*k*k); return V(x,(dY(Math.max(1.7,2.34-1.15*k**3),1.17*Math.sin(a*PI/2)*.98)*(k<.8?1:1))+h*(.47-.16*Math.pow(k,3)),z); };
    const pos = [], idx = []; for(let i=0;i<=n;i++) for(const h of [-.06,1]) { const q = W(-1+2*i/n,h); pos.push(q.x,q.y,q.z); } for(let i=0;i<n;i++){ const a = i*2; idx.push(a,a+1,a+3,a,a+3,a+2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(pos.filter((v,i)=>i%3<2),2)); g.setIndex(idx); g.computeVertexNormals(); const gl = glass.clone(); gl.onBeforeCompile = glass.onBeforeCompile; gl.side = THREE.DoubleSide; add(g,gl);
    const L = (h,r,m) => tube(m,Array.from({length:17},(_,i) => { const q = W(-1+i/8,h); return [q.x,q.y,q.z]; }),r,root,48); L(1,.022,grey); L(.0,.03,black); for(const a of [-1,-.62,-.22,.22,.62,1]){ const p = W(a,0), q = W(a,1); bar(grey,p.toArray(),q.toArray(),.02); }
    for(const s of SS) bar(black,W(s*.42,.05).toArray(),W(s*.3,.7).toArray(),.012); }
  // ---- radar arch
  const AX = -2.75, AY = 3.32; for(const q of [-.2,.2]) tube(trim,[[AX-.55+q,1.86,1.36],[AX-.2+q,2.6,1.3],[AX+q*.8,3.18,1.12],[AX+.04+q*.8,AY,.8],[AX+.04+q*.8,AY+.02,0],[AX+.04+q*.8,AY,-.8],[AX+q*.8,3.18,-1.12],[AX-.2+q,2.6,-1.3],[AX-.55+q,1.86,-1.36]],.038,root,64);
  for(const s of SS){ b(grey,AX-.55,1.93,s*1.36,.62,.04,.16); for(const [y,x] of [[2.2,-.4],[2.55,-.23],[2.9,-.1]]) bar(trim,[AX+x-.2,y,s*(1.4-(y-1.86)*.13)],[AX+x+.2,y,s*(1.4-(y-1.86)*.13)],.022); }
  add(box(.4,.05,1.7,.015),trim,AX+.04,AY+.04,0); add(box(.34,.03,1.5,.01),T,AX+.04,AY+.075,0);
  { c(grey,AX+.04,AY+.15,0,.1,.16); sup(white,AX+.04,AY+.25,0,.3,.17,.26); const r = group(AX+.04,AY+.33,0); r.name = 'radar_1'; r.rotation.y = .35; c(grey,0,.02,0,.05,.07,r); add(box(.12,.09,1.2,.03),white,0,.09,0,r); }
  { c(grey,AX+.02,AY+.12,.52,.05,.1); const d = add(new THREE.SphereGeometry(.17,20,12),white,AX+.02,AY+.27,.52); d.scale.y = 1.05; c(white,AX+.02,AY+.2,.52,.17,.12); for(const z of [-.35,-.6]){ c(grey,AX-.02,AY+.11,z,.02,.1); sup(white,AX-.02,AY+.18,z,.13,.08,.13); } }
  for(const s of SS){ c(grey,AX-.1,AY+.08,s*.78,.03,.14); bar(black,[AX-.1,AY+.1,s*.78],[AX-.45,AY+2.2,s*.86],.009); sup(black,AX+.26,AY+.09,s*.66,.14,.13,.18); cx(mats.lamp,AX+.32,AY+.09,s*.66,.05,.04); sup(M(s>0?0x2d6a48:0x7a2d27),AX+.1,3.22,s*1.12,.08,.07,.06); }
  c(grey,AX-.1,AY+.35,.2,.014,.6); sup(mats.lamp,AX-.1,AY+.66,.2,.06,.08,.06);
  // ---- 107 mm twelve-tube rocket launcher on the foredeck
  { const X = 3.95, Y = dY(X); c(grey,X,Y+.0,0,.46,.08); c(trim,X,Y+.06,0,.4,.08); for(let i=0;i<12;i++) c(steel,X+Math.cos(i*PI/6)*.43,Y+.05,Math.sin(i*PI/6)*.43,.016,.03,root,C8);
    const t = group(X,Y+.1,0); t.name = 'turret_2'; c(gun,0,.03,0,.34,.06,t); c(gun,0,.16,0,.13,.24,t); add(box(.5,.05,.86,.015),gun,0,.29,0,t);
    for(const s of SS){ add(K.box(.3,.34,.04,.01),gun,.0,.45,s*.43,t); cz(steel,0,.54,s*.45,.055,.07,t); bar(gun,[-.2,.3,s*.43],[0,.55,s*.44],.02,t); bar(steel,[.2,.3,s*.3],[.3,.5,s*.3],.022,t); }
    const h = add(new THREE.TorusGeometry(.09,.01,6,20),steel,-.12,.42,.52,t); bar(steel,[-.12,.42,.45],[-.12,.42,.53],.012,t); b(olive,-.1,.4,-.53,.16,.18,.12,t); cz(glass,-.1,.55,-.55,.03,.1,t); bar(black,[-.1,.48,-.53],[-.1,.56,-.53],.014,t);
    const l = group(0,.54,0,t); l.name = 'barrel_2'; l.rotation.z = .3; const tg = cyl(1,1,1,18);
    for(let r=0;r<3;r++) for(let i=0;i<4;i++){ const y = -.02+r*.165, z = (i-1.5)*.175; cx(tubeM,.12,y,z,.072,1.0,l,tg); cx(gun,.6,y,z,.079,.05,l,tg); cx(black,.628,y,z,.058,.012,l,tg); cx(gun,-.36,y,z,.079,.05,l,tg); cx(black,-.39,y,z,.056,.02,l,tg); }
    for(const x of [-.2,.12,.44]){ for(const y of [-.115,.4]) b(gun,x,y,0,.05,.03,.74,l); for(const s of SS) b(gun,x,.145,s*.36,.05,.54,.03,l); } b(gun,.0,-.14,0,.6,.05,.3,l); for(const s of SS) b(gun,.12,.06,s*.375,.62,.05,.03,l); bar(black,[-.38,.05,.38],[-.05,-.02,.4],.01,l); b(T,.12,.425,0,.16,.02,.5,l); }
  // ---- 12.7 mm heavy machine gun on the after deck
  { const X = -4.55, Y = dY(X); c(grey,X,Y+.03,0,.42,.05); add(cyl(.09,.24,.62,20),trim,X,Y+.35,0); for(let i=0;i<4;i++){ const a = PI/4+i*PI/2; const q = b(trim,X+Math.cos(a)*.2,Y+.17,Math.sin(a)*.2,.24,.24,.025); q.rotation.y = -a; } for(let i=0;i<10;i++) c(steel,X+Math.cos(i*PI/5)*.37,Y+.065,Math.sin(i*PI/5)*.37,.016,.03,root,C8);
    const t = group(X,Y+.66,0); t.name = 'turret_1'; c(gun,0,.03,0,.12,.1,t); for(const s of SS) b(gun,0,.2,s*.1,.13,.3,.025,t); b(gun,0,.07,0,.18,.03,.24,t);
    for(const s of SS){ const q = add(K.box(.02,.62,.42,.005),trim,.36,.34,s*.34,t); q.rotation.y = s*.3; q.rotation.z = -.12; bar(gun,[0,.12,s*.1],[.36,.2,s*.3],.014,t); }
    const g = group(0,.32,0,t); g.name = 'barrel_1'; g.rotation.z = .14; add(box(.62,.13,.1,.02),gun,-.08,0,0,g); b(gun,-.05,.08,0,.34,.05,.085,g); cz(gun,.02,.05,0,.075,.13,g); cx(gun,.26,.01,0,.045,.12,g); cx(gun,.92,.01,0,.023,1.24,g); for(let i=0;i<16;i++) cx(gun,.38+i*.037,.01,0,.04,.013,g); cx(gun,.7,-.045,0,.018,.8,g); cx(gun,1.58,.01,0,.036,.12,g); cx(gun,1.66,.01,0,.045,.03,g); b(gun,1.4,.06,0,.02,.09,.014,g); const r = add(new THREE.TorusGeometry(.07,.005,5,20),gun,.3,.19,0,g); r.rotation.y = PI/2; bar(gun,[.3,.06,0],[.3,.26,0],.005,g); b(gun,-.3,.13,0,.03,.12,.04,g);
    for(const s of SS){ bar(gun,[-.38,.0,s*.03],[-.5,.02,s*.09],.012,g); bar(black,[-.5,-.06,s*.09],[-.5,.1,s*.09],.02,g); } b(olive,-.02,-.02,.24,.32,.22,.17,g); b(gun,-.02,-.12,.15,.2,.02,.2,g); for(let i=0;i<5;i++) b(brass,.03,.07+.025*Math.sin(i/4*PI),.075+i*.032,.13,.018,.022,g); }
  // ---- stern deck stowage: ready lockers, raft canister, filler caps, conduit
  for(const s of SS){ const z = s*1.02, y = dY(-3.6,z); add(box(.8,.26,.36,.03),trim,-3.65,y+.14,z); add(box(.84,.04,.4,.012),deckM,-3.65,y+.28,z); for(const q of [-.25,.25]) b(steel,-3.65+q,y+.24,z-s*.2,.05,.09,.03); for(const q of [-.4,.4]) b(grey,-3.65+q*.8,y+.31,z,.03,.02,.42);
    c(steel,-5.2,dY(-5.2,s*1.3)+.015,s*1.3,.05,.03); c(steel,-1.2,dY(-1.2,s*1.36)+.015,s*1.36,.045,.03); }
  { const y = dY(-5.15,.95); cx(white,-5.2,y+.19,-.95,.17,.62); for(const q of [-.18,.18]){ cx(grey,-5.2+q,y+.19,-.95,.176,.03); b(grey,-5.2+q,y+.05,-.95,.05,.09,.36); } }
  for(let i=0;i<2;i++){ const z = .82+i*.3; add(box(.38,.24,.2,.02),olive,-5.2,dY(-5.2,z)+.13,z); b(grey,-5.2,dY(-5.2,z)+.26,z,.12,.025,.03); }
  for(const z of [-.5,.5]){ const y = dY(-6.25,z); add(box(.62,.05,.7,.015),trim,-6.28,y+.03,z); for(const q of [-.2,.2]) b(steel,-6.28+q,y+.06,z+.36,.07,.02,.04); for(let i=0;i<4;i++) b(black,-6.45+i*.11,y+.06,z,.05,.015,.4); }
  // ---- outboard bracket and three motors
  b(trim,-7.0,1.35,0,.24,.5,2.5); b(grey,-7.06,1.62,0,.2,.05,2.5); for(const s of SS){ b(trim,-7.02,1.28,s*1.33,.34,.06,.32); for(let i=0;i<3;i++) bar(steel,[-7.12,1.22-i*.26,s*1.24],[-7.12,1.22-i*.26,s*1.44],.014); for(const q of [1.24,1.44]) bar(steel,[-7.12,1.26,s*q],[-7.12,.66,s*q],.014); }
  bar(steel,[-7.12,1.72,-.74],[-7.12,1.72,.74],.02);
  for(let i=0;i<3;i++){ const z = (i-1)*.74, g = group(-7.16,1.55,z); g.name = 'outboard_'+(i+1);
    b(grey,.02,-.08,0,.14,.42,.3,g); b(grey,-.08,.1,0,.2,.08,.34,g); for(const s of SS) b(grey,-.02,-.05,s*.15,.2,.36,.04,g);
    sup(black,-.38,.16,0,.62,.3,.4,g); const h = sup(cowl,-.4,.42,0,.78,.54,.5,g); h.rotation.z = .06; const h2 = sup(cowl,-.36,.63,0,.6,.2,.42,g); h2.rotation.z = .1; sup(T,-.37,.71,0,.46,.08,.2,g).rotation.z = .1; for(const s of SS){ sup(steel,-.42,.45,s*.245,.4,.05,.02,g); for(let k=0;k<3;k++) b(black,-.66+k*.05,.6,s*.19,.025,.08,.05,g); } b(black,-.4,.27,0,.76,.025,.49,g);
    { const L = [[.0,.1],[-.5,.1],[-.45,-.62],[-.52,-.72],[-.5,-1.1],[-.22,-1.12],[-.12,-.7],[-.1,-.3]], l = K.extrude(L,.15,cowl,0,g,.05); }
    sup(cowl,-.42,-.86,0,.68,.04,.3,g); { const q = add(new THREE.SphereGeometry(1,18,12),cowl,-.36,-1.18,0,g); q.scale.set(.34,.085,.085); } K.extrude([[-.18,-1.2],[-.5,-1.2],[-.5,-1.48],[-.36,-1.52]],.03,cowl,0,g,.008);
    const p = group(-.68,-1.18,0,g); p.name = 'propeller_'+(i+1); cx(steel,0,0,0,.055,.18,p); for(let k=0;k<4;k++){ const q = group(0,0,0,p); q.rotation.x = k*PI/2; const e = add(new THREE.SphereGeometry(1,12,8),steel,0,.12,0,q); e.scale.set(.012,.1,.085); e.rotation.y = .6; }
    tube(black,[[-6.85,1.9,z*.8+.1],[-7.0,2.05,z*.9+.08],[-7.16,2.0,z+.06],[-7.3,1.85,z+.04]],.025); }
  // ---- rails, cleats, fairleads
  for(const s of SS){
    const Q = [2.5,3.3,4.1,4.9,5.7,6.4,7.0].map(x => { const z = s*(SZ(x)-.09); return [x,dY(x,z),z]; }), hh = i => i === 0 ? .02 : .4;
    tube(steel,[...Q.map((p,i) => [p[0],p[1]+hh(i),p[2]]),...(s>0?[[7.35,dY(7.35)+.42,.12],[7.42,dY(7.4)+.42,0]]:[[7.35,dY(7.35)+.42,-.12],[7.42,dY(7.4)+.42,0]])],.016,root,60); Q.forEach((p,i) => { if(i){ bar(steel,p,[p[0],p[1]+hh(i),p[2]],.013); c(grey,p[0],p[1]+.01,p[2],.035,.02); } });
    { const z = x => s*(SZ(x)-.08), P = [-6.7,-6,-5.2,-4.4]; tube(steel,[[-6.7,dY(-6.7,z(-6.7)),z(-6.7)],[-6.65,2.2,z(-6.6)],[-6,2.25,z(-6)],[-5.2,2.25,z(-5.2)],[-4.45,2.22,z(-4.4)],[-4.38,dY(-4.4,z(-4.4)),z(-4.4)]],.016,root,50); for(const x of [-6,-5.2]) bar(steel,[x,1.9,z(x)],[x,2.25,z(x)],.013); }
    for(const x of [-6.45,-4.1,2.1,6.3]){ const z = s*(SZ(x)-.17), y = dY(x,z); b(steel,x,y+.02,z,.09,.05,.05); b(steel,x,y+.055,z,.24,.025,.035); }
  }
}});
