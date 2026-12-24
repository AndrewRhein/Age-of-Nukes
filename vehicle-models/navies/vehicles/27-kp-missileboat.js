registerVehicle({ id:'kp-missileboat', nation:'North Korea', name:'Soju-type missile boat', role:'Fast attack boat with four heavy anti-ship missiles', naval:true, draft:1.8,
build(K){
  const {THREE, root, add, group, M, paint, mats} = K, PI = Math.PI, S = {flatShading:false}, V = (x,y,z) => new THREE.Vector3(x,y,z), T = mats.team;
  // tired grey-green paint, touched up in several shades, over a dull red-brown deck
  const hullM = paint(0x7a847f,S), topM = paint(0x606a65,S), boxM = paint(0x575f58,S), patchM = paint(0x68716b,S), patchD = paint(0x4d5550,S), deckM = paint(0x40332d,S), deckD = paint(0x362c28,S), roofM = paint(0x4d5450,S), bottom = paint(0x55291f,S), boot = paint(0x1c1e1d,S),
    seam = M(0x454c47,S), trim = M(0x5a625c,S), black = M(0x141615,S), steel = M(0x3a3f3c,S), worn = M(0x6b706a,S), rust = M(0x4a3427,S), rustD = M(0x3f3028,S), mark = M(0xb7b9b0,S), num = M(0xeeeee6,S), glass = M(0x14222a,{roughness:.25,flatShading:false}), bronze = M(0x6e5736,{roughness:.5,flatShading:false}), rubber = M(0x191a19,S), wood = M(0x6b5a40,S), pale = paint(0x868d86,S);
  const lerp = (a,b,t) => a+(b-a)*t, cl = t => Math.max(0,Math.min(1,t)), C = {}, G = (k,f) => C[k] || (C[k] = f());
  const tab = (t,x) => { let i = 0; while(i<t.length-2 && x>t[i+1][0]) i++; let k = cl((x-t[i][0])/(t[i+1][0]-t[i][0])); return lerp(t[i][1],t[i+1][1],k*k*(3-2*k)); };
  const bx = (w,h,d,m,x,y,z,p=root) => { const o = add(G('b',() => new THREE.BoxGeometry(1,1,1)),m,x,y,z,p); o.scale.set(w,h,d); return o; };
  const cy = (a,b,h,m,x,y,z,p=root,n=16) => add(G('c'+[a,b,h,n],() => new THREE.CylinderGeometry(a,b,h,n)),m,x,y,z,p);
  const ring = (r,t,m,x,y,z,p=root) => { const o = add(G('t'+[r,t],() => new THREE.TorusGeometry(r,t,6,28)),m,x,y,z,p); o.rotation.x = PI/2; return o; };
  const dome = (r,m,x,y,z,sy=1,p=root) => { const o = add(G('s'+r,() => new THREE.SphereGeometry(r,20,12)),m,x,y,z,p); o.scale.y = sy; return o; };
  const beam = (a,b,r,m,p=root) => { a = V(...a); b = V(...b); const d = b.clone().sub(a), l = d.length(), o = add(G('u',() => new THREE.CylinderGeometry(1,1,1,6)),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,p); o.scale.set(r,l,r); o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return o; };
  const uvs = g => { const p = g.attributes.position, u = []; for(let i=0;i<p.count;i++) u.push(p.getX(i)+p.getZ(i)*.7,p.getY(i)+p.getZ(i)*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); return g; };
  // smooth skin over rows of points, turned to face outwards from each row's middle
  const surf = (rows,mat,c0,p=root) => { const n = rows[0].length, pos = rows.flat(2), ix = [], P = (i,j) => V(...rows[i][j]); let s = 0;
    for(let i=0;i<rows.length-1;i++){ const c = c0 ? V(...c0(rows[i])) : rows[i].reduce((a,q) => a.add(V(...q)),V(0,0,0)).divideScalar(n);
      for(let j=0;j<n-1;j++){ const a = i*n+j; ix.push(a,a+n,a+n+1,a,a+n+1,a+1); s += P(i+1,j).sub(P(i,j)).cross(P(i+1,j+1).sub(P(i,j))).dot(P(i,j).sub(c)); } }
    if(s<0) for(let k=0;k<ix.length;k+=3) [ix[k+1],ix[k+2]] = [ix[k+2],ix[k+1]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(ix); g.computeVertexNormals(); return add(uvs(g),mat,0,0,0,p); };
  // thin plate bent onto a surface: f(u,v,w), w = 0 inside, 1 outside
  const bend = (f,mat,nu=1,nv=1,p=root) => { const g = new THREE.BoxGeometry(1,1,1,nu,nv,1), a = g.attributes.position, c = V(...f(.5,.5,.5)), d = (...q) => V(...f(...q)).sub(c), neg = d(.6,.5,.5).cross(d(.5,.6,.5)).dot(d(.5,.5,.6)) < 0;
    for(let i=0;i<a.count;i++){ const u = a.getX(i)+.5; a.setXYZ(i,...f(neg?1-u:u,a.getY(i)+.5,a.getZ(i)+.5)); } g.computeVertexNormals(); return add(uvs(g),mat,0,0,0,p); };

  const lie = (r,l,m,x,y,z,p=root,n=16) => { const o = cy(r,r,l,m,x,y,z,p,n); o.rotation.z = PI/2; return o; }, across = (r,l,m,x,y,z,p=root,n=16) => { const o = cy(r,r,l,m,x,y,z,p,n); o.rotation.x = PI/2; return o; };

  // ===== hull: 43 m long, 7.6 m beam, hard chine aft, flared bow =====
  const XA = -21.5, seg = (t,y) => { let i = 0; while(i<t.length-2 && y>t[i+1][0]) i++; return lerp(t[i][1],t[i+1][1],(y-t[i][0])/(t[i+1][0]-t[i][0])); };
  const xb = y => seg([[0,16.9],[.6,18],[1.6,19.2],[3,20.4],[4.95,21.5]],y), nose = u => cl((u-.5)/.5);
  const yk = u => .75*Math.pow(nose(u),4), yc = u => 1.2+1.5*Math.pow(nose(u),2.2), yd = u => 3.6+1.3*Math.pow(nose(u),1.7), zd = u => 3.8*(1-Math.pow(cl((u-.52)/.48),2.3))+.04-.35*Math.pow(cl((.52-u)/.52),2), zc = u => 3.62*(1-Math.pow(cl((u-.47)/.53),1.95))+.03-.35*Math.pow(cl((.52-u)/.52),2);
  const pt = (x,y,s,off=0,u=(x-XA)/(xb(y)-XA)) => { u = cl(u); const c = yc(u), k = yk(u), z = y<c ? zc(u)*Math.pow(cl((y-k)/(c-k)),.72) : lerp(zc(u),zd(u),Math.pow(cl((y-c)/(yd(u)-c)),1+.8*nose(u)));
    return [lerp(XA,xb(y),u),y,s*(z+off+(y>2.1&&u<.97?.011*Math.sin(x*5.2)*Math.sin((y-2)*2.1):0))]; };
  const N = 150, U = i => i/N, band = (a,b,m,n) => { for(const s of [1,-1]) surf(Array.from({length:N+1},(_,i) => { const u = U(i), lo = Math.max(yk(u),a==null?yk(u):a), hi = b==null?yd(u):b; return Array.from({length:n+1},(_,j) => { const y = lerp(Math.min(lo,hi),hi,j/n); return pt(lerp(XA,xb(y),u),y,s,0,u); }); }),m,r => [r[0][0],2.4,0]);
    const ys = Array.from({length:n+1},(_,j) => lerp(a==null?0:a,b==null?3.6:b,j/n)); bend((u,v,w) => { const y = lerp(ys[0],ys[n],v), z = Math.abs(pt(XA,y,1)[2]); return [XA+.1-w*.13,y,(u-.5)*2*z]; },m,1,n); };
  band(null,1.62,bottom,12); band(1.62,2.02,boot,2); band(2.02,null,hullM,8);
  const uD = x => (x-XA)/43, DY = x => yd(uD(x)), DZ = x => zd(uD(x));
  surf(Array.from({length:71},(_,i) => { const x = XA+43*i/70, z = DZ(x), y = DY(x); return [-1,-.5,0,.5,1].map(q => [x,y+.07*(1-q*q),q*z]); }),deckM,r => [r[2][0],0,0]);
  // plates on the topsides: v 0..1 from boot-top to deck edge
  const side = (x0,x1,v0,v1,off,m,s,nu=1,tp=0) => bend((u,v,w) => { const x = lerp(x0,x1,u*(1-tp*(1-v))+tp*(1-v)*.5), y = lerp(2.02,DY(x),lerp(v0,v1,v)), q = pt(x,y,s,0); q[2] = s*Math.max(.01,Math.abs(q[2])-.05+w*(.05+off)); return q; },m,nu,3);
  const deck = (x0,x1,a,b,lift,m,nu=2) => bend((u,v,w) => { const x = lerp(x0,x1,u), z = lerp(a,b,v)*DZ(x), q = z/DZ(x); return [x,DY(x)+.07*(1-q*q)-.05+w*(.05+lift),z]; },m,nu,3);
  for(const s of [1,-1]){
    side(XA,20.9,.85,.95,.05,T,s,60);                                       // the one slim team stripe
    side(XA,21,.965,1.02,.07,trim,s,60); side(XA,17,.6,.64,.07,trim,s,50);   // gunwale bar and rubbing strake
    for(let x=-19.5;x<17;x+=2.45) side(x,x+.022,.02,.84,.05,seam,s);
    for(let i=0;i<13;i++) side(-20+i*2.8,-19.76+i*2.8,.74,.82,.055,black,s);  // scuppers
    [[-19.95,.7],[-17.1,.45],[-14.35,.62],[-11.5,.35],[-8.75,.66],[-5.9,.5],[-3.1,.4],[-.3,.64],[2.45,.42],[5.3,.55],[8.1,.4],[10.8,.5]].forEach(([x,L],i) => { if(s>0||i%3) side(x,x+.08,.74-L,.74,.052,i%2?rust:rustD,s,1,.8); if(i%2) side(x+.16,x+.21,.74-L*.6,.74,.051,rustD,s,1,.8); });
    for(const [x,L,a,b] of [[-18.8,2.1,.1,.42],[-10.4,1.5,.3,.57],[-6.9,2.4,.06,.36],[1.1,1.8,.22,.56],[4.6,2.2,.05,.3],[-14,1.2,.08,.3]]) side(x+s*.7,x+s*.7+L,a,b,.03,(x+30|0)%2?patchM:patchD,s,5);
    for(let i=0;i<6;i++) for(const x of [-20.6,16.2]) side(x,x+(i%2?.14:.24),.02+i*.09,.055+i*.09,.05,mark,s);
    // hull number, off-white with a dark lower edge
    const SEG = {3:'abgcd',7:'abc',4:'fgbc'}, h = .46, w = .4, t = .15; for(const [m,o,off] of [[boot,.06,.045],[num,0,.075]]) ['3','7','4'].forEach((c,i) => { const X = 11.6+s*(i-1)*.78; for(const q of SEG[c]){ const vt = 'bcf'.includes(q), dx = 'bc'.includes(q)?w/2:q=='f'?-w/2:0, dy = {a:.5,g:0,d:-.5,b:.25,c:-.25,f:.25}[q]*h, W = vt?t:w+t, H = vt?h/2+.07:.07; side(X+s*(dx+o)-W/2,X+s*(dx+o)+W/2,.36+dy-H/2-o*.4,.36+dy+H/2-o*.4,off,m,s); } });
    // stockless anchor in its pocket
    side(16.9,17.7,.42,.72,.05,black,s); { const q = pt(17.3,3.25,s,.1); beam([17.3,3.6,q[2]+s*.06],[17.25,2.95,q[2]-s*.06],.05,steel); beam([16.95,3.05,q[2]-s*.1],[17.55,3,q[2]-s*.1],.07,steel); } side(17.2,17.32,.05,.42,.052,rust,s,1,.6);
    // old tyres as fenders, slung on rope
    for(const x of [-15.6,-4.4,6.6]){ const q = pt(x,2.95,s,.13); add(G('ty',() => new THREE.TorusGeometry(.3,.115,8,20)),rubber,...q); beam([x,3.2,q[2]],[x,DY(x)+.05,s*DZ(x)],.018,wood); }
    // twin exhausts low on the quarter
    for(const x of [-13.2,-12.3]){ side(x,x+.62,.14,.36,.06,steel,s); side(x+.07,x+.55,.17,.33,.09,black,s); side(x-.15,x+.75,.33,.6,.028,boot,s,2,.25); }
  }
  for(const z of [-2,0,2]){ lie(.24,.16,steel,XA-.06,2.35,z); lie(.18,.18,black,XA-.07,2.35,z); } bx(.05,.1,6.5,T,XA-.05,3.36,0); bx(.06,.07,6.9,trim,XA-.05,3.57,0); for(const z of [-2.9,2.9]) bx(.05,.4,.13,rust,XA-.05,2.9,z);
  // shafts, brackets, screws, rudders
  [0,2,-2].forEach((z,i) => { beam([-11,.72,z],[-19.4,.62,z],.075,steel); bx(.3,.75,.09,bottom,-18.9,.9,z); const g = group(-19.5,.62,z); g.name = 'propeller_'+(i+1); lie(.11,.34,bronze,0,0,0,g);
    for(let k=0;k<3;k++){ const b = group(0,0,0,g); b.rotation.x = k*PI*2/3; bend((u,v,w) => { const r = .08+v*.46, c = .2*Math.sin(PI*(.2+.7*v)), a = 1-.5*v, t = (u-.5)*2*c; return [t*Math.cos(a)+(w-.5)*.03,r,t*Math.sin(a)]; },bronze,4,5,b); }
    const r = group(-20.3,1.4,z); r.name = 'rudder_'+(i+1); bx(.62,1.05,.08,bottom,-.05,-.52,0,r); cy(.05,.05,.4,steel,0,.1,0,r); });

  // ===== rounded deckhouses =====
  const CX = {}, house = (o,y0,y1,m,roof) => { const {xa,xf,w,rf,ra=.15,lf=0,la=0,ls=0} = o, ol = (y,k=0) => { const t = (y-y0), A = xa+la*t+k, F = xf-lf*t-k, W = w-ls*t-k, r1 = Math.max(.02,rf-k), r2 = Math.max(.02,ra-k), P = [];
      for(let i=0;i<=10;i++){ const a = i/10*PI/2; P.push([F-r1+r1*Math.cos(a),W-r1+r1*Math.sin(a)]); } for(let i=1;i<10;i++) P.push([lerp(F-r1,A+r2,i/10),W]); for(let i=0;i<=6;i++){ const a = PI/2+i/6*PI/2; P.push([A+r2+r2*Math.cos(a),W-r2+r2*Math.sin(a)]); }
      P.unshift([F,0]); P.push([A,0]); return P; };
    const L = [[y0,0],[lerp(y0,y1,.5),0],[y1-.12,0],[y1-.035,.035],[y1,.12]]; surf(L.map(([y,k]) => { const h = ol(y,k); return [...h.map(([x,z]) => [x,y,z]),...h.slice(1,-1).reverse().map(([x,z]) => [x,y,-z]),[h[0][0],y,0]]; }),m,r => [(xa+xf)/2,r[0][1],0]);
    surf(ol(y1,.1).slice().reverse().map(([x,z]) => [[x,y1-.004,z],[x,y1+.02,0],[x,y1-.004,-z]]),roof||m,r => [r[1][0],y1-1,0]);
    // point on the wall: d metres from the front centreline, positive to starboard
    const wall = (d,y,off) => { const s = Math.sign(d)||1, h = ol(y); let q = Math.abs(d), i = 0, l; while(i<h.length-2 && q>(l = Math.hypot(h[i+1][0]-h[i][0],h[i+1][1]-h[i][1]))){ q -= l; i++; } const a = h[i], b = h[i+1], D = Math.hypot(b[0]-a[0],b[1]-a[1]), nx = (b[1]-a[1])/D, nz = -(b[0]-a[0])/D;
      return [lerp(a[0],b[0],q/D)+nx*off,y,s*(lerp(a[1],b[1],q/D)+nz*off)]; };
    const put = (d0,d1,ya,yb,off,m,nu=2,tp=0) => bend((u,v,w) => wall(lerp(d0,d1,u*(1-tp*(1-v))+tp*(1-v)*.5),lerp(ya,yb,v),-.04+w*(.04+off)),m,nu,2);
    put.win = (d0,d1,ya,yb) => { put(d0,d1,ya,yb,.035,trim); const k = .045; put(d0+k,d1-k,ya+k,yb-k,.06,glass); };
    put.door = (d,ya,h=1.7,wd=.68) => { put(d,d+wd,ya,ya+h,.03,seam); put(d+.03,d+wd-.03,ya+.03,ya+h-.03,.06,patchM); for(const q of [.3,1.35]) put(d+.02,d+.14,ya+q,ya+q+.07,.09,steel); put(d+wd-.17,d+wd-.09,ya+.78,ya+.95,.1,steel); };
    put.louvre = (d,ya,wd,h) => { put(d,d+wd,ya,ya+h,.03,trim); const n = Math.round(h/.11); for(let i=0;i<n;i++) put(d+.05,d+wd-.05,ya+.05+i*(h-.08)/n,ya+.05+i*(h-.08)/n+.055,.06,black); };
    put.streak = (d,wd,ya,yb,m) => put(d,d+wd,ya,yb,.035,m,1,.8); return put; };
  // long low midships trunk, wider forward house, wheelhouse on top
  const D0 = 3.6, R1 = 5.55, R2 = 7.45, A = house({xa:-12.6,xf:4,w:1.42,rf:.2,ls:.03},D0,R1,topM,roofM), B = house({xa:3.4,xf:10.2,w:2.55,rf:1.5,lf:.28,ls:.06},D0,R1+.1,topM,roofM), W = house({xa:3.7,xf:8.9,w:1.95,rf:1.05,lf:.16,ls:.03},R1+.05,R2,topM,roofM), RB = R1+.1;
  W(-5.4,5.4,R2-.14,R2-.06,.09,trim,34); W(-5.2,5.2,6.42,6.46,.05,trim,34); B(-7,7,RB-.13,RB-.07,.05,trim,34);
  for(let i=0;i<5;i++) W.win(-1.36+i*.55,-.87+i*.55,6.62,7.18);
  for(const s of [1,-1]){ const mir = (d,wd) => s>0?d:-d-wd;
    for(const d of [1.5,2.12,2.74]) W.win(mir(d,.54),mir(d,.54)+.54,6.62,7.18); W.door(mir(3.75,.68),R1+.12); W.win(mir(3.92,.34),mir(3.92,.34)+.34,6.75,7.05); W.louvre(mir(4.75,.5),6.1,.5,.5);
    for(const d of [2.6,3.5]){ const x = d; B.win(mir(x,.36),mir(x,.36)+.36,4.75,5.1); } B.door(mir(5.2,.68),D0+.12); B.louvre(mir(6.3,.8),4.4,.8,.6); B(mir(4.3,.5),mir(4.3,.5)+.5,4.3,4.9,.12,patchD); 
    for(const [d,h] of [[2.3,.9],[4.05,.6],[6.05,1.1],[7.3,.7]]) B.streak(mir(d,.05),.05,5.35-h,5.4,rustD); for(const [d,h] of [[3.45,.5],[4.55,.7]]) W.streak(mir(d,.04),.04,6.4-h*.6,6.42,rust);
    B(mir(3.95,1.1),mir(3.95,1.1)+1.1,3.9,4.25,.025,patchM,3); B(mir(1.2,.9),mir(1.2,.9)+.9,4.3,5,.025,patchD,5);
    // trunk sides
    A.door(mir(4.4,.68),D0+.1); A.door(mir(15.2,.68),D0+.1); for(const d of [6.3,9.1,12.9]) A.louvre(mir(d,1),4.5,1,.66); for(const d of [3,5.6,7.8,10.6,12.1,14.6]) A(mir(d,.02),mir(d,.02)+.02,D0,R1-.12,.05,seam,1); for(const d of [8.2,11.4,14.1]) A.streak(mir(d,.05),.05,4.5,5.4,rustD);
    // pipe run and handrails on the walls
    beam([-11.5,5.25,s*1.44],[3,5.25,s*1.44],.03,worn); beam([3.9,4.85,s*2.55],[8.2,4.85,s*2.55],.016,worn);
    // bridge wings with solid bulwark
    bx(1.5,.06,.75,roofM,5.1,RB+.35,s*2.2); bx(1.5,.8,.04,topM,5.1,RB+.75,s*2.56); for(const x of [4.36,5.84]) bx(.04,.8,.72,topM,x,RB+.75,s*2.2); bx(1.55,.05,.08,trim,5.1,RB+1.16,s*2.56); for(const x of [4.5,5.7]) beam([x,RB,s*2.3],[x,RB+.35,s*2.3],.035,trim);
    bx(.2,.16,.1,s>0?M(0x2d6a48,S):M(0x7a2d27,S),5.6,RB+.95,s*2.61);
    // signal lamp, horn, life rafts and ring
    cy(.03,.04,.45,steel,7.4,R2+.2,s*1.3,root,8); lie(.15,.2,worn,7.4,R2+.5,s*1.3); lie(.12,.02,mats.lamp,7.51,R2+.5,s*1.3);
    for(const x of [-13.6,-14.8]){ lie(.23,.95,pale,x,DY(x)+.42,s*3.05,root,18); for(const q of [-.28,.28]){ lie(.24,.035,steel,x+q,DY(x)+.42,s*3.05,root,18); bx(.07,.36,.42,steel,x+q,DY(x)+.16,s*3.05); } }
    { const o = add(G('lr',() => new THREE.TorusGeometry(.25,.05,8,20)),M(0x8f5636,S),8.05,4.55,s*2.44); o.rotation.y = s*.35; }
  }
  // flying bridge: windscreen, compass, screen rail, team roof panel
  bx(1.5,.07,2.5,T,6.35,R2+.03,0); cy(.13,.17,.75,trim,7.2,R2+.35,0); dome(.15,worn,7.2,R2+.75,0); { const o = bx(.04,.42,2,trim,8.02,R2+.2,0); o.rotation.z = .25; bx(.05,.24,1.85,glass,8,R2+.29,0).rotation.z = .25; }
  bx(.5,.35,.6,topM,4.9,R2+.16,.9); cy(.1,.12,.3,topM,5.1,R2+.14,-1); cy(.17,.17,.08,topM,5.1,R2+.32,-1);

  // ===== lattice mast with the flat search radar =====
  const MX = 2.35, MB = R1, MT = 10.1, leg = (i,k) => { const a = [[1,1],[1,-1],[-1,-1],[-1,1]][i%4], y = lerp(MB,MT,k); return [MX+a[0]*lerp(.85,.3,k),y,a[1]*lerp(.95,.3,k)]; };
  for(let i=0;i<4;i++){ beam(leg(i,0),leg(i,1),.045,trim); bx(.22,.05,.22,trim,leg(i,0)[0],MB+.03,leg(i,0)[2]); const Q = [0,.2,.38,.54,.69,.83,1]; for(let j=0;j<6;j++){ beam(leg(i,Q[j]),leg(i+1,Q[j+1]),.02,trim); beam(leg(i+1,Q[j]),leg(i,Q[j+1]),.02,trim); if(j) beam(leg(i,Q[j]),leg(i+1,Q[j]),.024,trim); } }
  for(let i=0;i<14;i++) bx(.03,.025,.34,worn,MX-.86+i*.034,MB+.3+i*.31,0); for(const z of [-.17,.17]) beam([MX-.89,MB,z],[MX-.36,MT,z],.016,worn);
  bx(1.15,.06,1.15,roofM,MX,MT+.02,0); for(const s of [1,-1]){ bx(1.15,.05,.03,trim,MX,MT+.5,s*.56); bx(.03,.05,1.15,trim,MX+s*.56,MT+.5,0); for(const q of [1,-1]) beam([MX+s*.55,MT,q*.55],[MX+s*.55,MT+.5,q*.55],.016,trim); }
  { const g = group(MX+.12,MT+.05,0); g.name = 'radar_1'; g.rotation.y = .55; cy(.2,.26,.5,topM,0,.25,0,g); cy(.12,.12,.25,steel,0,.6,0,g); bx(.32,.3,.42,topM,-.18,.8,0,g);
    const f = (u,v) => [.12+.34*(2*u-1)**2+.1*(2*v-1)**2, 1.05+(v-.5)*.95*Math.sqrt(Math.max(.2,1-.75*(2*u-1)**2)), (u-.5)*2.7];   // curved mesh reflector
    for(let i=0;i<=12;i++) for(let j=0;j<4;j++) beam(f(i/12,j/4),f(i/12,(j+1)/4),.011,worn,g); for(let j=0;j<=6;j++) for(let i=0;i<6;i++) beam(f(i/6,j/6),f((i+1)/6,j/6),j%6?.01:.02,worn,g);
    beam([0,.62,0],[.85,.95,0],.022,steel,g); bx(.12,.12,.34,steel,.87,.98,0,g); for(const z of [-.7,.7]) beam([-.15,.8,0],f(.5+z/2.7,.5),.02,steel,g); }
  beam([MX-.5,8.2,0],[MX-.62,13.4,0],.045,trim); beam([MX-.56,10.9,-1.35],[MX-.56,10.9,1.35],.026,trim); beam([MX-.6,12.3,-.6],[MX-.6,12.3,.6],.02,trim); cy(.06,.06,.12,mats.red,MX-.62,13.45,0,root,10);
  for(const s of [1,-1]){ cy(.07,.07,.32,pale,MX-.56,11.08,s*1.25); beam([MX-.6,12.3,s*.5],[MX-.6,12.95,s*.5],.013,steel); beam([MX-.56,10.9,s*1],[4.4,R2,s*1.3],.008,steel); beam([MX-.56,10.9,s*.7],[-3,R1,s*1.1],.008,steel);
    beam([4,R2,s*1.6],[3.75,R2+4.4,s*1.75],.018,steel); cy(.05,.06,.25,black,4,R2+.1,s*1.6,root,10); cy(.13,.16,.2,trim,MX,8.1,s*.72); bx(.34,.04,.5,trim,MX,8,s*.62); dome(.14,pale,MX,8.25,s*.72); }
  bx(.5,.05,.5,trim,3.1,8.6,0); { const g = group(3.15,8.62,0); g.name = 'radar_2'; g.rotation.y = -.5; cy(.09,.11,.2,pale,0,.1,0,g); bx(.1,.12,1.2,pale,0,.25,0,g); }

  // ===== gun-laying radar drum on its pedestal =====
  { cy(.42,.62,1.5,topM,-9.1,R1+.7,0,root,20); cy(.52,.52,.08,trim,-9.1,R1+1.45,0,root,20); for(let i=0;i<4;i++) bx(.04,.03,.3,worn,-9.68+i*.05,R1+.25+i*.3,0); const g = group(-9.1,R1+1.48,0); g.name = 'radar_3'; g.rotation.y = PI-.35; cy(.32,.36,.18,steel,0,.09,0,g,20); bx(.42,.1,1.5,topM,0,.2,0,g); for(const s of [1,-1]) bx(.34,.75,.08,topM,0,.52,s*.71,g);
    const d = group(0,.8,0,g); d.rotation.z = .12; lie(.6,.85,pale,0,0,0,d,28); lie(.62,.05,trim,.36,0,0,d,28); lie(.62,.05,trim,-.32,0,0,d,28); lie(.56,.04,patchD,.44,0,0,d,28); lie(.35,.35,topM,-.55,0,0,d,20); }

  // ===== four missile hangars, all doors shut =====
  const arch = (w,h) => { const s = new THREE.Shape(), r = .42; s.moveTo(-w/2,0); s.lineTo(w/2,0); s.lineTo(w/2,h-r-.12); for(let i=1;i<=6;i++){ const a = i/6*PI/2; s.lineTo(w/2-r+r*Math.cos(a),h-r-.12+r*Math.sin(a)); } s.quadraticCurveTo(0,h+.12,-w/2+r,h-.12); for(let i=1;i<=6;i++){ const a = PI/2+i/6*PI/2; s.lineTo(-w/2+r+r*Math.cos(a),h-r-.12+r*Math.sin(a)); } return s; };
  const pris = (w,h,L) => G('p'+[w,h,L],() => { const g = new THREE.ExtrudeGeometry(arch(w,h),{depth:L,bevelEnabled:false,curveSegments:8}); g.rotateY(PI/2); return g; });
  const HW = 2.02, HH = 2.15, HL = 6.9; let n = 0;
  for(const [x,z,el,lift] of [[-2.7,2.56,.13,.42],[-11.3,2.56,.21,.42]]) for(const s of [1,-1]){ n++; const g = group(x,DY(x)+lift,s*z); g.name = 'launcher_'+n; g.rotation.z = el;
    add(pris(HW,HH,HL),boxM,0,0,0,g); for(let i=0;i<8;i++) add(pris(HW+.1,HH+.05,.07),trim,.06+i*.965,-.02,0,g); for(const e of [1,-1]){ bx(HL-.1,.06,.05,trim,HL/2,.75,e*(HW/2+.01),g); bx(HL,.16,.12,trim,HL/2,-.05,e*.75,g); }
    // front door hinged at the top edge, rear blast cover
    const h = group(HL,HH-.1,0,g); h.name = 'hatch_'+n; { const o = add(pris(HW-.02,HH-.04,.09),n%2?patchM:topM,0,-HH+.12,0,h); for(const y of [-.45,-1,-1.55]) bx(.07,.07,HW-.25,trim,.12,y,0,h); for(const q of [-.5,.5]) bx(.06,HH-.4,.06,trim,.115,-1.02,q,h); for(const q of [-.55,.55]){ across(.06,.22,steel,.04,.03,q,h); } for(const q of [-.8,.8]) bx(.12,.12,.09,steel,.12,-1.75,q,h); }
    add(pris(HW-.3,HH-.25,.06),patchD,-.05,.1,0,g); for(const y of [.6,1.15,1.65]) bx(.05,.06,HW-.5,trim,-.07,y,0,g);
    // access panels, repaint, rust runs, lifting lugs and one roof stripe
    for(const e of [1,-1]){ const zf = e*(HW/2+.02); bx(.62,.5,.05,patchD,1.45,1.15,zf,g); bx(1.55,.62,.03,patchM,3.95+e*.5,.38,zf,g); bx(.4,.3,.07,trim,5.3,1.25,zf,g); for(const [q,L] of [[.95,.9],[2.35,.6],[4.35,1],[6.05,.7]]) bx(.03,L,.03,rustD,q,1.58-L/2,zf,g); lie(.03,HL-.4,worn,HL/2,.18,zf+e*.04,g,8); for(const q of [.6,3.4,6.2]) bx(.14,.1,.04,steel,q,HH-.13,e*.62,g); }
    for(let i=0;i<4;i++) bx(.12,.03,.3,worn,2.9,.35+i*.33,s*(HW/2+.05),g); if(x<-5) bx(3.55,.07,.42,T,2.95,HH+.005,0,g);
    // trestle: stubby rear feet, tall braced front legs
    const y0 = DY(x), up = d => y0+lift+Math.sin(el)*d; for(const e of [-.72,.72]){ const zz = s*z+e; for(const d of [.5,3.2,5.8]){ const X = x+d*Math.cos(el), yy = up(d); beam([X,y0-.05,zz],[X,yy,zz],.065,trim); bx(.3,.05,.26,trim,X,DY(X)+.05,zz); } beam([x+3.2,y0+.05,zz],[x+5.7,up(5.6),zz],.04,trim); beam([x+5.7,y0+.05,zz],[x+3.3,up(3.2),zz],.04,trim); }
    beam([x+5.7,y0+.05,s*z-.72],[x+5.7,up(5.6),s*z+.72],.035,trim); }

  // ===== twin 30 mm turrets, real size =====
  const gun = (k,x,ry,el) => { const y = DY(x)+.05; cy(1.08,1.16,.34,topM,x,y+.15,0,root,32); cy(1.12,1.12,.05,trim,x,y+.33,0,root,32); const g = group(x,y+.35,0); g.name = 'turret_'+k; g.rotation.y = ry;
    add(G('gl',() => new THREE.LatheGeometry([[.92,0],[.95,.1],[.93,.42],[.84,.74],[.66,.98],[.38,1.13],[0,1.18]].map(q => new THREE.Vector2(...q)),32)),topM,0,0,0,g); bx(.5,.62,.86,topM,.68,.5,0,g); bx(.06,.5,.7,black,.93,.5,0,g); cy(.27,.29,.07,trim,-.25,1.14,0,g,20); for(const s of [1,-1]){ bx(.4,.3,.05,patchD,-.1,.45,s*.91,g); bx(.12,.05,.05,steel,.2,.98,s*.5,g); }
    const b = group(.72,.52,0,g); b.name = 'barrel_'+k; b.rotation.z = el; bx(.4,.3,.62,steel,.18,0,0,b); for(const z of [-.17,.17]){ lie(.065,.6,steel,.62,0,z,b); lie(.036,1.55,black,1.3,0,z,b,12); lie(.05,.16,steel,2.05,0,z,b,12); } return g; };
  gun(1,13.6,0,.1); gun(2,-16.5,PI,.16);

  // ===== deck: wear patches, hatches, bitts, windlass, rails =====
  for(const [a,b,c,d] of [[11.2,12.1,-.7,-.1],[9.6,11,.2,.8],[-19.8,-18.2,-.6,.1],[-14.6,-13.1,.05,.6],[15.2,16.4,-.5,.3],[-20.8,-20.1,.2,.8]]) deck(a,b,c,d,.022,deckD); for(let x=-20.5;x<20;x+=2.45) if(x<-13||x>10.3) deck(x,x+.025,-.97,.97,.024,deckD,1);
  deck(16.9,17.25,-.86,.86,.05,T,1); deck(-20.35,-20.05,-.93,.93,.05,T,1);
  for(const s of [1,-1]){ bend((u,v,w) => { const z = v*DZ(15.6)*.8, x = 16-z*.4+w*.05; return [x,DY(x)-.02+u*.38,s*z]; },topM,1,6); for(const z of [.5,1.3]) beam([15.35-z*.4,DY(15.4)+.04,s*z],[15.95-z*.4,DY(15.6)+.3,s*z],.025,trim);
    const line = (a,b,q,m=.09) => { const c = Math.max(1,Math.round((b-a)/q)), P = Array.from({length:c+1},(_,i) => { const x = lerp(a,b,i/c); return [x,DY(x)-.03,s*Math.max(.05,DZ(x)-m)]; }); P.forEach((p,i) => { beam(p,[p[0],p[1]+.95,p[2]],.019,trim); if(i) for(const h of [.33,.64,.94]) beam([P[i-1][0],P[i-1][1]+h,P[i-1][2]],[p[0],p[1]+h,p[2]],.012,trim); }); };
    line(-21.3,-12.4,1.5); line(-11.6,-3.9,1.55); line(-3.1,4.4,1.5); line(5.2,21.1,1.45);
    for(const x of [-20.6,-12.9,9.4,14.6,18.6]){ const z = s*(DZ(x)-.32), y = DY(x); bx(.6,.05,.22,steel,x,y+.04,z); for(const q of [-.16,.16]){ cy(.07,.08,.26,steel,x+q,y+.16,z,root,12); cy(.095,.095,.035,worn,x+q,y+.3,z,root,12); } }
    for(const x of [10.7,-18.6]){ cy(.1,.12,.35,topM,x,DY(x)+.2,s*2.4); cy(.19,.21,.1,topM,x,DY(x)+.42,s*2.4); }
    // smoke floats at the stern, ready-use lockers
    cy(.24,.24,.75,patchD,-20.7,DY(-20)+.42,s*1.5,root,18); cy(.25,.25,.05,trim,-20.7,DY(-20)+.62,s*1.5,root,18); cy(.32,.32,.08,steel,-20.7,DY(-20)+.05,s*1.5,root,18);
    bx(.95,.5,.42,topM,11.1,DY(11.1)+.27,s*1.2); bx(1,.04,.46,trim,11.1,DY(11.1)+.53,s*1.2); bx(.8,.45,.42,patchD,-13.6,3.9,s*1.1); bx(.85,.04,.46,trim,-13.6,4.13,s*1.1);
    const R = (P,h) => P.forEach((p,i) => { beam(p,[p[0],p[1]+h,p[2]],.017,trim); if(i) for(const e of [.5,1]) beam([P[i-1][0],P[i-1][1]+h*e,P[i-1][2]],[p[0],p[1]+h*e,p[2]],.011,trim); });
    R([-12.3,-10.7,-7.4,-5.8,-4.2,-2.6,-1,.6].map(x => [x,R1,s*1.25]),.85); R([4.1,5.3,6.5,7.6].map(x => [x,R2,s*1.72]),.8); R([6.2,7.3,8.4].map((x,i) => [x,RB,s*(2.32-.12*i*i)]),.85); }
  for(let i=0;i<5;i++){ const z = lerp(-3.3,3.3,i/4), y = DY(-21.4)-.03; beam([-21.35,y,z],[-21.35,y+.95,z],.019,trim); } for(const h of [.33,.64,.94]) beam([-21.35,3.57+h,-3.3],[-21.35,3.57+h,3.3],.012,trim);
  const hatch = (x,z,w,d) => { const y = DY(x)+.06; bx(w,.16,d,topM,x,y+.05,z); bx(w-.08,.05,d-.08,patchD,x,y+.15,z); bx(.05,.06,d*.7,steel,x-w/2,y+.16,z); bx(.05,.04,.22,worn,x+w*.3,y+.19,z); }; hatch(18,.0,.7,.7); hatch(-18.9,-1.5,.8,.8); hatch(-18.9,1.5,.8,.8); hatch(-14.4,0,.9,.9); hatch(11.2,0,.6,.6);
  { const x = 19, y = DY(x)+.06; bx(.7,.08,.6,steel,x,y+.02,0); across(.13,.5,rustD,x,y+.22,0); for(const z of [-.27,.27]) across(.18,.05,worn,x,y+.22,z); for(let i=0;i<9;i++) bx(.12,.04,i%2?.04:.09,rustD,x+.35+i*.13,DY(x+.35+i*.13)+.09,0); }
  beam([21.15,DY(21.1)-.05,0],[21.2,DY(21.1)+1.5,0],.022,trim); cy(.045,.045,.09,mats.lamp,21.2,DY(21.1)+1.53,0,root,8); beam([-21.3,3.55,.4],[-21.45,5.3,.4],.022,trim);
  // coil of mooring rope, trunk-roof engine hatches, vents and a boat hook
  for(let i=0;i<3;i++) ring(.32-.03*i,.035,wood,-19.6,DY(-19)+.1+i*.06,.1); for(const x of [-6.6,-3.6]){ bx(1.7,.1,1.6,topM,x,R1+.05,0); bx(1.55,.05,1.45,patchD,x,R1+.12,0); for(let i=0;i<7;i++) bx(.05,.05,1.3,black,x-.6+i*.2,R1+.155,0); } for(const [x,z] of [[-11.8,.7],[-11.8,-.7],[-1.6,.6],[-1.6,-.6],[.3,0]]){ cy(.13,.15,.45,topM,x,R1+.2,z); cy(.23,.25,.12,topM,x,R1+.46,z); cy(.24,.24,.03,black,x,R1+.39,z); }
  beam([-7.8,R1+.03,1.02],[-4.3,R1+.03,1.02],.022,wood);
}});
