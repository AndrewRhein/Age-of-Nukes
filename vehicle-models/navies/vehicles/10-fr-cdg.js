registerVehicle({ id:'fr-cdg', nation:'France', name:'Charles de Gaulle type carrier', role:'Nuclear aircraft carrier with delta-wing jets', naval:true, draft:9.4,
build(K){
  const { THREE, root, add, cyl, plate, frustum, group, M, paint, mats } = K, PI = Math.PI, S0 = {flatShading:false};
  const hull = paint(0x8a9296,S0), pale = paint(0x8f979b,S0), hullLo = paint(0x969ea2,{flatShading:false,emissive:new THREE.Color(0x0e1113),emissiveIntensity:1}), trim = M(0x747b7f,S0), seam = M(0x646b6f,S0), deckM = paint(0x44484a,S0), deckA = M(0x3d4143,S0), deckB = M(0x4b4f50,S0), worn = M(0x343739,S0), skid = M(0x232526,S0),
    boot = M(0x191b1c,S0), bottom = M(0x5a2a22,S0), mark = M(0xcfcfc6,S0), markY = M(0xa89a62,S0), raft = M(0xb4b8b6,S0), tugY = M(0xa8924a,S0), tugW = M(0xaeb0ac,S0), steel = M(0x53585a,S0), hole = M(0x1a1c1d,S0),
    jetA = paint(0x747b80,S0), jetB = paint(0x676e73,S0), jetD = paint(0x4c5358,S0), radome = M(0x687176,S0), canopy = M(0x23292c,{flatShading:false,roughness:.25}), noz = M(0x2b2b2a,S0), array = M(0x9a9f9d,S0), dark = mats.dark, glass = M(0x1b262c,{flatShading:false,roughness:.3}), team = mats.team;
  const D = 28.4, UB = new THREE.BoxGeometry(1,1,1), G = {}, memo = (k,f) => G[k] || (G[k] = f());
  const bx = (w,h,d,mat,x,y,z,p=root) => { const m = add(UB, mat, x, y, z, p); m.scale.set(w,h,d); return m; };
  const cy = (rt,rb,h,s,mat,x,y,z,p=root) => add(memo('c'+[rt,rb,h,s],()=>cyl(rt,rb,h,s)), mat, x, y, z, p);
  const sph = (r,mat,x,y,z,p=root) => add(memo('s'+r,()=>new THREE.SphereGeometry(r,14,10)), mat, x, y, z, p);
  const lerp = (a,b,t) => a+(b-a)*Math.max(0,Math.min(1,t));
  let sd = 11; const rnd = () => (sd = sd*16807%2147483647)/2147483647;
  // many small pieces fused into one mesh
  const O3 = new THREE.Object3D(), UN = UB.toNonIndexed(), UC = new THREE.CylinderGeometry(1,1,1,10).toNonIndexed();
  function batch(mat, p=root){ const L = [], put = (g,x,y,z,sx,sy,sz,rx,ry,rz) => { O3.position.set(x,y,z); O3.scale.set(sx,sy,sz); O3.rotation.set(rx,ry,rz); O3.updateMatrix(); L.push([g,O3.matrix.clone()]); };
    return { b:(w,h,d,x,y,z,ry=0,rz=0,rx=0) => put(UN,x,y,z,w,h,d,rx,ry,rz), c:(r,h,x,y,z,rx=0,rz=0,ry=0) => put(UC,x,y,z,r,h,r,rx,ry,rz),
      seg(x0,y0,z0,x1,y1,z1,w){ const l = Math.hypot(x1-x0,z1-z0); put(UN,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.hypot(l,y1-y0),w,w,0,-Math.atan2(z1-z0,x1-x0),Math.atan2(y1-y0,l)); },
      geo(){ let n = 0; L.forEach(l => n += l[0].attributes.position.count); const P = new Float32Array(n*3), N = new Float32Array(n*3), U = new Float32Array(n*2), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0;
        for(const [g,m] of L){ nm.getNormalMatrix(m); const a = g.attributes; for(let i=0;i<a.position.count;i++,o++){ v.fromBufferAttribute(a.position,i).applyMatrix4(m); P.set([v.x,v.y,v.z],o*3); U.set([v.x+v.z*.7,v.y],o*2); v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize(); N.set([v.x,v.y,v.z],o*3); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(N,3)); g.setAttribute('uv',new THREE.BufferAttribute(U,2)); return g; },
      end(){ return L.length ? add(this.geo(), mat, 0,0,0, p) : null; } }; }
  // grid of points -> smooth surface
  const surf = (rows, mat, p=root, flip=false) => { const n = rows[0].length, pos = [], uv = [], ix = []; rows.forEach(r => r.forEach(q => { pos.push(...q); uv.push(q[0]+q[2]*.7,q[1]); }));
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n-1;j++){ const a=i*n+j, b=a+n, c=b+1, d=a+1; flip ? ix.push(a,c,b,a,d,c) : ix.push(a,b,c,a,c,d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return mat ? add(g,mat,0,0,0,p) : g; };
  // body of revolution-ish through stations [x, cy, ry, rz]
  const tube = (st, seg=14) => { const s = [[st[0][0],st[0][1],.001,.001],...st,[st[st.length-1][0],st[st.length-1][1],.001,.001]]; return surf(s.map(q => { const r = []; for(let j=0;j<=seg;j++){ const a = j/seg*PI*2; r.push([q[0], q[1]+Math.sin(a)*q[2], Math.cos(a)*q[3]]); } return r; })); };
  const flat = (pts,t) => { const s = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0],-q[1]))), g = new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false}); g.rotateX(-PI/2); return g; };
  const upright = (pts,t) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))),{depth:t,bevelEnabled:false}); g.translate(0,0,-t/2); return g; };
  // block numerals and the letter R with cut corners
  const glyph = (ch,w,h,t,th) => memo('g'+[ch,w,h,t,th], () => { const V = q => new THREE.Vector2(q[0]-w/2,q[1]-h/2), c = t*.8, m = h*.56, oct = (x0,y0,x1,y1,k) => [[x0+k,y0],[x1-k,y0],[x1,y0+k],[x1,y1-k],[x1-k,y1],[x0+k,y1],[x0,y1-k],[x0,y0+k]]; let o, hl = null;
    if(ch==='1') o = [[w*.5-t*.5,0],[w*.5+t*.5,0],[w*.5+t*.5,h],[w*.5-t*.3,h],[w*.12,h-t*1.3],[w*.12,h-t*2.2],[w*.5-t*.5,h-t*1.4]];
    else if(ch==='R'){ const q = h*.38; o = [[0,0],[t,0],[t,q],[w*.42,q],[w-t*1.1,0],[w,0],[w*.74,q+t*.1],[w,q+c],[w,h-c],[w-c,h],[0,h]]; hl = oct(t,q+t,w-t,h-t,t*.35); }
    else { o = [[c,0],[w-c,0],[w,c],[w,m-c],[w-c,m],[t,m],[t,h-t],[w,h-t],[w,h],[c,h],[0,h-c],[0,c]]; hl = oct(t,t,w-t,m-t,t*.35); if(ch==='9'){ const f = q => [w-q[0],h-q[1]]; o = o.map(f); hl = hl.map(f); } }
    const s = new THREE.Shape(o.map(V)); if(hl) s.holes.push(new THREE.Path(hl.map(V))); return new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:false}); });
  const text = (str,w,h,t,th,mat,p) => [...str].forEach((ch,i) => add(glyph(ch,w,h,t,th),mat,(i-(str.length-1)/2)*w*1.26,0,0,p));
  const line = (x0,z0,x1,z1,w,mat,h=.2) => { const m = bx(Math.hypot(x1-x0,z1-z0),h,w,mat,(x0+x1)/2,D+h/2,(z0+z1)/2); m.rotation.y = -Math.atan2(z1-z0,x1-x0); return m; };
  const dash = (b,x0,z0,x1,z1,w,on,off,h=.2) => { const L = Math.hypot(x1-x0,z1-z0), ux=(x1-x0)/L, uz=(z1-z0)/L; for(let s=0;s+on<=L+.01;s+=on+off) b.b(on,h,w,x0+ux*(s+on/2),D+h/2,z0+uz*(s+on/2),-Math.atan2(uz,ux)); };
  const rail = (b,pts,y,h=1.1,step=2.4,w=.1) => { for(let i=0;i<pts.length-1;i++){ const [x0,z0]=pts[i],[x1,z1]=pts[i+1], L=Math.hypot(x1-x0,z1-z0), n=Math.max(1,Math.round(L/step)); for(let k=0;k<=n;k++) b.b(w,h,w,x0+(x1-x0)*k/n,y+h/2,z0+(z1-z0)*k/n); for(const q of [.5,1]) b.seg(x0,y+h*q,z0,x1,y+h*q,z1,w); } };

  // ===== HULL: 261 m over the deck, 31.5 m at the waterline ===== y, stern x, bow x, half beam, entry share, stern share of beam, stern run share
  const LV = [[0,-94,102,11.2,.44,.12,.5],[2,-108,113,14.4,.44,.16,.48],[5,-118,117,15.5,.44,.3,.42],[8.7,-122.5,118.5,15.75,.44,.62,.32],[10.3,-123.5,119.5,15.8,.43,.72,.28],[15,-124.5,122.5,16,.4,.82,.2],[21,-125.5,126.5,16.2,.34,.88,.16],[26.8,-126.5,130,16.7,.27,.92,.14]];
  const hz = (l,x) => { const t = Math.max(0,Math.min(1,(x-l[1])/(l[2]-l[1]))), u = Math.min(1,(1-t)/l[4]), v = Math.min(1,t/l[6]); return Math.max(.02,l[3]*Math.pow(Math.sin(u*PI/2),.94)*(l[5]+(1-l[5])*Math.sin(v*PI/2))); };
  const lvl = y => { for(let k=0;k<LV.length-1;k++) if(y<=LV[k+1][0]){ const f = (y-LV[k][0])/(LV[k+1][0]-LV[k][0]); return LV[k].map((a,i) => a+(LV[k+1][i]-a)*f); } return LV[LV.length-1]; };
  const half = (x,y) => hz(lvl(y),x), N = 56;
  const shell = (ys,mat) => { for(const s of [1,-1]) surf(Array.from({length:N+1},(_,i) => ys.map(y => { const l = lvl(y), x = l[1]+(l[2]-l[1])*i/N; return [x,y,s*hz(l,x)]; })), mat, root, s<0);
    const f = ys.map(y => { const l = lvl(y); return [l[1],y,hz(l,l[1])]; }); surf([f.map(q=>[q[0],q[1],-q[2]]),f],mat); };
  shell([0,1,2,3.5,5,7,8.7],bottom); shell([8.7,10.3],boot); shell([10.3,12.6,15,18,21,24,26.8],hullLo);
  { const n = 20, a = Array.from({length:n+1},(_,i)=>{ const x=-94+i*196/n; return [x,half(x,0)*.98]; }); plate(a.concat(a.slice().reverse().map(q=>[q[0],-q[1]])),0,.3,bottom); }
  add(tube([[92,4.6,2,.6],[104,4.4,3.3,2.1],[114,4.2,3.4,2.5],[120,4.1,2.7,2],[122.5,4,1.4,1.1]]),bottom);
  [-7.2,7.2].forEach((z,i) => { const px = -107, sh = cy(.45,.45,40,12,steel,px+19,4.3,z); sh.rotation.z = PI/2-.015; const g = group(px,4,z); g.name = 'propeller_'+(i+1);
    add(memo('hub',()=>tube([[-1.5,0,.2,.2],[-.6,0,.7,.7],[1.2,0,.8,.8]])), mats.brass,0,0,0,g);
    for(let k=0;k<5;k++){ const b = group(0,0,0,g); b.rotation.x = k*PI*2/5; const m = add(memo('bl',()=>upright([[-.5,.5],[-1,1.8],[-.6,2.8],[.3,3],[.9,2.1],[.6,.5]],.16)),mats.brass,0,0,0,b); m.rotation.y = .7; }
    bx(1,6,.5,bottom,px+4,6.4,z); const r = group(-114,8.4,z); r.name = 'rudder_'+(i+1); add(memo('rud',()=>upright([[2.6,0],[2.2,-6.6],[-2.2,-6.6],[-3,0]],.8)),bottom,0,0,0,r); cy(.7,.7,4,12,steel,0,.8,0,r); });
  for(const s of [-1,1]) { const m = bx(70,1,.3,bottom,-8,2.4,s*14.7); m.rotation.x = s*.7; for(const x of [-34,30]) bx(4,.4,3.4,bottom,x,4,s*16.4).rotation.x = s*.3; }

  // ===== FLIGHT DECK EDGE =====
  const NZ = 16.9, SB = [[-130.5,13],[-124,17],[-112,23],[-102,27],[-56,27],[-56,NZ],[-36,NZ],[-36,27],[-24,27],[-24,NZ],[-4,NZ],[-4,27],[58,27],[68,24],[84,18.6],[104,15.6],[120,13],[131,10]];
  const PT = [[-130.5,13.5],[-118,18],[-96,24],[-70,28],[-30,32.6],[10,35.4],[50,36],[58,34.4],[70,22.5],[80,17.8],[104,15.6],[120,13],[131,10]];
  const edge = (x,s) => { const A = s>0?SB:PT; for(let i=0;i<A.length-1;i++) if(A[i+1][0]>A[i][0]&&x>=A[i][0]&&x<=A[i+1][0]) return lerp(A[i][1],A[i+1][1],(x-A[i][0])/(A[i+1][0]-A[i][0])); return 10; };
  const OUT = [...SB, ...PT.slice().reverse().map(q=>[q[0],-q[1]])];
  plate(OUT, D-1.5, D-.35, hull); plate(OUT, D-.4, D, deckM, root, .02);
  const wallY = (x,E) => x>95 ? 26.3 : lerp(25.8,21,(E-16.9)/9), secn = (x,E,s) => { const yw = wallY(x,E), o = Math.max(0,E-half(x,18)), yl = x>105 ? lerp(20,26,(x-105)/26) : Math.max(13.4,yw-Math.max(3,o*.5)); return [[x,yl,s*(half(x,yl)-.15)],[x,yw,s*(E-.25)],[x,yw+.01,s*(E-.05)],[x,D-.9,s*(E-.05)]]; };
  for(const s of [1,-1]){ const A = s>0?SB:PT, rows = []; A.forEach((a,i) => { rows.push(secn(a[0],a[1],s)); const b = A[i+1]; if(b && b[0]>a[0]){ const n = Math.max(1,Math.round((b[0]-a[0])/6)); for(let k=1;k<n;k++){ const t = k/n; rows.push(secn(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,s)); } } });
    for(let j=0;j<3;j+=2) surf(rows.map(r=>[r[j],r[j+1]]), j?hull:hullLo, root, s<0); }
  bx(4.4,2.2,26,hull,-128.2,D-1.9,0);
  // walkways, nets, rafts, one slim stripe
  for(const s of [1,-1]){ const A = s>0?SB:PT; A.forEach((a,i) => { const b = A[i+1]; if(!b || b[0]===a[0] || a[1]===NZ) return;
    const dx=b[0]-a[0], dz=s*(b[1]-a[1]), L=Math.hypot(dx,dz), g = group(a[0],0,s*a[1]); g.rotation.y = -Math.atan2(dz,dx);
    bx(L,.75,.3,team,L/2,D-.95,s*.02,g); bx(L,.24,.75,team,L/2,D+.0,-s*.55,g);
    if(a[0]>=119) return;
    const w = batch(steel,g), r = batch(trim,g), n = batch(seam,g), f = batch(raft,g);
    w.b(L-.4,.18,1.3,L/2,D-2.1,s*.75); rail(r,[[.3,s*1.35],[L-.3,s*1.35]],D-2,1.1,2.4,.09);
    for(let x=1.2;x<L-1;x+=3.4) w.b(.14,.9,1.1,x,D-2.5,s*.6,0,0,s*.5);
    for(let x=1.6;x<L-1.6;x+=2.6) if(rnd()<.82){ n.b(2.3,.08,.1,x,D-.35,s*1.5); n.b(2.3,.08,.1,x,D-.3,s*.9); for(const q of [-1.1,-.4,.4,1.1]) n.b(.08,.08,1.6,x+q,D-.32,s*.75); }
    for(let x=3;x<L-7;x+=11+rnd()*5) for(let k=0;k<4;k++){ f.c(.42,1.35,x+k*1.55,D-3.3,s*.62,0,PI/2); w.b(.12,1.1,.9,x+k*1.55,D-2.95,s*.5); }
    [w,r,n,f].forEach(q=>q.end()); }); }

  // openings, doors, louvres and pipes on the sponson walls and hull
  { const h = batch(hole), t = batch(trim), p = batch(pale), RUN = [[1,-100,-58],[1,-2,56],[-1,-68,48]];
    for(const [s,x0,x1] of RUN) for(let x=x0+2;x<x1-3;){ const c0 = x, q = rnd(), w = q<.3 ? 5+rnd()*4 : 1.2, c = c0+w/2; if(x+w>x1-1) break; const z = s*(edge(c,s)-.04), ry = -s*Math.atan2(edge(c+1,s)-edge(c-1,s),2);
      if(q<.3){ h.b(w,2.4,.34,c,23,z,ry); t.b(w+.5,.25,.7,c,24.3,z,ry); t.b(w+.5,.25,1,c,21.75,z+s*.2,ry); for(const e of [-.5,.5]) t.b(.25,2.7,.7,c+e*(w+.25),23,z,ry); rail(t,[[c-w/2,z+s*.55],[c+w/2,z+s*.55]],21.8,1.1,1.8,.08); }
      else if(q<.6){ t.b(1.2,2.1,.34,c,22.9,z,ry); h.b(.9,1.7,.42,c,22.9,z,ry); }
      else if(q<.8){ t.b(1.8,1.2,.34,c,23.6,z,ry); for(let k=0;k<4;k++) h.b(1.6,.13,.46,c,23.15+k*.3,z,ry); }
      else { p.b(.22,4,.4,c,23.4,z,ry); p.b(.22,4,.4,c+.6,23.4,z,ry); }
      x += w+2+rnd()*4; }
    for(const s of [1,-1]){ for(let x=-114;x<96;x+=7+rnd()*5) h.b(.7,.5,.4,x,12.4+rnd()*1.4,s*half(x,13)); for(let y=7;y<=14;y+=.9) for(const x of [106,-114]) t.b(.45,.26,.3,x,y,s*(half(x,y)+.02));
      for(let x=74;x<108;x+=8) for(const y of [18.5,22]) h.b(.6,.6,.36,x,y,s*half(x,y),s*.3);
      // rubbing strake and hull vents amidships
      for(let x=-100;x<60;x+=8) t.b(7.6,.22,.4,x+4,15.2,s*(half(x+4,15.2)+.02)); for(let x=-90;x<50;x+=17){ t.b(3,1.5,.34,x,17.4,s*half(x,17.4)); for(let k=0;k<4;k++) h.b(2.7,.16,.44,x,16.9+k*.34,s*half(x,17.4)); } }
    [h,t,p].forEach(q=>q.end()); }
  // hull number, anchors
  const markS = M(0xd4d4cc,{flatShading:false,emissive:new THREE.Color(0x4a4a46),emissiveIntensity:1});
  for(const s of [1,-1]){ const X = 103, Y = 17.6, sx = Math.atan2(half(X+3,Y)-half(X-3,Y),6), sy = Math.atan2(half(X,Y+2)-half(X,Y-2),4), g = group(X,Y,s*(half(X,Y)+.02)); g.rotation.order = 'YXZ'; g.rotation.y = -s*sx+(s<0?PI:0); g.rotation.x = sy;
    text('R91',2.3,3.9,.62,.3,hole,group(.2,-.16,0,g)); text('R91',2.3,3.9,.62,.4,markS,g);
    const a = group(114,20.5,s*half(114,20.5)); a.rotation.y = s*.55; a.scale.setScalar(.72); cy(1,1,.6,14,hole,0,.5,0,a).rotation.x = PI/2; bx(.45,2.3,.5,steel,0,-.5,s*.3,a); for(const q of [-1,1]) bx(1.3,.45,.55,steel,q*.55,-1.45,s*.3,a).rotation.z = q*.45; }

  // ===== DECK SURFACE =====
  { const a = batch(deckA), b = batch(deckB), c = batch(seam);
    for(let x=-126;x<126;x+=8) for(let z=-35;z<28;z+=7){ const q = rnd(); if(q>.42) continue; const m = s => Math.min(edge(x,s),edge(x+4,s),edge(Math.min(130,x+8),s)); if(z<-m(-1)+1.2||z+7>m(1)-1.2) continue; (q<.22?a:b).b(8,.06,7,x+4,D+.02,z+3.5); }
    for(let x=-122;x<=126;x+=12){ const e = edge(x+.01,1), f = edge(x+.01,-1); c.b(.16,.07,e+f-3,x,D+.03,(e-f)/2); }
    a.end(); b.end(); c.end(); }
  const SL = .1495, AN = Math.atan(SL), cz = x => 2.6-(x+130)*SL, off = (x,o) => cz(x)+o;
  line(-129.5,off(-129.5,0),55,off(55,0),17.5,worn,.09);
  { const k = batch(skid); for(let i=0;i<60;i++){ const x = -104+rnd()*38, l = 7+rnd()*22, o = (rnd()<.5?-1:1)*(1.4+rnd()*1.6)+(rnd()-.5)*3; k.b(l,.05,.3+rnd()*.3,x+l/2,D+.09+rnd()*.03,off(x+l/2,o),AN); } k.b(96,.05,1,-34,D+.1,cz(-34),AN); k.end(); }
  { const w = batch(mark), y = batch(markY); for(const o of [-9.6,9.6]) w.b(182,.16,.5,-37,D+.08,off(-37,o),AN); dash(w,-124,cz(-124),53,cz(53),.55,5,4);
    dash(y,-118,off(-118,11.8),30,off(30,11.8),.3,2.2,1.6); for(let k=-4;k<=4;k++) if(k) w.b(6.5,.16,.6,-123.6,D+.08,off(-123.6,k*2.05),AN);
    for(const x of [-46,-14]) dash(w,x-10,16,x+10,16,.32,1.5,1.1);
    for(const [a,b,c,d] of [[60,18.5,120,8.6],[52,1.6,124,-1.6],[-26,13,48,13]]) dash(w,a,b,c,d,.25,2,2);
    // helicopter spots along the angled deck
    w.end(); y.end(); for(const x of [-72,-44]) { const r = add(memo('spot',()=>new THREE.RingGeometry(2.7,3,28)),mark,x,D+.2,cz(x)); r.rotation.x = -PI/2; } }
  [-96,-84,-72].forEach(x => { const g = group(x,0,cz(x)); g.rotation.y = AN; bx(.16,.16,23,steel,0,D+.22,0,g); for(const s of [-1,1]){ bx(1.5,.3,1,trim,0,D+.15,s*11.8,g); for(const q of [3,6]) bx(.6,.18,.14,steel,0,D+.12,s*q,g); } });
  // two 75 m catapults and blast deflectors
  const cats = [[48,-3.4,123,-5.4],[-19.5,off(-19.5,-3.6),54.6,off(54.6,-3.6)]];
  cats.forEach(([x0,z0,x1,z1],i) => { line(x0,z0,x1,z1,2.2,deckB,.12); line(x0,z0,x1,z1,.45,hole,.17); for(const o of [-1.15,1.15]) line(x0,z0+o,x1,z1+o,.16,seam,.18); const w = batch(mark); dash(w,x0+6,z0+2.8,x1-8,z1+2.8,.25,1.5,3); w.end(); bx(1.5,.25,2.4,seam,x1,D+.1,z1); bx(1.6,.5,1.8,trim,x0+4,D+.1,z0+4.8);
    const g = group(x0-12,D,z0-(z1-z0)*12/(x1-x0)); g.name = 'jbd_'+(i+1); g.rotation.y = -Math.atan2(z1-z0,x1-x0);
    bx(4.8,.14,10,hole,1.6,.06,0,g); for(let k=0;k<5;k++){ const z = -3.9+k*1.95; if(i===0){ const f = group(3.4,.1,z,g); f.rotation.z = PI-.85; bx(4,.22,1.8,pale,2,0,0,f); for(const q of [1,2,3]) bx(.12,.3,1.75,seam,q,0,0,f); if(k%2){ const st = bx(.2,2.5,.2,steel,1.5,1.15,z,g); st.rotation.z = -.35; } } else { bx(4.1,.2,1.8,trim,1.6,.12,z,g); bx(.1,.24,1.75,seam,1,.12,z,g); } } });
  { const g = group(113,D+.02,1.6); g.rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,-1),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,1,0))); g.position.z = 2.6; text('91',3.7,8.6,.95,.2,mark,g); }
  bx(2.4,.2,18.5,team,129.2,D+.08,0); bx(2.4,.2,24.5,team,-128.6,D+.08,0);
  { const t = batch(trim), h = batch(seam); for(const [x,z] of [[57,22],[-29.5,14],[-60,22],[86,-13]]){ t.b(4.2,.2,3.2,x,D+.08,z); h.b(3.8,.26,2.8,x,D+.08,z); }
    for(let i=0;i<40;i++){ const x = -120+i*6, s = i%2?1:-1, z = s*(edge(x+.01,s)-2-rnd()*2.6); (i%3?t:h).b(.8+rnd()*.7,.16,.8+rnd()*.6,x,D+.06,z); } t.end(); h.end(); }

  // ===== LIFTS, starboard, abaft the island =====
  const HD = 18.4, elev = (n,x,y) => { const w = 11.2, g = group(x,y,NZ+w/2+.15); g.name = 'elevator_'+n; bx(19.4,.35,w,deckA,0,-.18,0,g); bx(19.4,1.2,w-.2,hull,0,-.95,0,g); bx(19.4,.75,.3,team,0,-.8,w/2,g);
    const b = batch(trim,g), k = batch(mark,g); for(const q of [-7,0,7]) { b.seg(q,-1.5,w/2-.4,q,-4,-w/2+.4,.45); b.b(.5,3.2,.5,q,-2.8,-w/2+.3); } for(const q of [-1,1]) k.b(.28,.1,w-1.2,q*9.2,.05,0); k.b(18.4,.1,.28,0,.05,-w/2+.5); b.end(); k.end();
    const r = batch(trim,g); rail(r,[[-9.6,w/2+.1],[9.6,w/2+.1]],-.3,1.2,2.2,.09); r.end(); return g; };
  const E1 = elev(1,-14,D), E2 = elev(2,-46,HD+.4);
  [-14,-46].forEach((x,i) => { const z = 16.35, t = batch(trim), p = batch(pale); bx(18.2,6.6,.9,hole,x,HD+3.5,z); if(!i) for(let k=0;k<9;k++) p.b(1.96,6.4,.4,x-8+k*2,HD+3.5,z+.4);
    t.b(19.4,.6,1.6,x,HD+7,z); t.b(19.4,.5,1.6,x,HD-.1,z); for(const q of [-9.7,9.7]){ t.b(.8,12,1.4,x+q,20.6,z+.5); t.b(.4,12,.5,x+q*.95,20.6,z+1.2); }
    if(i) for(const [a,h,w] of [[-6,2,2.4],[-2,3.2,2],[4,2.2,3.4]]) p.b(w,h,.2,x+a,HD+.3+h/2,z+.52); t.end(); p.end(); });

  // ===== AIRCRAFT =====
  let ac = 0, rot = 0, rad = 0; const AS = 1.05;
  const plane = (x,y,z,a,p=root) => { const g = group(x,y,z,p); g.rotation.y = a; g.scale.setScalar(AS); g.name = 'aircraft_'+(++ac); return g; };
  const gear = (g,xn,xm,zm,h) => { const l = batch(raft,g), w = batch(mats.rubber,g); for(const [x,z] of [[xn,0],[xm,-zm],[xm,zm]]){ l.b(.18,h,.18,x,h/2+.2,z); w.c(.36,.32,x,.36,z,PI/2); } l.end(); w.end(); };
  function rafale(x,z,a,o={}){ const g = plane(x,o.y===undefined?D:o.y,z,a,o.p), m = o.b?jetB:jetA;
    add(memo('rf',()=>tube([[-6.2,2.25,.62,1.1],[-4.4,2.3,.78,1.3],[-1.6,2.35,.86,1.35],[1,2.45,.86,1.05],[2.8,2.55,.78,.72],[4.6,2.5,.62,.58],[6,2.38,.46,.45]])),m,0,0,0,g);
    add(memo('rn',()=>tube([[6,2.38,.46,.45],[7,2.24,.28,.27],[7.9,2.1,.04,.04]])),radome,0,0,0,g); add(memo('rc',()=>tube([[1.2,3.1,.12,.2],[2.4,3.24,.42,.4],[3.8,3.1,.42,.38],[5.2,2.76,.14,.2]])),canopy,0,0,0,g); add(memo('rs',()=>tube([[-5.8,2.85,.2,.25],[-2.4,3.05,.3,.38],[1.6,3.18,.36,.36]],8)),m,0,0,0,g);
    add(memo('rw',()=>flat([[2.9,.9],[1.7,1.35],[-3.7,5.1],[-4.7,5.1],[-5.2,1.1],[-5.2,-1.1],[-4.7,-5.1],[-3.7,-5.1],[1.7,-1.35],[2.9,-.9]],.17)),m,0,2.12,0,g);
    add(memo('rv',()=>upright([[-1.9,2.9],[-5,5.35],[-6.4,5.35],[-6,2.6]],.18)),m,0,0,0,g); if(o.c) add(memo('rvt',()=>upright([[-4.26,4.75],[-5.02,5.36],[-6.41,5.36],[-6.31,4.75]],.24)),team,0,0,0,g);
    const d = batch(jetD,g), k = batch(hole,g); for(const s of [-1,1]){ add(memo('ry'+s,()=>flat([[4.5,s*.55],[3.1,s*2.3],[2.3,s*2.3],[2.5,s*.7]],.12)),m,0,2.72,0,g); add(memo('rz',()=>tube([[-7.3,2.2,.36,.36],[-5.9,2.25,.55,.55]],12)),noz,0,0,s*.55,g);
      add(memo('ri',()=>tube([[-2.6,1.8,.3,.3],[-.4,1.92,.5,.46],[2,2,.48,.46]],10)),m,0,0,s*.78,g); k.c(.36,.1,2.05,2,s*.8,0,PI/2); d.c(.09,3.1,-3.6,2.2,s*5.15,0,PI/2); d.b(2.4,.3,.16,-2.6,1.95,s*3.5); d.b(.06,.2,2.6,-5.02,2.21,s*3); if(o.t) d.c(.34,4.2,-1.2,1.55,s*2.3,0,PI/2); }
    d.end(); k.end(); gear(g,4,-1.9,1.35,1.5); return g; }
  function hawkeye(x,z,a){ const g = plane(x,D,z,a), m = jetA;
    add(memo('ef',()=>tube([[-8.4,3,.3,.25],[-5,2.7,.75,.7],[-1.5,2.5,1.02,.98],[4.6,2.45,1.05,1],[6.6,2.35,.9,.82],[8,2.1,.45,.42],[8.6,2,.05,.05]])),m,0,0,0,g); bx(1,.42,1.35,canopy,6.4,3.1,0,g); bx(3.1,.3,8.2,m,.9,3.55,0,g); bx(1.6,.75,.9,m,2.2,3.7,0,g);
    for(const s of [-1,1]){ add(memo('en',()=>tube([[-2.8,3.2,.2,.2],[-1,3.1,.55,.5],[3,3.1,.62,.55],[4,3.1,.35,.35]])),jetB,0,0,s*3.3,g); const pr = group(4.1,3.1,s*3.3,g); pr.name = 'prop_'+ac+(s>0?'b':'a'); add(memo('sp',()=>tube([[-.2,0,.3,.3],[.5,0,.05,.05]],10)),jetD,0,0,0,pr); const b = batch(dark,pr); for(let k=0;k<8;k++){ const q = k*PI/4; b.b(.1,1.95,.24,0,Math.cos(q)*1,Math.sin(q)*1,0,0,q); } b.end();
      const w = group(-.4,3.5,s*4.15,g); w.rotation.z = .05; bx(8,2.1,.24,m,-4.1,0,0,w); bx(7.8,.5,.3,jetB,-4.1,-.9,0,w); bx(1.3,1.7,.14,m,-8,3.5,s*3.6,g); bx(1.2,1.4,.12,m,-8,3.5,s*1.4,g); }
    bx(1.5,.18,7.3,m,-7.9,3.25,0,g); bx(1.6,1.3,.5,jetB,-1.1,4.1,0,g);
    const r = group(-1.1,4.75,0,g); r.name = 'radar_'+(++rad); add(memo('dome',()=>{ const q = [[0,-.38],[2.2,-.34],[3.4,-.16],[3.65,0],[3.4,.16],[2.2,.34],[0,.38]]; return new THREE.LatheGeometry(q.map(e=>new THREE.Vector2(...e)),28); }),array,0,.36,0,r); cy(1,1,.1,18,jetB,0,.74,0,r);
    gear(g,6.2,-.3,3.2,2.2); return g; }
  function helo(x,z,a,fold,sc=1){ const g = plane(x,D,z,a), m = jetB; g.scale.multiplyScalar(sc); add(memo('mb',()=>tube([[-3.6,2.2,.55,.6],[-2,1.9,.95,1.05],[2.6,1.75,1.02,1.12],[4.2,1.6,.8,.95],[5.3,1.35,.3,.45]])),m,0,0,0,g); bx(1.2,.75,1.8,canopy,3.6,2.15,0,g); bx(4.2,.7,1.5,jetD,-.2,2.9,0,g);
    add(memo('mt',()=>tube([[-8.4,2.7,.22,.18],[-3.4,2.3,.5,.45]],10)),m,0,0,0,g); add(memo('mf',()=>upright([[.8,0],[-.4,2.2],[-1.3,2.2],[-.6,0]],.2)),m,-8.2,2.6,0,g); bx(.9,.12,3.4,m,-8,2.9,0,g);
    for(const s of [-1,1]) bx(1.5,1.3,.1,hole,.4,1.85,s*1.08,g); const tr = group(-9.1,4.4,.12,g); tr.name = 'tailrotor_'+(rot+1); for(let k=0;k<2;k++) bx(.16,2.8,.06,dark,0,0,.06,tr).rotation.z = k*PI/2+.4;
    cy(.22,.3,.8,10,steel,.2,3.5,0,g); const r = group(.2,3.95,0,g); r.name = 'rotor_'+(++rot); cy(.42,.42,.22,12,steel,0,0,0,r); for(let k=0;k<4;k++){ const b = group(0,0,0,r); b.rotation.y = fold ? PI+(k-1.5)*.13 : k*PI/2+.5; bx(7.4,.08,.5,dark,3.9,.02+(fold?k*.03:0),0,b); } gear(g,3.4,-1.6,1.3,1); return g; }
  // starboard bow park, tails over the edge
  for(let i=0;i<4;i++){ const x = 65+i*11.4; rafale(x,edge(x,1)-7.6,1.02,{b:i%2,c:i===0,t:i%2}); }
  // inboard of the island, between angled deck and lifts
  for(let i=0;i<3;i++) rafale(-3+i*11.6,2.6-i*.6,.98,{b:i%2,c:i===1,t:i!==1});
  rafale(0,-.6,1.35,{y:0,p:E1,t:1}); rafale(1,0,PI,{y:0,p:E2,b:1}); rafale(-30,20,1.5,{b:1});
  hawkeye(4.6,18.6,PI/2); hawkeye(-61.8,18.2,1.35);
  for(let i=0;i<4;i++){ const x = -75-i*11.4; rafale(x,edge(x,1)-8.4,1.15,{b:i%2,t:i%2===0,c:i===3}); }
  // port quarter, clear of the landing strip
  rafale(-60,-24.2,.16,{t:1}); rafale(-43.5,-26.4,.16,{b:1}); helo(-79,-22.6,.2,true); rafale(56,-3.7,.026,{t:1}); helo(-31,5.4,.15,true,.86);

  // ===== ISLAND, well forward =====
  { const X=33, Z=20.4, R=(x0,x1,z)=>[[X+x0,Z-z],[X+x1,Z-z],[X+x1,Z+z],[X+x0,Z+z]], Q=(x0,x1,z,c)=>[[X+x0+c,Z-z],[X+x1-c,Z-z],[X+x1,Z-z+c],[X+x1,Z+z-c],[X+x1-c,Z+z],[X+x0+c,Z+z],[X+x0,Z+z-c],[X+x0,Z-z+c]];
    // smooth sloping slab sides, bridge decks flared at the front
    frustum(Q(-19,18,6.1,1.4),Q(-18.6,17.6,5.6,1.4),D-.1,D+6.2,pale); frustum(Q(-16.4,17.4,5.55,1.5),Q(-16,17,5.2,1.5),D+6.2,D+12,pale);
    frustum(Q(1.5,17.2,5.3,2),Q(1.5,17.9,5.9,2.2),D+12,D+15,hull); frustum(Q(-13.5,2.4,5,1.2),Q(-13.2,2.4,4.8,1.2),D+12,D+14.8,pale);
    frustum(Q(-3,15.4,4.9,1.8),Q(-2.8,14.8,4.6,1.8),D+15,D+18,pale); frustum(Q(-1,9.6,4.1,1.3),Q(1.7,7.5,2.1,.8),D+18,D+29.4,pale); frustum(Q(1.2,8,2.6,.8),Q(1.2,8,2.6,.8),D+29.3,D+29.7,trim);
    const w = batch(glass), t = batch(trim), h = batch(hole), p = batch(hull), rl = batch(trim), st = batch(steel);
    const band = (x0,x1,z,y,hh,n,s) => { w.b(x1-x0,hh,.2,X+(x0+x1)/2,y,Z+s*z); for(let k=0;k<=n;k++) t.b(.15,hh+.1,.36,X+x0+(x1-x0)*k/n,y,Z+s*z); for(const e of [-.5,.5]) t.b(x1-x0+.3,.18,.42,X+(x0+x1)/2,y+e*(hh+.15),Z+s*z); };
    const face = (x,z,y,hh,n) => { w.b(.2,hh,z*2,X+x,y,Z); for(let k=0;k<=n;k++) t.b(.36,hh+.1,.15,X+x,y,Z-z+z*2*k/n); for(const e of [-.5,.5]) t.b(.42,.18,z*2+.3,X+x,y+e*(hh+.15),Z); };
    // navigation bridge, admiral's bridge below, flying control aft on the port side
    for(const s of [-1,1]){ band(3.8,15.6,5.76,D+13.9,1.1,10,s); band(6,15.4,5.36,D+10.4,.95,8,s); w.b(2.9,1.1,.2,X+16.7,D+13.9,Z+s*4.72,s*PI/4); w.b(2,.95,.2,X+16.42,D+10.4,Z+s*4.6,s*PI/4); for(const q of [-1,0,1]) t.b(.15,1.2,.36,X+16.7+q*.95,D+13.9,Z+s*(4.72-q*.95),s*PI/4); }
    face(17.68,3.6,D+13.9,1.1,6); face(17.1,3.6,D+10.4,.95,6); band(-11.6,-1,4.93,D+13.6,1.2,8,-1); p.b(11.4,.3,1.5,X-6.3,D+12.1,Z-5.4); rail(rl,[[X-12,Z-6.1],[X-.6,Z-6.1]],D+12.2,1.1,1.6,.08);
    // walkways and railings
    for(const [x0,x1,z,y] of [[-18.8,-16.2,5.7,6.2],[-16.8,18.4,6.2,12],[-13.6,2.6,5.3,14.8],[-3,18.6,6.5,15],[-3.4,15.4,5.1,18]]){ st.b(x1-x0,.16,z*2,X+(x0+x1)/2,D+y,Z); rail(rl,[[X+x0,Z-z],[X+x1,Z-z],[X+x1,Z+z],[X+x0,Z+z],[X+x0,Z-z]],D+y,1.1,1.7,.08); for(let x=x0+1;x<x1;x+=2.4) for(const s of [-1,1]) st.b(.12,.6,.8,X+x,D+y-.3,Z+s*(z-.5),0,0,s*.5); }
    for(const [x,z,y] of [[4.6,3.5,22],[4.6,2.9,25.6]]){ st.b(z*2+1.6,.14,z*2,X+x,D+y,Z); rail(rl,[[X+x-z-.8,Z-z],[X+x+z+.8,Z-z],[X+x+z+.8,Z+z],[X+x-z-.8,Z+z],[X+x-z-.8,Z-z]],D+y,1,1.4,.07); }
    rail(rl,[[X+1.3,Z-2.5],[X+7.9,Z-2.5],[X+7.9,Z+2.5],[X+1.3,Z+2.5],[X+1.3,Z-2.5]],D+29.7,1,1.4,.07);
    // doors, louvres, lockers, pipes and ladders on both faces
    for(const s of [-1,1]) for(const [y,z0,sl,x0,n] of [[0,6.1,.08,-16.6,14],[3.1,6.1,.08,-16.6,14],[6.2,5.55,.06,-14,8],[9.1,5.55,.06,-14,8]]) for(let k=0;k<n;k++){ const x = x0+k*2.35, q = rnd(), z = Z+s*(z0-sl*(y%6.2+1.4)); if(q<.26&&y===0){ t.b(1,2,.24,X+x,D+y+1.15,z); h.b(.75,1.6,.32,X+x,D+y+1.15,z); } else if(q<.45){ t.b(1.5,1.1,.28,X+x,D+y+1.7,z); for(let j=0;j<4;j++) h.b(1.3,.12,.38,X+x,D+y+1.3+j*.26,z); } else if(q<.6) p.b(.9,1.3,.6,X+x,D+y+.8,z+s*.2); else if(q<.72){ p.b(.16,2.8,.42,X+x,D+y+1.5,z); p.b(.16,2.8,.42,X+x+.4,D+y+1.5,z); } else if(q<.8||q<.26) { t.b(.62,.62,.26,X+x,D+y+1.9,z); h.b(.42,.42,.34,X+x,D+y+1.9,z); } }
    for(let y=0;y<11.6;y+=.5) t.b(.08,.07,.7,X-18.9+(y>6?2.6:0)+y*.03,D+y+.4,Z+2); for(const e of [-.35,.35]){ t.b(.1,6,.1,X-18.85,D+3.2,Z+2+e); t.b(.1,5.6,.1,X-16.3,D+9.2,Z+2+e); }
    for(let y=18.6;y<28.6;y+=.55) t.b(.08,.07,.6,X-.9+(y-18)*.236,D+y,Z);
    // diesel exhaust stubs, vents
    for(const q of [-1,1]){ p.c(.42,2.2,X-12,D+15.8,Z+q*1.1); h.c(.44,.5,X-12,D+17,Z+q*1.1); p.b(1.5,1,1.3,X-15,D+12.6,Z+q*2.7); } for(let k=0;k<4;k++) p.b(1.1,.9,.9,X+11+(k%2)*2,D+18.5,Z+(k<2?-2.4:2.4));
    [w,t,h,p,rl,st].forEach(q=>q.end());
    // team roof panels
    bx(9.4,.24,7.6,team,X-5.2,D+15.02,Z).scale.set(4.2,.24,8.2); bx(3.2,.2,9.4,team,X+16.6,D+15.16,Z); bx(5.6,.22,4.2,team,X+4.6,D+29.8,Z);
    // main radome on its drum aft of the tower
    cy(1.7,2.1,3.6,20,hull,X-8.6,D+16.5,Z); cy(2.5,2,.6,20,trim,X-8.6,D+18.4,Z); add(memo('mainDome',()=>new THREE.SphereGeometry(3.3,28,20)),array,X-8.6,D+21.4,Z); cy(.05,.07,2,6,steel,X-8.6,D+25.6,Z);
    // tower-top 3D radar
    { const r = group(X+4.6,D+31.4,Z); r.name = 'radar_'+(++rad); cy(.7,.9,1.8,16,hull,0,-.8,0,r); bx(.7,2.2,4,jetD,.3,1.2,0,r).rotation.z = .2; bx(.9,2.4,.25,trim,.25,1.2,2.05,r).rotation.z = .2; bx(.9,2.4,.25,trim,.25,1.2,-2.05,r).rotation.z = .2; bx(1.1,.8,1.6,trim,-.5,.7,0,r); }
    // pole mast at the back of the tower with yards
    cy(.3,.5,14,16,trim,X+1.2,D+34,Z); cy(.14,.24,5.4,10,trim,X+1.2,D+43.6,Z); { const y = batch(trim), k = batch(steel); for(const [e,l] of [[32.6,8.6],[35.6,7],[38.4,5],[41,2.8]]){ y.b(.2,.2,l,X+1.2,D+e,Z); for(let q=-l/2;q<=l/2+.01;q+=l/4){ if(Math.abs(q)<.4) continue; k.b(.08,1.4,.08,X+1.2,D+e+.7,Z+q); y.b(.36,.34,.36,X+1.2,D+e-.22,Z+q); } y.seg(X+1.2,D+e-1.4,Z,X+1.21,D+e,Z+l*.36,.12); y.seg(X+1.2,D+e-1.4,Z,X+1.21,D+e,Z-l*.36,.12); } y.b(3,.12,2.4,X+.4,D+36.8,Z); rail(y,[[X-1.1,Z-1.2],[X+1.8,Z-1.2],[X+1.8,Z+1.2],[X-1.1,Z+1.2],[X-1.1,Z-1.2]],D+36.8,1,1.4,.07); y.end(); k.end(); }
    cy(.42,.42,1,16,array,X+1.2,D+45.6,Z);
    // satellite and jammer domes on brackets
    for(const [x,z,y,r] of [[-1.6,-4,18.1,1.05],[-1.6,4,18.1,1.05],[13.6,-3.6,18.1,.7],[13.6,3.6,18.1,.7],[-14.6,-3.8,12.1,.75],[-14.6,3.8,12.1,.75]]){ cy(r*.5,r*.6,1,14,hull,X+x,D+y+.4,Z+z); sph(r,array,X+x,D+y+.9+r*.8,Z+z); }
    const r1 = group(X+9.9,D+23,Z); bx(3,.22,.6,trim,-1.4,-.4,0,r1); r1.name = 'radar_'+(++rad); cy(.2,.25,.6,12,steel,0,-.1,0,r1); bx(.28,.5,3.4,jetD,0,.35,0,r1);
    const r2 = group(X+12.4,D+18.2,Z); r2.name = 'radar_'+(++rad); cy(.3,.45,1.6,14,hull,0,.7,0,r2); bx(.24,.24,2.3,array,0,1.6,0,r2);
    for(const s of [-1,1]){ const f = group(X+4.6,D+20.3,Z+s*3.72); f.rotation.x = -s*.17; bx(3.4,1.6,.4,trim,0,0,0,f); bx(2.9,1.1,.55,jetD,0,0,0,f); }
    for(const [x,z,y] of [[-15.6,-4.8,12],[-15.6,4.8,12],[16.8,-5.6,15],[16.8,5.6,15],[-12.6,4.8,14.8]]) cy(.05,.09,6,6,steel,X+x,D+y+3,Z+z); }

  // ===== WEAPONS on edge sponsons =====
  // two flush 16-cell launchers
  let hn = 0; const cells = (x,s) => { const E = edge(x,s), z = s*(E+2.7), y = D-.75; bx(12.6,1.6,6.4,hull,x,y-.8,z-s*.6); frustum([[x-3,z-s*4.2],[x+3,z-s*4.2],[x+3,z-s*2.6],[x-3,z-s*2.6]],[[x-6.2,z-s*4.4],[x+6.2,z-s*4.4],[x+6.2,z+s*2.5],[x-6.2,z+s*2.5]],y-6.6,y-1.5,hull); bx(12.2,.12,5.2,steel,x,y+.03,z);
    const r = batch(trim); rail(r,[[x-6.2,z],[x-6.2,z+s*2.5],[x+6.2,z+s*2.5],[x+6.2,z]],y,1.1,1.6,.08); r.end(); const e = batch(seam);
    for(const m of [-2.9,2.9]){ bx(5,.3,3,trim,x+m,y+.2,z); e.b(4.7,.34,.36,x+m,y+.22,z); for(let i=0;i<4;i++) for(const q of [-1,1]){ const g = group(x+m-1.77+i*1.18,y+.4,z+q*1.4); g.name = 'hatch_'+(++hn); bx(1.02,.12,1.02,hull,0,0,-q*.6,g); bx(.6,.05,.08,seam,0,.08,-q*.6,g); } } e.end(); };
  cells(77,1); cells(-98,-1);
  let tn = 0;
  const post = (x,s,kind) => { const E = edge(x,s), z = s*(E+1.8), y = D-2.4; cy(2.9,1.5,2.6,18,hull,x,y-1.3,z); bx(5,2,4,hull,x,y-1.2,z-s*2.4); cy(3,3,.2,18,steel,x,y+.05,z); const r = batch(trim); rail(r,Array.from({length:8},(_,k)=>{ const t = k/7*PI-PI/2; return [x+Math.sin(t)*2.85,z+s*Math.cos(t)*2.85]; }),y+.1,1.1,1.5,.08); r.end();
    const g = group(x,y+.15,z); g.name = 'turret_'+(++tn); g.rotation.y = -s*PI/2+(x>0?1:-1)*s*.35; const b = group(kind==='gun'?.3:0,2,0,g); b.name = 'barrel_'+tn;
    if(kind==='gun'){ cy(.6,.8,.9,16,hull,0,.45,0,g); bx(1.3,1.1,1.2,pale,-.1,1.4,0,g); cy(.07,.09,2.6,10,noz,1.3,0,0,b).rotation.z = PI/2; bx(.8,.4,.5,jetD,.1,0,0,b); b.rotation.z = .1; }
    else { cy(.8,1,1,16,hull,0,.5,0,g); bx(1.2,2.2,1,hull,-.1,1.6,0,g); bx(.6,.6,.7,jetD,.2,2.95,0,g); b.rotation.z = .16; for(const q of [-1,1]){ bx(2,1.15,.9,array,0,0,q*1,b); for(let k=0;k<3;k++) bx(.12,.28,.7,seam,1,-.36+k*.36,q*1,b); } } };
  post(94,-1,'sam'); post(-116,1,'sam'); post(98,1,'gun'); post(-116,-1,'gun');
  // landing light array and signal officers' platform
  { const x = -36, g = group(x,D-1.2,-edge(x,-1)-1.6); bx(3.2,.3,3,steel,0,0,.4,g); bx(.5,2.2,1,trim,0,1.2,0,g); bx(.35,.4,6,jetD,0,2,0,g); bx(.4,2.1,.7,jetD,0,2.1,0,g); }
  { const g = group(-109,D-1.2,-edge(-109,-1)-1.2); bx(4.6,.25,3,steel,0,0,0,g); bx(4.2,1.8,.16,hole,0,1,-1.3,g); }
  { const w = batch(steel), b = batch(hull); for(const [x,s] of [[60,1],[8,1],[-66,1],[-92,1],[36,-1],[20,-1],[-14,-1],[-56,-1],[-72,-1]]){ const z = s*(edge(x,s)+1); b.b(.8,1,.9,x,D-2,z); w.c(.08,8,x,D+1.8,z+s*.95,s*.22); } w.end(); b.end(); }

  // ===== DECK VEHICLES =====
  const tug = (x,z,a,mat=tugY) => { const g = group(x,D,z); g.rotation.y = a; bx(3.8,.7,1.9,mat,0,.72,0,g); bx(1.2,.35,1.4,skid,-.5,1.15,0,g); bx(1.1,.3,1.7,mat,1.2,1.15,0,g); const w = batch(mats.rubber,g); for(const q of [-1.2,1.2]) for(const s of [-1,1]) w.c(.4,.34,q,.4,s*.86,PI/2); w.end(); };
  [[-20,15,.4],[-9.6,12.2,1.2],[-67.5,12.4,.2],[47,6.6,.5],[54,17,1.4],[53.6,12,1.4],[-80,8.6,.1],[60,8,-.2],[-116,10.4,.9],[-52,-23,.1]].forEach(([x,z,a],i) => tug(x,z,a,i%3===1?tugW:tugY));
  { const s = batch(trim), w = batch(radome), k = batch(mats.rubber); for(let i=0;i<9;i++){ const x = i<6?-1.6+(i%2)*0-0:55.4, z = 0; if(i<6){ const X = 44+i%3*3.7, z = 12.9-(i/3|0)*2; s.b(2.7,.25,1.2,X,D+.55,z); for(const q of [-1,1]) k.b(.5,.5,1.3,X+q,D+.28,z); for(const e of [-.32,.32]) w.c(.2,2.5,X,D+.85,z+e,0,PI/2); } else s.b(1.7,1.2,1.4,x-.4,D+.6,21+(i-6)*1.9); } s.end(); w.end(); k.end(); }
  { const g = group(33.5,D,11.4); bx(8,1,2.6,tugY,0,1.2,0,g); const w = batch(mats.rubber,g); for(const q of [-2.8,0,2.8]) for(const s of [-1,1]) w.c(.7,.55,q,.7,s*1.15,PI/2); w.end(); const t = group(-2,1.7,0,g); t.name = 'crane'; bx(3,1.4,2.2,tugY,-.4,.7,0,t); bx(1.3,1.4,1,glass,1.5,.7,.6,t); const j = group(.4,1.3,-.4,t); j.name = 'jib'; j.rotation.z = .1; const b = batch(tugY,j); for(const s of [-.36,.36]) for(const y of [-.36,.36]) b.b(8.4,.13,.13,4.2,y,s); for(let k=0;k<9;k++) for(const s of [-.36,.36]) b.b(1.1,.1,.1,.5+k*.93,0,s,0,k%2?.7:-.7); b.end(); }

  // ===== BOATS and STERN =====
  for(const [x,s] of [[-80,1],[22,1],[-20,-1],[12,-1]]){ const E = edge(x,s)-.6, g = group(x,20.6,s*E); g.rotation.y = -s*Math.atan2(edge(x+1,s)-edge(x-1,s),2); bx(12,4.4,3.4,hole,0,1.2,-s*1.6,g); bx(12.6,.3,4.4,steel,0,-1.1,-s*.8,g); bx(12.6,.4,2.4,trim,0,3.5,-s*.6,g); add(memo('bh',()=>tube([[-4.2,0,.5,.95],[0,0,.65,1.15],[3,.15,.5,.85],[4.2,.4,.1,.15]])),trim,0,.2,s*.8,g); bx(6.2,.35,1.6,skid,-.8,.75,s*.8,g); bx(1.4,.9,1.1,pale,-.8,1.3,s*.8,g); for(const q of [-3.4,3.4]){ bx(.3,4.6,.3,trim,q,1.2,s*.2,g); bx(.3,.3,2,trim,q,3.4,s*.8,g); bx(.1,2.4,.1,steel,q,2,s*.8,g); } const r = batch(trim,g); rail(r,[[-6.2,s*1.3],[6.2,s*1.3]],-1,1,1.6,.08); r.end(); }
  { const x = -126.1, h = batch(hole), t = batch(trim), p = batch(pale); h.b(1,5,21,x-.1,20.6,0); for(const z of [-10.6,-3.6,3.6,10.6]) t.b(1.5,5.4,.6,x-.1,20.6,z); t.b(1.6,.5,22,x-.1,23.3,0); t.b(2.4,.35,22,x-.6,18,0); rail(t,[[x-1.7,-10.8],[x-1.7,10.8]],18.1,1.1,1.8,.09); for(const [z,w,hh] of [[-7,2.4,2.2],[0,3,1.7],[7,2.6,2]]) p.b(.3,hh,w,x-.65,18.2+hh/2,z);
    for(let k=0;k<5;k++) h.b(.6,.7,.7,x+.6,15.2,-9+k*4.5); for(const z of [-12.2,12.2]) for(let k=0;k<8;k++) t.b(.5,.1,.7,x+.4,12.6+k*.6,z); h.end(); t.end(); p.end(); }
}});
