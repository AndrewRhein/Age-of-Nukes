registerVehicle({ id:'kp-sinpo', nation:'North Korea', name:'Sinpo-type missile submarine', role:'Diesel-electric submarine with one ballistic missile tube in the sail', naval:true, draft:5.1,
build(K){
  const {THREE, root, add, group, M, paint, mats} = K, PI = Math.PI, S = {flatShading:false}, V = (x,y,z) => new THREE.Vector3(x,y,z), T = mats.team;
  // worn dark green-black paint over red lead; nothing bright
  const hullM = paint(0x22272a,S), caseM = paint(0x272d2a,S), sailM = paint(0x272d2b,S), patchM = paint(0x2f3632,S), patchD = paint(0x222825,S), deckM = paint(0x2d322f,S), bottom = paint(0x4d2a22,S), boot = paint(0x1a1d1b,S),
    seam = M(0x1f2421,S), black = M(0x101211,S), steel = M(0x4b514c,S), worn = M(0x6a6f67,S), rust = M(0x3f3027,S), rustD = M(0x322a24,S), mark = M(0xa9aca2,S), glass = M(0x15232a,{roughness:.25}), bronze = M(0x6e5736,{roughness:.5,flatShading:false}), mast = M(0x4a514b,S);
  const lerp = (a,b,t) => a+(b-a)*t, cl = t => Math.max(0,Math.min(1,t)), C = {}, G = (k,f) => C[k] || (C[k] = f());
  const tab = (t,x) => { let i = 0; while(i<t.length-2 && x>t[i+1][0]) i++; let k = cl((x-t[i][0])/(t[i+1][0]-t[i][0])); return lerp(t[i][1],t[i+1][1],k*k*(3-2*k)); };
  const bx = (w,h,d,m,x,y,z,p=root) => { const o = add(G('b',() => new THREE.BoxGeometry(1,1,1)),m,x,y,z,p); o.scale.set(w,h,d); return o; };
  const cy = (a,b,h,m,x,y,z,p=root,n=16) => add(G('c'+[a,b,h,n],() => new THREE.CylinderGeometry(a,b,h,n)),m,x,y,z,p);
  const ring = (r,t,m,x,y,z,p=root) => { const o = add(G('t'+[r,t],() => new THREE.TorusGeometry(r,t,6,28)),m,x,y,z,p); o.rotation.x = PI/2; return o; };
  const dome = (r,m,x,y,z,sy=1,p=root) => { const o = add(G('s'+r,() => new THREE.SphereGeometry(r,20,12)),m,x,y,z,p); o.scale.y = sy; return o; };
  const beam = (a,b,r,m,p=root) => { a = V(...a); b = V(...b); const d = b.clone().sub(a), l = d.length(), o = add(G('u',() => new THREE.CylinderGeometry(1,1,1,6)),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,p); o.scale.set(r,l,r); o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return o; };
  const uvs = g => { const p = g.attributes.position, u = []; for(let i=0;i<p.count;i++) u.push(p.getX(i)+p.getZ(i)*.7,p.getY(i)+p.getZ(i)*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); return g; };
  // smooth skin over rows of points, turned to face outwards from each row's middle
  const surf = (rows,mat,c0) => { const n = rows[0].length, pos = rows.flat(2), ix = [], P = (i,j) => V(...rows[i][j]); let s = 0;
    for(let i=0;i<rows.length-1;i++){ const c = c0 ? V(...c0(rows[i])) : rows[i].reduce((a,q) => a.add(V(...q)),V(0,0,0)).divideScalar(n);
      for(let j=0;j<n-1;j++){ const a = i*n+j; ix.push(a,a+n,a+n+1,a,a+n+1,a+1); s += P(i+1,j).sub(P(i,j)).cross(P(i+1,j+1).sub(P(i,j))).dot(P(i,j).sub(c)); } }
    if(s<0) for(let k=0;k<ix.length;k+=3) [ix[k+1],ix[k+2]] = [ix[k+2],ix[k+1]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(ix); g.computeVertexNormals(); return add(uvs(g),mat); };
  // thin plate bent onto a surface: f(u,v,w), w = 0 inside, 1 outside
  const bend = (f,mat,nu=1,nv=1,p=root) => { const g = new THREE.BoxGeometry(1,1,1,nu,nv,1), a = g.attributes.position, c = V(...f(.5,.5,.5)), d = (...q) => V(...f(...q)).sub(c), neg = d(.6,.5,.5).cross(d(.5,.6,.5)).dot(d(.5,.5,.6)) < 0;
    for(let i=0;i<a.count;i++){ const u = a.getX(i)+.5; a.setXYZ(i,...f(neg?1-u:u,a.getY(i)+.5,a.getZ(i)+.5)); } g.computeVertexNormals(); return add(uvs(g),mat,0,0,0,p); };

  // ===== pressure hull: 67 m long, 6.6 m beam =====
  const CY = 3.3, R0 = 3.3, XB = 33.5, XS = -32.4, R = x => x>21 ? R0*Math.pow(Math.max(.0004,1-Math.pow((x-21)/(XB-21),2.3)),.56) : x<-9 ? Math.max(.42,R0*(1-Math.pow((-9-x)/(-9-XS),1.75)*.88)) : R0;
  const pt = (x,a,off=0) => [x,CY+(R(x)+off)*Math.sin(a),(R(x)+off)*Math.cos(a)], ang = (x,y) => Math.asin(Math.max(-1,Math.min(1,(y-CY)/R(x))));
  const HX = []; for(let i=0;i<=22;i++) HX.push(lerp(XS,-9,i/22)); for(let i=1;i<=12;i++) HX.push(lerp(-9,21,i/12)); for(let i=1;i<=22;i++) HX.push(21+(XB-21)*(1-Math.pow(1-i/22,1.8)));
  const band = (y0,y1,m,n) => { for(const s of [1,-1]) surf(HX.map(x => { const a = y0==null?-PI/2:ang(x,y0), b = y1==null?PI/2:ang(x,y1); return Array.from({length:n+1},(_,i) => { const q = pt(x,lerp(a,b,i/n)); q[2] *= s; return q; }); }),m,r => [r[0][0],CY,0]); };
  band(null,4.75,bottom,14); band(4.75,5.2,boot,3); band(5.2,null,hullM,12); cy(.42,.42,.1,bottom,XS,CY,0).rotation.z = PI/2;
  // plate bent on the hull between two angles (degrees)
  const on = (x0,x1,a0,a1,off,m,s,nu=1,nv=1,tp=0) => bend((u,v,w) => { const x = lerp(x0,x1,u*(1-tp*(1-v))+tp*(1-v)*.5), q = pt(x,lerp(a0,a1,v)*PI/180,-.06+w*(.06+off)); q[2] *= s; return q; },m,nu,nv);

  // ===== free-flooding deck casing =====
  const top = x => Math.max(CY+R(x)+.03, tab([[-29,4.45],[-19,7.05],[-15,7.22],[21,7.22],[27,6.95],[31.8,5.55]],x)), cw = x => tab([[-29,.3],[-21,.95],[-13,1.62],[-6,1.85],[14,1.85],[22,1.6],[28,1],[31.8,.35]],x);
  const CX = Array.from({length:57},(_,i) => lerp(-29,31.8,i/56)), foot = x => { const z = Math.min(R(x)*.97,cw(x)+.42); return [CY+Math.sqrt(Math.max(0,R(x)*R(x)-z*z))-.08,z]; };
  surf(CX.map(x => { const w = cw(x), t = top(x), [fy,fz] = foot(x), h = [[fz,Math.min(fy,t-.1)],[w*1.05,Math.max(fy,t-.42)],[w*1.01,t-.2],[w*.94,t-.07],[w*.82,t-.01],[w*.4,t+.03]]; return [...h.map(([z,y]) => [x,y,z]),[x,t+.04,0],...h.map(([z,y]) => [x,y,-z]).reverse()]; }),caseM,r => [r[0][0],r[0][1]-1,0]);
  const deck = (x0,x1,z0,z1,lift,m,nu=4) => bend((u,v,w) => { const x = lerp(x0,x1,u), z = lerp(z0,z1,v)*cw(x); return [x,top(x)-.08+w*(.08+.04+lift),z]; },m,nu,2);
  for(const [a,b,n] of [[8.2,26.5,12],[-18.5,-6.6,8]]) deck(a,b,-.62,.62,.02,deckM,n);
  for(let x=-18;x<27;x+=2.4) if(x<-6||x>8) deck(x,x+.025,-.8,.8,.035,seam,1);
  for(const [x,a,b,L] of [[-16.4,-.55,-.1,1.3],[-9.3,.1,.55,1.5],[9.2,-.5,-.05,1.6],[13.4,.05,.5,1.2],[16.9,-.55,-.1,1.9],[24.6,.05,.5,1.1]]) deck(x,x+L,a,b,.04,patchD,2);
  // limber holes: two rows, close together, along the casing foot
  for(const s of [1,-1]) for(let i=0;i<62;i++){ const x = -20.5+i*.76, w = cw(x), t = top(x); const o = bx(.44,.13,.1,black,x,t-.36,s*(w*1.035+.015)); o.rotation.y = s*Math.atan((cw(x-.4)-cw(x+.4))/.8); if(i%2 && i>8 && i<56){ const q = foot(x); bx(.3,.12,.1,black,x+.3,q[0]+.17,s*(q[1]-.06)).rotation.y = o.rotation.y; } }
  for(const s of [1,-1]){
    on(-15.5,25,46,49.5,.05,T,s,24);                                   // one slim team stripe
    for(let i=0;i<13;i++) on(-19+i*3.4,-18.98+i*3.4,24,62,.05,seam,s,1,6); // frame welds
    [[-11.2,58,18,.4],[-8.4,57,32,.22],[-5.1,56,26,.35],[-1.6,57,35,.2],[.9,56,16,.42],[4.6,57,30,.2],[6.9,56,24,.35],[10.8,57,20,.3],[13.2,57,34,.2],[16.7,57,22,.4],[19.8,57,30,.25],[-14.6,50,20,.3]].forEach(([x,a,b,w],i) => { i%2 && on(x+s*.5,x+w*.45+s*.5,b,a,.055,i%3?rustD:rust,s,1,5,.7); });
    for(const [x,L,a,b] of [[-7.6,2.2,34,44],[3.2,2.9,33,43],[15.1,1.7,35,45],[-13.2,1.6,36,44]]) on(x+s*.8,x+s*.8+L,a,b,.05,patchM,s,2,3);
    for(let i=0;i<6;i++) for(const x of [-17.5,24.2]){ const y = 4.6+i*.22, a = ang(x,y)*180/PI; on(x,x+(i%2?.16:.28),a,a+1.4,.05,mark,s); } // draught marks
    for(let i=0;i<7;i++) on(-9+i*4,-6.4+i*4,-38,-36,.35,bottom,s);         // bilge keel
    for(const a of [-20,14]) on(26.6,27.9,a,a+13,.05,boot,s,2,2); // closed torpedo tube shutters
    for(let i=0;i<5;i++) on(-2+i*3,-1.6+i*3,2,6,.09,steel,s);              // zinc anodes
  }

  // ===== long slab sail with the missile tube in it =====
  const Y0 = 7, Y1 = 11.15, sail = (xa,xf,W,la,lf) => { const o = {a:y => xa+.13*(y-Y0), f:y => xf-.1*(y-Y0)}; o.w = (x,y) => { const e = cl((o.f(y)-x)/lf), q = cl((x-o.a(y))/la); return (W-.03*(y-Y0))*Math.sqrt(1-(1-e)*(1-e))*Math.pow(1-(1-q)*(1-q),.7)+.02; };
    o.build = (y0,y1,m) => { const N = 30, rx = (y,i,k) => { const t = (1-Math.cos(PI*i/N))/2; return lerp(o.a(y)+k,o.f(y)-k,t); }, L = [y0,lerp(y0,y1,.2),lerp(y0,y1,.4),lerp(y0,y1,.6),lerp(y0,y1,.8),y1-.12,y1-.04,y1];
      surf(L.map((y,j) => { const k = j<6?0:j==6?.04:.13, h = Array.from({length:N+1},(_,i) => { const x = rx(y,i,0), b = .012*Math.sin(x*3.1+y*1.7)*Math.sin(y*2.6); return [lerp(x,(o.a(y)+o.f(y))/2,k*.25),y,Math.max(.01,o.w(x,y)-k+(k?0:b))]; }); return [...h,...h.map(([x,yy,z]) => [x,yy,-z]).reverse(),h[0]]; }),m,r => [r[0][0]/2+r[30][0]/2,r[0][1],0]);
      surf(Array.from({length:N+1},(_,i) => { const x = rx(y1,i,.02), z = Math.max(.01,o.w(x,y1)-.12); return [[x,y1-.005,z],[x,y1+.02,0],[x,y1-.005,-z]]; }),m,r => [r[1][0],y1-1,0]); };
    o.side = (x0,x1,y0,y1,off,m,s,nu=1,tp=0) => bend((u,v,w) => { const y = lerp(y0,y1,v), x = lerp(x0,x1,u*(1-tp*(1-v))+tp*(1-v)*.5); return [x,y,s*(o.w(x,y)-.06+w*(.06+off))]; },m,nu,3); return o; };
  const A = sail(-6.2,7,1.36,4,2.4), B = sail(1.7,6.95,1.3,1.1,2.3); A.build(Y0-.1,Y1,sailM); B.build(Y1-.05,Y1+.62,sailM); const YB = Y1+.62;
  // fairing where the sail meets the casing
  for(const s of [1,-1]){ bend((u,v,w) => { const x = lerp(-5.7,6.8,u); return [x,7.12+v*.24,s*(A.w(x,7.3)-.1+w*(.1+.16*(1-v)+.02))]; },caseM,20);
    const D = A.side;
    for(const x of [-3.9,-2.4,-.5,1.4,3.1,4.9]) D(x,x+.02,7.35,Y1-.15,.05,seam,s); D(-4.9,5.9,9.2,9.218,.05,seam,s,14);
    for(let i=0;i<11;i++) D(-3.6+i*.8,-3.2+i*.8,7.42,7.54,.05,black,s);                       // sail limber holes
    for(let k=0;k<2;k++) for(let i=0;i<4;i++) D(-3.35+i*.42,-3.05+i*.42,10.35+k*.24,10.49+k*.24,.05,black,s); // louvres
    for(let i=0;i<3;i++) D(1.9+i*.3,2.12+i*.3,10.2,10.65,.05,black,s);
    D(3.55,4.3,7.55,9.05,.05,seam,s); D(3.6,4.25,7.6,9,.075,patchM,s); cy(.09,.09,.06,steel,4.1,8.35,s*(A.w(4.1,8.3)+.09)).rotation.x = PI/2;
    for(let i=0;i<13;i++){ const y = 7.5+i*.29; bx(.36,.03,.06,steel,2.5,y,s*(A.w(2.5,y)+.09)); } for(const q of [2.32,2.68]) bend((u,v,w) => { const y = 7.3+v*3.85, z = A.w(q,y); return [q+(u-.5)*.035,y,s*(z-.03+w*.15)]; },steel);
    D(-4.6,-3.4,8.1,8.9,.05,patchM,s,3); D(-.2,1.05,9.35,10.05,.05,patchD,s,2); D(5.1,5.75,8.2,9,.05,patchM,s,3);
    [[-3,.3,1.5],[-1.9,.18,1],[.4,.3,1.9],[1.55,.16,1.3],[3.3,.25,1.6],[4.7,.2,1.1]].forEach(([x,w,h],i) => D(x,x+w*.4,10.2-h,10.25,.055,i%2?rustD:rust,s,1,.75));
    // bridge windows: small framed ports, nav light, handrail
    const E = B.side; for(let i=0;i<4;i++){ const x = 3.55+i*.62; E(x,x+.44,Y1+.13,Y1+.47,.05,seam,s); E(x+.05,x+.39,Y1+.18,Y1+.42,.075,glass,s); }
    bx(.18,.12,.12,s>0?M(0x2d6a48,S):M(0x7a2d27,S),5.7,Y1-.25,s*(A.w(5.7,Y1-.25)+.05));
    for(let i=0;i<9;i++){ const x = -3+i*.6; bx(.03,.03,.09,steel,x,9.6,s*(A.w(x,9.6)+.06)); } beam([-3,9.6,s*(A.w(-3,9.6)+.1)],[1.8,9.6,s*(A.w(1.8,9.6)+.1)],.018,steel);
    // hull number, worn off-white
    const SEG = {3:'abgcd',4:'fgbc'}, h = .82, w = .42, t = .12; ['3','4'].forEach((c,i) => { const X = -1.55+s*(i-.5)*.72; for(const q of SEG[c]){ const vt = 'bcf'.includes(q), dx = 'bc'.includes(q)?w/2:q=='f'?-w/2:0, dy = {a:.5,g:0,d:-.5,b:.25,c:-.25,f:.25}[q]*h, W = vt?t:w+t, H = vt?h/2+t:t; D(X+s*dx-W/2,X+s*dx+W/2,8.55+dy-H/2,8.55+dy+H/2,.06,mark,s); } });
  }
  for(const z of [-.5,0,.5]) { const x = 6.62-Math.abs(z)*.32; const o = bx(.1,.28,.34,glass,x-.06,Y1+.3,z); o.rotation.y = -z*.75; }
  // missile hatch: shut, flush, with hinge and dogs
  const MX = -1.55; cy(1.12,1.15,.12,caseM,MX,Y1+.04,0,root,32); ring(1.09,.035,seam,MX,Y1+.11,0);
  { const h = group(MX-1.2,Y1+.12,0); h.name = 'hatch_1'; cy(1.02,1.05,.12,patchM,1.2,.04,0,h,32); ring(.6,.022,seam,1.2,.105,0,h); cy(.16,.18,.07,steel,1.2,.12,0,h); for(const z of [-.42,.42]){ bx(.62,.09,.13,steel,.2,.1,z,h); cy(.08,.08,.22,steel,-.04,.06,z,h,10).rotation.x = PI/2; } for(let i=0;i<8;i++){ const a = i*PI/4+.4; bx(.13,.07,.09,steel,1.2+.94*Math.cos(a),.12,.94*Math.sin(a),h).rotation.y = -a; } }
  bend((u,v,w) => { const x = lerp(-4.7,-3.2,u); return [x,Y1-.05+w*.12,(v-.5)*1.5*A.w(x,Y1)]; },T,6);
  cy(.3,.32,.1,steel,.75,Y1+.05,.55); cy(.26,.26,.06,caseM,.75,Y1+.12,.55); cy(.12,.14,.3,steel,.9,Y1+.13,-.7); cy(.2,.2,.06,steel,.9,Y1+.3,-.7);
  for(const s of [1,-1]){ const P = [-3.6,-2.6,-1.55,-.5,.6,1.6].map(x => [x,Y1,s*(A.w(x,Y1)-.17)]); P.forEach((p,i) => { beam(p,[p[0],p[1]+.8,p[2]],.018,mast); if(i) for(const h of [.42,.8]) beam([P[i-1][0],P[i-1][1]+h,P[i-1][2]],[p[0],p[1]+h,p[2]],.011,mast); }); }
  // open bridge well with coaming, compass and screen
  bx(1.25,.06,1.25,black,5.35,YB+.01,0); for(const s of [1,-1]) bx(1.4,.14,.08,sailM,5.35,YB+.05,s*.66); for(const x of [4.7,6]) bx(.08,.14,1.4,sailM,x,YB+.05,0); cy(.13,.17,.5,mast,5.65,YB+.22,0); dome(.14,steel,5.65,YB+.48,0);
  { const o = bx(.05,.36,1.2,glass,6.08,YB+.26,0); o.rotation.z = .3; for(const z of [-.62,0,.62]) bx(.06,.4,.05,mast,6.08,YB+.26,z).rotation.z = .3; } cy(.12,.12,.16,steel,6.3,YB+.12,.35,root,12).rotation.z = PI/2; bx(.03,.17,.17,mats.lamp,6.38,YB+.12,.35);
  bx(.42,.09,1.5,T,4.35,YB+.02,0);
  // masts, one periscope and the radar raised
  const tube = (x,z,y,r,m=mast) => { cy(r*1.7,r*1.9,.16,steel,x,YB+.06,z); return cy(r,r,y-YB,m,x,(YB+y)/2,z); };
  { const g = group(3.85,YB,.28); g.name = 'periscope_1'; cy(.21,.24,.16,steel,0,.06,0,g); cy(.095,.11,2.6,mast,0,1.3,0,g); cy(.065,.08,.6,mast,0,2.8,0,g); bx(.17,.24,.15,patchD,.02,3.15,0,g); bx(.03,.12,.09,glass,.12,3.17,0,g); }
  tube(3.85,-.32,YB+.75,.13); cy(.16,.13,.22,patchD,3.85,YB+.84,-.32);
  tube(3.15,-.3,YB+1.05,.2); bx(.55,.36,.42,patchM,3.12,YB+1.15,-.3); bx(.05,.22,.34,black,2.83,YB+1.15,-.3);         // snorkel
  tube(3.05,.38,YB+1.7,.075); { const g = group(3.05,YB+1.7,.38); g.name = 'radar_1'; g.rotation.y = .6; cy(.12,.12,.16,steel,0,.05,0,g); bx(.1,.17,1.15,mast,.05,.22,0,g); bx(.04,.12,1.05,black,.12,.22,0,g); }
  tube(2.5,0,YB+.55,.11); dome(.17,patchD,2.5,YB+.62,0,1.2); for(const s of [1,-1]) beam([2.6,YB,s*.75],[2.35,YB+3.1,s*.8],.016,steel); beam([2.2,YB,0],[2.15,YB+1.3,0],.03,mast); cy(.05,.05,.1,mats.lamp,2.15,YB+1.33,0,root,8);

  // ===== small deck fittings =====
  const hatch = (x,z,r,n) => { const y = top(x)+.05; cy(r*1.12,r*1.18,.12,caseM,x,y+.03,z,root,28); ring(r*1.05,.025,seam,x,y+.1,z); const g = group(x-r*1.08,y+.1,z); g.name = 'hatch_'+n; cy(r*.96,r,.09,patchM,r*1.08,.04,0,g,28); cy(.09,.09,.06,steel,r*1.08,.1,0,g); bx(.3,.06,.1,steel,.08,.07,0,g); ring(r*.42,.018,steel,r*1.08,.1,0,g); };
  hatch(21.3,0,.42,2); hatch(-10.6,0,.42,3); hatch(11.4,0,.36,4); hatch(-15.4,0,.36,5);
  for(const s of [1,-1]){
    for(const x of [-19,-8.4,8.9,18.6,25.6]){ const z = s*cw(x)*.72, y = top(x)+.02; bx(.62,.05,.22,steel,x,y+.02,z); for(const q of [-.17,.17]){ cy(.07,.08,.24,worn,x+q,y+.14,z,root,12); cy(.1,.1,.04,steel,x+q,y+.27,z,root,12); } }
    for(const [a,b] of [[8.6,26],[-18.6,-7]]){ const n = Math.round((b-a)/2.1), P = Array.from({length:n+1},(_,i) => { const x = lerp(a,b,i/n); return [x,top(x)-.04,s*cw(x)*.9]; });
      P.forEach((p,i) => { beam(p,[p[0],p[1]+.85,p[2]],.017,mast); if(i) for(const h of [.44,.84]) beam([P[i-1][0],P[i-1][1]+h,P[i-1][2]],[p[0],p[1]+h,p[2]],.01,mast); }); }
    for(const x of [23.4,14.8,-12.7]) bx(.42,.05,.06,steel,x,top(x)+.06,s*cw(x)*.35);
    // hull-side steps up from the water
    for(let i=0;i<5;i++) on(9.6,10,30+i*8,31+i*8,.09,steel,s);
  }
  beam([8.4,7.31,0],[26.4,top(26.4)+.09,0],.022,worn); beam([-18.4,top(-18.4)+.08,0],[-6.6,7.31,0],.022,worn);
  for(const x of [24,-17.3]){ const y = top(x)+.03; cy(.3,.33,.08,steel,x,y+.03,0,root,20); cy(.15,.21,.34,worn,x,y+.22,0); cy(.22,.22,.05,steel,x,y+.41,0); }
  // sonar housing on the bow and a plain towing eye
  { const x = 28.6, y = top(x); cy(.5,.56,.5,patchD,x,y+.15,0,root,24); dome(.5,patchD,x,y+.4,0,.45); ring(.52,.02,seam,x,y+.2,0); } bx(.35,.2,.09,steel,31.1,top(31.1)+.08,0);
  for(const [x0,x1] of [[26.7,26.95],[-19.6,-19.35]]) deck(x0,x1,-.8,.8,.05,T,1);
  for(const [x,h] of [[30.3,1],[-24.4,.9]]){ beam([x,top(x)-.05,0],[x,top(x)+h,0],.022,mast); cy(.05,.05,.09,mats.lamp,x,top(x)+h+.03,0,root,8); }

  // ===== planes, rudders, propeller =====
  const foil = (r,t,th,m,fl) => surf([0,.33,.66,.94,1].map((h,j) => { const x0 = lerp(r[0],t[0],h), x1 = lerp(r[1],t[1],h), y = lerp(r[2],t[2],h), k = j==4?.05:j==3?.8:1, q = []; for(let i=0;i<=16;i++){ const a = i/16*2*PI, c = (1+Math.cos(a))/2, z = Math.sin(a)*th/2*(.55+.45*Math.cos(a))*k; q.push(fl?[lerp(x0,x1,c),z,y]:[lerp(x0,x1,c),y,z]); } return q; }),m) ;
  const into = (o,g) => { g.add(o); return o; };
  into(foil([-29.6,-25.4,3.8],[-29.1,-27.3,6.75],.42,hullM),root); foil([-29.6,-25.6,2.8],[-29.1,-27.2,.15],.42,bottom);
  { const g = group(-29.5,CY,0); g.name = 'rudder_1'; into(foil([-1.25,.25,.45],[-1.05,.25,3.4],.3,hullM),g); into(foil([-1.25,.25,-.45],[-1.05,.25,-3.1],.3,bottom),g); bx(.75,.3,.24,T,-.38,3.1,0,g); }
  bx(1.5,.3,.3,T,-28.35,6.38,0); for(let i=0;i<4;i++) bx(i%2?.14:.24,.05,.45,mark,-27.75-.05*i,5.3+i*.22,0);
  for(const s of [1,-1]){ const g = group(-29.6,CY,0); g.name = 'plane_'+(s>0?3:4); into(foil([-1.2,.2,s*.5],[-1,.2,s*3.1],.26,bottom,1),g);
    foil([-29.6,-25.8,s*.5],[-29.2,-27.6,s*3],.36,bottom,1).position.y = CY;
    const f = group(25.6,4,s*2.1); f.name = 'plane_'+(s>0?1:2); into(foil([-.85,.8,0],[-.7,.55,s*2],.24,hullM,1),f); cy(.16,.16,.5,steel,0,0,s*.1,f).rotation.x = PI/2; }
  { const g = group(-32.8,CY,0); g.name = 'propeller_1'; const h = add(new THREE.LatheGeometry([[0,-.75],[.16,-.68],[.3,-.35],[.38,.1],[.4,.45],[0,.45]].map(p => new THREE.Vector2(...p)),18),bronze,0,0,0,g); h.rotation.z = -PI/2;
    for(let i=0;i<5;i++){ const b = group(0,0,0,g); b.rotation.x = i*PI*.4; bend((u,v,w) => { const r = .3+v*1.1, c = .36*Math.sin(PI*(.18+.74*v)), a = 1.05-.55*v, t = (u-.5)*2*c, sk = .25*v*v; return [t*Math.cos(a)+(w-.5)*.05,r*Math.cos((t*Math.sin(a)+sk)/r),r*Math.sin((t*Math.sin(a)+sk)/r)]; },bronze,5,6,b); } }
}});
