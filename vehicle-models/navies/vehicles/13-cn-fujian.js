registerVehicle({ id:'cn-fujian', nation:'China', name:'Type 003 Fujian', role:'Catapult supercarrier, flat deck with three launch tracks', naval:true, draft:11,
build(K){
  const { THREE, root, add, cyl, plate, frustum, group, M, paint, mats } = K, PI = Math.PI, S0 = {flatShading:false};
  const hull = paint(0x979fa3,S0), pale = paint(0x9aa2a6,S0), hullLo = paint(0xa1a8ab,{flatShading:false,emissive:new THREE.Color(0x0e1113),emissiveIntensity:1}), trim = M(0x747b7f,S0), seam = M(0x646b6f,S0), deckM = paint(0x484945,S0), deckA = M(0x41423f,S0), deckB = M(0x4f504b,S0), worn = M(0x383937,S0), skid = M(0x232526,S0),
    boot = M(0x191b1c,S0), bottom = M(0x5a2a22,S0), mark = M(0xcfcfc6,S0), markY = M(0xa89a62,S0), raft = M(0x9aa09f,S0), tugY = M(0xa8924a,S0), tugW = M(0xaeb0ac,S0), steel = M(0x53585a,S0), hole = M(0x1a1c1d,S0),
    jetA = paint(0x737d83,S0), jetB = paint(0x687278,S0), aesa = M(0x4d575c,S0), jetD = paint(0x545d62,S0), radome = M(0x687176,S0), canopy = M(0x23292c,{flatShading:false,roughness:.25}), noz = M(0x2b2b2a,S0), array = M(0x8d9492,S0), dark = mats.dark, glass = M(0x1b262c,{flatShading:false,roughness:.3}), team = mats.team;
  const D = 31.5, UB = new THREE.BoxGeometry(1,1,1), G = {}, memo = (k,f) => G[k] || (G[k] = f());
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
  // block numerals 1 and 8 with cut corners
  const glyph = (ch,w,h,t,th) => memo('g'+[ch,w,h,t,th], () => { const V = q => new THREE.Vector2(q[0]-w/2,q[1]-h/2), oct = (x0,y0,x1,y1,c) => [[x0+c,y0],[x1-c,y0],[x1,y0+c],[x1,y1-c],[x1-c,y1],[x0+c,y1],[x0,y1-c],[x0,y0+c]].map(V); let s;
    if(ch==='8'){ s = new THREE.Shape(oct(0,0,w,h,t*.8)); s.holes.push(new THREE.Path(oct(t,t,w-t,h/2-t/2,t*.35)), new THREE.Path(oct(t,h/2+t/2,w-t,h-t,t*.35))); }
    else s = new THREE.Shape([[w/2-t*.35,0],[w/2+t*.65,0],[w/2+t*.65,h],[w/2-t*.1,h],[w/2-t*1.3,h-t*1.1],[w/2-t*1.3,h-t*2],[w/2-t*.35,h-t*1.5]].map(V)); return new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:false}); });
  const num18 = (w,h,t,th,mat,p) => { add(glyph('1',w,h,t,th),mat,-w*.5,0,0,p); add(glyph('8',w,h,t,th),mat,w*.6,0,0,p); };
  const line = (x0,z0,x1,z1,w,mat,h=.2) => { const m = bx(Math.hypot(x1-x0,z1-z0),h,w,mat,(x0+x1)/2,D+h/2,(z0+z1)/2); m.rotation.y = -Math.atan2(z1-z0,x1-x0); return m; };
  const dash = (b,x0,z0,x1,z1,w,on,off,h=.2) => { const L = Math.hypot(x1-x0,z1-z0), ux=(x1-x0)/L, uz=(z1-z0)/L; for(let s=0;s+on<=L+.01;s+=on+off) b.b(on,h,w,x0+ux*(s+on/2),D+h/2,z0+uz*(s+on/2),-Math.atan2(uz,ux)); };
  const rail = (b,pts,y,h=1.1,step=2.4,w=.1) => { for(let i=0;i<pts.length-1;i++){ const [x0,z0]=pts[i],[x1,z1]=pts[i+1], L=Math.hypot(x1-x0,z1-z0), n=Math.max(1,Math.round(L/step)); for(let k=0;k<=n;k++) b.b(w,h,w,x0+(x1-x0)*k/n,y+h/2,z0+(z1-z0)*k/n); for(const q of [.5,1]) b.seg(x0,y+h*q,z0,x1,y+h*q,z1,w); } };
  // ===== HULL ===== y, stern x, bow x, half beam, entry share, stern share of beam, stern run share
  const LV = [[1,-112,124,15,.42,.12,.5],[3,-129,138,17.8,.42,.16,.48],[6,-145,142,19.3,.42,.3,.42],[9.9,-152,143,19.7,.42,.62,.32],[12.1,-153,144.5,19.7,.41,.72,.28],[17,-154,148.5,20,.38,.84,.2],[23,-155,153,20.3,.33,.9,.16],[29.4,-155.5,157,20.7,.27,.93,.14]];
  const hz = (l,x) => { const t = Math.max(0,Math.min(1,(x-l[1])/(l[2]-l[1]))), u = Math.min(1,(1-t)/l[4]), v = Math.min(1,t/l[6]); return Math.max(.02,l[3]*Math.pow(Math.sin(u*PI/2),.92)*(l[5]+(1-l[5])*Math.sin(v*PI/2))); };
  const lvl = y => { for(let k=0;k<LV.length-1;k++) if(y<=LV[k+1][0]){ const f = (y-LV[k][0])/(LV[k+1][0]-LV[k][0]); return LV[k].map((a,i) => a+(LV[k+1][i]-a)*f); } return LV[LV.length-1]; };
  const half = (x,y) => hz(lvl(y),x), N = 56;
  const shell = (ys,mat) => { for(const s of [1,-1]) surf(Array.from({length:N+1},(_,i) => ys.map(y => { const l = lvl(y), x = l[1]+(l[2]-l[1])*i/N; return [x,y,s*hz(l,x)]; })), mat, root, s<0);
    const f = ys.map(y => { const l = lvl(y); return [l[1],y,hz(l,l[1])]; }); surf([f.map(q=>[q[0],q[1],-q[2]]),f],mat); };
  shell([1,2,3,4.5,6,8,9.9],bottom); shell([9.9,12.1],boot); shell([12.1,15,18,21,24,27,29.4],hullLo); plate(Array.from({length:21},(_,i)=>{ const x=-112+i*11.8; return [x,half(x,1)*.98]; }).concat(Array.from({length:21},(_,i)=>{ const x=124-i*11.8; return [x,-half(x,1)*.98]; })),1,1.3,bottom);
  add(tube([[110,5.4,2,.6],[124,5.2,3.4,2.4],[138,5.1,3.7,2.9],[146,5,3,2.3],[149.5,4.9,1.5,1.2]]),bottom);
  // propellers, shafts, rudders, bilge keels
  [-14,-6.5,6.5,14].forEach((z,i) => { const px = i%3 ? -125 : -114, sh = cy(.42,.42,44,12,steel,px+21,4.9,z); sh.rotation.z = PI/2-.015; const g = group(px,4.6,z); g.name = 'propeller_'+(i+1);
    add(memo('hub',()=>tube([[-1.5,0,.2,.2],[-.6,0,.7,.7],[1.2,0,.8,.8]])), mats.brass,0,0,0,g);
    for(let k=0;k<5;k++){ const b = group(0,0,0,g); b.rotation.x = k*PI*2/5; const m = add(memo('bl',()=>upright([[-.5,.5],[-1,1.8],[-.6,3],[.3,3.3],[.9,2.2],[.6,.5]],.16)),mats.brass,0,0,0,b); m.rotation.y = .7; }
    bx(1,6,.5,bottom,px+4,7,z); });
  [-10,10].forEach((z,i) => { const g = group(-136,9.2,z); g.name = 'rudder_'+(i+1); add(memo('rud',()=>upright([[3,0],[2.6,-7.4],[-2.6,-7.4],[-3.6,0]],.9)),bottom,0,0,0,g); cy(.7,.7,4,12,steel,0,.8,0,g); });
  for(const s of [-1,1]) { const m = bx(90,1.1,.3,bottom,-10,3.6,s*18.4); m.rotation.x = s*.7; }

  // ===== FLIGHT DECK EDGE ===== [x, half width] each side
  const SB = [[-158,17],[-150,20],[-138,24],[-126,33],[-120,35],[-69.5,35],[-69.5,22.5],[-42.5,22.5],[-42.5,35],[18.5,35],[18.5,22.5],[45.5,22.5],[45.5,35],[58,34.5],[72,30.5],[92,24],[124,20.5],[142,17.5],[153,14],[158.5,10.5]];
  const PT = [[-158,19],[-143,22.5],[-130,29],[-114,38.5],[-100,41],[44,41],[54,39.5],[68,31.5],[82,25.5],[98,22.8],[124,20.5],[142,17.5],[153,14],[158.5,10.5]];
  const edge = (x,s) => { const A = s>0?SB:PT; for(let i=0;i<A.length-1;i++) if(x<=A[i+1][0]&&A[i+1][0]>A[i][0]&&x>=A[i][0]) return lerp(A[i][1],A[i+1][1],(x-A[i][0])/(A[i+1][0]-A[i][0])); return 11; };
  const OUT = [...SB, ...PT.slice().reverse().map(q=>[q[0],-q[1]])];
  plate(OUT, 30, D-.35, hull); plate(OUT, D-.4, D, deckM, root, .02);
  const wallY = (x,E) => x>112 ? 29.2 : lerp(28.6,23.6,(E-23)/9), secn = (x,E,s) => { const yw = wallY(x,E), o = Math.max(0,E-half(x,20)), yl = x>138 ? lerp(24,29,(x-138)/20) : Math.max(15.5,yw-Math.max(3,o*.52)); return [[x,yl,s*(half(x,yl)-.15)],[x,yw,s*(E-.25)],[x,yw+.01,s*(E-.05)],[x,30.6,s*(E-.05)]]; };
  for(const s of [1,-1]){ const A = s>0?SB:PT, rows = []; A.forEach((a,i) => { rows.push(secn(a[0],a[1],s)); const b = A[i+1]; if(b && b[0]>a[0]){ const n = Math.max(1,Math.round((b[0]-a[0])/7)); for(let k=1;k<n;k++){ const t = k/n; rows.push(secn(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,s)); } } });
    for(let j=0;j<3;j+=2) surf(rows.map(r=>[r[j],r[j+1]]), j?hull:hullLo, root, s<0); }
  bx(3.2,2.6,35,hull,-156.6,29,0);

  // edge walkways, nets, rafts, stripe
  for(const s of [1,-1]){ const A = s>0?SB:PT; A.forEach((a,i) => { const b = A[i+1]; if(!b || b[0]===a[0] || a[1]<24 && a[0]>-120 && a[0]<45) return;
    const dx=b[0]-a[0], dz=s*(b[1]-a[1]), L=Math.hypot(dx,dz), g = group(a[0],0,s*a[1]); g.rotation.y = -Math.atan2(dz,dx);
    bx(L,.95,.3,team,L/2,D-1.05,s*.02,g); bx(L,.24,.5,team,L/2,D+.0,-s*.6,g);
    if(a[0]>=142) return;
    const w = batch(steel,g), r = batch(trim,g), n = batch(seam,g), f = batch(raft,g);
    w.b(L-.4,.18,1.3,L/2,D-2.1,s*.75); rail(r,[[.3,s*1.35],[L-.3,s*1.35]],D-2,1.1,2.4,.09);
    for(let x=1.2;x<L-1;x+=3.4){ w.b(.14,.9,1.1,x,D-2.5,s*.6,0,0,s*.5); }
    for(let x=1.6;x<L-1.6;x+=2.6) if(rnd()<.82){ n.b(2.3,.08,.1,x,D-.35,s*1.5); n.b(2.3,.08,.1,x,D-.3,s*.9); for(const q of [-1.1,-.4,.4,1.1]) n.b(.08,.08,1.6,x+q,D-.32,s*.75); }
    for(let x=4;x<L-8;x+=13+rnd()*5) for(let k=0;k<5;k++){ f.c(.42,1.35,x+k*1.55,D-3.3,s*.62,0,PI/2); w.b(.12,1.1,.9,x+k*1.55,D-2.95,s*.5); }
    [w,r,n,f].forEach(q=>q.end()); }); }

  // openings, doors, frames and pipes on the vertical sponson walls
  { const h = batch(hole), t = batch(trim), p = batch(pale), st = batch(steel);
    const RUN = [[1,-119,-71],[1,-41,17],[1,47,57],[-1,-99,43]];
    for(const [s,x0,x1] of RUN) for(let x=x0+2;x<x1-3;){ const z = s*edge(x,s), q = rnd(), w = q<.3 ? 6+rnd()*4 : 1.2; if(x+w>x1-1) break; const c = x+w/2;
      if(q<.3){ h.b(w,2.7,.3,c,25.7,z); t.b(w+.5,.25,.6,c,27.15,z); t.b(w+.5,.25,.9,c,24.25,z+s*.2); for(const e of [-.5,.5]) t.b(.25,3,.6,c+e*(w+.25),25.7,z); rail(t,[[c-w/2,z+s*.5],[c+w/2,z+s*.5]],24.3,1.1,1.8,.08); }
      else if(q<.6){ t.b(1.2,2.1,.3,c,25.3,z); h.b(.9,1.7,.36,c,25.3,z); }
      else if(q<.8){ t.b(1.8,1.2,.3,c,26,z); for(let k=0;k<4;k++) h.b(1.6,.13,.4,c,25.55+k*.3,z); }
      else { p.b(.22,5,.36,c,26,z); p.b(.22,5,.36,c+.6,26,z); }
      x += w+2+rnd()*4; }
    // pipe runs and stringers
    for(const [s,x0,x1] of RUN){ const z = s*edge((x0+x1)/2,s); p.b(x1-x0,.2,.3,(x0+x1)/2,28.3,z); p.b(x1-x0,.16,.3,(x0+x1)/2,23.9,z); }
    // sloping bracket ribs under the overhang
    // hull side: discharges, scuttles, rubbing strake pieces, draught marks
    for(const s of [1,-1]){ for(let x=-144;x<114;x+=8.5+rnd()*6) h.b(.8,.5,.4,x,14.6+rnd()*1.4,s*half(x,15)); for(let y=8;y<=17;y+=1) for(const x of [131,-144]) t.b(.5,.28,.3,x,y,s*(half(x,y)+.02));
      for(let x=90;x<132;x+=9) for(const y of [21.5,24.5]) h.b(.7,.7,.3,x,y,s*(half(x,y)),s*.25); }
    [h,t,p,st].forEach(q=>q.end()); }
  // anchors
  for(const s of [1,-1]){ const g = group(140,21.5,s*half(140,21.5)); g.rotation.y = s*.5; cy(1.1,1.1,.6,14,hole,0,.5,0,g).rotation.x = PI/2; bx(.5,2.6,.5,boot,0,-.6,s*.3,g); bx(2.6,.6,.6,boot,0,-1.8,s*.3,g); }
  // ===== DECK SURFACE =====
  { const a = batch(deckA), b = batch(deckB), c = batch(seam);
    for(let x=-153;x<150;x+=9) for(let z=-38;z<36;z+=7.5){ const q = rnd(); if(q>.42) continue; const lo = Math.min(edge(x,1),edge(Math.min(158,x+9),1)), lp = Math.min(edge(x,-1),edge(Math.min(158,x+9),-1)); if(z<-lp+1.2||z+7.5>lo-1.2) continue; (q<.22?a:b).b(9,.06,7.5,x+4.5,D+.02,z+3.75); }
    for(let x=-148;x<=154;x+=14){ const e = Math.min(edge(x,1),edge(x+.1,1)), f = Math.min(edge(x,-1),edge(x+.1,-1)); c.b(.16,.07,e+f-3,x,D+.03,(e-f)/2); }
    a.end(); b.end(); c.end(); }
  const SL = .156, cz = x => 5-(x+158)*SL, LA = -Math.atan(-SL), off = (x,o) => cz(x)+o;
  line(-157,off(-157,0),52,off(52,0),19,worn,.09);
  // rubber laid down at touchdown
  { const k = batch(skid); for(let i=0;i<70;i++){ const x = -124+rnd()*44, l = 8+rnd()*26, o = (rnd()<.5?-1:1)*(1.7+rnd()*2.2)+(rnd()-.5)*3; k.b(l,.05,.35+rnd()*.3,x+l/2,D+.09+rnd()*.03,off(x+l/2,o),Math.atan(SL)); } k.b(120,.05,1,-40,D+.1,cz(-40),Math.atan(SL)); k.end(); }
  { const w = batch(mark), y = batch(markY); for(const o of [-11,11]) w.b(210,.16,.55,-52,D+.08,off(-52,o),Math.atan(SL)); dash(y,-152,cz(-152),50,cz(50),.6,6,6); dash(w,-146,cz(-146),50,cz(50),.6,6,6);
    dash(w,-144,off(-144,13.6),36,off(36,13.6),.3,2.4,1.6); for(let k=-4;k<=4;k++) if(k) w.b(8,.16,.7,-150,D+.08,off(-150,k*2.3),Math.atan(SL));
    // elevator outlines, parking and safety lines
    for(const [x,s] of [[-56,1],[32,1]]) dash(w,x-13,s*21.6,x+13,s*21.6,.35,1.6,1.2);
    for(const [a,b,c,d] of [[60,22.5,132,16.5],[56,3,142,.8],[-40,18.5,46,18.5]]) dash(w,a,b,c,d,.25,2,2);
    w.end(); y.end(); }
  // four arresting wires with sheaves
  [-119,-107,-95,-83].forEach(x => { const g = group(x,0,cz(x)); g.rotation.y = Math.atan(SL); bx(.16,.16,27,steel,0,D+.22,0,g); for(const s of [-1,1]){ bx(1.6,.3,1,trim,0,D+.15,s*13.6,g); for(const q of [3,7]) bx(.6,.18,.14,steel,0,D+.12,s*q,g); } });
  // catapults and blast deflectors
  const cats = [[52,12.6,152,8.8],[50,-6.8,150,-8.8],[-46,-20,50,-33.5]];
  cats.forEach(([x0,z0,x1,z1],i) => { line(x0,z0,x1,z1,2.4,deckB,.12); line(x0,z0,x1,z1,.5,hole,.17); for(const o of [-1.25,1.25]) line(x0,z0+o,x1,z1+o,.16,seam,.18); const w = batch(mark); dash(w,x0+6,z0-3.2,x1-10,z1-3.2,.25,1.5,3); w.end(); bx(1.6,.25,2.6,seam,x1,D+.1,z1);
    bx(1.6,.5,1.8,trim,x0+5,D+.1,z0+4.6*1);
    const g = group(x0-13,D,z0-(z1-z0)*13/(x1-x0)); g.name = 'jbd_'+(i+1); g.rotation.y = -Math.atan2(z1-z0,x1-x0);
    bx(5.2,.14,11.6,hole,1.6,.06,0,g); for(let k=0;k<6;k++){ const z = -4.75+k*1.9; if(i===1){ const f = group(3.6,.1,z,g); f.rotation.z = PI-.85; bx(4.3,.22,1.75,pale,2.1,0,0,f); for(const q of [1,2.1,3.2]) bx(.12,.3,1.7,seam,q,0,0,f); if(k%2){ const st = bx(.2,2.6,.2,steel,1.5,1.2,z,g); st.rotation.z = -.35; } } else { bx(4.5,.2,1.75,trim,1.6,.12,z,g); bx(.1,.24,1.7,seam,1,.12,z,g); } } });
  // bow number, bow and stern bars
  { const g = group(139,D+.02,0); g.rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,-1),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,1,0))); num18(6,13,1.45,.2,mark,g); }
  bx(2.6,.2,20.4,team,156.2,D+.08,0); bx(2.6,.2,33.5,team,-156,D+.08,0);
  // deck hatches, weapons lifts, hydrants
  { const t = batch(trim), h = batch(seam); for(const [x,z] of [[50,26],[-38,20],[-80,16],[96,-16]]){ t.b(4.6,.2,3.6,x,D+.08,z); h.b(4.2,.26,3.2,x,D+.08,z); }
    for(let i=0;i<46;i++){ const x = -144+i*6.4, s = i%2?1:-1, z = s*(Math.min(edge(x-1,s),edge(x+1,s))-2.2-rnd()*3); (i%3?t:h).b(1+rnd()*.8,.16,1+rnd()*.6,x,D+.06,z); } t.end(); h.end(); }
  // ===== ELEVATORS and hangar openings =====
  const elev = (n,x,s,y,z0) => { const w = 14, g = group(x,y,s*(z0+w/2+.2)); g.name = 'elevator_'+n; bx(26,.35,w,deckA,0,-.18,0,g); bx(26,1.3,w-.2,hull,0,-1,0,g); bx(26,.9,.3,team,0,-.9,s*w/2,g); bx(24,.12,.5,team,0,.04,s*(w/2-.5),g);
    const b = batch(trim,g), k = batch(mark,g); for(const q of [-9,-3,3,9]) b.seg(q,-1.6,s*(w/2-.4),q,-4.4,-s*(w/2-.4),.5); for(const q of [-9,-3,3,9]) b.b(.5,3.4,.5,q,-3,-s*(w/2-.3)); for(const q of [-1,1]) k.b(.3,.1,w-1.4,q*12.4,.05,0); k.b(25,.1,.3,0,.05,-s*(w/2-.6)); b.end(); k.end();
    const r = batch(trim,g); rail(r,[[-12.8,s*(w/2+.1)],[12.8,s*(w/2+.1)]],-.3,1.2,2.2,.09); r.end(); return g; };
  const HD = 20, E1 = elev(1,32,1,D,22.5), E2 = elev(2,-56,1,HD+.4,22.5);
  [[32,1],[-56,1]].forEach(([x,s],i) => { const z = s*21.35, t = batch(trim), p = batch(pale); bx(24.6,7.4,.7,hole,x,HD+3.9,z); if(i!==1) for(let k=0;k<(i?12:6);k++) p.b(1.96,7.2,.4,x-11.2+k*2.04,HD+3.9,z+s*.25);
    t.b(26,.6,1.6,x,HD+7.9,z); t.b(26,.5,1.6,x,HD-.1,z); for(const q of [-13,13]){ t.b(.9,14.5,1.4,x+q,22.8,z+s*.5); t.b(.4,14.5,.5,x+q*.96,22.8,z+s*1.2); }
    if(i===1){ for(const [a,h,w] of [[-8,2.2,3],[-3,3.6,2.4],[4,2.4,4.2],[9,3,2]]) p.b(w,h,.2,x+a,HD+.3+h/2,z+s*.4); } t.end(); p.end(); });
  // ===== AIRCRAFT =====
  let ac = 0, rot = 0, rad = 3; const AS = 1.08;
  const plane = (x,y,z,a,p=root) => { const g = group(x,y,z,p); g.rotation.y = a; g.scale.setScalar(AS); g.name = 'aircraft_'+(++ac); return g; };
  const gear = (g,xn,xm,zm,h) => { const l = batch(raft,g), w = batch(mats.rubber,g); for(const [x,z] of [[xn,0],[xm,-zm],[xm,zm]]){ l.b(.18,h,.18,x,h/2+.2,z); w.c(.36,.32,x,.36,z,PI/2); } l.end(); w.end(); };
  // J-15T: canards, twin tall fins, wings and stabilisers folded when parked
  function j15(x,z,a,fold=true,o={}){ const g = plane(x,o.y===undefined?D:o.y,z,a,o.p), m = o.b?jetB:jetA; g.scale.setScalar(1.02);
    add(memo('jf',()=>tube([[-10.9,2.75,.14,.16],[-7,2.85,.34,.4],[-3,2.95,.5,.75],[1,3,.72,.86],[4,3.02,.85,.76],[6.4,2.9,.74,.64],[8.4,2.65,.53,.5]])),m,0,0,0,g); add(memo('jn',()=>tube([[8.4,2.65,.53,.5],[9.8,2.42,.32,.31],[11.1,2.2,.03,.03]])),radome,0,0,0,g);
    add(memo('jc',()=>tube([[2.2,3.65,.12,.2],[3.3,3.85,.42,.46],[4.9,3.75,.46,.46],[6.6,3.35,.16,.24]])),canopy,0,0,0,g); add(memo('jsp',()=>tube([[-5.5,3.1,.2,.4],[-1,3.5,.35,.6],[2.6,3.68,.34,.42]],8)),m,0,0,0,g);
    add(memo('jw',()=>flat([[7.2,.5],[5,1.05],[2.5,1.95],[.6,3.7],[-4.7,3.7],[-5,2],[-8,2.25],[-8,-2.25],[-5,-2],[-4.7,-3.7],[.6,-3.7],[2.5,-1.95],[5,-1.05],[7.2,-.5]],.24)),m,0,2.62,0,g);
    for(const s of [-1,1]){ const f = group(.5,2.7,s*3.67,g); if(fold) f.rotation.x = -s*1.74; add(memo('jo'+s,()=>flat([[0,0],[-3.1,s*3.6],[-5.4,s*3.6],[-5.2,0]],.18)),m,0,0,0,f); bx(2.8,.14,.14,jetD,-4,.08,s*3.62,f);
      add(memo('je',()=>tube([[-8.2,2.3,.6,.62],[-5,2.2,.76,.78],[-1,2.05,.8,.74],[2.4,2,.76,.66]])),m,0,0,s*1.35,g); bx(.12,1.15,1.05,hole,2.42,2.02,s*1.35,g); add(memo('jz',()=>tube([[-9.8,2.3,.42,.42],[-8.2,2.3,.61,.61]])),noz,0,0,s*1.35,g);
      const v = group(-6,2.75,s*2.15,g); v.rotation.x = s*.03; add(memo('jv',()=>upright([[1.9,0],[-.7,3.2],[-2.5,3.2],[-2.2,0]],.18)),m,0,0,0,v); if(o.c) add(memo('jvt',()=>upright([[-.32,2.75],[-.7,3.22],[-2.5,3.22],[-2.46,2.75]],.24)),team,0,0,0,v);
      const q = fold?3.7:4.9; add(memo('jt'+s+fold,()=>flat([[-7,s*2.1],[-7-(q-2.1)*.9,s*q],[-10.2,s*q],[-10.2,s*2.1]],.16)),m,0,2.4,0,g); add(memo('jk'+s,()=>flat([[5.2,s*.5],[3.5,s*2.9],[2.7,s*2.9],[3,s*.5]],.14)),m,0,2.95,0,g);
      if(o.t) add(memo('jm',()=>tube([[-1.6,1.95,.07,.07],[1.4,1.95,.1,.1],[1.9,1.95,.02,.02]],8)),raft,0,.25,s*3.1,g), bx(1.4,.5,.1,m,.1,2.45,s*3.1,g); }
    gear(g,5.6,-2.4,2,1.55); return g; }
  function j35(x,z,a,fold=true,o={}){ const g = plane(x,o.y===undefined?D:o.y,z,a,o.p), m = jetD; g.scale.setScalar(1.14);
    add(memo('ff',()=>tube([[-6,2.2,.62,.66],[-3.8,2.3,.9,1.5],[-1,2.35,1,1.75],[1.6,2.4,1,1.6],[3.6,2.4,.85,1],[5.4,2.35,.55,.62],[6.6,2.2,.28,.32],[7.4,2.12,.03,.03]])),m,0,0,0,g); add(memo('fc',()=>tube([[1,3.1,.12,.15],[2.2,3.2,.42,.45],[3.5,3.05,.42,.42],[4.8,2.72,.1,.12]])),canopy,0,0,0,g);
    add(memo('fw',()=>flat([[3.4,1],[1.9,1.7],[-.9,4.4],[-3.5,4.4],[-3.9,1.5],[-3.9,-1.5],[-3.5,-4.4],[-.9,-4.4],[1.9,-1.7],[3.4,-1]],.2)),m,0,2.35,0,g);
    for(const s of [-1,1]){ const f = group(0,2.4,s*4.37,g); if(fold) f.rotation.x = -s*1.6; add(memo('fo'+s,()=>flat([[-.9,0],[-2.6,s*2.1],[-3.5,s*2.1],[-3.5,0]],.17)),m,0,0,0,f);
      const v = group(-4.3,2.7,s*1.3,g); v.rotation.x = s*.42; add(memo('fv',()=>upright([[1.6,0],[-.7,2.4],[-2,2.4],[-1.8,0]],.16)),m,0,0,0,v); add(memo('ft'+s,()=>flat([[-4.9,s*1.1],[-6.6,s*3.5],[-7.7,s*3.5],[-7.3,s*1]],.15)),m,0,2.05,0,g); bx(.12,.9,.6,hole,2.25,2.3,s*1.28,g); }
    for(const s of [-1,1]) add(memo('fz',()=>tube([[-7.1,2.2,.3,.34],[-5.6,2.2,.46,.48]])),noz,0,0,s*.56,g); gear(g,4.4,-2,1.6,1.5); return g; }
  function hawkeye(x,z,a,fold=true){ const g = plane(x,D,z,a), m = jetA;
    add(memo('ef',()=>tube([[-8.4,3,.3,.25],[-5,2.7,.75,.7],[-1.5,2.5,1.02,.98],[4.6,2.45,1.05,1],[6.6,2.35,.9,.82],[8,2.1,.45,.42],[8.6,2,.05,.05]])),m,0,0,0,g); bx(1,.42,1.35,canopy,6.4,3.1,0,g); bx(3.1,.3,8.2,m,.9,3.55,0,g); bx(1.6,.75,.9,m,2.2,3.7,0,g);
    for(const s of [-1,1]){ add(memo('en',()=>tube([[-2.8,3.2,.2,.2],[-1,3.1,.55,.5],[3,3.1,.62,.55],[4,3.1,.35,.35]])),jetB,0,0,s*3.3,g); const pr = group(4.1,3.1,s*3.3,g); pr.name = 'prop_'+ac+(s>0?'b':'a'); add(memo('sp',()=>tube([[-.2,0,.3,.3],[.5,0,.05,.05]],10)),jetD,0,0,0,pr); const b = batch(dark,pr); for(let k=0;k<8;k++){ const q = k*PI/4; b.b(.1,1.95,.24,0,Math.cos(q)*1,Math.sin(q)*1,0,0,q); } b.end();
      if(fold){ const w = group(-.4,3.5,s*4.15,g); w.rotation.z = .05; bx(8,2.1,.24,m,-4.1,0,0,w); bx(7.8,.5,.3,jetB,-4.1,-.9,0,w); } else add(memo('ew'+s,()=>flat([[2.4,s*4],[1.7,s*12.2],[.3,s*12.2],[-.6,s*4]],.22)),m,0,3.55,0,g);
      bx(1.3,1.7,.14,m,-8,3.5,s*3.6,g); bx(1.2,1.4,.12,m,-8,3.5,s*1.4,g); }
    bx(1.5,.18,7.3,m,-7.9,3.25,0,g); bx(1.6,1.3,.5,jetB,-1.1,4.1,0,g);
    const r = group(-1.1,4.75,0,g); r.name = 'radar_'+(++rad); add(memo('dome',()=>{ const q = [[0,-.38],[2.2,-.34],[3.4,-.16],[3.65,0],[3.4,.16],[2.2,.34],[0,.38]]; return new THREE.LatheGeometry(q.map(e=>new THREE.Vector2(...e)),28); }),array,0,.36,0,r); cy(1,1,.1,18,jetB,0,.74,0,r);
    gear(g,6.2,-.3,3.2,2.2); return g; }
  function helo(x,z,a,fold){ const g = plane(x,D,z,a), m = jetB; add(memo('mb',()=>tube([[-3.6,2.2,.55,.6],[-2,1.9,.95,1.05],[2.6,1.75,1.02,1.12],[4.2,1.6,.8,.95],[5.3,1.35,.3,.45]])),m,0,0,0,g); bx(1.2,.75,1.8,canopy,3.6,2.15,0,g); bx(4.2,.7,1.5,jetD,-.2,2.9,0,g);
    add(memo('mt',()=>tube([[-9.2,2.7,.22,.18],[-3.4,2.3,.5,.45]],10)),m,0,0,0,g); const f = add(memo('mf',()=>upright([[.8,0],[-.4,2.4],[-1.3,2.4],[-.6,0]],.2)),m,-9,2.6,0,g); bx(.9,.12,3.8,m,-8.9,2.9,0,g);
    for(const s of [-1,1]) bx(1.5,1.3,.1,hole,.4,1.85,s*1.08,g); const tr = group(-9.9,4.55,.12,g); tr.name = 'tailrotor_'+(rot+1); for(let k=0;k<2;k++) bx(.18,3.1,.06,dark,0,0,.06,tr).rotation.z = k*PI/2+.4;
    cy(.22,.3,.8,10,steel,.2,3.5,0,g); const r = group(.2,3.95,0,g); r.name = 'rotor_'+(++rot); cy(.42,.42,.22,12,steel,0,0,0,r); for(let k=0;k<4;k++){ const b = group(0,0,0,r); b.rotation.y = fold ? PI+(k-1.5)*.13 : k*PI/2+.5; bx(7.8,.08,.5,dark,4.1,.02+(fold?k*.03:0),0,b); } gear(g,-6.4,1.8,1.3,1); return g; }
  // bow park, tails over the starboard edge
  for(let i=0;i<5;i++){ const x = 60+i*12.2; (i===2?j35:j15)(x,Math.min(edge(x+4,1),edge(x-6,1))-10.6,1.02,true,{b:i%2,c:i===0,t:i%3===1}); }
  // forward lift, aft lift lowered
  j35(25.6,27.6,1.25); j15(38,27.2,1.25,true,{b:1}); j15(-1,-.4,PI,true,{y:0,p:E2,b:1});
  // row inboard of the island
  for(let i=0;i<5;i++) (i===3?j35:j15)(-35+i*12.4,8.4,.95,true,{b:i%2,c:i===1});
  // starboard quarter
  hawkeye(-79,26,1.35); helo(-86.5,12.5,.15,true); for(let i=0;i<3;i++){ const x = -92-i*12.2; (i===1?j35:j15)(x,edge(x-2,1)-11,1.1,true,{b:i%2,t:i===0}); }
  // port side
  for(let i=0;i<5;i++) (i===3?j35:j15)(-108+i*12.2,-edge(-108+i*12.2,-1)+10.6,-1.2,true,{b:i%2,c:i===2,t:i===1});
  hawkeye(-46,-34.6,-1.45);
  j15(56,-7,.02,false,{t:1}); helo(108,-15,.05,false);

  // ===== ISLAND =====
  { const X=-13, Z=28.4, R=(x0,x1,z)=>[[X+x0,Z-z],[X+x1,Z-z],[X+x1,Z+z],[X+x0,Z+z]], Q=(x0,x1,z,c)=>[[X+x0,Z-z],[X+x1-c,Z-z],[X+x1,Z-z+c],[X+x1,Z+z-c],[X+x1-c,Z+z],[X+x0,Z+z]];
    const oc = (x0,x1,z,c) => [[X+x0+c,Z-z],[X+x1-c,Z-z],[X+x1,Z-z+c],[X+x1,Z+z-c],[X+x1-c,Z+z],[X+x0+c,Z+z],[X+x0,Z+z-c],[X+x0,Z-z+c]];
    frustum(R(-20,18.5,5),R(-19.5,18,4.7),D-.1,D+9,pale); frustum(Q(-4,18.8,5.5,2.2),Q(-4,19.1,5.7,2.2),D+9,D+12.4,pale); frustum(Q(-2.5,19.4,5.8,2.3),Q(-2.5,19.8,6,2.3),D+12.4,D+15.8,pale);
    frustum(oc(-1.6,17,5,2.6),oc(.4,14.6,3.6,2.1),D+15.8,D+26,pale); frustum(oc(.2,14.8,3.8,2.1),oc(.2,14.8,3.8,2.1),D+25.9,D+26.2,trim); frustum(oc(2.4,12.4,2.8,1.6),oc(3.6,10.8,2,1.2),D+26.1,D+31,pale); frustum(oc(3.4,11,2.2,1.2),oc(3.4,11,2.2,1.2),D+30.9,D+31.1,trim);
    // funnel block
    frustum(oc(-18.8,-5,4.6,1.4),oc(-17.2,-6.6,3.3,1.1),D+9,D+18.6,pale); frustum(oc(-17.2,-6.6,3.3,1.1),oc(-17.1,-6.7,3.2,1.1),D+18.55,D+19.3,skid);
    for(const x of [-14.6,-11.9,-9.2]) for(const s of [-1,1]){ cy(.78,.8,1,16,noz,X+x,D+19.6,Z+s*1.45); cy(.6,.6,.06,16,hole,X+x,D+20.12,Z+s*1.45); }
    for(const s of [-1,1]) bx(9.8,.5,.2,team,X-11.9,D+17.6,Z+s*3.5);
    const w = batch(glass), t = batch(trim), h = batch(hole), p = batch(hull), rl = batch(trim), st = batch(steel);
    // window bands with mullions
    const band = (x0,x1,z,y,hh,n,s) => { w.b(x1-x0,hh,.2,X+(x0+x1)/2,y,Z+s*z); for(let k=0;k<=n;k++) t.b(.16,hh+.1,.36,X+x0+(x1-x0)*k/n,y,Z+s*z); for(const e of [-.5,.5]) t.b(x1-x0+.3,.18,.42,X+(x0+x1)/2,y+e*(hh+.15),Z+s*z); };
    const face = (x,z,y,hh,n) => { w.b(.2,hh,z*2,X+x,y,Z); for(let k=0;k<=n;k++) t.b(.36,hh+.1,.16,X+x,y,Z-z+z*2*k/n); for(const e of [-.5,.5]) t.b(.42,.18,z*2+.3,X+x,y+e*(hh+.15),Z); };
    for(const s of [-1,1]){ band(0,17,5.92,D+14.5,1.15,16,s); band(-2,16.4,5.63,D+11.2,.9,16,s); for(const [x,z,y,hh] of [[18.5,4.8,D+14.5,1.15],[17.9,4.5,D+11.2,.9]]){ w.b(3,hh,.2,X+x,y,Z+s*z,s*PI/4); for(const q of [-1,0,1]) t.b(.16,hh+.1,.36,X+x+q,y,Z+s*(z-q),s*PI/4); } }
    face(19.68,3.55,D+14.5,1.15,7); face(18.98,3.4,D+11.2,.9,7);
    for(const s of [-1,1]) for(let k=0;k<9;k++) if(k%4!==2) h.b(.5,.5,.26,X-18+k*4.4,D+7.6,Z+s*4.76);
    // funnel louvres
    for(const s of [-1,1]) for(const [y,l] of [[10.6,9],[13.6,7.6]]){ const z = Z+s*(4.66-(y-9)*.135); t.b(l+.4,2.2,.3,X-11.9,D+y+.7,z-s*.08); for(let k=0;k<6;k++) h.b(l,.2,.4,X-11.9,D+y-.1+k*.33,z-s*.02); }
    // walkways and railings at each level
    for(const [x0,x1,z,y] of [[-20.6,-13,5.9,3.1],[8,19,5.9,3.1],[-20.6,-4,5.9,6.1],[8,19,5.9,6.1],[-20.6,19.7,6.3,9],[-4,20.2,6.7,12.4],[-2.6,19.9,6.1,15.8]]){ st.b(x1-x0,.16,z*2,X+(x0+x1)/2,D+y,Z); rail(rl,[[X+x0,Z-z],[X+x1,Z-z],[X+x1,Z+z],[X+x0,Z+z],[X+x0,Z-z]],D+y,1.1,1.7,.08); for(let x=x0+1;x<x1;x+=2.4) for(const s of [-1,1]) st.b(.12,.7,.9,X+x,D+y-.35,Z+s*(z-.5),0,0,s*.5); }
    rail(rl,[[X+2.4,Z-3.7],[X+12.6,Z-3.7],[X+14.7,Z-1.6],[X+14.7,Z+1.6],[X+12.6,Z+3.7],[X+2.4,Z+3.7],[X+.3,Z+1.6],[X+.3,Z-1.6],[X+2.4,Z-3.7]],D+26.2,1,1.5,.08);
    // doors, louvres, lockers, pipes, ladders
    for(const s of [-1,1]) for(const y of [0,3.1,6.1]) for(let k=0;k<16;k++){ const x = -18.6+k*2.36, q = rnd(), z = Z+s*(5-y*.033); if(y>5 || Math.abs(x+2)<5.4) continue; if(q<.35){ t.b(1,2,.2,X+x,D+y+1.15,z); h.b(.75,1.6,.26,X+x,D+y+1.15,z); } else if(q<.6){ t.b(1.5,1.1,.24,X+x,D+y+1.7,z); for(let j=0;j<4;j++) h.b(1.3,.12,.34,X+x,D+y+1.3+j*.26,z); } else if(q<.8) p.b(.9,1.3,.6,X+x,D+y+.8,z+s*.2); else { p.b(.16,2.8,.3,X+x,D+y+1.5,z); p.b(.16,2.8,.3,X+x+.4,D+y+1.5,z); } }
    for(const q of [-.3,.3]) t.b(.08,9.6,.08,X-19.1+.8,D+13.8,Z+q,0,-.16); for(let k=0;k<18;k++) t.b(.08,.06,.6,X-18.95+k*.09,D+9.6+k*.5,Z);
    [w,t,h,p,rl,st].forEach(q=>q.end());
    // hull number both sides
    for(const s of [-1,1]){ const g = group(X-2,D+4.4,Z+s*4.86); if(s<0) g.rotation.y = PI; num18(2.7,5,.8,.3,hole,g); const f = group(.2,.17,.1,g); num18(2.7,5,.8,.36,mark,f); }
    // fixed radar faces: four big ones low on the tower corners, small ones above
    for(const f of [-1,1]) for(const s of [-1,1]) for(const [y,xa,za,w1,h1,tl] of [[D+20.8,f>0?14.55:.55,3.05,2.9,4.6,.2],[D+28.6,f>0?10.8:3.75,1.7,1.35,2.2,.24]]){ const q = group(X+xa,y,Z+s*za); q.rotation.y = f>0?-s*PI/4:-s*PI*.75; const u = group(0,0,0,q); u.rotation.z = tl; bx(.5,h1+.4,w1+.4,trim,-.02,0,0,u); bx(.5,h1,w1,aesa,.1,0,0,u); for(let k=1;k<4;k++){ bx(.5,.05,w1,trim,.14,-h1/2+k*h1/4,0,u); bx(.5,h1,.05,trim,.14,0,-w1/2+k*w1/4,u); } }
    for(const s of [-1,1]){ for(const [x,y,l] of [[5,18.4,1.8],[7.6,18.4,1.8],[10.2,18.4,1.8],[6,22.4,1.6],[9,22.4,1.6]]){ const u = group(X+x,D+y,Z+s*(5-(y-15.8)*.137)); u.rotation.x = -s*.135; bx(l+.3,l+.3,.24,trim,0,0,0,u); bx(l,l,.36,aesa,0,0,0,u); } bx(8,.4,.2,team,X+7.4,D+25.2,Z+s*3.72); }
    // roof panels in team colour
    bx(2.4,.2,8.4,team,X+18,D+15.95,Z); bx(8,.2,1.4,team,X-11,D+9.16,Z+5.2);
    // topmast, yards and rotating sets
    cy(.75,.95,1.4,16,pale,X+7.2,D+31.7,Z); cy(.7,.7,1.3,16,array,X+7.2,D+33,Z); cy(.1,.2,4.2,8,trim,X+7.2,D+35.6,Z);
    { const y = batch(trim), k = batch(steel); for(const [h,l] of [[31.3,8.4],[35.4,3.4]]){ y.b(.2,.2,l,X+7.2,D+h,Z); for(let q=-l/2;q<=l/2+.01;q+=l/6){ if(Math.abs(q)<.4) continue; k.b(.08,1.3,.08,X+7.2,D+h+.65,Z+q); y.b(.35,.32,.35,X+7.2,D+h-.2,Z+q); } } for(const s of [-1,1]) y.seg(X+7.2,D+29.6,Z+s*1.9,X+7.21,D+31.3,Z+s*3.6,.12); rail(y,[[X+3.5,Z-2.1],[X+10.9,Z-2.1],[X+10.9,Z+2.1],[X+3.5,Z+2.1],[X+3.5,Z-2.1]],D+31.1,.95,1.4,.06); y.end(); k.end(); }
    for(const [x,z,r,y] of [[1.4,-2.2,.75,26.2],[1.4,2.2,.75,26.2],[13.6,-1.9,.55,26.2],[13.6,1.9,.55,26.2],[-3,-4.4,1,12.4],[-3,4.4,1,12.4],[-19,-4.3,.8,9],[-19,4.3,.8,9]]){ cy(r*.5,r*.6,1,12,hull,X+x,D+y+.4,Z+z); sph(r,array,X+x,D+y+.8+r*.8,Z+z); }
    // air-search radar on a post between tower and funnel
    { cy(.7,1.1,8,14,pale,X-3.4,D+16.2,Z); const r2 = group(X-3.4,D+20.2,Z); r2.name = 'radar_1'; cy(.5,.6,.6,14,steel,0,.2,0,r2); const b = batch(trim,r2); b.b(.3,2.6,.3,0,1.6,0); for(let k=0;k<6;k++) b.b(.12,.12,4.8,.45,.6+k*.46,0); for(let k=0;k<9;k++) b.b(.12,2.4,.12,.45,1.75,-2.4+k*.6); b.b(.6,.14,.14,.2,1.7,0); b.end(); }
    const r1 = group(X+15.8,D+16.6,Z+2.4); r1.name = 'radar_2'; cy(.2,.35,1,12,steel,0,-.35,0,r1); bx(.3,.35,2.8,array,0,.3,0,r1); const r3 = group(X+4.6,D+31.4,Z-1.4); r3.name = 'radar_3'; cy(.2,.25,.6,12,steel,0,-.05,0,r3); bx(.25,.28,2,array,0,.3,0,r3);
    for(const [x,z] of [[-19.4,-5.2],[-19.4,5.2],[-1.8,-5.3],[-1.8,5.3]]) cy(.05,.08,6.5,6,steel,X+x,D+(x<-10?12.2:18.6),Z+z); }

  // ===== SELF-DEFENCE on corner sponsons =====
  let tn = 0;
  const post = (x,s,kind) => { const E = edge(x,s), z = s*(E+1.9), y = D-2.6; cy(3.1,1.6,2.6,18,hull,x,y-1.3,z); bx(5.4,2,4,hull,x,y-1.2,z-s*2.4); cy(3.2,3.2,.2,18,steel,x,y+.05,z); const r = batch(trim); rail(r,Array.from({length:8},(_,k)=>{ const t = k/7*PI-PI/2; return [x+Math.sin(t)*3.05,z+s*Math.cos(t)*3.05]; }),y+.1,1.1,1.5,.08); r.end();
    const g = group(x,y+.15,z); g.name = 'turret_'+(++tn); g.rotation.y = -s*PI/2+(x>0?1:-1)*s*.35;
    if(kind==='ciws'){ cy(1.3,1.5,.7,18,hull,0,.35,0,g); frustum([[-1.6,-1.2],[1,-1.2],[1.5,-.7],[1.5,.7],[1,1.2],[-1.6,1.2]],[[-1.3,-.95],[.6,-.95],[.9,-.6],[.9,.6],[.6,.95],[-1.3,.95]],.7,2.9,pale,g); for(const q of [-1,1]) cy(.75,.75,.6,16,trim,-.2,1.75,q*1.25,g).rotation.x = PI/2; cy(.4,.5,.6,12,trim,-.5,3.1,0,g); sph(.6,array,-.5,3.75,0,g); const b = group(1.1,1.8,0,g); b.name = 'barrel_'+tn; cy(.42,.42,1,14,jetD,.4,0,0,b).rotation.z = PI/2; cy(.3,.3,2.2,11,noz,1.8,0,0,b).rotation.z = PI/2; cy(.36,.36,.15,14,jetD,2.7,0,0,b).rotation.z = PI/2; b.rotation.z = .12; }
    else { const ram = kind==='ram'; cy(.8,1.1,1,16,hull,0,.5,0,g); for(const q of [-1,1]) bx(1.1,1.7,.3,hull,-.1,1.6,q*(ram?.95:1.35),g); const b = group(0,2.2,0,g); b.name = 'barrel_'+tn; b.rotation.z = .22; bx(ram?2.9:3.7,ram?1.3:1.5,ram?1.55:2.3,array,.1,0,0,b); const c = batch(seam,b), nx = ram?5:4, ny = ram?4:2; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) c.b(.12,(ram?1.2:1.35)/ny-.08,(ram?1.45:2.15)/nx-.08,ram?1.56:1.96,(j-(ny-1)/2)*(ram?.3:.7),(i-(nx-1)/2)*(ram?.29:.54)); c.end(); } };
  post(-134,1,'ciws'); post(-144,1,'ram'); post(80,1,'ram'); post(94,1,'ciws'); post(76,-1,'ciws'); post(90,-1,'ram'); post(-124,-1,'ram'); post(-137,-1,'ciws');
  // landing aids: optical light array and signal officers' platform, port
  { const g = group(-70,D-1.2,-42.4); bx(3.4,.3,3,steel,0,0,.4,g); bx(.5,2.4,1,trim,0,1.3,0,g); bx(.35,.4,6.4,jetD,0,2.1,0,g); bx(.4,2.2,.7,jetD,0,2.2,0,g); }
  { const g = group(-131,D-1.2,-29.6); bx(5,.25,3,steel,0,0,0,g); bx(4.6,1.9,.16,hole,0,1.1,-1.3,g); }
  // whip aerials, tilted outboard
  { const w = batch(steel), b = batch(hull); for(const [x,s] of [[50,1],[10,1],[-36,1],[-78,1],[-112,1],[34,-1],[12,-1],[-10,-1],[-32,-1],[-52,-1],[-94,-1]]){ const z = s*(edge(x,s)+1); b.b(.8,1,.9,x,D-2,z); w.c(.09,9.5,x,D+2.4,z+s*1.1,s*.22); } w.end(); b.end(); }
  // ===== DECK VEHICLES (real size) =====
  const tug = (x,z,a,mat=tugY) => { const g = group(x,D,z); g.rotation.y = a; bx(4.2,.75,2.1,mat,0,.75,0,g); bx(1.3,.35,1.5,skid,-.5,1.2,0,g); bx(1.2,.3,1.9,mat,1.3,1.2,0,g); const w = batch(mats.rubber,g); for(const q of [-1.3,1.3]) for(const s of [-1,1]) w.c(.42,.36,q,.42,s*.95,PI/2); w.end(); };
  [[-48,16,.4],[-24,20.4,.1],[-4,20.2,.2],[12,20.6,.5],[48,27,1.4],[49,31.5,1.4],[60,6.5,.1],[84,5,-.2],[-66,16,.9],[-98,12,.5],[-124,14,.4],[-36,-36,-.2]].forEach(([x,z,a],i) => tug(x,z,a,i%4===1?tugW:tugY));
  // stores outboard of and behind the island: bomb skids, carts, lift trucks
  { const s = batch(trim), w = batch(radome), k = batch(mats.rubber); for(let i=0;i<14;i++){ const x = i<7?8.6+(i%4)*2.5:-41+(i%3)*2.6+0, z = i<7?(i<4?32:28.4):(i<10?33:i<13?30:27); if(i>=7&&i>12) continue; s.b(3,.25,1.3,x,D+.55,z); for(const q of [-1.1,1.1]) k.b(.5,.5,1.4,x+q,D+.28,z); for(const e of [-.35,.35]) w.c(.22,2.8,x,D+.85,z+e,0,PI/2); }
    for(let i=0;i<8;i++) s.b(1.8,1.3,1.5,9.4+i%4*2.1,D+.65,24+(i>>2)*1.9); s.end(); w.end(); k.end(); }
  // salvage crane
  { const g = group(-39,D,24.2); g.rotation.y = 1.5; bx(9,1.1,2.9,tugY,0,1.3,0,g); const w = batch(mats.rubber,g); for(const q of [-3,0,3]) for(const s of [-1,1]) w.c(.75,.6,q,.75,s*1.3,PI/2); w.end(); const t = group(-2,1.9,0,g); t.name = 'crane'; bx(3.4,1.6,2.4,tugY,-.6,.8,0,t); bx(1.4,1.5,1.1,glass,1.6,.8,.6,t); const j = group(.4,1.4,-.4,t); j.name = 'jib'; j.rotation.z = .1; const b = batch(tugY,j); for(const s of [-.4,.4]) for(const y of [-.4,.4]) b.b(10,.14,.14,5,y,s); for(let k=0;k<10;k++) for(const s of [-.4,.4]) b.b(1.25,.1,.1,.5+k,0,s,0,k%2?.7:-.7); b.end(); }
  // fire truck by the island
  { const g = group(15.8,D,21.8); g.rotation.y = PI/2; bx(5.2,1.3,2,M(0x8a4034,S0),0,1.1,0,g); bx(1.4,.8,1.8,glass,1.2,1.9,0,g); const w = batch(mats.rubber,g); for(const q of [-1.6,1.6]) for(const s of [-1,1]) w.c(.45,.4,q,.45,s*.9,PI/2); w.end(); }
  // ===== BOATS and STERN =====
  for(const [x,s] of [[-84,1],[-18,1],[-62,-1],[18,-1]]){ const E = edge(x,s), g = group(x,24.4,s*(E+.6)); bx(13,3.6,.5,hole,0,1.4,-s*.6,g); bx(13.4,.25,2.6,steel,0,-.7,s*.3,g); add(memo('bh',()=>tube([[-4.4,0,.5,1],[0,0,.65,1.2],[3,.15,.5,.9],[4.4,.4,.1,.15]])),trim,0,.2,s*.5,g); bx(6.6,.35,1.7,skid,-.8,.75,s*.5,g); bx(1.4,.9,1.1,pale,-.8,1.3,s*.5,g); for(const q of [-3.6,3.6]){ bx(.3,3.8,.3,trim,q,1.2,s*.1,g); bx(.3,.3,2,trim,q,3.1,s*.8,g); bx(.1,2.4,.1,steel,q,2,s*.7,g); } const r = batch(trim,g); rail(r,[[-6.6,s*1.55],[6.6,s*1.55]],-.6,1,1.6,.08); r.end(); }
  { const x = -155.2, h = batch(hole), t = batch(trim), p = batch(pale); h.b(.8,5.6,29,x-.1,22.4,0); for(const z of [-14.6,-7.3,0,7.3,14.6]) t.b(1.3,6,.7,x-.1,22.4,z); t.b(1.4,.5,30,x-.1,25.4,0); t.b(2.2,.35,30,x-.6,19.5,0); rail(t,[[x-1.6,-14.8],[x-1.6,14.8]],19.6,1.1,1.8,.09); for(const [z,w,hh] of [[-11,2.6,2.4],[-4,3.4,1.8],[3.6,2,3],[11,3,2.2]]) p.b(.3,hh,w,x-.55,19.7+hh/2,z);
    for(let k=0;k<6;k++){ h.b(.4,.8,.8,x,16.6,-12.5+k*5); } for(const z of [-16,16]) for(let k=0;k<9;k++) t.b(.3,.1,.8,x-.2,14+k*.6,z); for(let z=-16;z<=16;z+=3.4) t.b(.5,.5,.5,-158.3,29.6,z); h.end(); t.end(); p.end(); }
}});
