registerVehicle({ id:'cn-type022', nation:'China', name:'Type 022 missile boat', role:'Fast stealth catamaran with eight anti-ship missiles', naval:true, draft:1.5,
build(K){
  const { THREE, root, add, box, cyl, frustum, group, paint, M, mats } = K, PI = Math.PI, S = {flatShading:false}, V = (x,y,z) => new THREE.Vector3(x,y,z);
  // low-contrast splinter camouflage: blocky shards of blue-grey, pale grey, slate
  const tex = (() => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let s = 7741; const r = () => (s = s*16807%2147483647)/2147483647;
    g.fillStyle = '#5d7487'; g.fillRect(0,0,N,N);
    ['#8b999f','#456178','#8b999f','#2f3a44','#4f6a7e','#2f3a44','#8b999f'].forEach(col => { g.fillStyle = col; for(let k=0;k<4;k++){ const x = r()*N, y = r()*N, a = -.5+r()*.35, L = 45+r()*55, W = 12+r()*22, j = 8+r()*14;
      const p = [[-L,-W],[-L*.3,-W],[-L*.3,-W-j],[L*.6,-W-j],[L,W*.3],[L*.4,W*.3],[L*.4,W],[-L*.6,W+j*.6],[-L*.8,W*.2]].map(([u,v]) => [u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)]);
      for(const ox of [-N,0,N]) for(const oy of [-N,0,N]){ g.beginPath(); p.forEach(([u,v],i) => g[i?'lineTo':'moveTo'](x+ox+u,y+oy+v)); g.closePath(); g.fill(); } } });
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(1/13,1/13); return t; })();
  const camo = paint(0xffffff,{map:tex}), camoS = paint(0xffffff,{map:tex,flatShading:false}), bottom = paint(0x5c322b,S), boot = M(0x1b1e20,S), deckM = paint(0x3e484e,S), deckD = paint(0x31393e,S), cab2 = paint(0x5d6a72,S), pale = paint(0x77848b,S),
    seam = M(0x4c575e,S), rail = M(0x788389,S), steel = M(0x3c4245,S), dark = M(0x222628,S), glass = M(0x16242c,{roughness:.25}), mark = M(0xb9bdbb,S), bronze = M(0x6e5736,{roughness:.5,flatShading:false}), dome = paint(0x8f989a,S), T = mats.team;
  const lerp = (a,b,t) => a+(b-a)*t, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); }, C = {}, G = (k,f) => C[k] || (C[k] = f());
  const bx = (w,h,d,m,x,y,z,p=root,b=0) => add(G('b'+[w,h,d,b],() => box(w,h,d,b)),m,x,y,z,p), cy = (a,b,h,m,x,y,z,p=root,n=14) => add(G('c'+[a,b,h,n],() => cyl(a,b,h,n)),m,x,y,z,p);
  const lie = (r,l,m,x,y,z,p=root,n=12) => { const o = cy(r,r,l,m,x,y,z,p,n); o.rotation.z = PI/2; return o; }, ball = (r,m,x,y,z,p=root) => add(G('s'+r,() => new THREE.SphereGeometry(r,18,12)),m,x,y,z,p);
  const beam = (a,b,r,m,p=root,n=5) => { const d = b.clone().sub(a), l = d.length(), o = add(G('u'+n,() => cyl(1,1,1,n)),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,p); o.scale.set(r,l,r); o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return o; };
  const surf = (rows,mat,flip=false) => { const n = rows[0].length, pos = [], uv = [], ix = []; rows.forEach(r => r.forEach(q => { pos.push(...q); uv.push(q[0]+q[2]*.7,q[1]+q[2]*.7); }));
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n-1;j++){ const a = i*n+j, b = a+n, c = b+1, d = a+1; flip ? ix.push(a,c,b,a,d,c) : ix.push(a,b,c,a,c,d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return add(g,mat); };
  const bend = (f,mat,nu=1) => { const g = new THREE.BoxGeometry(1,1,1,nu,1,1), p = g.attributes.position, uv = g.attributes.uv; for(let i=0;i<p.count;i++){ const q = f(p.getX(i)+.5,p.getY(i)+.5,p.getZ(i)+.5); p.setXYZ(i,q[0],q[1],q[2]); uv.setXY(i,q[0]+q[2]*.7,q[1]+q[2]*.7); } g.computeVertexNormals(); return add(g,mat); };
  const pw = (t,y) => { for(let i=1;i<t.length;i++) if(y<=t[i][0]) return lerp(t[i-1][1],t[i][1],(y-t[i-1][0])/(t[i][0]-t[i-1][0])); return t[t.length-1][1]; };

  // ===== two slim wave-piercing hulls, 42.6 m =====
  const XA = -21.3, HZ = 4.76, xb = y => pw([[0,15.5],[.5,18.6],[1.2,20.4],[1.9,20.9],[2.4,20.2],[3.3,17.4],[4.15,12.8]],y);
  const hw = (t,y) => pw([[0,.12],[.35,.6],[.9,1],[1.5,1.2],[2.4,1.3],[3.3,1.12],[4.15,.55]],y)*Math.pow(Math.max(0,Math.min(1,(1-t)/.5)),.75);
  const hz = (x,y) => hw((x-XA)/(xb(y)-XA),y), N = 34;
  const hull = (ys,m,z,off=0) => { for(const s of [1,-1]) surf(Array.from({length:N+1},(_,i) => { const u = i/N, t = 1-Math.pow(1-u,1.6); return ys.map(y => [lerp(XA,xb(y),t),y,z+s*(hw(t,y)+(i<N?off:0))]); }),m,s<0);
    surf([-1,1].map(s => ys.map(y => [XA,y,z+s*(hw(0,y)+off)])),m,true).material = m; };
  for(const s of [1,-1]){ const z = s*HZ; hull([0,.35,.9,1.32],bottom,z); hull([1.3,1.72],boot,z,.015); hull([1.7,2.05,2.4,2.85,3.3,3.75,4.15],camoS,z);
    surf(Array.from({length:13},(_,i) => [lerp(XA,12.7,i/12),4.15,0]).map(p => { const w = hz(p[0],4.15); return [[p[0],4.15,z+w],[p[0],4.17,z-w]]; }),deckM);
    for(const q of [1,-1]) for(let i=0;i<4;i++) bx(.2,.07,.06,mark,16.5,1.75+i*.22,z+q*(hz(16.5,1.75+i*.22)+.01));
    // twin water jets each side with steering buckets
    for(const q of [.55,-.55]){ const zz = z+q; lie(.44,.5,steel,XA-.2,1.2,zz,root,20); lie(.48,.12,cab2,XA-.42,1.2,zz,root,20); lie(.37,.04,dark,XA-.49,1.2,zz,root,20);
      const p = group(XA-.45,1.2,zz); p.name = 'propeller_'+((s>0?0:2)+(q>0?1:2)); lie(.09,.24,bronze,-.05,0,0,p); for(let i=0;i<5;i++){ const h = group(-.05,0,0,p); h.rotation.x = i*PI*.4; bx(.04,.28,.18,bronze,0,.2,0,h).rotation.y = .6; }
      bx(.55,.05,.8,cab2,XA-.6,1.7,zz); for(const e of [-.42,.42]) bx(.6,.5,.05,cab2,XA-.6,1.45,zz+e); lie(.05,.6,steel,XA-.3,1.9,zz,root,8); }
    for(const q of [1,-1]) { const f = bx(1.1,.4,.06,bottom,11,.45,z+q*.55); f.rotation.x = q*.6; } }

  // ===== bridging body with knuckled sides and a pointed centre bow =====
  const BX = 20.9, ta = x => Math.max(0,(x-5.5)/(BX-5.5)), zk = x => Math.max(.04,6.1*(1-Math.pow(ta(x),1.95))), zd = x => Math.max(.03,zk(x)-.38*(1-.7*ta(x))), DY = x => 4.85-.45*sm((x-3)/17), yk = x => 3.25+.75*sm((x-6)/14), yb = x => 2.45+1.35*sm((x-7)/13), zb = x => Math.max(.03,zk(x)*(1-.12*Math.min(1,ta(x)*2.5)));
  const XS = [XA,-18,-14,-10,-6,-2,1,3,5.5]; for(let i=1;i<=18;i++) XS.push(5.5+(BX-5.5)*i/18);
  for(const s of [1,-1]){ surf(XS.map(x => [[x,yk(x),s*zk(x)],[x,DY(x),s*zd(x)]]),camoS,s<0); surf(XS.map(x => [[x,yb(x),s*zb(x)],[x,yk(x),s*zk(x)]]),camoS,s<0);
    surf(XS.map(x => [[x,yb(x)-.12*(1-ta(x)),0],[x,yb(x),s*zb(x)]]),cab2,s<0); surf(XS.map(x => [[x,DY(x),s*zd(x)],[x,DY(x)+.03,0]]),deckM,s<0); }
  { const g = frustum([[XA-.03,-5.72],[XA+.1,-5.72],[XA+.1,5.72],[XA-.03,5.72]],[[XA+.02,-5.7],[XA+.1,-5.7],[XA+.1,5.7],[XA+.02,5.7]],2.45,4.84,camo); }
  // strip on the upper (k=1) or lower (k=0) side plating, v 0..1 up the plate
  const side = (x0,x1,v0,v1,off,mat,s,n=1,k=1,sk=0) => bend((u,v,w) => { const q = lerp(v0,v1,v), x = Math.min(BX-.02,lerp(x0,x1,u)+sk*(v-.5)), a = k ? [yk(x),zk(x)] : [yb(x),zb(x)], b = k ? [DY(x),zd(x)] : [yk(x),zk(x)], z = lerp(a[1],b[1],q), o = z+off, i = Math.max(0,z-.06); return [x,lerp(a[0],b[0],q),s>0 ? lerp(i,o,w) : -lerp(o,i,w)]; },mat,n);
  const inset = (x0,x1,a,b,lift,mat,n=1) => bend((u,v,w) => { const x = lerp(x0,x1,u), z = zd(x); return [x,DY(x)-.05+v*(.05+lift),lerp(a(z),b(z),w)]; },mat,n);
  for(const s of [1,-1]){
    side(XA,20.3,.74,.9,.055,T,s,34); side(XA,20.7,.97,1.02,.07,cab2,s,34); side(XA,20.5,-.02,.035,.03,cab2,s,34);
    for(let x=-19.6;x<16;x+=2.35){ side(x,x+.04,.05,.72,.05,seam,s); if(x<7) side(x,x+.04,.05,.95,.05,seam,s,1,0); }
    for(let i=0;i<11;i++) side(-20+i*3.1,-19.7+i*3.1,.62,.68,.06,dark,s);
    for(const x of [-15.6,-14.4,-10.2]){ side(x,x+.85,.2,.6,.06,cab2,s); for(let k=0;k<4;k++) side(x+.06,x+.79,.24+k*.085,.285+k*.085,.09,dark,s); }
    for(const x of [-20.6,14.5]) side(x,x+.55,.3,.55,.06,dark,s);
  }
  // deck: dark non-skid lanes, team bars, breakwater, hatches
  for(const s of [1,-1]) for(let i=0;i<11;i++) inset(-17.6+i*2.05,-15.75+i*2.05,z=>s>0?z*.86:-z*.985,z=>s>0?z*.985:-z*.86,.06,deckD);
  inset(9.7,12.1,z=>-z*.8,z=>z*.8,.06,deckD,3); inset(-20.9,-18,z=>-z*.93,z=>z*.93,.06,deckD); inset(16.1,16.5,z=>-z*.86,z=>z*.86,.09,T); inset(-18.6,-18.25,z=>-z*.93,z=>z*.93,.09,T);
  for(const s of [1,-1]) bend((u,v,w) => { const z = s*w*zd(14.6)*.8, x = 15.3-Math.abs(z)*.45+u*.07; return [x,DY(x)-.04+v*.32,z]; },cab2);
  const hatch = (x,z,w,d) => { bx(w,.1,d,cab2,x,DY(x)+.06,z); bx(w-.12,.07,d-.12,deckM,x,DY(x)+.12,z); bx(.06,.06,d*.6,steel,x-w/2,DY(x)+.13,z); cy(.07,.07,.05,steel,x+w*.3,DY(x)+.17,z,root,10); };
  hatch(10.3,-1.9,.7,.7); hatch(10.3,1.9,.7,.7); hatch(14.1,0,.6,.6); for(const z of [-3.9,-1.3,1.3,3.9]) hatch(-19.7,z,1.3,1.1);

  // ===== faceted deckhouse and wheelhouse =====
  function panel(q,u0,u1,v0,v1,off,mat){ const [A,B,CC,D] = q, n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(); return bend((u,v,w) => { u = lerp(u0,u1,u); v = lerp(v0,v1,v); const p = A.clone().lerp(B,u).lerp(D.clone().lerp(CC,u),v).addScaledVector(n,lerp(-.05,off,w)); return [p.x,p.y,p.z]; },mat); }
  function solid(P,Q,y0,y1,mat){ frustum(P,Q,y0,y1,mat); return (i,j) => [V(P[i][0],y0,P[i][1]),V(P[j][0],y0,P[j][1]),V(Q[j][0],y1,Q[j][1]),V(Q[i][0],y1,Q[i][1])]; }
  const house = (b,t,y0,y1) => { const o = ([a,f,za,zf,c]) => [[a,-za],[f-c,-za*.98],[f,-zf],[f,zf],[f-c,za*.98],[a,za]], q = solid(o(b),o(t),y0,y1,camo); return {front:q(3,2),stb:q(5,4),port:q(1,0),fs:q(4,3),fp:q(2,1),aft:q(0,5)}; };
  const win = (f,a,b,c,d) => { panel(f,a,b,c,d,.045,cab2); const k = (b-a)*.06, q = (d-c)*.08; panel(f,a+k,b-k,c+q,d-q,.07,glass); };
  const RA = 6.75, RB = 8.35, A = house([-6,9.4,4.35,2,3.4],[-5.7,6.9,3.65,1.7,2.6],4.8,RA), B = house([-2.9,6.3,3.1,1.7,1.9],[-2.5,4.5,2.5,1.4,1.5],RA-.04,RB);
  for(const u of [.02,.35,.68]) win(B.front,u,u+.3,.36,.84); for(const f of [B.fs,B.fp]){ win(f,.05,.48,.36,.84); win(f,.52,.95,.36,.84); }
  const mir = m => (a,b) => m ? [1-b,1-a] : [a,b];
  for(const [f,m] of [[B.stb,0],[B.port,1]]){ const X = mir(m); for(const u of [.5,.67,.84]) win(f,...X(u,u+.14),.36,.84); panel(f,...X(.3,.42),.05,.92,.045,cab2); panel(f,...X(.312,.408),.09,.88,.075,camo); win(f,...X(.33,.39),.6,.8); panel(f,...X(.05,.24),.35,.75,.045,cab2); for(let i=0;i<5;i++) panel(f,...X(.06,.23),.39+i*.07,.425+i*.07,.08,dark); }
  for(const f of [B.front,B.fs,B.fp,B.stb,B.port]) panel(f,0,1,.89,.96,.1,cab2); for(const u of [.17,.5,.83]) panel(B.front,u,u+.012,.36,.64,.1,dark);
  for(const [f,m] of [[A.stb,0],[A.port,1]]){ const X = mir(m); panel(f,...X(.34,.42),.05,.95,.045,cab2); panel(f,...X(.347,.413),.08,.92,.08,camo); panel(f,...X(.405,.409),.45,.53,.13,steel); panel(f,...X(.05,.18),.35,.8,.045,cab2); for(let i=0;i<6;i++) panel(f,...X(.055,.175),.39+i*.065,.42+i*.065,.08,dark);
    for(const u of [.24,.5,.62,.74,.86]) panel(f,...X(u,u+.003),0,1,.05,seam); panel(f,...X(.45,.98),.33,.35,.08,rail); for(const u of [.55,.68,.8]) win(f,...X(u,u+.05),.62,.84); panel(f,...X(.9,.96),.1,.35,.1,cab2); }
  for(const f of [A.front,A.fs,A.fp]){ panel(f,.49,.496,0,1,.05,seam); panel(f,0,1,.52,.535,.05,seam); } for(let k=0;k<6;k++) panel(A.fs,.8,.92,.12+k*.14,.145+k*.14,.09,rail);
  bx(8.6,.05,5.4,deckD,.4,RA+.02,0); bx(5.8,.06,4.1,deckD,.45,RB+.02,0); bx(.45,.09,4.0,T,3.05,RB+.03,0);
  for(const s of [1,-1]) bx(1.5,.09,.35,T,-4.6,RA+.03,s*3.2);
  // enclosed mast, platforms, yard, radars and aerials
  { const m = solid([[-2,-.75],[.3,-.6],[.3,.6],[-2,.75]],[[-1.7,-.35],[-.6,-.3],[-.6,.3],[-1.7,.35]],RB-.03,RB+2.3,camo); panel(m(3,2),.25,.7,.08,.7,.04,cab2); panel(m(1,0),.3,.75,.08,.7,.04,cab2); for(let i=0;i<7;i++) panel(m(0,3),.3,.7,.08+i*.12,.1+i*.12,.1,rail); }
  const MY = RB+2.3; bx(1.7,.08,1.4,cab2,-1.05,MY+.03,0);
  { const g = group(-.75,MY+.06,0); g.name = 'radar_1'; g.rotation.y = .5; cy(.17,.21,.32,pale,0,.16,0,g); bx(.16,.5,1.5,pale,.05,.55,0,g,.03); bx(.05,.42,1.4,dark,.15,.55,0,g); bx(.4,.06,.08,steel,.3,.3,0,g); }
  for(const s of [1,-1]) beam(V(-1.75,MY,s*.25),V(-1.55,MY+1.9,0),.045,cab2); beam(V(-1.1,MY,0),V(-1.52,MY+1.6,0),.04,cab2); cy(.035,.055,2.3,cab2,-1.55,MY+2.7,0,root,8);
  bx(.08,.08,2.6,cab2,-1.55,MY+1.75,0); bx(.05,.05,.9,cab2,-1.55,MY+2.7,0); cy(.06,.06,.12,mats.red,-1.55,MY+3.9,0,root,8);
  { bx(.5,.07,.5,cab2,.35,RB+1.5,0); const g = group(.4,RB+1.55,0); g.name = 'radar_2'; g.rotation.y = -.7; cy(.09,.12,.2,pale,0,.08,0,g); bx(.1,.12,1.25,pale,0,.22,0,g,.02); bx(.9,.06,.1,cab2,-.35,-.08,0,g); }
  for(const s of [1,-1]){ cy(.13,.1,.12,cab2,-1.55,MY+1.85,s*1.15); ball(.15,dome,-1.55,MY+1.97,s*1.15); cy(.012,.016,1,steel,-1.55,MY+3.2,s*.42,root,5); cy(.02,.02,.5,steel,-1.55,MY+1.5,s*.8,root,6); beam(V(-1.55,MY+1.75,s*.6),V(-2.3,RB,s*1.8),.012,steel,root,4);
    beam(V(-5.2,RA,s*2.9),V(-5.6,RA+4.2,s*3.05),.018,steel); cy(.05,.07,.25,dark,-5.2,RA+.12,s*2.9,root,8); beam(V(-2.2,RB,s*2.1),V(-2.3,RB+2.8,s*2.2),.014,steel);
    cy(.24,.28,.3,cab2,1.7,RB+.15,s*1.7,root,18); ball(.33,dome,1.7,RB+.5,s*1.7); cy(.05,.06,.2,steel,3.9,RB+.1,s*1.1,root,8); lie(.13,.18,cab2,3.95,RB+.28,s*1.1); bx(.02,.17,.17,mats.lamp,4.05,RB+.28,s*1.1);
    bx(.22,.12,.08,s>0?M(0x2d6a48,S):M(0x7a2d27,S),.8,RB-.2,s*2.62); cy(.1,.12,.28,cab2,-.2,RB+.15,s*1.7,root,10); cy(.16,.16,.08,cab2,-.2,RB+.3,s*1.7,root,12);
    // chaff mortars beside the wheelhouse, vents, boxes
    const c = group(-3.7,RA+.05,s*2.9); c.name = 'launcher_'+(s>0?1:2); cy(.3,.34,.18,steel,0,.08,0,c); const b = group(0,.42,0,c); b.rotation.x = s*.65; bx(.75,.5,.55,cab2,0,0,0,b,.03); for(let i=0;i<4;i++) for(const e of [-.13,.13]) cy(.065,.065,.12,dark,-.27+i*.18,.28,e,b,10);
    bx(.55,.4,.4,cab2,4.9,RA+.2,s*2.55,root,.03); cy(.12,.12,.4,cab2,-4.6,RA+.2,s*2.0,root,12); cy(.19,.19,.1,cab2,-4.6,RA+.44,s*2.0,root,14); }
  // electro-optical gun director in front of the mast
  { const g = group(2.1,RB+.03,0); g.name = 'turret_2'; cy(.3,.36,.35,cab2,0,.17,0,g,18); bx(.5,.5,.12,cab2,0,.6,.33,g,.02); bx(.5,.5,.12,cab2,0,.6,-.33,g,.02); const b = group(0,.65,0,g); b.name = 'barrel_2'; ball(.27,pale,0,0,0,b); bx(.05,.16,.16,glass,.25,.05,.09,b); bx(.05,.12,.12,glass,.25,0,-.12,b); }

  // ===== AK-630 six-barrel gun, real size =====
  { const X = 12.6, Y = DY(X); cy(.95,1,.14,cab2,X,Y+.07,0,root,28); for(let i=0;i<12;i++) bx(.07,.05,.07,steel,X+.97*Math.cos(i*PI/6),Y+.13,.97*Math.sin(i*PI/6));
    const g = group(X,Y+.14,0); g.name = 'turret_1'; add(new THREE.LatheGeometry([[.78,0],[.8,.12],[.72,.55],[.62,.92],[.48,1.1],[.25,1.2],[0,1.22]].map(q => new THREE.Vector2(...q)),24),pale,0,0,0,g); bx(.75,.75,.4,cab2,.42,.5,0,g,.05); bx(.4,.05,.45,T,-.15,1.2,0,g); for(const s of [1,-1]) bx(.4,.35,.06,cab2,-.1,.5,s*.71,g);
    const b = group(.6,.62,0,g); b.name = 'barrel_1'; b.rotation.z = .1; lie(.17,.6,steel,.3,0,0,b,16); for(let i=0;i<6;i++) lie(.032,1.5,dark,1.1,.09*Math.cos(i*PI/3),.09*Math.sin(i*PI/3),b,8); for(const x of [.75,1.3,1.8]) lie(.14,.05,steel,x,0,0,b,16); }

  // ===== missile housings: four cells a side, all doors shut =====
  let hn = 0; const Y0 = 4.8, Y1 = 7.75, X0 = -17, X1 = -7, bk = (x0,x1,z0,z1) => [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  for(const s of [1,-1]){
    const P = bk(X0,X1,1.55,5.4).map(p => [p[0],p[1]*s]), Q = bk(X0+.7,X1-1.3,1.7,4.75).map(p => [p[0],p[1]*s]), q = solid(P,Q,Y0,Y1,camo), O = s>0 ? q(3,2) : q(2,3), I = s>0 ? q(1,0) : q(0,1), F = s>0 ? q(2,1) : q(1,2), R = s>0 ? q(0,3) : q(3,0);
    // shutters hinged at the outer edge of each cell pair
    for(const [end,lean,xm,sx] of [[F,.415,X1-.65,1],[R,-.233,X0+.35,-1]]){ panel(end,.03,.97,.04,.95,.03,cab2);
      for(const e of [1,-1]){ const g = group(xm+sx*.05,(Y0+Y1)/2-.02,s*(3.33+e*1.52)); g.name = 'hatch_'+(++hn); g.rotation.z = lean; bx(.1,2.7,1.42,camo,0,0,-s*e*.74,g,.02); bx(.13,.05,1.36,seam,0,0,-s*e*.74,g); for(const y of [-.7,.7]){ bx(.13,.95,.03,seam,0,y,-s*e*.3,g); bx(.13,.95,.03,seam,0,y,-s*e*1.2,g); } for(const y of [-1,-.3,.4,1.1]) cy(.05,.05,.2,steel,sx*.06,y,0,g,8); bx(.16,.3,.06,steel,0,.1,-s*e*1.36,g); } }
    const X = mir(s<0); for(let i=1;i<7;i++) panel(O,...X(i/7,i/7+.005),0,1,.05,seam); panel(O,0,1,.5,.515,.05,seam); panel(O,0,1,.93,.97,.07,cab2);
    for(const u of [.18,.32]){ panel(O,...X(u,u+.09),.15,.42,.045,cab2); for(let i=0;i<5;i++) panel(O,...X(u+.005,u+.085),.18+i*.045,.2+i*.045,.08,dark); } panel(O,...X(.6,.665),.04,.47,.05,cab2); panel(O,...X(.606,.659),.07,.44,.08,camo);
    for(let i=0;i<8;i++) panel(O,...X(.88,.925),.06+i*.12,.075+i*.12,.1,rail); panel(O,...X(.05,.95),.6,.613,.1,rail);
    // housing roof: seams, access plates, lifting eyes, one slim team panel
    for(let i=0;i<4;i++){ bx(.04,.05,2.95,seam,-14.6+i*1.75,Y1+.02,s*3.22); bx(.7,.08,.6,cab2,-13.7+i*1.75,Y1+.03,s*2.3); for(const e of [2,4.5]) bx(.14,.12,.05,steel,-14.4+i*1.75,Y1+.05,s*e); } bx(7,.05,.04,seam,-12.3,Y1+.02,s*3.22); bx(5.4,.09,.32,T,-12.3,Y1+.03,s*4.2);
    // life rafts on the housing's inboard roof edge and rails on roofs
    for(let i=0;i<2;i++){ const x = -3.3-i*1.25; lie(.22,.95,dome,x,DY(x)+.42,s*4.98,root,16); for(const d of [-.27,.27]){ lie(.232,.04,steel,x+d,DY(x)+.42,s*4.98,root,16); bx(.07,.32,.4,steel,x+d,DY(x)+.16,s*4.98); } }
  }
  // centre trunk between the housings: engine uptakes, louvres, vents
  { const q = solid(bk(-16.2,-5.6,-1.56,1.56),bk(-15.6,-5.8,-1.5,1.5),4.8,7,camo); panel(q(0,3),.38,.62,.05,.88,.05,cab2); panel(q(0,3),.4,.6,.08,.85,.08,camo); bx(9.4,.05,2.9,deckD,-10.7,7.02,0);
    for(const x of [-13.6,-10.4]){ bx(1.7,.35,1.9,cab2,x,7.18,0,root,.03); bx(1.5,.05,1.7,dark,x,7.36,0); for(let i=0;i<6;i++) bx(.06,.1,1.7,steel,x-.65+i*.26,7.4,0); } for(const z of [-.45,.45]){ cy(.26,.3,.75,cab2,-8.2,7.35,z,root,16); cy(.27,.27,.1,dark,-8.2,7.74,z,root,16); }
    for(const z of [-.9,.9]) { cy(.1,.12,.35,cab2,-6.6,7.18,z,root,12); cy(.17,.17,.09,cab2,-6.6,7.38,z,root,14); } bx(.9,.4,.5,cab2,-15,7.2,.6,root,.03); lie(.04,8.8,steel,-10.8,7.08,1.3,root,6); }

  // ===== rails, bitts, windlass, small deck gear =====
  const rl = (P,h) => { P.forEach(p => beam(p,V(p.x,p.y+h,p.z),.02,rail)); for(let i=0;i<P.length-1;i++) for(const k of [.35,.68,.99]) beam(V(P[i].x,P[i].y+h*k,P[i].z),V(P[i+1].x,P[i+1].y+h*k,P[i+1].z),.014,rail,root,4); };
  const line = (f,n) => Array.from({length:n+1},(_,i) => f(i/n));
  for(const s of [1,-1]){ const ed = (a,b,n) => rl(line(t => { const x = lerp(a,b,t); return V(x,DY(x)-.02,s*Math.max(.05,zd(x)-.1)); },n),.95); ed(-21.1,-8.2,8); ed(-6.9,5.4,8); ed(6.8,20.4,10);
    rl(line(t => V(lerp(-2.3,1.9,t),RB,s*2.35),3),.8); rl(line(t => V(lerp(-5.5,-3.1,t),RA,s*3.5),2),.85);
    for(const x of [-20.3,-6.4,6.2,13.4,17.2]){ const z = s*(zd(x)-.34), y = DY(x); bx(.55,.06,.22,steel,x,y+.05,z); for(const d of [-.15,.15]){ cy(.06,.07,.26,cab2,x+d,y+.17,z,root,10); cy(.085,.085,.035,steel,x+d,y+.3,z,root,10); } }
    for(const x of [-19,-1.2,8.6]){ const z = s*(zd(x)-.12); add(G('ring',() => new THREE.TorusGeometry(.27,.05,8,18)),M(0x9c5a34,S),x,DY(x)+.55,z); bx(.06,.62,.05,rail,x,DY(x)+.55,z); }
    for(const x of [3.6,-8.8]) bx(.8,.45,.4,cab2,x,DY(x)+.24,s*(zd(x)-.4),root,.03); cy(.2,.24,.4,cab2,-18.9,DY(0)+.2,s*2.6,root,14); cy(.28,.28,.05,steel,-18.9,DY(0)+.42,s*2.6,root,14);
    for(const x of [7.7,8.5]) { cy(.09,.1,.3,cab2,x,DY(x)+.14,s*3.7,root,10); cy(.15,.15,.07,cab2,x,DY(x)+.31,s*3.7,root,12); }
    beam(V(16.6,3.7+.1,s*(zk(16.6)+.02)),V(16.9,4.15,s*(zd(16.9)+.05)),.05,dark); beam(V(16.45,3.95,s*(zk(16.45)-.02)),V(16.95,3.95,s*(zk(16.95)-.02)),.05,dark); }
  rl(line(t => V(-21.1,DY(0)-.02,lerp(-5.6,5.6,t)),7),.95);
  bx(.8,.1,.7,cab2,17.3,DY(17.3)+.05,0); { const w = cy(.13,.13,.6,steel,17.3,DY(17.3)+.24,0); w.rotation.x = PI/2; for(const z of [-.3,.3]) cy(.18,.18,.06,cab2,17.3,DY(17.3)+.24,z).rotation.x = PI/2; } for(let i=0;i<10;i++) bx(.15,.04,i%2?.05:.1,dark,17.65+i*.17,DY(17.65+i*.17)+.045,0);
  beam(V(20.6,4.35,0),V(20.6,5.6,0),.02,rail); ball(.05,mats.lamp,20.6,5.62,0);
  // hull number, white with a dark shadow edge
  const SEG = {0:'abcdef',2:'abged',8:'abcdefg'}, num = (str,h,mat,g,th,ox) => { const w = h*.5, t = h*.15; [...str].forEach((c,i) => { const X = (i-(str.length-1)/2)*(w+t*2.4)+ox; for(const q of SEG[c]){ const v = 'bcef'.includes(q), x = 'bc'.includes(q)?w/2:'ef'.includes(q)?-w/2:0, y = {a:h/2,g:0,d:-h/2,b:h/4,c:-h/4,e:-h/4,f:h/4}[q]; bx(v?t:w+t,v?h/2+t:t,th,mat,X+x,y-Math.abs(ox),0,g); } }); };
  for(const s of [1,-1]){ const g = group(3.2,3.98,s*(lerp(6.1,5.72,.456)+.03)); g.rotation.order = 'YXZ'; if(s<0) g.rotation.y = PI; g.rotation.x = -.235; num('2208',.66,dark,g,.07,.035); num('2208',.66,mark,g,.12,0); }
}});
